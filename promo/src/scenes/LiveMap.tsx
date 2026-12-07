import { motion } from "motion/react"
import { ListFilter, LocateFixed, Rss, Settings } from "lucide-react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { copySpot, ease, FadeUp, LiveDot, Phone, PhoneSpot, RevealLines, spring, StatusBar } from "../ui"
import { VERTICAL } from "../format"
import { C, GlassButton, RouteBadge, StopMarker, T, TabBar, VehicleTag, font, type Mode, type RouteName } from "../app-ui"
import map from "../map-data.json"

// The Map tab in Vehicles mode over central Auckland: Devonport and the harbour
// at the top, the city centre, then Parnell and Newmarket. The base map is
// OpenStreetMap data and the route lines are Auckland Transport's GTFS shapes,
// both projected to the 394 × 854 screen by scripts/build_map.py.

type Line = { name: RouteName; mode: Mode; color: string; d: string }
const ROUTE_LINES = map.routes as Record<string, Line>

/**
 * Vehicles ride their route's real shape (key "route:direction"), from `from`
 * to `to` pixels along it over the scene. Some run past the edge and out of view.
 */
type Vehicle = { line: string; from: number; to: number }
const VEHICLES: Vehicle[] = [
    { line: "E-W:0", from: 560, to: 934 },
    { line: "E-W:1", from: 640, to: 936 },
    { line: "O-W:1", from: 330, to: 600 },
    { line: "S-C:0", from: 600, to: 760 },
    { line: "S-C:1", from: 760, to: 1100 },
    { line: "OUT:0", from: 380, to: 500 },
    { line: "TMK:1", from: 250, to: 380 },
    { line: "CTY:0", from: 300, to: 420 },
    { line: "DEV:1", from: 40, to: 200 },
    { line: "MTIA:1", from: 150, to: 416 },
]
/** The lines drawn under the vehicles: one direction of each route. */
const DRAWN = ["S-C:1", "O-W:1", "E-W:1", "TMK:1", "OUT:0", "CTY:0", "DEV:1", "MTIA:1"]

export function LiveMap(_: SceneProps) {
    return (
        <div className="layer">
            <PhoneSpot at={{ left: 140, top: 100 }}>
            <motion.div
                initial={{ scale: 0.7, opacity: 0, rotate: -6 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ ...spring, stiffness: 120, damping: 18, delay: D }}
            >
                <Phone screen="#f2efe9">
                    <MapScreen />
                    <StatusBar />
                </Phone>
            </motion.div>
            </PhoneSpot>

            {/* The vehicle's next stop, as its board row. In 9:16 it pops out over the phone's edge. */}
            <motion.div
                data-audit={VERTICAL ? "overlay" : undefined}
                style={{
                    position: "absolute",
                    left: VERTICAL ? 600 : 610,
                    top: VERTICAL ? 1260 : 330,
                    width: 430,
                    zIndex: 10,
                    borderRadius: 16,
                    background: C.card,
                    border: `1px solid ${C.border}`,
                    boxShadow: "0 30px 60px rgba(13,26,18,0.18)",
                    overflow: "hidden",
                }}
                initial={{ opacity: 0, scale: 0.6, x: -80 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                transition={{ ...spring, delay: D + 2.1 }}
            >
                <div style={{ ...T.cardTitle, color: C.foreground, padding: "12px 14px 8px" }}>Panmure</div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px 12px", borderTop: `1px solid ${C.border}` }}>
                    <div style={{ minWidth: 44 }}>
                        <RouteBadge name="E-W" />
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ ...T.bodyMedium, color: C.foreground }}>Manukau</div>
                        <div style={{ ...T.meta, color: C.mutedForeground, display: "flex", gap: 10, whiteSpace: "nowrap" }}>
                            <span>2 stops away</span>
                            <span>6 cars</span>
                            <span>Seats free</span>
                        </div>
                    </div>
                    <Rss size={11} color={C.live} strokeWidth={2.6} />
                    <span style={{ ...T.minutes, color: C.live }}>4 min</span>
                </div>
            </motion.div>

            <div style={copySpot({ left: 1110, top: 330, width: 740 })}>
                <FadeUp delay={D + 0.2} className="eyebrow">
                    <LiveDot /> Live map
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.3}
                    lines={["Watch it all", <span className="grad-text">move.</span>]}
                />
                <FadeUp delay={D + 0.7} className="sub" style={{ marginTop: 36, width: 680 }}>
                    Every train, bus and ferry, live on the map. See where it really is, not where the timetable says.
                </FadeUp>
            </div>
        </div>
    )
}

