import { AnimatePresence, motion, useTransform } from "motion/react"
import { AlarmClock, ArrowRight, ArrowUpDown, Bookmark, ChevronDown, Clock, Search, Settings, SlidersHorizontal } from "lucide-react"
import type { SceneProps } from "../App"
import { CUES, D } from "../timeline"
import { H, V_PHONE_SCALE, VERTICAL, W } from "../format"
import { Breakout, copySpot, ease, rise, FadeUp, LiveDot, Phone, PhoneSpot, RevealLines, RISE, StatusBar, useAfter, useClock } from "../ui"
import { Badge, C, GlassButton, LegBar, T, TabBar, type Leg } from "../app-ui"
import { DetourCard, JourneyDetail, LEGS, MissedCard, Tracker } from "./journey-screens"
import { lerp, PLANNER_CLOCK, zoomAt } from "./trip"

type Plan = { total: string; leaveIn: string; leave: string; arrive: string; transfers: number; legs: Leg[] }

// Real ways from Kingsland to AUT's city campus: the 22N along New North Road,
// the train from Kingsland into Te Waihorotiu, or the train then the Outer Link.
const PLANS: Plan[] = [
    { total: "13 min", leaveIn: "Leave now", leave: "8:43am", arrive: "8:56am", transfers: 0, legs: LEGS },
    { total: "19 min", leaveIn: "Leave in 3 min", leave: "8:46am", arrive: "9:05am", transfers: 0, legs: [{ walk: 5 }, { route: "E-W", mins: 7 }, { walk: 7 }] },
    { total: "25 min", leaveIn: "Leave in 3 min", leave: "8:46am", arrive: "9:11am", transfers: 1, legs: [{ walk: 5 }, { route: "E-W", mins: 3 }, { route: "OUT", mins: 12 }, { walk: 3 }] },
]

export const DEST = "AUT City Campus"
const { type: TYPE_AT, typeStep: TYPE_STEP, results: RESULTS_AT, tap: TAP_AT, detail: DETAIL_AT, start: START_AT, track: TRACK_AT, zoomOut, missed, reroute, detour } = CUES.planner
/** iOS's push: the new screen slides in from the right. */
const push = { initial: { x: 394 }, animate: { x: 0 }, transition: { duration: 0.38, ease: [0.32, 0.72, 0, 1] } } as const

/**
 * The camera going into the phone: it ends `scale` times the phone's own
 * pixels, centred on `look` (phone pixels). 9:16 fills the width; 16:9 fills the
 * height with the top half of the screen, where the clock, map and next step are.
 */
const SPOT = { left: 1230, top: 100 }
const REST = VERTICAL ? { x: 540 - 210 * V_PHONE_SCALE, y: 700, scale: V_PHONE_SCALE } : { x: SPOT.left, y: SPOT.top, scale: 1 }
const CLOSE = VERTICAL ? { scale: 2.56, look: [210, 359] } : { scale: 2.46, look: [210, 236] }
function cameraTransform(s: number) {
    const e = zoomAt(s)
    const k = (CLOSE.scale / REST.scale) ** e
    const from = [REST.x + CLOSE.look[0] * REST.scale, REST.y + CLOSE.look[1] * REST.scale]
    return `translate(${lerp(from[0], W / 2, e) - k * from[0]}px, ${lerp(from[1], H / 2, e) - k * from[1]}px) scale(${k})`
}

