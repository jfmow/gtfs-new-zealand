import { motion, useTransform } from "motion/react"
import { AlarmClock, ArrowRight, ArrowUpDown, Bookmark, ChevronDown, Clock, Search, Settings, SlidersHorizontal } from "lucide-react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { copySpot, ease, FadeUp, Phone, PhoneSpot, RevealLines, RISE, spring, StatusBar, useAfter } from "../ui"
import { Badge, C, GlassButton, LegBar, T, TabBar, type Leg } from "../app-ui"

type Plan = { total: string; leaveIn: string; leave: string; arrive: string; transfers: number; legs: Leg[] }

// Real ways from the city centre to Devonport: the ferry, the City Link to the
// wharf then the ferry, or over the bridge on the Northern Express and the 814.
const PLANS: Plan[] = [
    { total: "24 min", leaveIn: "Leave in 2 min", leave: "8:44am", arrive: "9:08am", transfers: 0, legs: [{ walk: 7 }, { route: "DEV", mins: 12 }, { walk: 5 }] },
    { total: "27 min", leaveIn: "Leave in 5 min", leave: "8:47am", arrive: "9:14am", transfers: 1, legs: [{ walk: 2 }, { route: "CTY", mins: 6 }, { route: "DEV", mins: 12 }, { walk: 5 }] },
    { total: "37 min", leaveIn: "Leave in 9 min", leave: "8:51am", arrive: "9:28am", transfers: 1, legs: [{ walk: 4 }, { route: "NX1", mins: 8 }, { route: "814", mins: 22 }, { walk: 3 }] },
]

const DEST = "Devonport"
const TYPE_AT = D + 0.9
export const RESULTS_AT = D + 1.75
export const TAP_AT = D + 3.9

export function Planner({ local }: SceneProps) {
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
                    lines={["Plan it in", <span className="grad-text">one tap.</span>]}
                />
                <FadeUp delay={D + 0.5} className="sub" style={{ marginTop: 36, width: 680 }}>
                    Trains, buses, ferries and walks, ranked by what actually gets you there first.
                </FadeUp>
            </div>

            <PhoneSpot at={{ left: 1230, top: 100 }}>
            <motion.div
                initial={{ y: RISE, rotate: -6 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ ...spring, stiffness: 90, damping: 18, delay: D + 0.1 }}
            >
                <Phone>
                    <StatusBar />
                    <PlannerScreen local={local} />
                </Phone>
            </motion.div>
            </PhoneSpot>
        </div>
    )
}

function PlannerScreen({ local }: SceneProps) {
    const typed = useTransform(local, (s) => DEST.slice(0, Math.max(0, Math.floor((s - TYPE_AT) / 0.07))))
    const empty = !useAfter(local, TYPE_AT + 0.07)
    const pressed = useAfter(local, TAP_AT)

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
                        transition={{ duration: 0.6, ease, delay: RESULTS_AT + 0.1 + i * 0.12 }}
                    >
                        <PlanCard plan={p} index={i} pressed={pressed && i === 0} />
                    </motion.div>
                ))}
            </div>

            <TabBar selected="Planner" />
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
