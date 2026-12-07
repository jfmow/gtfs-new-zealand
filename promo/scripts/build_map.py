"""
Builds src/map-data.json, central Auckland for the live-map scene, and
src/journey-map.json, Kingsland to the city for the 22N journey, both drawn in
the phone screen's own pixels (394 x 854).

  pip install shapely mapbox-vector-tile
  python3 scripts/build_map.py [path/to/gtfs.zip]

- Base map: OpenStreetMap data, as OpenMapTiles vector tiles from OpenFreeMap
  (water, parks, roads, suburb names). (c) OpenStreetMap contributors, ODbL.
- Route lines and stops: Auckland Transport's GTFS feed (shapes.txt, stops.txt),
  downloaded from gtfs.at.govt.nz when no zip is given. (c) Auckland Transport,
  CC BY 4.0.
"""
import csv
import io
import json
import math
import os
import sys
import urllib.request
import zipfile
from collections import Counter, defaultdict

import mapbox_vector_tile
import numpy as np
import shapely
from shapely.geometry import LineString, MultiLineString, Point, box, shape
from shapely.ops import linemerge, substring, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "src", "map-data.json")
CACHE = os.path.join(HERE, "..", "node_modules", ".cache", "map")

W, H = 394, 854
PAD = 140  # route lines run this far past the screen, so vehicles can leave it
Z = 14


def merc(lon, lat):
    s = math.sin(math.radians(lat))
    return (lon + 180) / 360, 0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)


K = MX0 = MY0 = 0.0


def set_frame(west, east, anchor):
    """`west` to `east` across the screen; `anchor` = (lat, y) puts that latitude y px down."""
    global K, MX0, MY0
    K = W / (merc(east, 0)[0] - merc(west, 0)[0])
    MX0 = merc(west, 0)[0]
    MY0 = merc(0, anchor[0])[1] - anchor[1] / K


def to_screen(lon, lat):
    mx, my = merc(lon, lat)
    return (mx - MX0) * K, (my - MY0) * K


def fetch(url, name):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={"User-Agent": "transit-promo-map-builder"})
        with urllib.request.urlopen(req, timeout=60) as r, open(path, "wb") as f:
            f.write(r.read())
    return open(path, "rb").read()


def r1(v):
    return round(v, 1)


def path_d(geom, closed):
    """SVG path data for a (multi)polygon's rings or a (multi)line."""
    parts = []
    geoms = getattr(geom, "geoms", [geom])
    for g in geoms:
        if g.is_empty:
            continue
        rings = [g.exterior, *g.interiors] if g.geom_type == "Polygon" else [g]
        for ring in rings:
            pts = list(ring.coords)
            if closed:
                pts = pts[:-1]
            if len(pts) < 2:
                continue
            s = "M" + " L".join(f"{r1(x)} {r1(y)}" for x, y in pts)
            parts.append(s + ("Z" if closed else ""))
    return " ".join(parts)


