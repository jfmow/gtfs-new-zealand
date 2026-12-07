import { AnimatePresence, motion, useTransform } from "motion/react"
import { AlarmClock, ArrowRight, ArrowUpDown, Bookmark, ChevronDown, Clock, Search, Settings, SlidersHorizontal } from "lucide-react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { Breakout, copySpot, ease, rise, FadeUp, Phone, PhoneSpot, RevealLines, RISE, StatusBar, useAfter } from "../ui"
import { Badge, C, GlassButton, LegBar, RouteBadge, T, TabBar, type Leg } from "../app-ui"
import { JourneyDetail, LEGS, Tracker } from "./journey-screens"

type Plan = { total: string; leaveIn: string; leave: string; arrive: string; transfers: number; legs: Leg[] }

// Real ways from Kingsland to AUT's city campus: the 22N along New North Road,
// the train from Kingsland into Te Waihorotiu, or the train then the Outer Link.
const PLANS: Plan[] = [
    { total: "16 min", leaveIn: "Leave in 2 min", leave: "8:44am", arrive: "9:00am", transfers: 0, legs: [{ walk: 3 }, { route: "22N", mins: 11 }, { walk: 2 }] },
    { total: "19 min", leaveIn: "Leave in 4 min", leave: "8:46am", arrive: "9:05am", transfers: 0, legs: [{ walk: 5 }, { route: "E-W", mins: 7 }, { walk: 7 }] },
    { total: "25 min", leaveIn: "Leave in 4 min", leave: "8:46am", arrive: "9:11am", transfers: 1, legs: [{ walk: 5 }, { route: "E-W", mins: 3 }, { route: "OUT", mins: 12 }, { walk: 3 }] },
]

export const DEST = "AUT City Campus"
const TYPE_AT = D + 0.9
/** Seconds per typed letter: the whole name is in before the results land. */
export const TYPE_STEP = 0.05
export const RESULTS_AT = D + 1.75
/** Tap the first plan: its Journey screen slides in. */
export const TAP_AT = D + 3.0
export const DETAIL_AT = TAP_AT + 0.15
/** Tap "Start this journey": the live tracker opens. */
export const START_AT = D + 4.9
export const TRACK_AT = START_AT + 0.15
/** iOS's push: the new screen slides in from the right. */
const push = { initial: { x: 394 }, animate: { x: 0 }, transition: { duration: 0.38, ease: [0.32, 0.72, 0, 1] } } as const

export function Planner({ local }: SceneProps) {
    const tracking = useAfter(local, TRACK_AT)
    return (
        <div className="layer">
            <div style={copySpot({ left: 170, top: 330, width: 820 })}>
                <FadeUp delay={D} className="eyebrow">
                    Journey planner
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.1}
                    lines={["Plan it in", <span className="accent">one tap.</span>]}
                />
                <FadeUp delay={D + 0.5} style={{ marginTop: 36, display: "grid" }}>
                    {/* The line under the headline changes once the journey starts */}
                    <motion.div className="sub" style={{ gridArea: "1 / 1", width: 680 }} animate={{ opacity: tracking ? 0 : 1 }} transition={{ duration: 0.4 }}>
                        Trains, buses, ferries and walks, ranked by what actually gets you there first.
                    </motion.div>
                    <motion.div className="sub" style={{ gridArea: "1 / 1", width: 680 }} initial={{ opacity: 0 }} animate={{ opacity: tracking ? 1 : 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
                        Then start it, and follow every step live, from the walk to the stop.
                    </motion.div>
                </FadeUp>
            </div>

            <PhoneSpot at={{ left: 1230, top: 100 }}>
            <motion.div
                initial={{ y: RISE, rotate: -6 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ ...rise, delay: D + 0.1 }}
            >
                <Phone>
                    <StatusBar />
                    <PlannerScreen local={local} />
                </Phone>
            </motion.div>
            {/* The trip's summary lifts out while the Journey screen is up, then tucks back before the tap */}
            <Breakout local={local} show={DETAIL_AT + 0.45} hide={START_AT - 0.3} from={{ x: 29, y: 290 }} at={{ x: -140, y: 330 }} width={290}>
                <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
                        <span style={{ ...T.number, fontSize: 24, color: C.foreground }}>16 min</span>
                        <span style={{ ...T.metaMedium, color: C.live }}>Leave in 2 min</span>
                    </div>
                    <LegBar legs={LEGS} />
                    <span style={{ ...T.meta, color: C.mutedForeground }}>8:44am → 9:00am · Kingsland to AUT</span>
                </div>
            </Breakout>
            {/* Then, tracking: the next step, counting down */}
            <Breakout local={local} show={TRACK_AT + 0.7} from={{ x: 29, y: 560 }} at={{ x: -150, y: 380 }} width={300}>
                <NextStep local={local} />
            </Breakout>
            </PhoneSpot>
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
                <span style={{ ...T.meta, color: C.mutedForeground }}>3 routes found · planned 8:42am</span>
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
                        <Tracker local={local} at={TRACK_AT} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

/** The tracker's next step, larger: board the 22N, and how long until it's here. */
function NextStep({ local }: SceneProps) {
    const later = useAfter(local, TRACK_AT + 1.9)
    const mins = later ? "2 min" : "3 min"
    return (
        <div style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
            <RouteBadge name="22N" size={13} />
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...T.cardTitle, color: C.foreground, whiteSpace: "nowrap" }}>Board the 22N</div>
                <div style={{ ...T.meta, color: C.mutedForeground, whiteSpace: "nowrap" }}>at Kingsland Shops</div>
            </div>
            <div style={{ height: 32, overflow: "hidden" }}>
                <AnimatePresence initial={false} mode="popLayout">
                    <motion.div
                        key={mins}
                        style={{ ...T.minutes, fontSize: 24, lineHeight: "32px", color: C.live, whiteSpace: "nowrap" }}
                        initial={{ y: 32 }}
                        animate={{ y: 0 }}
                        exit={{ y: -32 }}
                        transition={{ duration: 0.4, ease }}
                    >
                        {mins}
                    </motion.div>
                </AnimatePresence>
            </div>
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
