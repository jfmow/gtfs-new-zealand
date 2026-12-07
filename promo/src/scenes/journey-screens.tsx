import { AnimatePresence, motion, type MotionValue } from "motion/react"
import {
    AlarmClock,
    ArrowDown,
    Bookmark,
    ChevronLeft,
    Ellipsis,
    Expand,
    Footprints,
    LocateFixed,
    Navigation,
    RefreshCw,
    Rss,
    Share2,
} from "lucide-react"
import { ease, useAfter } from "../ui"
import { C, GlassButton, LegBar, RouteBadge, StopMarker, T, VehicleTag, font, ROUTES, type Leg } from "../app-ui"
import { BaseMap, MapCredit, project, projectPath, type View } from "./map-base"
import J from "../journey-map.json"

/**
 * After the planner's tap: the Journey screen (components/journey-detail.tsx),
 * then "Start this journey" opens the live tracker (app/journey/track/[id].tsx).
 * Both show the first plan: walk to Kingsland Shops, the 22N bus along New
 * North Road and up Symonds Street, walk into AUT's city campus. The map is
 * journey-map.json, its own frame from scripts/build_map.py.
 */
export const LEGS: Leg[] = [{ walk: 3 }, { route: "22N", mins: 11 }, { walk: 2 }]

const [BOARD, ALIGHT] = J.stops
const at = (p: number[]) => [p[0], p[1]] as [number, number]
const HOME = at(J.places.home)
const AUT = at(J.places.aut)
const WALK = `M${HOME[0]} ${HOME[1]} L${J.places.corner[0]} ${J.places.corner[1]} L${BOARD.x} ${BOARD.y}`
const WALK_END = `M${ALIGHT.x} ${ALIGHT.y} L${AUT[0]} ${AUT[1]}`
const RIDE = J.ride
const INBOUND = J.routes["22N:0"].d
const BUS = ROUTES["22N"]

/** A map of this journey: the walks dotted, the bus in its colour. */
function JourneyLines({ view, draw }: { view: View; draw?: number }) {
    const anim = (delay: number) =>
        draw === undefined ? {} : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 0.8, ease, delay: draw + delay } }
    const p = (d: string) => projectPath(d, view)
    return (
        <>
            <motion.path d={p(WALK)} stroke={C.live} strokeWidth={4} strokeDasharray="0.1 8" strokeLinecap="round" fill="none" {...anim(0)} />
            <motion.path d={p(RIDE)} stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" {...anim(0.15)} />
            <motion.path d={p(RIDE)} stroke={BUS} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" {...anim(0.15)} />
            <motion.path d={p(WALK_END)} stroke={C.live} strokeWidth={4} strokeDasharray="0.1 8" strokeLinecap="round" fill="none" {...anim(0.4)} />
        </>
    )
}

function Pin({ view, at, children }: { view: View; at: [number, number]; children: React.ReactNode }) {
    const [x, y] = project(view, at)
    return <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", zIndex: 2 }}>{children}</div>
}

// ---------------------------------------------------------------- Journey

/** The preview map fits the whole trip in its 362 × 160 box. */
const PREVIEW: View = { scale: 0.5, from: [198, 446], to: [181, 80] }