# ---------------------------------------------------------------- base map
def build_base(max_labels, pad=10):
    """`pad`: how far past the screen the land runs, for a camera that moves."""
    tilejson = json.loads(fetch("https://tiles.openfreemap.org/planet", "tilejson.json"))
    template = tilejson["tiles"][0]
    n = 2**Z
    tx0, tx1 = int((MX0 - pad / K) * n), int((MX0 + (W + pad) / K) * n)
    ty0, ty1 = int((MY0 - pad / K) * n), int((MY0 + (H + pad) / K) * n)

    screen = box(-pad, -pad, W + pad, H + pad)
    layers = defaultdict(list)  # kind -> [shapely geoms in screen px]
    labels = []
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            data = fetch(template.format(z=Z, x=tx, y=ty), f"{Z}-{tx}-{ty}.pbf")
            tile = mapbox_vector_tile.decode(data, default_options={"y_coord_down": True})

            def px(x, y, extent):
                return ((tx + x / extent) / n - MX0) * K, ((ty + y / extent) / n - MY0) * K

            def proj(geom, extent):
                return shapely.transform(shape(geom), lambda c: np.column_stack(px(c[:, 0], c[:, 1], extent)))

            for name, layer in tile.items():
                ext = layer["extent"]
                own = box(*px(0, 0, ext), *px(ext, ext, ext))  # this tile only, no buffer
                for f in layer["features"]:
                    p = f["properties"]
                    cls = p.get("class")
                    try:
                        g = proj(f["geometry"], ext)
                    except Exception:
                        continue
                    if name == "place" and cls in ("suburb", "neighbourhood", "quarter"):
                        if own.contains(g) and screen.contains(g):
                            labels.append({"name": p.get("name:en") or p.get("name"), "rank": p.get("rank", 99), "x": r1(g.x), "y": r1(g.y)})
                        continue
                    kind = None
                    if name == "water" and cls != "swimming_pool":
                        kind = "water"
                    elif name == "park" or (name == "landcover" and cls in ("grass", "wood")) or (name == "landuse" and cls in ("cemetery", "pitch", "stadium")):
                        kind = "park"
                    elif name == "transportation" and p.get("brunnel") != "tunnel":
                        kind = {
                            "motorway": "motorway",
                            "trunk": "motorway",
                            "primary": "major",
                            "secondary": "major",
                            "tertiary": "minor",
                            "minor": "minor",
                        }.get(cls)
                    if not kind:
                        continue
                    g = g.intersection(own).intersection(screen)
                    if not g.is_empty:
                        layers[kind].append(g)

    base = {}
    for kind in ("water", "park"):
        g = unary_union([x.buffer(0) for x in layers[kind] if x.geom_type in ("Polygon", "MultiPolygon")])
        g = unary_union([p for p in getattr(g, "geoms", [g]) if p.area > 40])  # drop specks
        base[kind] = path_d(g.simplify(0.8), closed=True)
    for kind in ("motorway", "major", "minor"):
        lines = []
        for g in layers[kind]:
            lines += [x for x in getattr(g, "geoms", [g]) if x.geom_type == "LineString"]
        g = linemerge(MultiLineString(lines)) if lines else LineString()
        base[kind] = path_d(g.simplify(0.4), closed=False)

    # Suburb names: the biggest first, skipping any that would crowd another or the bars.
    labels.sort(key=lambda l: l["rank"])
    kept = []
    for l in labels:
        if not (40 < l["x"] < W - 40 and 140 < l["y"] < H - 140):
            continue
        if len(kept) < max_labels and all(abs(l["x"] - k["x"]) > 120 or abs(l["y"] - k["y"]) > 60 for k in kept):
            kept.append(l)
    base["labels"] = [{"name": l["name"].upper(), "x": l["x"], "y": l["y"]} for l in kept]
    return base


# ---------------------------------------------------------------- GTFS
gtfs_path = sys.argv[1] if len(sys.argv) > 1 else None
gtfs = zipfile.ZipFile(gtfs_path or io.BytesIO(fetch("https://gtfs.at.govt.nz/gtfs.zip", "gtfs.zip")))


def rows(name):
    return csv.DictReader(io.TextIOWrapper(gtfs.open(name), encoding="utf-8-sig"))


ROUTES = {
    # short name: mode
    "E-W": "train",
    "O-W": "train",
    "S-C": "train",
    "DEV": "ferry",
    "MTIA": "ferry",
    "OUT": "bus",
    "CTY": "bus",
    "TMK": "bus",
    "22N": "bus",
}
route_ids = {}
colors = {}
for r in rows("routes.txt"):
    if r["route_short_name"] in ROUTES:
        route_ids[r["route_id"]] = r["route_short_name"]
        colors[r["route_short_name"]] = "#" + (r["route_color"] or "424242")

# The busiest shape for each route and direction.
counts = Counter()
for t in rows("trips.txt"):
    if t["route_id"] in route_ids:
        counts[(route_ids[t["route_id"]], t["direction_id"], t["shape_id"])] += 1
best = {}
for (name, d, sid), c in counts.most_common():
    best.setdefault((name, d), sid)
wanted = {sid: key for key, sid in best.items()}

pts = defaultdict(list)
for s in rows("shapes.txt"):
    if s["shape_id"] in wanted:
        pts[s["shape_id"]].append((int(s["shape_pt_sequence"]), float(s["shape_pt_lon"]), float(s["shape_pt_lat"])))
stop_rows = [s for s in rows("stops.txt") if not s.get("parent_station")]


def build_routes(names):
    padded = box(-PAD, -PAD, W + PAD, H + PAD)
    routes, lines = {}, {}
    for sid, (name, d) in wanted.items():
        if name not in names:
            continue
        # The longest run of the shape inside the padded frame, walked point by point
        # so loops that cross themselves (the Inner Link) stay in one piece.
        run, longest = [], []
        for _, lon, lat in sorted(pts[sid]):
            p = to_screen(lon, lat)
            if padded.contains(Point(p)):
                run.append(p)
            else:
                run = []
            if len(run) > len(longest):
                longest = list(run)
        if len(longest) < 2:
            continue
        piece = LineString(longest).simplify(0.6)
        lines[f"{name}:{d}"] = piece
        routes[f"{name}:{d}"] = {
            "name": name,
            "mode": ROUTES[name],
            "color": colors[name],
            "d": path_d(piece, closed=False),
            "length": r1(piece.length),
            "visible": r1(piece.intersection(box(0, 0, W, H)).length),
        }
    return routes, lines


