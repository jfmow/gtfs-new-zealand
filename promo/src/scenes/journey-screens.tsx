import { useState } from "react"
import { AnimatePresence, motion, useMotionValueEvent, type MotionValue } from "motion/react"
import {
    AlarmClock,
    ArrowDown,
    Bookmark,
    ChevronLeft,
    CircleCheck,
    Ellipsis,
    Expand,
    Flag,
    Footprints,
    LocateFixed,
    Navigation,
    RefreshCw,
    Rss,
    Share2,
    TriangleAlert,
} from "lucide-react"
import { CUES } from "../timeline"
import { VERTICAL } from "../format"
import { ease, Rolling, useAfter } from "../ui"
import { C, GlassButton, LegBar, RouteBadge, StopMarker, T, VehicleTag, font, ROUTES, type Leg } from "../app-ui"
import { BaseMap, MapCredit, project, projectPath, type View } from "./map-base"
import { ALIGHT, AUT, BOARD, CALLS, cameraAt, drawerTop, HOME, INBOUND, MINS, tripAt, WALK_END_PTS, WALK_PTS, type Point } from "./trip"
import J from "../journey-map.json"

/**
 * After the planner's tap: the Journey screen (components/journey-detail.tsx),
 * then "Start this journey" opens the live tracker (app/journey/track/[id].tsx).
 * Both show the first plan: walk to Kingsland Shops, the 22N bus along New
 * North Road and up Symonds Street, walk into AUT's city campus. The map is
 * journey-map.json, its own frame from scripts/build_map.py.
 */
export const LEGS: Leg[] = [{ walk: MINS.walk }, { route: "22N", mins: MINS.ride }, { walk: MINS.walkEnd }]

const path = (pts: Point[]) => "M" + pts.map((p) => p.join(" ")).join(" L")
const WALK = path(WALK_PTS)
const WALK_END = path(WALK_END_PTS)
const RIDE = J.ride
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