/** `pressAt`: seconds after this screen appears that "Start this journey" is tapped. */
export function JourneyDetail({ pressAt }: { pressAt: number }) {
    return (
        <div style={{ position: "absolute", inset: 0, background: C.background, paddingTop: 59 }}>
            {/* The stack header: back to the Planner, "Journey", save and share */}
            <div style={{ height: 44, display: "flex", alignItems: "center", padding: "0 16px 0 8px" }}>
                <ChevronLeft size={26} color={C.primary} strokeWidth={2.4} />
                <span style={{ ...font.regular, fontSize: 17, color: C.primary }}>Planner</span>
                <span style={{ ...font.semibold, fontSize: 17, color: C.foreground, position: "absolute", left: 0, right: 0, textAlign: "center", pointerEvents: "none" }}>Journey</span>
                <div style={{ flex: 1 }} />
                <div style={{ display: "flex", gap: 16 }}>
                    <Bookmark size={20} color={C.foreground} />
                    <Share2 size={20} color={C.foreground} />
                </div>
            </div>

            <div style={{ padding: "8px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ position: "relative", height: 160, borderRadius: 12, overflow: "hidden", border: `1px solid ${C.border}`, background: "#f2efe9" }}>
                    <svg width={362} height={160} style={{ position: "absolute", inset: 0 }}>
                        <BaseMap view={PREVIEW} labels={false} base={J.base} />
                        <JourneyLines view={PREVIEW} draw={0.3} />
                        <MapCredit x={8} y={152} />
                    </svg>
                    <Pin view={PREVIEW} at={HOME}>
                        <div style={{ width: 14, height: 14, borderRadius: 7, background: C.live, border: "2.5px solid #fff" }} />
                    </Pin>
                    <Pin view={PREVIEW} at={AUT}>
                        <div style={{ width: 14, height: 14, borderRadius: 7, background: C.foreground, border: "2.5px solid #fff" }} />
                    </Pin>
                    <div style={{ position: "absolute", top: 8, right: 8, width: 30, height: 30, borderRadius: 15, background: C.card + "e6", display: "grid", placeItems: "center" }}>
                        <Expand size={15} color={C.foreground} />
                    </div>
                </div>

                <div style={{ borderRadius: 12, border: `1px solid ${C.border}`, background: C.card, padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "flex-start" }}>
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
                            <span style={{ ...T.number, fontSize: 22, color: C.foreground, whiteSpace: "nowrap" }}>
                                8:44am<span style={{ color: C.mutedForeground }}>  →  </span>9:00am
                            </span>
                            <span style={{ ...T.meta, color: C.mutedForeground }}>16 min · 1 bus · 8 stops</span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                            <span style={{ ...T.meta, color: C.mutedForeground }}>Leave in</span>
                            <span style={{ ...T.minutes, fontSize: 20, color: C.live }}>2 min</span>
                        </div>
                    </div>
                    <LegBar legs={LEGS} />
                </div>

                <span style={{ ...T.metaMedium, color: C.mutedForeground, marginTop: 6 }}>Your trip</span>
                <Timeline />
            </div>

            {/* The actions bar */}
            <div
                style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    display: "flex",
                    gap: 10,
                    padding: "10px 16px 38px",
                    background: C.background,
                    borderTop: `1px solid ${C.border}`,
                }}
            >
                <StartButton startAt={pressAt} />
                <div style={{ width: 50, height: 50, borderRadius: 12, border: `1px solid ${C.border}`, background: C.card, display: "grid", placeItems: "center" }}>
                    <AlarmClock size={20} color={C.foreground} />
                </div>
            </div>
        </div>
    )
}

function StartButton({ startAt }: { startAt: number }) {
    return (
        <motion.div
            style={{
                flex: 1,
                height: 50,
                borderRadius: 12,
                background: C.primary,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                color: C.primaryForeground,
            }}
            animate={{ scale: [1, 1, 0.96, 1], opacity: [1, 1, 0.8, 1] }}
            transition={{ duration: startAt + 0.3, times: [0, startAt / (startAt + 0.3), (startAt + 0.12) / (startAt + 0.3), 1] }}
        >
            <Navigation size={17} strokeWidth={2.4} />
            <span style={{ ...T.bodyMedium, color: C.primaryForeground }}>Start this journey</span>
        </motion.div>
    )
}

