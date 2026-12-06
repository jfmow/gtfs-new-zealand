import { motion, useTransform } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, FadeUp, RevealLines, spring, TrainIcon, useAfter, WalkIcon } from "../ui"

type Leg = { kind: "walk" | "train" | "bus"; mins: number; label?: string; color?: string }
type Option = { depart: string; arrive: string; total: number; legs: Leg[]; note: string }

const OPTIONS: Option[] = [
    {
        depart: "8:44",
        arrive: "9:09",
        total: 25,
        note: "Leave in 2 min",
        legs: [
            { kind: "walk", mins: 4 },
            { kind: "train", mins: 15, label: "Western", color: "var(--cyan)" },
            { kind: "walk", mins: 6 },
        ],
    },
    {
        depart: "8:49",
        arrive: "9:17",
        total: 28,
        note: "1 change",
        legs: [
            { kind: "walk", mins: 3 },
            { kind: "train", mins: 9, label: "Eastern", color: "var(--pink)" },
            { kind: "bus", mins: 12, label: "25B", color: "var(--orange)" },
            { kind: "walk", mins: 4 },
        ],
    },
    {
        depart: "8:56",
        arrive: "9:24",
        total: 28,
        note: "Fewest steps",
        legs: [
            { kind: "walk", mins: 2 },
            { kind: "bus", mins: 22, label: "NX1", color: "#b392ff" },
            { kind: "walk", mins: 4 },
        ],
    },
]

const DEST = "Eden Park"
const TYPE_AT = D + 0.9

export function Planner({ local }: SceneProps) {
    const typed = useTransform(local, (s) => DEST.slice(0, Math.max(0, Math.floor((s - TYPE_AT) / 0.07))))
    const pressed = useAfter(local, D + 3.9)

    return (
        <div className="layer">
            <div style={{ position: "absolute", left: 170, top: 330, width: 640 }}>
                <FadeUp delay={D} className="eyebrow">
                    Journey planner
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.1}
                    lines={["Plan it in", <span className="grad-text">one tap.</span>]}
                />
                <FadeUp delay={D + 0.5} className="sub" style={{ marginTop: 36 }}>
                    Trains, buses and walks, ranked by what actually gets you there first.
                </FadeUp>
            </div>

            <motion.div
                style={{
                    position: "absolute",
                    left: 900,
                    top: 150,
                    width: 860,
                    padding: 32,
                    borderRadius: 40,
                    background: "rgba(17,30,23,0.9)",
                    border: "1.5px solid var(--line)",
                    boxShadow: "0 60px 120px -30px rgba(0,0,0,0.7)",
                }}
                initial={{ opacity: 0, y: 80, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.9, ease, delay: D + 0.15 }}
            >
                <Field label="From" value="Current location" dot="var(--cyan)" />
                <div style={{ height: 12 }} />
                <Field
                    label="To"
                    value={
                        <span>
                            <motion.span>{typed}</motion.span>
                            <motion.span
                                style={{ display: "inline-block", width: 3, height: 30, marginLeft: 3, background: "var(--pink)", verticalAlign: -5 }}
                                animate={{ opacity: [1, 0, 1] }}
                                transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                            />
                        </span>
                    }
                    dot="var(--pink)"
                />

                <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 26 }}>
                    {OPTIONS.map((o, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 40 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, ease, delay: D + 1.75 + i * 0.12 }}
                        >
                            <OptionCard option={o} best={i === 0} index={i} pressed={pressed && i === 0} />
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        </div>
    )
}

function Field({ label, value, dot }: { label: string; value: React.ReactNode; dot: string }) {
    return (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                height: 76,
                padding: "0 26px",
                borderRadius: 22,
                background: "var(--card-2)",
                fontSize: 28,
            }}
        >
            <span style={{ width: 14, height: 14, borderRadius: 99, background: dot, flex: "none" }} />
            <span style={{ color: "var(--muted)", width: 70, fontSize: 22 }}>{label}</span>
            <span style={{ fontWeight: 600 }}>{value}</span>
        </div>
    )
}

function OptionCard({ option, best, index, pressed }: { option: Option; best: boolean; index: number; pressed: boolean }) {
    const legDelay = D + 2.0 + index * 0.12
    return (
        <motion.div
            style={{
                padding: "22px 26px",
                borderRadius: 26,
                background: best ? "linear-gradient(135deg, rgba(255,47,109,0.16), rgba(255,154,46,0.08))" : "var(--card)",
                border: best ? "2px solid rgba(255,47,109,0.6)" : "2px solid transparent",
            }}
            animate={pressed ? { scale: [1, 0.97, 1.02, 1] } : { scale: 1 }}
            transition={{ duration: 0.5, ease }}
        >
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
                <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.03em" }}>
                    {option.depart} → {option.arrive}
                </span>
                <span style={{ fontSize: 22, color: "var(--muted)" }}>{option.total} min</span>
                <span style={{ flex: 1 }} />
                {best ? (
                    <motion.span
                        className="chip"
                        style={{ background: "var(--pink)", color: "#fff", fontSize: 18, padding: "8px 16px" }}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ ...spring, stiffness: 500, damping: 14, delay: legDelay + 0.8 }}
                    >
                        Fastest · {option.note}
                    </motion.span>
                ) : (
                    <span style={{ fontSize: 18, color: "var(--muted)" }}>{option.note}</span>
                )}
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 16, height: 42 }}>
                {option.legs.map((leg, j) => (
                    <motion.div
                        key={j}
                        style={{
                            flex: leg.mins,
                            minWidth: 58,
                            borderRadius: 12,
                            originX: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "0 12px",
                            fontSize: 17,
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            color: leg.kind === "walk" ? "var(--muted)" : "#0b0b10",
                            background:
                                leg.kind === "walk"
                                    ? "repeating-linear-gradient(90deg, #2a3d33 0 8px, transparent 8px 14px)"
                                    : leg.color,
                        }}
                        initial={{ scaleX: 0, opacity: 0 }}
                        animate={{ scaleX: 1, opacity: 1 }}
                        transition={{ duration: 0.6, ease, delay: legDelay + j * 0.12 }}
                    >
                        {leg.kind === "walk" ? (
                            <WalkIcon size={20} color="var(--muted)" />
                        ) : (
                            <TrainIcon size={20} color="#0b0b10" />
                        )}
                        {leg.label ?? `${leg.mins}`}
                        {leg.kind !== "walk" && <span style={{ opacity: 0.6, fontWeight: 600 }}>{leg.mins} min</span>}
                    </motion.div>
                ))}
            </div>
        </motion.div>
    )
}
