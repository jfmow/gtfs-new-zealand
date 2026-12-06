import { AnimatePresence, motion } from "motion/react"
import { Bell, ChevronLeft, CircleEllipsis, Rss, Star } from "lucide-react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, FadeUp, LiveDot, Phone, RevealLines, spring, StatusBar, useStep } from "../ui"
import { C, Capsule, CapsuleIcon, Chip, GlassButton, RouteBadge, T, type RouteName } from "../app-ui"

type Row = { route: RouteName; to: string; platform: number; time: string; mins: number; away?: number; cars?: number; live?: "live" | "limited" }

// It's 8:42am at Waitematā.
const ROWS: Row[] = [
    { route: "EAST", to: "Manukau", platform: 2, time: "8:44am", mins: 2, away: 2, cars: 6, live: "live" },
    { route: "WEST", to: "Swanson", platform: 4, time: "8:47am", mins: 5, away: 5, cars: 6, live: "live" },
    { route: "STH", to: "Pukekohe", platform: 1, time: "8:51am", mins: 9, live: "limited" },
    { route: "ONE", to: "Onehunga", platform: 3, time: "8:55am", mins: 13 },
    { route: "EAST", to: "Manukau", platform: 2, time: "9:04am", mins: 22 },
    { route: "WEST", to: "Swanson", platform: 4, time: "9:07am", mins: 25 },
    { route: "STH", to: "Pukekohe", platform: 1, time: "9:12am", mins: 30 },
    { route: "ONE", to: "Onehunga", platform: 3, time: "9:17am", mins: 35 },
]

/** When the board changes: the first train counts down to "Now", the second changes platform. */
const BEATS = [D + 2.0, D + 3.0, D + 3.8]

export function Departures({ local }: SceneProps) {
    return (
        <div className="layer">
            <div style={{ position: "absolute", left: 170, top: 300, width: 900 }}>
                <FadeUp delay={D} className="eyebrow">
                    <LiveDot /> Live departures
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.1}
                    lines={["Know when it's", <span className="grad-text">really coming.</span>]}
                />
                <FadeUp delay={D + 0.5} className="sub" style={{ marginTop: 36, width: 700 }}>
                    Live countdowns, stops away, platforms and changes for every train, straight from the network.
                </FadeUp>
            </div>

            <motion.div
                style={{ position: "absolute", left: 1230, top: 100, perspective: 1600 }}
                initial={{ y: 900, rotate: 8 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ ...spring, stiffness: 90, damping: 18, delay: D + 0.15 }}
            >
                <motion.div initial={{ rotateY: -22 }} animate={{ rotateY: -8 }} transition={{ duration: 5.5, ease: "easeOut", delay: D }}>
                    <Phone>
                        <StatusBar />
                        <Board local={local} />
                    </Phone>
                </motion.div>
            </motion.div>
        </div>
    )
}

/** `StopBoardView`: glass header, platform chips, then one card of `DepartureRow`s. */
function Board({ local }: SceneProps) {
    const step = useStep(local, BEATS)
    return (
        <div style={{ paddingTop: 59 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 16px" }}>
                <GlassButton icon={ChevronLeft} />
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ ...T.pageTitle, fontSize: 17, color: C.foreground }}>Waitematā</div>
                    <div style={{ ...T.meta, color: C.mutedForeground }}>Train station</div>
                </div>
                <Capsule>
                    <CapsuleIcon icon={Bell} />
                    <CapsuleIcon icon={Star} color="#eab308" fill="#eab308" />
                    <CapsuleIcon icon={CircleEllipsis} />
                </Capsule>
            </div>
            {/* Only the chips that fit: the rest wrap onto a hidden line instead of being cut at the edge. */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 16px", height: 32, overflow: "hidden" }}>
                <Chip label="All platforms" selected />
                {[1, 2, 3, 4].map((p) => (
                    <Chip key={p} label={`Platform ${p}`} />
                ))}
            </div>
            <motion.div
                style={{
                    margin: "8px 16px 0",
                    borderRadius: 12,
                    border: `1px solid ${C.border}`,
                    background: C.card,
                    overflow: "hidden",
                }}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease, delay: D + 0.6 }}
            >
                {ROWS.map((r, i) => (
                    <motion.div
                        key={i}
                        style={{ borderTop: i ? `0.5px solid ${C.border}` : undefined }}
                        initial={{ opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.6, ease, delay: D + 0.7 + i * 0.07 }}
                    >
                        <DepartureRow row={r} index={i} step={step} />
                    </motion.div>
                ))}
            </motion.div>
        </div>
    )
}

/** `DepartureRow`: badge, headsign, the details that fit, live icon and countdown. */
function DepartureRow({ row, index, step }: { row: Row; index: number; step: number }) {
    const first = index === 0
    const mins = first ? (step >= 2 ? 0 : step >= 0 ? row.mins - 1 : row.mins) : row.mins
    const atStop = first && step >= 2
    const platformChanged = index === 1 && step >= 1

    const details: { text: string; color?: string }[] = []
    if (platformChanged) details.push({ text: "Now platform 3", color: C.danger })
    else details.push({ text: `Platform ${row.platform}` })
    if (atStop) details.push({ text: "At the stop", color: C.live })
    else if (row.away) details.push({ text: `${first && step >= 0 ? row.away - 1 : row.away} ${row.away === 1 ? "stop" : "stops"} away` })
    details.push({ text: row.time })
    if (row.cars) details.push({ text: `${row.cars} cars` })

    const live = !!row.live
    const label = mins < 1 ? "Now" : `${mins} min`
    return (
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }}>
            <div style={{ minWidth: 44 }}>
                <RouteBadge name={row.route} />
            </div>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                <div style={{ ...T.bodyMedium, color: C.foreground, whiteSpace: "nowrap" }}>{row.to}</div>
                {/* Like the app's FitRow: items that don't fit drop whole (they wrap onto a hidden second line). */}
                <div style={{ display: "flex", flexWrap: "wrap", columnGap: 10, height: 17, lineHeight: "17px", overflow: "hidden", whiteSpace: "nowrap" }}>
                    {details.map((d, i) => (
                        <motion.span
                            key={d.text}
                            style={{ ...(d.color ? T.metaMedium : T.meta), color: d.color ?? C.mutedForeground, flex: "none" }}
                            initial={i < 2 && d.color ? { opacity: 0, y: 6 } : false}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, ease }}
                        >
                            {d.text}
                        </motion.span>
                    ))}
                </div>
            </div>
            {row.live === "live" && <Rss size={11} color={C.live} strokeWidth={2.6} />}
            <div style={{ height: 22, overflow: "hidden", position: "relative" }}>
                <AnimatePresence initial={false} mode="popLayout">
                    <motion.div
                        key={label}
                        style={{ ...T.minutes, color: live ? C.live : C.foreground, whiteSpace: "nowrap", lineHeight: "22px" }}
                        initial={{ y: 22 }}
                        animate={{ y: 0 }}
                        exit={{ y: -22 }}
                        transition={{ duration: 0.4, ease }}
                    >
                        {label}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    )
}