/** `JourneyTimeline`: times, a rail (dotted for walks, the route's colour for rides) and each step. */
function Timeline() {
    const rows: { time: string; marker: "start" | "walk" | "route" | "end"; rail: "walk" | "ride" | null; title: string; detail?: React.ReactNode }[] = [
        { time: "8:44am", marker: "start", rail: "walk", title: "Leave from Current location" },
        { time: "8:44am", marker: "walk", rail: "walk", title: "Walk to Kingsland Shops", detail: "3 min · 240 m" },
        {
            time: "8:47am",
            marker: "route",
            rail: "ride",
            title: "Kingsland Shops",
            detail: (
                <>
                    Ride 11 min · 8 stops <Rss size={12} color={C.success} strokeWidth={2.6} />
                </>
            ),
        },
        { time: "8:58am", marker: "walk", rail: "walk", title: "Walk to AUT City Campus", detail: "2 min · 150 m" },
        { time: "9:00am", marker: "end", rail: null, title: "Arrive AUT City Campus" },
    ]
    return (
        <div style={{ display: "flex", flexDirection: "column" }}>
            {rows.map((r, i) => (
                <div key={i} style={{ display: "flex", minHeight: r.detail ? 52 : 40 }}>
                    <span style={{ ...T.metaMedium, width: 54, paddingTop: 2, color: C.foreground }}>{r.time}</span>
                    <div style={{ position: "relative", width: 40, display: "flex", justifyContent: "center" }}>
                        {r.rail && (
                            <div
                                style={{
                                    position: "absolute",
                                    top: 10,
                                    bottom: -10,
                                    width: r.rail === "ride" ? 4 : 0,
                                    borderLeft: r.rail === "walk" ? `3px dotted ${C.mutedForeground}80` : undefined,
                                    background: r.rail === "ride" ? BUS : undefined,
                                    borderRadius: 2,
                                }}
                            />
                        )}
                        <div style={{ position: "relative", marginTop: 3 }}>
                            {r.marker === "route" ? (
                                <RouteBadge name="22N" size={10} />
                            ) : (
                                <div
                                    style={{
                                        width: 12,
                                        height: 12,
                                        borderRadius: 6,
                                        background: r.marker === "end" ? C.foreground : C.card,
                                        border: `2.5px solid ${r.marker === "walk" ? C.mutedForeground : C.foreground}`,
                                    }}
                                />
                            )}
                        </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0, paddingLeft: 8, paddingBottom: 10 }}>
                        <div style={{ ...T.body, color: C.foreground, whiteSpace: "nowrap" }}>{r.title}</div>
                        {r.detail && <div style={{ ...T.meta, color: C.mutedForeground, display: "flex", alignItems: "center", gap: 5 }}>{r.detail}</div>}
                    </div>
                </div>
            ))}
        </div>
    )
}

// ---------------------------------------------------------------- the tracker

/** The tracker's camera: your walk to the stop and the bus coming in along New North Road, above the drawer. */
const TRACK: View = { scale: 1.6, from: [100, 560], to: [200, 290] }

export function Tracker({ local, at }: { local: MotionValue<number>; at: number }) {
    const later = useAfter(local, at + 1.9) // a minute on: the countdown ticks over
    const arriving = useAfter(local, at + 2.9) // the bus is nearly here: a banner says so
    const run = 10 - at // seconds left in the scene, for the moving parts
    const walk = projectPath(WALK, TRACK)
    return (
        <div style={{ position: "absolute", inset: 0, background: "#f2efe9" }}>
            <svg width={394} height={854} style={{ position: "absolute", inset: 0 }}>
                <BaseMap view={TRACK} labels={false} base={J.base} />
                {/* The 22N's route, under the part you'll ride */}
                <path d={projectPath(INBOUND, TRACK)} stroke={BUS} strokeOpacity={0.3} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <JourneyLines view={TRACK} />
                <MapCredit x={14} y={470} />
            </svg>
            <Pin view={TRACK} at={[BOARD.x, BOARD.y]}>
                <StopMarker mode="bus" />
            </Pin>

            {/* The bus you're catching, coming in along New North Road */}
            <motion.div
                style={{ position: "absolute", left: 0, top: 0, offsetPath: `path("${projectPath(INBOUND, TRACK)}")`, offsetRotate: "0deg", offsetAnchor: "center", zIndex: 3 }}
                initial={{ offsetDistance: `${(BOARD.along - 150) * TRACK.scale}px` }}
                animate={{ offsetDistance: `${(BOARD.along - 30) * TRACK.scale}px` }}
                transition={{ duration: run, ease: "linear" }}
            >
                <VehicleTag name="22N" mode="bus" />
            </motion.div>

            {/* You, walking to the stop */}
            <motion.div
                style={{ position: "absolute", left: 0, top: 0, offsetPath: `path("${walk}")`, offsetRotate: "0deg", offsetAnchor: "center", zIndex: 3 }}
                initial={{ offsetDistance: "0%" }}
                animate={{ offsetDistance: "70%" }}
                transition={{ duration: run, ease: "linear" }}
            >
                <div style={{ width: 20, height: 20, borderRadius: 10, background: "#0a84ff", border: "3px solid #fff", boxShadow: "0 0 0 8px rgba(10,132,255,0.2)" }} />
            </motion.div>

            {/* Top bar: minimise, follow, more */}
            <div style={{ position: "absolute", top: 62, left: 16, right: 16, display: "flex", justifyContent: "space-between", zIndex: 4 }}>
                <GlassButton icon={ChevronLeft} size={46} />
                <div style={{ display: "flex", gap: 12 }}>
                    <GlassButton icon={LocateFixed} size={46} active />
                    <GlassButton icon={Ellipsis} size={46} />
                </div>
            </div>

            {/* A moment banner, as the app shows when something changes */}
            <AnimatePresence>
                {arriving && (
                    <motion.div
                        style={{ position: "absolute", top: 120, left: 16, right: 16, padding: "12px 14px", borderRadius: 14, background: C.primary, zIndex: 5, boxShadow: "0 12px 30px rgba(13,26,18,0.25)" }}
                        initial={{ y: -30, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.45, ease }}
                    >
                        <div style={{ ...T.cardTitle, color: C.primaryForeground }}>Your bus is arriving</div>
                        <div style={{ ...T.body, color: C.primaryForeground, opacity: 0.9 }}>22N to City Centre, 1 min away</div>
                    </motion.div>
                )}
            </AnimatePresence>

            <Drawer later={later} />
        </div>
    )
}

