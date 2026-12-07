import { CUES } from "../timeline"
import { VERTICAL } from "../format"
import type { ClockTimes } from "../ui"
import type { View } from "./map-base"
import J from "../journey-map.json"

/**
 * The trip the planner scene zooms through, as functions of seconds into the
 * scene: where you and the buses are, what the tracker says, and where its
 * camera looks. The streets, the 22N's line and its stops are real
 * (journey-map.json); the times, the delay, the missed bus and the detour are
 * made up, and agree with each other:
 *
 *   planned    leave 8:43, 22N at 8:46, AUT City Campus 8:54, arrive 8:56
 *   2 min late           22N at 8:48,                  8:56, arrive 8:58
 *   missed it       next 22N at 8:50,                  8:58, arrive 9:00
 *
 * The Lock Screen scene picks the same ride up at 8:53.
 */
const T = CUES.planner

export type Point = [number, number]
export const [BOARD, ALIGHT] = J.stops
export const CALLS = J.calls
export const HOME = J.places.home as Point
export const AUT = J.places.aut as Point
export const WALK_PTS: Point[] = [HOME, J.places.corner as Point, [BOARD.x, BOARD.y]]
export const WALK_END_PTS: Point[] = [[ALIGHT.x, ALIGHT.y], AUT]
export const INBOUND = J.routes["22N:0"].d
const INBOUND_PTS = [...INBOUND.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m): Point => [Number(m[1]), Number(m[2])])

const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const mixPoint = (a: Point, b: Point, t: number): Point => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
/** 0 to 1 between two times, easing at both ends. */
export const smooth = (s: number, [from, to]: readonly [number, number]) => {
    const t = clamp01((s - from) / (to - from))
    return t * t * t * (t * (t * 6 - 15) + 10)
}

/** A value through `[time, value]` keys; each leg is part linear, part eased (`soft`). */
function through(s: number, keys: [number, number][], soft = 0.5) {
    if (s <= keys[0][0]) return keys[0][1]
    for (let i = 1; i < keys.length; i++) {
        const [t0, a] = keys[i - 1]
        const [t1, b] = keys[i]
        if (s > t1) continue
        const t = (s - t0) / (t1 - t0)
        return lerp(a, b, lerp(t, t * t * (3 - 2 * t), soft))
    }
    return keys[keys.length - 1][1]
}

/** The point `dist` pixels along a line. */
function along(pts: Point[], dist: number): Point {
    let left = Math.max(0, dist)
    for (let i = 1; i < pts.length; i++) {
        const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
        if (left <= len && len > 0) return mixPoint(pts[i - 1], pts[i], left / len)
        left -= len
    }
    return pts[pts.length - 1]
}
const lengthOf = (pts: Point[]) => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)
const onWalk = (pts: Point[], t: number) => along(pts, lengthOf(pts) * t)

const LAST_CALL = CALLS[CALLS.length - 2].along
const PULL_OUT = T.board + 0.25

/** The bus you miss: in along New North Road, a moment at the stop, and away. */
const firstBus = (s: number) =>
    through(s, [[T.track, BOARD.along - 110], [T.missed - 0.55, BOARD.along], [T.missed - 0.3, BOARD.along], [T.missed + 1, BOARD.along + 130]])
/** The next one, which you catch: quick to the last stop before yours, then slowing for it. */
const nextBus = (s: number) =>
    through(s, [
        [T.missed + 0.2, BOARD.along - 130],
        [T.board - 0.1, BOARD.along],
        [PULL_OUT, BOARD.along],
        [T.getOff[0], LAST_CALL + 1],
        [T.alight - 0.05, ALIGHT.along],
        [T.alight + 0.3, ALIGHT.along],
        [T.arrive + 1.5, ALIGHT.along + 80],
    ])

export type Phase = "walk" | "missed" | "wait" | "ride" | "walkEnd" | "arrived"

const clockTimes: [number, string][] = [
    [0, "8:43"], [5.2, "8:44"], [5.65, "8:45"], [6.1, "8:46"], [6.5, "8:47"], [T.missed, "8:48"],
    [8.1, "8:49"], [T.board, "8:50"], [9.45, "8:51"], [9.8, "8:52"], [10.15, "8:53"], [10.5, "8:54"],
    [10.85, "8:55"], [11.2, "8:56"], [11.6, "8:57"], [T.alight, "8:58"], [12.45, "8:59"], [T.arrive, "9:00"],
]
export const PLANNER_CLOCK: ClockTimes = clockTimes
const minuteNow = (s: number) => {
    const [h, m] = clockTimes.reduce((now, [at, t]) => (s >= at ? t : now), clockTimes[0][1]).split(":").map(Number)
    return h * 60 + m
}
const clock = (mins: number) => `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}am`

