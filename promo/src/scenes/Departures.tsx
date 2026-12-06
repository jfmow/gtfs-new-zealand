import { AnimatePresence, motion, useTransform } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, FadeUp, LiveDot, Phone, RevealLines, StatusBar, TrainIcon, useAfter, spring } from "../ui"

type Row = { line: string; color: string; to: string; platform: number; mins: number }

const ROWS: Row[] = [
    { line: "Eastern", color: "var(--pink)", to: "Manukau", platform: 2, mins: 2 },
    { line: "Western", color: "var(--cyan)", to: "Swanson", platform: 4, mins: 6 },
    { line: "Southern", color: "var(--orange)", to: "Pukekohe", platform: 1, mins: 9 },
    { line: "Onehunga", color: "#b392ff", to: "Onehunga", platform: 3, mins: 14 },
    { line: "Eastern", color: "var(--pink)", to: "Manukau", platform: 2, mins: 17 },
]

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
                    lines={["Know the second", <span className="grad-text">it arrives.</span>]}
                />
                <FadeUp delay={D + 0.5} className="sub" style={{ marginTop: 36, width: 700 }}>
                    Real-time countdowns, platforms and delays for every train, straight from the network.
                </FadeUp>
            </div>

            <motion.div
                style={{ position: "absolute", left: 1230, top: 100, perspective: 1600 }}
                initial={{ y: 900, rotate: 8 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ ...spring, stiffness: 90, damping: 18, delay: D + 0.15 }}
            >
                <motion.div
                    initial={{ rotateY: -22 }}
                    animate={{ rotateY: -8 }}
                    transition={{ duration: 5, ease: "easeOut", delay: D }}
                >
                    <Phone>
                        <StatusBar />
                        <Board local={local} />
                    </Phone>
                </motion.div>
            </motion.div>
        </div>
    )
}

function Board({ local }: SceneProps) {
    return (
        <div style={{ padding: "74px 20px 0" }}>
            <div style={{ fontSize: 15, color: "var(--muted)", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                Train station
            </div>
            <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-0.03em", marginTop: 4 }}>Waitematā</div>
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                {["All", "Trains", "Platform 2"].map((c, i) => (
                    <span
                        key={c}
                        className="chip"
                        style={{
                            background: i === 1 ? "var(--fg)" : "var(--card-2)",
                            color: i === 1 ? "var(--bg)" : "var(--fg)",
                        }}
                    >
                        {c}
                    </span>
                ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
                {ROWS.map((r, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, x: 60 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.7, ease, delay: D + 0.7 + i * 0.09 }}
                    >
                        <DepartureRow row={r} index={i} local={local} />
                    </motion.div>
                ))}
            </div>
        </div>
    )
}

function DepartureRow({ row, index, local }: { row: Row; index: number; local: SceneProps["local"] }) {
    const delayed = useAfter(local, D + 2.7) && index === 1
    return (
        <div
            style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "16px 16px 16px 18px",
                borderRadius: 20,
                background: index === 0 ? "var(--card-2)" : "var(--card)",
                border: index === 0 ? "1.5px solid rgba(255,47,109,0.5)" : "1.5px solid transparent",
                overflow: "hidden",
            }}
        >
            <div
                style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    background: row.color,
                    display: "grid",
                    placeItems: "center",
                    flex: "none",
                }}
            >
                <TrainIcon size={24} color="#0b0b10" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.02em" }}>{row.to}</div>
                <div style={{ fontSize: 14, color: "var(--muted)", marginTop: 2, display: "flex", gap: 8, alignItems: "center" }}>
                    {row.line} · Plat {row.platform}
                    <AnimatePresence>
                        {delayed && (
                            <motion.span
                                style={{
                                    fontSize: 12,
                                    fontWeight: 700,
                                    padding: "2px 7px",
                                    borderRadius: 6,
                                    background: "rgba(255,154,46,0.18)",
                                    color: "var(--orange)",
                                }}
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ type: "spring", stiffness: 500, damping: 18 }}
                            >
                                +2 late
                            </motion.span>
                        )}
                    </AnimatePresence>
                </div>
            </div>
            <div style={{ textAlign: "right" }}>
                {index === 0 ? (
                    <Countdown local={local} />
                ) : (
                    <Flip value={delayed ? row.mins + 2 : row.mins} warn={delayed} />
                )}
                <div style={{ fontSize: 12, color: "var(--muted)", display: "flex", gap: 5, alignItems: "center", justifyContent: "flex-end" }}>
                    {index < 3 && <LiveDot size={7} />} {index === 0 ? "arriving" : "min"}
                </div>
            </div>
        </div>
    )
}

/** m:ss ticking down in real time from 1:52. */
function Countdown({ local }: SceneProps) {
    const text = useTransform(local, (s) => {
        const left = Math.max(0, Math.round(112 - Math.max(0, s - D)))
        return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`
    })
    return (
        <motion.div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.03em", color: "var(--pink-2)" }}>
            {text}
        </motion.div>
    )
}

function Flip({ value, warn }: { value: number; warn: boolean }) {
    return (
        <div style={{ height: 36, overflow: "hidden", position: "relative", minWidth: 40 }}>
            <AnimatePresence initial={false} mode="popLayout">
                <motion.div
                    key={value}
                    style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.03em", color: warn ? "var(--orange)" : "var(--fg)" }}
                    initial={{ y: 36 }}
                    animate={{ y: 0 }}
                    exit={{ y: -36 }}
                    transition={{ duration: 0.45, ease }}
                >
                    {value}
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