/** The tracker's drawer at its middle detent: where you are in the trip, live. */
function Drawer({ later }: { later: boolean }) {
    const mins = later ? "2 min" : "3 min"
    return (
        <div
            style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: 370,
                borderRadius: "24px 24px 0 0",
                background: C.card,
                boxShadow: "0 -8px 30px rgba(13,26,18,0.12)",
                padding: "8px 16px 0",
                display: "flex",
                flexDirection: "column",
                gap: 16,
                zIndex: 6,
            }}
        >
            <div style={{ alignSelf: "center", width: 36, height: 5, borderRadius: 3, background: C.border }} />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: C.muted, display: "grid", placeItems: "center", flex: "none" }}>
                    <Footprints size={14} color={C.foreground} />
                </div>
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ ...T.cardTitle, color: C.foreground, whiteSpace: "nowrap" }}>Walk to Kingsland Shops</span>
                    <span style={{ ...T.meta, color: C.mutedForeground, whiteSpace: "nowrap" }}>Board the 22N at 8:47am</span>
                </div>
                <div style={{ height: 30, overflow: "hidden", minWidth: 80, textAlign: "right" }}>
                    <AnimatePresence initial={false} mode="popLayout">
                        <motion.div
                            key={mins}
                            style={{ ...T.minutes, fontSize: 24, lineHeight: "30px", color: C.live }}
                            initial={{ y: 30 }}
                            animate={{ y: 0 }}
                            exit={{ y: -30 }}
                            transition={{ duration: 0.4, ease }}
                        >
                            {mins}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ position: "relative" }}>
                    <LegBar legs={LEGS} />
                    {/* Progress through the trip */}
                    <motion.div
                        style={{ position: "absolute", top: -3, width: 4, height: 32, borderRadius: 2, background: C.live, boxShadow: "0 0 0 2px #fff" }}
                        initial={{ left: "2%" }}
                        animate={{ left: later ? "12%" : "6%" }}
                        transition={{ duration: 0.8, ease }}
                    />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ ...T.metaMedium, color: C.mutedForeground }}>Arrive 9:00am</span>
                    <span style={{ ...T.metaMedium, color: C.mutedForeground }}>16 min trip</span>
                </div>
            </div>

            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 7, height: 7, borderRadius: 4, background: C.success }} />
                    <span style={{ ...T.meta, color: C.mutedForeground }}>Live</span>
                </span>
                <span style={{ ...T.metaMedium, color: C.success }}>On time</span>
                <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <ArrowDown size={13} color={C.mutedForeground} />
                    <span style={{ ...T.meta, color: C.mutedForeground }}>Saved offline</span>
                </span>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
                <div style={{ flex: 1, height: 48, borderRadius: 12, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <RefreshCw size={16} color={C.foreground} />
                    <span style={{ ...T.bodyMedium, color: C.foreground }}>Find a better route</span>
                </div>
                <div style={{ width: 48, height: 48, borderRadius: 12, border: `1px solid ${C.border}`, display: "grid", placeItems: "center" }}>
                    <Share2 size={16} color={C.foreground} />
                </div>
            </div>

            <span style={{ ...T.metaMedium, color: C.mutedForeground }}>Your trip</span>
        </div>
    )
}