function Pin({ view, at, z = 2, clear = 0, children }: { view: View; at: Point; z?: number; /** Fades out above this line. */ clear?: number; children: React.ReactNode }) {
    const [x, y] = project(view, at)
    const opacity = clear ? Math.min(1, Math.max(0, (y - clear) / 16)) : 1
    return <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", zIndex: z, opacity }}>{children}</div>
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
                                8:43am<span style={{ color: C.mutedForeground }}>  →  </span>8:56am
                            </span>
                            <span style={{ ...T.meta, color: C.mutedForeground }}>13 min · 1 bus · 8 stops</span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                            <span style={{ ...T.meta, color: C.mutedForeground }}>Leave</span>
                            <span style={{ ...T.minutes, fontSize: 20, color: C.live }}>Now</span>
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
function Timeline({ times = ["8:43am", "8:46am", "8:54am", "8:56am"], show = [0, 5] }: { /** Leave, board, get off, arrive. */ times?: string[]; show?: [number, number] }) {
    const rows: { time: string; marker: "start" | "walk" | "route" | "end"; rail: "walk" | "ride" | null; title: string; detail?: React.ReactNode }[] = [
        { time: times[0], marker: "start", rail: "walk", title: "Leave from Current location" },
        { time: times[0], marker: "walk", rail: "walk", title: "Walk to Kingsland Shops", detail: "3 min · 240 m" },
        {
            time: times[1],
            marker: "route",
            rail: "ride",
            title: "Kingsland Shops",
            detail: (
                <>
                    Ride 8 min · 8 stops <Rss size={12} color={C.success} strokeWidth={2.6} />
                </>
            ),
        },
        { time: times[2], marker: "walk", rail: "walk", title: "Walk to AUT City Campus", detail: "2 min · 150 m" },
        { time: times[3], marker: "end", rail: null, title: "Arrive AUT City Campus" },
    ]
    return (
        <div style={{ display: "flex", flexDirection: "column" }}>
            {rows.slice(...show).map((r) => (
                <div key={r.title} style={{ display: "flex", minHeight: r.detail ? 52 : 40 }}>
                    <span style={{ ...T.metaMedium, width: 54, paddingTop: 2, color: C.foreground }}>{r.time}</span>
                    <div style={{ position: "relative", width: 40, display: "flex", justifyContent: "center" }}>
                        {r.rail && r !== rows[show[1] - 1] && (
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

const { late, reroute, detour, getOff } = CUES.planner

/** Markers stay out from under the status bar. */
const STATUS = 58
/** Over the map: under the buttons, or over them when a 16:9 camera is in close. */
const BANNER_TOP = VERTICAL ? 120 : 62

/** The live tracker, playing the trip from trip.ts at `s` seconds into the scene. */
export function Tracker({ local }: { local: MotionValue<number> }) {
    const s = useSeconds(local)
    const trip = tripAt(s)
    const view = cameraAt(s)
    const top = drawerTop(s)
    return (
        <div style={{ position: "absolute", inset: 0, background: "#f2efe9" }}>
            <svg width={394} height={854} style={{ position: "absolute", inset: 0 }}>
                <BaseMap view={view} labels={false} base={J.base} weight={view.scale ** -0.4} />
                {/* The 22N's route, under the part you'll ride */}
                <path d={projectPath(INBOUND, view)} stroke={BUS} strokeOpacity={0.3} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <JourneyLines view={view} />
                <MapCredit x={14} y={top - 14} />
            </svg>
            {/* The map fades a little under the status bar, as iOS does behind it */}
            <div style={{ position: "absolute", inset: "0 0 auto", height: 76, background: "linear-gradient(rgba(242,239,233,0.85) 45%, rgba(242,239,233,0))", zIndex: 1 }} />

            {/* The stops on the way, filling in as the bus passes them */}
            {CALLS.slice(0, -1).map((c) => (
                <Pin clear={STATUS} key={c.name} view={view} at={[c.x, c.y]}>
                    <div style={{ width: 12, height: 12, borderRadius: 6, background: c.along < trip.passed ? BUS : "#fff", border: `3px solid ${BUS}` }} />
                </Pin>
            ))}
            <Pin clear={STATUS} view={view} at={[BOARD.x, BOARD.y]}>
                <StopMarker mode="bus" />
            </Pin>
            <Pin clear={STATUS} view={view} at={[ALIGHT.x, ALIGHT.y]}>
                <StopMarker mode="bus" />
            </Pin>
            <Pin clear={STATUS} view={view} at={AUT}>
                <div style={{ width: 30, height: 30, borderRadius: 15, background: trip.phase === "arrived" ? C.success : C.foreground, border: "3px solid #fff", boxShadow: "0 1px 3px rgba(0,0,0,0.25)", display: "grid", placeItems: "center" }}>
                    <Flag size={13} color="#fff" strokeWidth={2.6} />
                </div>
            </Pin>

            {/* You, on foot; aboard, the halo is the bus's */}
            <Pin clear={STATUS} view={view} at={trip.you}>
                <You hidden={trip.aboard} />
            </Pin>
            {trip.buses.map(
                (b) =>
                    b.opacity > 0 && (
                        <Pin key={b.id} view={view} at={b.at} z={3}>
                            <motion.div
                                style={{ opacity: b.opacity, borderRadius: 13 }}
                                initial={false}
                                animate={{ boxShadow: b.id === "next" && trip.aboard ? "0 0 0 9px rgba(10,132,255,0.28)" : "0 0 0 0px rgba(10,132,255,0)" }}
                                transition={{ duration: 0.3 }}
                            >
                                <VehicleTag name="22N" mode="bus" />
                            </motion.div>
                        </Pin>
                    ),
            )}

            {/* Top bar: minimise, follow, more */}
            <div style={{ position: "absolute", top: 62, left: 16, right: 16, display: "flex", justifyContent: "space-between", zIndex: 4 }}>
                <GlassButton icon={ChevronLeft} size={46} />
                <div style={{ display: "flex", gap: 12 }}>
                    <GlassButton icon={LocateFixed} size={46} active />
                    <GlassButton icon={Ellipsis} size={46} />
                </div>
            </div>

            <Banner on={s >= late[0] && s < late[1]} title="Your bus is 2 min late">
                22N now 8:48am · arrive <Rolling text={trip.arrive} />
            </Banner>
            <Banner on={s >= reroute + 0.2 && s < detour[0] - 0.25} title="New route found">
                Next 22N at 8:50am · arrive 9:00am
            </Banner>
            <Banner on={s >= getOff[0] && s < getOff[1]} title="Get off at the next stop">
                AUT City Campus
            </Banner>

            <Drawer trip={trip} top={top} />
        </div>
    )
}

/** The scene's clock, re-rendering on every frame. */
function useSeconds(local: MotionValue<number>) {
    const [s, setS] = useState(() => local.get())
    useMotionValueEvent(local, "change", setS)
    return s
}

function You({ hidden }: { hidden: boolean }) {
    return (
        <motion.div
            style={{ width: 20, height: 20, borderRadius: 10, background: "#0a84ff", border: "3px solid #fff", boxShadow: "0 0 0 8px rgba(10,132,255,0.2)" }}
            initial={false}
            animate={{ scale: hidden ? 0 : 1 }}
            transition={{ duration: 0.25, ease }}
        />
    )
}

/** A moment banner, as the app shows over the map when something changes. */
function Banner({ on, title, children }: { on: boolean; title: string; children: React.ReactNode }) {
    return (
        <AnimatePresence>
            {on && (
                <motion.div
                    style={{ position: "absolute", top: BANNER_TOP, left: 12, right: 12, padding: "12px 14px", borderRadius: 14, background: C.primary, zIndex: 5, boxShadow: "0 12px 30px rgba(13,26,18,0.25)" }}
                    initial={{ y: -36, opacity: 0, scale: 0.96 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: -30, opacity: 0, scale: 0.96, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
                    transition={{ duration: 0.35, ease }}
                >
                    <div style={{ ...T.cardTitle, color: C.primaryForeground }}>{title}</div>
                    <div style={{ ...T.body, color: C.primaryForeground, opacity: 0.9, display: "flex", whiteSpace: "pre" }}>{children}</div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

/** The missed bus, lifted out of the phone, with the way to fix it. */
export function MissedCard({ local }: { local: MotionValue<number> }) {
    const pressed = useAfter(local, reroute)
    return (
        <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <RouteBadge name="22N" size={13} />
                <span style={{ ...T.cardTitle, color: C.foreground }}>Missed the 22N?</span>
            </div>
            <span style={{ ...T.body, lineHeight: 1.35, textWrap: "balance", color: C.mutedForeground }}>Next one in 2 min, or take the E-W from Kingsland.</span>
            <motion.div
                style={{ height: 40, borderRadius: 12, background: C.primary, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                animate={pressed ? { scale: [1, 0.94, 1], opacity: [1, 0.75, 1] } : { scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
            >
                <RefreshCw size={15} color={C.primaryForeground} strokeWidth={2.4} />
                <span style={{ ...T.bodyMedium, color: C.primaryForeground }}>New route</span>
            </motion.div>
        </div>
    )
}

export function DetourCard() {
    return (
        <div style={{ padding: 14, display: "flex", gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: C.warning + "22", display: "grid", placeItems: "center", flex: "none" }}>
                <TriangleAlert size={18} color={C.warning} strokeWidth={2.4} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ ...T.cardTitle, lineHeight: 1.25, color: C.foreground }}>Detour on Symonds Street</span>
                <span style={{ ...T.meta, lineHeight: 1.35, color: C.mutedForeground }}>Your stop isn't affected.</span>
            </div>
        </div>
    )
}

type Trip = ReturnType<typeof tripAt>

function headline(t: Trip): { title: string; sub: string; value?: string; label?: string; tone?: string } {
    const mins = (n: number) => (n < 1 ? "Now" : `${n} min`)
    switch (t.phase) {
        case "walk":
            return { title: "Walk to Kingsland Shops", sub: `Board the 22N at ${t.busAt}`, value: mins(t.busIn) }
        case "missed":
            return { title: "You missed the 22N", sub: `Next one at ${t.busAt}`, value: mins(t.busIn), tone: C.warning }
        case "wait":
            return { title: "Walk to Kingsland Shops", sub: `Board the next 22N at ${t.busAt}`, value: mins(t.busIn) }
        case "ride":
            return t.stopsLeft === 1
                ? { title: "Get off next stop", sub: `AUT City Campus at ${t.offAt}`, value: "1", label: "stop left", tone: C.warning }
                : { title: "Ride to AUT City Campus", sub: `On ${t.street}`, value: String(t.stopsLeft), label: "stops left" }
        case "walkEnd":
            return { title: "Walk to AUT", sub: "2 min · 150 m", value: mins(t.arriveIn) }
        case "arrived":
            return { title: "You've arrived", sub: "AUT City Campus · 9:00am" }
    }
}

/** Swaps its content with a quick rise when `id` changes. */
function Swap({ id, height, children, style }: { id: string; height: number; children: React.ReactNode; style?: React.CSSProperties }) {
    return (
        <div style={{ position: "relative", height, overflow: "hidden", ...style }}>
            <AnimatePresence initial={false} mode="popLayout">
                <motion.div key={id} initial={{ y: height, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -height, opacity: 0 }} transition={{ duration: 0.28, ease }} style={{ whiteSpace: "nowrap", lineHeight: `${height}px` }}>
                    {children}
                </motion.div>
            </AnimatePresence>
        </div>
    )
}

/** Where the marker sits on the leg bar (362 wide, 3px gaps), from how far through each leg you are. */
function markerAt(legs: Trip["legs"]) {
    const mins = [MINS.walk, MINS.ride, MINS.walkEnd]
    const unit = (362 - 6) / mins.reduce((a, b) => a + b)
    const i = legs[2] > 0 ? 2 : legs[0] >= 1 ? 1 : 0
    const before = mins.slice(0, i).reduce((a, b) => a + b, 0) * unit + i * 3
    return before + legs[i] * mins[i] * unit
}

/** The tracker's drawer: where you are in the trip, live. */
function Drawer({ trip, top }: { trip: Trip; top: number }) {
    const h = headline(trip)
    const arrived = trip.phase === "arrived"
    const status = trip.phase === "missed" ? "Missed" : trip.late ? "2 min late" : trip.detour ? "Detour" : "On time"
    return (
        <div
            style={{
                position: "absolute",
                left: 0,
                right: 0,
                top,
                height: 854 - top,
                borderRadius: "24px 24px 0 0",
                background: C.card,
                boxShadow: "0 -8px 30px rgba(13,26,18,0.12)",
                padding: "8px 16px 0",
                display: "flex",
                flexDirection: "column",
                gap: 14,
                zIndex: 6,
            }}
        >
            <div style={{ alignSelf: "center", width: 36, height: 5, borderRadius: 3, background: C.border, flex: "none" }} />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <AnimatePresence initial={false} mode="popLayout">
                    <motion.div key={arrived ? "arrived" : trip.phase === "ride" ? "ride" : "walk"} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.25, ease }} style={{ flex: "none" }}>
                        {arrived ? (
                            <CircleCheck size={30} color="#fff" fill={C.success} />
                        ) : trip.phase === "ride" ? (
                            <RouteBadge name="22N" size={13} />
                        ) : (
                            <div style={{ width: 28, height: 28, borderRadius: 8, background: C.muted, display: "grid", placeItems: "center" }}>
                                <Footprints size={14} color={C.foreground} />
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <Swap id={h.title} height={22}>
                        <span style={{ ...T.cardTitle, color: h.tone ?? C.foreground }}>{h.title}</span>
                    </Swap>
                    <Swap id={h.sub} height={18}>
                        <span style={{ ...T.meta, color: C.mutedForeground }}>{h.sub}</span>
                    </Swap>
                </div>
                {h.value && (
                    <div style={{ minWidth: 80, display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                        <Swap id={h.value} height={h.label ? 26 : 40}>
                            <span style={{ ...T.minutes, fontSize: 24, color: h.tone ?? C.live }}>{h.value}</span>
                        </Swap>
                        {h.label && <span style={{ ...T.metaMedium, fontSize: 11, lineHeight: "14px", color: C.mutedForeground }}>{h.label}</span>}
                    </div>
                )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ position: "relative" }}>
                    <LegBar legs={LEGS} />
                    {/* Progress through the trip */}
                    <div style={{ position: "absolute", top: -3, left: Math.min(markerAt(trip.legs), 360) - 2, width: 4, height: 32, borderRadius: 2, background: arrived ? C.success : C.live, boxShadow: "0 0 0 2px #fff" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", ...T.metaMedium, color: C.mutedForeground }}>
                    <span style={{ display: "flex", whiteSpace: "pre" }}>
                        {arrived ? "Arrived " : "Arrive "}
                        <Rolling text={trip.arrive} />
                    </span>
                    <span>{trip.total} min trip</span>
                </div>
            </div>

            {!arrived && (
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ width: 7, height: 7, borderRadius: 4, background: C.success }} />
                        <span style={{ ...T.meta, color: C.mutedForeground }}>Live</span>
                    </span>
                    <span style={{ ...T.metaMedium, color: status === "On time" ? C.success : C.warning }}>{status}</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <ArrowDown size={13} color={C.mutedForeground} />
                        <span style={{ ...T.meta, color: C.mutedForeground }}>Saved offline</span>
                    </span>
                </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
                <div style={{ flex: 1, height: 48, borderRadius: 12, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    {arrived ? <Share2 size={16} color={C.foreground} /> : <RefreshCw size={16} color={C.foreground} />}
                    <span style={{ ...T.bodyMedium, color: C.foreground }}>{arrived ? "Share journey" : "Find a better route"}</span>
                </div>
                {!arrived && (
                    <div style={{ width: 48, height: 48, borderRadius: 12, border: `1px solid ${C.border}`, display: "grid", placeItems: "center" }}>
                        <Share2 size={16} color={C.foreground} />
                    </div>
                )}
            </div>

            <span style={{ ...T.metaMedium, color: C.mutedForeground }}>Your trip</span>
            <Timeline times={["8:43am", trip.busAt, trip.offAt, trip.arrive]} show={arrived ? [3, 5] : [1, 3]} />
        </div>
    )
}