def write(path, data):
    json.dump(data, open(path, "w"), separators=(",", ":"))
    print(f"wrote {path}: {os.path.getsize(path) // 1024} KB, {len(data['routes'])} route lines, {len(data['stops'])} stops, labels {[l['name'] for l in data['base']['labels']]}")


# ---------------------------------------------------------------- the Map tab
# 174.7475 E to 174.8025 E across the screen, Devonport's wharf 200px down.
set_frame(174.7475, 174.8025, (-36.8323, 200))
routes, _ = build_routes({"E-W", "O-W", "S-C", "DEV", "MTIA", "OUT", "CTY", "TMK"})

# Stations, wharves and a few bus stops, at their real positions.
STOPS = {
    "Waitemata Train Station": "train",
    "Te Waihorotiu Train Station": "train",
    "Karanga-a-Hape Train Station": "train",
    "Grafton Train Station": "train",
    "Parnell Train Station": "train",
    "Newmarket Train Station": "train",
    "Maungawhau Train Station": "train",
    "Devonport Terminal": "ferry",
    "Ferry Terminal - Downtown": "ferry",
}
stops = []
seen = set()
for s in stop_rows:
    name = s["stop_name"]
    if name in STOPS and name not in seen:
        x, y = to_screen(float(s["stop_lon"]), float(s["stop_lat"]))
        if 0 < x < W and 0 < y < H:
            seen.add(name)
            stops.append({"name": name, "mode": STOPS[name], "x": r1(x), "y": r1(y)})
missing = set(STOPS) - seen
if missing:
    print("stops not found on screen:", sorted(missing))
write(OUT, {"size": [W, H], "base": build_base(6), "routes": routes, "stops": stops})

# ---------------------------------------------------------------- the 22N journey
# Kingsland to AUT's city campus, in its own frame to the south-west.
set_frame(174.738, 174.774, (-36.862, 427))
routes, lines = build_routes({"22N"})
inbound = lines["22N:0"]
# The 22N's stops (city-bound side), each with how far along the line it is.
JOURNEY_STOPS = {"Kingsland Shops": (-36.87166, 174.74623), "AUT City Campus": (-36.8529, 174.76724)}
stops = []
for name, (lat, lon) in JOURNEY_STOPS.items():
    x, y = to_screen(lon, lat)
    stops.append({"name": name, "mode": "bus", "x": r1(x), "y": r1(y), "along": r1(inbound.project(Point(x, y)))})


def stops_between(first, last):
    """The stops a city-bound 22N calls at after `first`, up to and including `last`."""
    trips = {t["trip_id"] for t in rows("trips.txt") if t["shape_id"] == best[("22N", "0")]}
    names = {s["stop_id"]: s for s in rows("stops.txt")}
    calls = defaultdict(list)
    for c in rows("stop_times.txt"):
        if c["trip_id"] in trips:
            calls[c["trip_id"]].append((int(c["stop_sequence"]), names[c["stop_id"]]))
    for call in calls.values():
        seq = [s for _, s in sorted(call, key=lambda c: c[0])]
        order = [s["stop_name"] for s in seq]
        if first in order and last in order:
            return seq[order.index(first) + 1 : order.index(last) + 1]
    sys.exit(f"no 22N trip calls at {first} then {last}")


# Every stop on the ride, after the one you board at.
calls = []
for s in stops_between(*JOURNEY_STOPS):
    x, y = to_screen(float(s["stop_lon"]), float(s["stop_lat"]))
    calls.append({"name": s["stop_name"], "x": r1(x), "y": r1(y), "along": r1(inbound.project(Point(x, y)))})
print("22N calls at", [(c["name"], c["along"]) for c in calls])
# Where the walks start and end: home in Kingsland, AUT's Wellesley Street entrance.
PLACES = {"home": (-36.8739, 174.7449), "corner": (-36.8722, 174.7452), "aut": (-36.8536, 174.7659)}
places = {k: [r1(v) for v in to_screen(lon, lat)] for k, (lat, lon) in PLACES.items()}
# The part you ride: Kingsland Shops to AUT City Campus.
ride = path_d(substring(inbound, stops[0]["along"], stops[1]["along"]), closed=False)
write(
    os.path.join(HERE, "..", "src", "journey-map.json"),
    {"size": [W, H], "base": build_base(4, pad=80), "routes": routes, "stops": stops, "calls": calls, "places": places, "ride": ride},
)