export function Planner({ local }: SceneProps) {
    const going = useAfter(local, START_AT)
    const back = useAfter(local, zoomOut[0] + 0.35)
    const transform = useTransform(local, cameraTransform)
    const clock = useClock(local, PLANNER_CLOCK)
    const cards = VERTICAL ? { missed: { x: 40, y: 132 }, detour: { x: 40, y: 132 }, width: [340, 340] } : { missed: { x: -158, y: 160 }, detour: { x: 304, y: 136 }, width: [250, 286] }
    return (
        <div className="layer">
            <AnimatePresence>
                {!going && (
                    <motion.div key="plan" style={copySpot({ left: 170, top: 330, width: 820 })} exit={{ opacity: 0, filter: "blur(14px)", x: VERTICAL ? 0 : -60, y: VERTICAL ? -60 : 0 }} transition={{ duration: 0.35, ease: [0.4, 0, 1, 1] }}>
                        <FadeUp delay={D} className="eyebrow">
                            Journey planner
                        </FadeUp>
                        <RevealLines className="headline" style={{ marginTop: 28 }} delay={D + 0.1} lines={["Plan it in", <span className="accent">one tap.</span>]} />
                        <FadeUp delay={D + 0.5} className="sub" style={{ marginTop: 36, width: 680 }}>
                            Trains, buses, ferries and walks, ranked by what actually gets you there first.
                        </FadeUp>
                    </motion.div>
                )}
                {back && (
                    <motion.div key="followed" style={copySpot({ left: 170, top: 330, width: 820 })}>
                        <FadeUp className="eyebrow">
                            <LiveDot /> Live tracking
                        </FadeUp>
                        <RevealLines className="headline" style={{ marginTop: 28 }} delay={0.05} stagger={0.05} lines={["With you", <span className="accent">all the way.</span>]} />
                        <FadeUp delay={0.2} className="sub" style={{ marginTop: 36, width: 720 }}>
                            Late bus, missed bus, detour: you'll know, and know what to do next.
                        </FadeUp>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.div className="layer" style={{ transform, transformOrigin: "0 0" }}>
                <PhoneSpot at={SPOT} flat={going}>
                    <motion.div initial={{ y: RISE, rotate: -6 }} animate={{ y: 0, rotate: 0 }} transition={{ ...rise, delay: D + 0.1 }}>
                        <Phone>
                            <StatusBar time={clock} />
                            <PlannerScreen local={local} />
                        </Phone>
                    </motion.div>
                    {/* The trip's summary lifts out while the Journey screen is up, then tucks back before the tap */}
                    <Breakout local={local} show={DETAIL_AT + 0.3} hide={START_AT - 0.25} from={{ x: 29, y: 290 }} at={{ x: -140, y: 330 }} width={290}>
                        <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
                                <span style={{ ...T.number, fontSize: 24, color: C.foreground }}>13 min</span>
                                <span style={{ ...T.metaMedium, color: C.live }}>Leave now</span>
                            </div>
                            <LegBar legs={LEGS} />
                            <span style={{ ...T.meta, color: C.mutedForeground }}>8:43am → 8:56am · Kingsland to AUT</span>
                        </div>
                    </Breakout>
                    {/* Two of the trip's alerts lift out too; the camera is in close, so these are at the phone's own scale */}
                    <Breakout local={local} show={missed} hide={reroute + 0.2} from={{ x: 80, y: 90 }} at={cards.missed} width={cards.width[0]} zoom={1} float={3}>
                        <MissedCard local={local} />
                    </Breakout>
                    <Breakout local={local} show={detour[0]} hide={detour[1]} from={{ x: 80, y: 90 }} at={cards.detour} width={cards.width[1]} zoom={1} float={3}>
                        <DetourCard />
                    </Breakout>
                </PhoneSpot>
            </motion.div>
        </div>
    )
}

function PlannerScreen({ local }: SceneProps) {
    const typed = useTransform(local, (s) => DEST.slice(0, Math.max(0, Math.floor((s - TYPE_AT) / TYPE_STEP))))
    const empty = !useAfter(local, TYPE_AT + 0.07)
    const pressed = useAfter(local, TAP_AT)
    const detail = useAfter(local, DETAIL_AT)
    const track = useAfter(local, TRACK_AT)

    return (
        <div style={{ paddingTop: 59 }}>
            {/* Where to? */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 16px 0" }}>
                <div
                    style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        height: 44,
                        padding: "0 14px",
                        borderRadius: 16,
                        border: `1px solid ${C.border}`,
                        background: C.card,
                    }}
                >
                    <Search size={15} color={C.mutedForeground} strokeWidth={2.4} />
                    <span style={{ ...T.body, color: empty ? C.mutedForeground : C.foreground }}>
                        {empty ? "Where to?" : <motion.span>{typed}</motion.span>}
                    </span>
                    {!empty && (
                        <motion.span
                            style={{ width: 2, height: 20, marginLeft: -6, background: C.live, borderRadius: 1 }}
                            animate={{ opacity: [1, 0, 1] }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        />
                    )}
                </div>
                <GlassButton icon={Settings} size={40} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "0 20px", marginTop: 10 }}>
                <span style={{ width: 7, height: 7, borderRadius: 4, background: C.mutedForeground }} />
                <span style={{ ...T.meta, color: C.mutedForeground }}>From Current location</span>
                <span style={{ ...T.meta, color: C.foreground, textDecoration: "underline" }}>Change</span>
                <ArrowUpDown size={13} color={C.mutedForeground} />
            </div>
            <div style={{ display: "flex", gap: 8, padding: "0 16px", marginTop: 10 }}>
                <Pill icon={<Clock size={12} color={C.foreground} strokeWidth={2.4} />} label="Leave now" trailing />
                <Pill icon={<SlidersHorizontal size={12} color={C.foreground} strokeWidth={2.4} />} label="Options" />
            </div>

            <motion.div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 16px 8px" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: RESULTS_AT }}
            >
                <span style={{ ...T.meta, color: C.mutedForeground }}>3 routes found · planned 8:43am</span>
                <span style={{ ...T.metaMedium, color: C.foreground, display: "flex", alignItems: "center", gap: 4 }}>
                    <Bookmark size={15} color={C.foreground} /> Save trip
                </span>
            </motion.div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "0 16px" }}>
                {PLANS.map((p, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease, delay: RESULTS_AT + 0.1 + i * 0.1 }}
                    >
                        <PlanCard plan={p} index={i} pressed={pressed && i === 0} />
                    </motion.div>
                ))}
            </div>

            <TabBar selected="Planner" />

            <AnimatePresence>
                {detail && (
                    <motion.div style={{ position: "absolute", inset: 0, zIndex: 7, boxShadow: "-10px 0 30px rgba(13,26,18,0.12)" }} {...push}>
                        <JourneyDetail pressAt={START_AT - DETAIL_AT} />
                    </motion.div>
                )}
                {track && (
                    <motion.div style={{ position: "absolute", inset: 0, zIndex: 8, boxShadow: "-10px 0 30px rgba(13,26,18,0.12)" }} {...push}>
                        <Tracker local={local} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

function Pill({ icon, label, trailing }: { icon: React.ReactNode; label: string; trailing?: boolean }) {
    return (
        <span
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                height: 32,
                padding: "0 12px",
                borderRadius: 16,
                border: `1px solid ${C.border}`,
                background: C.card,
                ...T.metaMedium,
                color: C.foreground,
            }}
        >
            {icon}
            {label}
            {trailing && <ChevronDown size={11} color={C.foreground} strokeWidth={2.6} />}
        </span>
    )
}