function MapScreen() {
    const { base } = map
    const fade = (delay: number) => ({ initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.6, delay } })
    return (
        <div style={{ position: "absolute", inset: 0 }}>
            <svg width={394} height={854} style={{ position: "absolute", inset: 0 }}>
                <motion.path d={base.park} fill="#cfe8c4" {...fade(D + 0.2)} />
                <motion.path d={base.minor} stroke="#ffffff" strokeWidth={1.3} fill="none" strokeLinecap="round" {...fade(D + 0.25)} />
                <motion.g {...fade(D + 0.3)}>
                    <path d={base.major} stroke="#ddd6ca" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    <path d={base.major} stroke="#ffffff" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    <path d={base.motorway} stroke="#e8b54d" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    <path d={base.motorway} stroke="#fcd97f" strokeWidth={4.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </motion.g>
                <path d={base.water} fill="#a9d3f2" />

                {/* Route lines, in the feed's colours: rail bold, buses fine, ferries dashed */}
                {DRAWN.map((key, i) => {
                    const r = ROUTE_LINES[key]
                    const draw = { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1.2, ease, delay: D + 0.5 + i * 0.07 } }
                    if (r.mode === "train")
                        return (
                            <g key={key}>
                                <motion.path d={r.d} stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" {...draw} />
                                <motion.path d={r.d} stroke={r.color} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" {...draw} />
                            </g>
                        )
                    if (r.mode === "ferry")
                        return <motion.path key={key} d={r.d} stroke={r.color} strokeWidth={2.4} strokeDasharray="5 5" fill="none" {...fade(D + 0.6 + i * 0.05)} />
                    return <motion.path key={key} d={r.d} stroke={r.color} strokeOpacity={0.75} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" {...draw} />
                })}

                {base.labels.map((s, i) => (
                    <motion.text
                        key={s.name}
                        x={s.x}
                        y={s.y}
                        textAnchor="middle"
                        fill="#7d838a"
                        stroke="#f2efe9"
                        strokeWidth={3}
                        paintOrder="stroke"
                        style={{ ...font.semibold, fontSize: 9.5, letterSpacing: "0.1em" }}
                        {...fade(D + 0.8 + i * 0.06)}
                    >
                        {s.name}
                    </motion.text>
                ))}
                <text x={14} y={752} fill="#8a8f96" style={{ ...font.medium, fontSize: 8 }}>
                    © OpenStreetMap
                </text>
            </svg>

            {map.stops.map((s, i) => {
                const major = s.mode === "train"
                const r = major ? 17 : 14
                return (
                    <motion.div
                        key={s.name}
                        style={{ position: "absolute", left: s.x - r, top: s.y - r, zIndex: 1 }}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 16, delay: D + 1.1 + i * 0.05 }}
                    >
                        <StopMarker major={major} mode={s.mode as Mode} />
                    </motion.div>
                )
            })}

            {/* Vehicles ride the route shapes with CSS offset-path, staying upright */}
            {VEHICLES.map((v, i) => {
                const r = ROUTE_LINES[v.line]
                return (
                    <motion.div
                        key={i}
                        style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            offsetPath: `path("${r.d}")`,
                            offsetRotate: "0deg",
                            offsetAnchor: "center",
                            zIndex: 2,
                        }}
                        initial={{ offsetDistance: `${v.from}px`, scale: 0 }}
                        animate={{ offsetDistance: `${v.to}px`, scale: 1 }}
                        transition={{
                            offsetDistance: { duration: 5.5, ease: "linear", delay: D + 0.4 },
                            scale: { type: "spring", stiffness: 400, damping: 15, delay: D + 1.4 + i * 0.06 },
                        }}
                    >
                        <VehicleTag name={r.name} mode={r.mode} />
                    </motion.div>
                )
            })}

            {/* You are here */}
            <motion.div
                style={{ position: "absolute", left: 118, top: 322, zIndex: 1 }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ ...spring, delay: D + 1.6 }}
            >
                <div style={{ width: 20, height: 20, borderRadius: 10, background: "#0a84ff", border: "3px solid #fff", boxShadow: "0 0 0 8px rgba(10,132,255,0.2)" }} />
            </motion.div>

            {/* Top bar: Stops / Vehicles, then filter and settings */}
            <motion.div
                style={{ position: "absolute", top: 62, left: 16, right: 16, display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 4 }}
                initial={{ y: -80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.7, ease, delay: D + 0.7 }}
            >
                <div style={{ display: "flex", padding: 3, borderRadius: 22, background: C.card + "EE", border: `0.5px solid ${C.border}` }}>
                    {["Stops", "Vehicles"].map((m) => (
                        <div
                            key={m}
                            style={{
                                ...font.medium,
                                fontSize: 14,
                                padding: "9px 16px",
                                borderRadius: 19,
                                background: m === "Vehicles" ? C.primary : "transparent",
                                color: m === "Vehicles" ? C.primaryForeground : C.foreground,
                            }}
                        >
                            {m}
                        </div>
                    ))}
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                    <GlassButton icon={ListFilter} size={40} />
                    <GlassButton icon={Settings} size={40} />
                </div>
            </motion.div>

            <motion.div
                style={{ position: "absolute", right: 16, bottom: 104, zIndex: 4 }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ ...spring, delay: D + 1 }}
            >
                <GlassButton icon={LocateFixed} size={44} />
            </motion.div>

            {/* A full-screen layer: a transformed wrapper becomes the tab bar's
                containing block, so a bare one would pin the bar to the top. */}
            <motion.div style={{ position: "absolute", inset: 0, zIndex: 5 }} initial={{ y: 120 }} animate={{ y: 0 }} transition={{ duration: 0.8, ease, delay: D + 0.8 }}>
                <TabBar selected="Map" />
            </motion.div>
        </div>
    )
}
