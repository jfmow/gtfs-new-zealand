import { AnimatePresence, motion } from "motion/react"
import { Bus, MapPin } from "lucide-react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { Breakout, copySpot, ease, rise, FadeUp, LiveDot, Phone, PhoneSpot, RevealLines, RISE, spring, StatusBar, useStep } from "../ui"
import { AppIcon, C, ROUTES, font, textOn } from "../app-ui"

/** Stops to AUT City Campus as the 22N climbs Symonds Street, then "Next". */
const AWAY = [4, 3, 2, 1]
export const STOP_TIMES = [D + 0.6, D + 1.4, D + 2.2, D + 3.0]
/** The Lock Screen clock, a minute on at every step (before the first, then each of STOP_TIMES). */
const CLOCK = ["8:53", "8:54", "8:55", "8:56", "8:57"]
export const NOTIFY_AT = D + 3.1

export function LockScreen({ local }: SceneProps) {
    return (
        <div className="layer">
            <div style={copySpot({ left: 170, top: 320, width: 900 })}>
                <FadeUp delay={D} className="eyebrow">
                    <LiveDot /> Live Activities &amp; alerts
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.1}
                    lines={["Live on your", <span className="accent">Lock Screen.</span>]}
                />
                <FadeUp delay={D + 0.5} className="sub" style={{ marginTop: 36, width: 700 }}>
                    Stops to go at a glance, and a nudge when it's time to get off.
                </FadeUp>
            </div>

            <PhoneSpot at={{ left: 1230, top: 100 }}>
            <motion.div
                initial={{ y: RISE + 100, rotate: -6 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ ...rise, delay: D + 0.1 }}
            >
                <Phone screen="linear-gradient(170deg, #dff3ea 0%, #cfe9f6 40%, #e8ddff 80%, #ffd9e6 115%)">
                    <StatusBar time="" color={C.foreground} />
                    <LockContent local={local} />
                </Phone>
            </motion.div>
            {/* The stop count, big, beside the phone */}
            <Breakout local={local} show={D + 1.1} from={{ x: 25, y: 640 }} at={{ x: 260, y: 430 }} width={200}>
                <StopsAway local={local} />
            </Breakout>
            </PhoneSpot>
        </div>
    )
}

function LockContent({ local }: SceneProps) {
    const step = useStep(local, STOP_TIMES)
    const away = AWAY[Math.max(0, step)]
    const next = away === 1

    return (
        <div style={{ position: "absolute", inset: 0, color: C.foreground }}>
            <div style={{ textAlign: "center", marginTop: 78, fontFamily: "system-ui, -apple-system, sans-serif" }}>
                <div style={{ fontSize: 20, fontWeight: 600, opacity: 0.85 }}>Monday 7 December</div>
                <Clock time={CLOCK[step + 1]} />
            </div>

            {/* "Get off at the next stop" arrives as a notification */}
            <motion.div
                style={{
                    position: "absolute",
                    left: 12,
                    right: 12,
                    top: 300,
                    padding: "13px 14px",
                    borderRadius: 24,
                    background: "rgba(255,255,255,0.72)",
                    backdropFilter: "blur(24px)",
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                    boxShadow: "0 16px 40px rgba(13,26,18,0.14)",
                    fontFamily: "system-ui, -apple-system, sans-serif",
                }}
                initial={{ opacity: 0, y: -50, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...spring, delay: NOTIFY_AT }}
            >
                <AppIcon size={38} />
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 600 }}>
                        Get off at the next stop <span style={{ opacity: 0.55, fontWeight: 400, fontSize: 13 }}>now</span>
                    </div>
                    <div style={{ fontSize: 15, opacity: 0.85, marginTop: 1 }}>AUT City Campus</div>
                </div>
            </motion.div>

            {/* The trip Live Activity (TripLockScreen) */}
            <motion.div
                style={{
                    position: "absolute",
                    left: 12,
                    right: 12,
                    bottom: 96,
                    borderRadius: 24,
                    background: C.card,
                    padding: "14px 16px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    boxShadow: "0 16px 40px rgba(13,26,18,0.16)",
                }}
                initial={{ opacity: 0, y: 80 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease, delay: D + 0.5 }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <Tile />
                    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <div style={{ ...font.semibold, fontSize: 16, letterSpacing: "-0.01em", whiteSpace: "nowrap", color: next ? C.warning : C.foreground, lineHeight: 1.2 }}>
                            {next ? "Get off next stop" : "Get off at AUT City Campus"}
                        </div>
                        <div style={{ ...font.regular, fontSize: 14, color: C.mutedForeground }}>Arrives 8:58am</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", minWidth: 60 }}>
                        <div style={{ height: 34, overflow: "hidden" }}>
                            <motion.div
                                key={away}
                                style={{ ...font.bold, fontSize: 30, lineHeight: "34px", fontVariantNumeric: "tabular-nums", color: next ? C.warning : C.foreground }}
                                initial={{ y: 34 }}
                                animate={{ y: 0 }}
                                transition={{ duration: 0.4, ease }}
                            >
                                {next ? "Next" : away}
                            </motion.div>
                        </div>
                        <div style={{ ...font.medium, fontSize: 12, color: C.mutedForeground }}>{next ? "stop" : "stops away"}</div>
                    </div>
                </div>
                <Track fraction={1 - away / 8} />
                <div style={{ display: "flex", alignItems: "center", gap: 6, ...font.medium, fontSize: 13, color: C.mutedForeground }}>
                    <span style={{ width: 7, height: 7, borderRadius: 4, background: C.success }} />
                    Live <span>On time</span>
                </div>
            </motion.div>

            <div style={{ position: "absolute", bottom: 10, left: "50%", width: 140, height: 5, marginLeft: -70, borderRadius: 9, background: C.foreground }} />
        </div>
    )
}