/** `PlanCard`: duration + "Leave in", leave → arrive, transfers badge, reminder, then the leg bar. */
function PlanCard({ plan, index, pressed }: { plan: Plan; index: number; pressed: boolean }) {
    const legsAt = RESULTS_AT + 0.35 + index * 0.12
    return (
        <motion.div
            style={{ borderRadius: 12, border: `0.5px solid ${C.border}`, background: C.card, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}
            animate={pressed ? { opacity: [1, 0.75, 1], scale: [1, 0.98, 1] } : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease }}
        >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                        <span style={{ ...T.number, fontSize: 19, color: C.foreground }}>{plan.total}</span>
                        <span style={{ ...T.metaMedium, color: C.live }}>{plan.leaveIn}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, ...T.meta, color: C.mutedForeground }}>
                        Leave {plan.leave} <ArrowRight size={10} color={C.mutedForeground} strokeWidth={2.6} /> arrive {plan.arrive}
                    </div>
                </div>
                <Badge text={plan.transfers === 0 ? "Direct" : `${plan.transfers} transfer`} variant={plan.transfers === 0 ? "default" : "secondary"} />
                <div style={{ width: 30, height: 26, display: "grid", placeItems: "center" }}>
                    <AlarmClock size={16} color={C.mutedForeground} />
                </div>
            </div>
            <motion.div style={{ originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, ease, delay: legsAt }}>
                <LegBar legs={plan.legs} />
            </motion.div>
        </motion.div>
    )
}