/** Legs in minutes: walk 3, ride 8, walk 2. */
export const MINS = { walk: 3, ride: 8, walkEnd: 2 }
const LEAVE = 8 * 60 + 43

export function tripAt(s: number) {
    const phase: Phase = s < T.missed ? "walk" : s < T.reroute + 0.15 ? "missed" : s < T.board ? "wait" : s < T.alight ? "ride" : s < T.arrive ? "walkEnd" : "arrived"
    const walked = through(s, [[T.track, 0], [T.missed, 0.74], [T.reroute, 0.84], [T.board - 0.1, 1]], 0.3)
    const walkedEnd = through(s, [[T.alight + 0.05, 0], [T.arrive, 1]])
    const first = firstBus(s)
    const next = nextBus(s)
    const aboard = s >= T.board && s < T.alight
    const you = s < T.board ? onWalk(WALK_PTS, walked) : aboard ? along(INBOUND_PTS, next) : onWalk(WALK_END_PTS, walkedEnd)

    // The bus you're aiming for, and what that makes the arrival
    const busAt = LEAVE + MINS.walk + (s < T.late[0] + 0.4 ? 0 : s < T.missed ? 2 : 4)
    const arrive = busAt + MINS.ride + MINS.walkEnd
    const now = minuteNow(s)
    const ridden = clamp01((next - BOARD.along) / (ALIGHT.along - BOARD.along))
    return {
        phase,
        you,
        aboard,
        buses: [
            { id: "first", at: along(INBOUND_PTS, first), opacity: 1 - smooth(s, [T.missed + 0.4, T.missed + 0.95]) },
            { id: "next", at: along(INBOUND_PTS, next), opacity: smooth(s, [T.missed + 0.2, T.missed + 0.5]) * (1 - smooth(s, [T.arrive - 0.3, T.arrive + 0.3])) },
        ],
        /** The stops still to come, yours included. */
        stopsLeft: Math.max(1, CALLS.filter((c) => c.along > next + 0.5).length),
        passed: next,
        street: next < CALLS[3].along ? "New North Road" : "Symonds Street",
        busAt: clock(busAt),
        busIn: Math.max(0, busAt - now),
        offAt: clock(busAt + MINS.ride),
        arrive: clock(arrive),
        arriveIn: Math.max(1, arrive - now),
        total: arrive - LEAVE,
        late: s >= T.late[0] + 0.2 && s < T.missed,
        detour: s >= T.detour[0] && s < T.getOff[0],
        /** How far through each leg, for the marker on the leg bar. */
        legs: [s < T.board ? walked : 1, aboard ? ridden : s < T.board ? 0 : 1, walkedEnd] as const,
    }
}

/** How far the planner's camera is into the phone, 0 to 1. */
export const zoomAt = (s: number) => smooth(s, T.zoomIn) * (1 - smooth(s, T.zoomOut))

/**
 * The drawer's top edge. A 16:9 frame that's close on the phone only holds the
 * top half of the screen, so there the drawer is pulled up into it.
 */
export const drawerTop = (s: number) => (VERTICAL ? 484 : lerp(484, 328, zoomAt(s)))

/** The tracker's map camera: your walk, then following the bus, then the last steps. */
export function cameraAt(s: number): View {
    const walking: Point = [86, 566]
    const last = nextBus(s)
    // The bus's corners, rounded off: the middle of a stretch of road around it
    const road = [-16, -8, 0, 8, 16].map((d) => along(INBOUND_PTS, last + d))
    const bus: Point = [road.reduce((n, p) => n + p[0], 0) / road.length, road.reduce((n, p) => n + p[1], 0) / road.length]
    const ending: Point = [(ALIGHT.x + AUT[0]) / 2, (ALIGHT.y + AUT[1]) / 2]
    const from = mixPoint(mixPoint(walking, bus, smooth(s, [T.board - 0.1, T.board + 0.6])), ending, smooth(s, [T.alight - 0.4, T.alight + 0.3]))
    const scale = Math.exp(
        through(
            s,
            [[T.track, 2.1], [T.zoomIn[1], 2.9], [T.board, 3.3], [T.board + 0.85, 1.75], [T.getOff[0], 1.85], [T.alight + 0.1, 3.4], [T.arrive, 3.9], [T.arrive + 1.5, 3.2]].map(
                ([t, v]): [number, number] => [t, Math.log(v)],
            ),
            0.8,
        ),
    )
    // The middle of the map that shows: between the banner and the drawer
    return { scale, from, to: [197, VERTICAL ? 320 : lerp(310, 238, zoomAt(s))] }
}