function StopsAway({ local }: SceneProps) {
    const step = useStep(local, STOP_TIMES)
    const away = AWAY[Math.max(0, step)]
    const next = away === 1
    return (
        <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Tile size={28} />
                <span style={{ ...font.semibold, fontSize: 13, color: C.mutedForeground, lineHeight: 1.2, whiteSpace: "nowrap" }}>to AUT City Campus</span>
            </div>
            <div style={{ height: 48, overflow: "hidden" }}>
                <AnimatePresence initial={false} mode="popLayout">
                    <motion.div
                        key={away}
                        style={{ ...font.bold, fontSize: 38, lineHeight: "48px", letterSpacing: "-0.03em", whiteSpace: "nowrap", color: next ? C.warning : C.foreground }}
                        initial={{ y: 48, filter: "blur(6px)" }}
                        animate={{ y: 0, filter: "blur(0px)" }}
                        exit={{ y: -48, filter: "blur(6px)" }}
                        transition={{ duration: 0.45, ease }}
                    >
                        {next ? "Next stop" : `${away} stops`}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    )
}

/** The big Lock Screen time. Each digit that changes rolls up, as iOS does. */
function Clock({ time }: { time: string }) {
    return (
        <div style={{ fontSize: 104, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: "104px", height: 104, marginTop: 2, display: "flex", justifyContent: "center", fontVariantNumeric: "tabular-nums" }}>
            {[...time].map((ch, i) => (
                <span key={i} style={{ position: "relative", overflow: "hidden", display: "inline-block" }}>
                    <AnimatePresence initial={false} mode="popLayout">
                        <motion.span
                            key={ch}
                            style={{ display: "inline-block" }}
                            initial={{ y: "100%", opacity: 0 }}
                            animate={{ y: "0%", opacity: 1 }}
                            exit={{ y: "-100%", opacity: 0 }}
                            transition={{ duration: 0.35, ease }}
                        >
                            {ch}
                        </motion.span>
                    </AnimatePresence>
                </span>
            ))}
        </div>
    )
}

/** `TripTile`: the route's colour with its vehicle and name. */
function Tile({ size = 46 }: { size?: number }) {
    const bg = ROUTES["22N"]
    const fg = textOn(bg)
    return (
        <div
            style={{
                width: size,
                height: size,
                borderRadius: size * 0.3,
                background: bg,
                color: fg,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                flex: "none",
            }}
        >
            <Bus size={size * 0.28} strokeWidth={2.6} />
            <span style={{ ...font.bold, fontSize: size * 0.3, lineHeight: 1 }}>22N</span>
        </div>
    )
}

/** `TripTrack`: the bus sliding in toward your stop, eight stops out. */
function Track({ fraction }: { fraction: number }) {
    const color = ROUTES["22N"]
    return (
        <div style={{ position: "relative", height: 18 }}>
            <div style={{ position: "absolute", top: 6, left: 0, right: 0, height: 6, borderRadius: 3, background: C.border }} />
            <motion.div
                style={{ position: "absolute", top: 6, left: 0, height: 6, borderRadius: 3, background: color }}
                animate={{ width: `${fraction * 100}%` }}
                transition={{ duration: 0.7, ease }}
            />
            <div style={{ position: "absolute", right: -2, top: 0, width: 18, height: 18, borderRadius: 9, background: C.card, display: "grid", placeItems: "center" }}>
                <div style={{ width: 16, height: 16, borderRadius: 8, background: C.danger, display: "grid", placeItems: "center" }}>
                    <MapPin size={10} color={C.card} strokeWidth={3} />
                </div>
            </div>
            <motion.div
                style={{
                    position: "absolute",
                    top: 0,
                    marginLeft: -9,
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    background: color,
                    border: `2px solid ${C.card}`,
                    display: "grid",
                    placeItems: "center",
                }}
                animate={{ left: `${fraction * 100}%` }}
                transition={{ duration: 0.7, ease }}
            >
                <Bus size={9} color="#fff" strokeWidth={3} />
            </motion.div>
        </div>
    )
}
