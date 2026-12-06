import { AnimatePresence, motion } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, FadeUp, useStep } from "../ui"

const REGIONS = [
    { name: "Auckland", by: "Auckland Transport", color: "var(--pink)" },
    { name: "Wellington", by: "Metlink", color: "var(--cyan)" },
    { name: "Christchurch", by: "Metro", color: "var(--orange)" },
    { name: "Otago", by: "Orbus", color: "#b392ff" },
    { name: "Queensland", by: "South East · TransLink", color: "var(--green)" },
]

// One region per beat: each starts sliding a little early so it lands on the beat.
const STEP = 0.5

export function Regions({ local }: SceneProps) {
    const step = useStep(
        local,
        REGIONS.map((_, i) => D + 0.2 + i * STEP),
    )
    const settled = step === REGIONS.length - 1
    const current = REGIONS[Math.max(0, step)]

    return (
        <div className="layer" style={{ display: "grid", placeItems: "center" }}>
            <FadeUp delay={D} className="eyebrow" style={{ position: "absolute", top: 260 }}>
                Wherever you ride
            </FadeUp>

            <div style={{ position: "relative", height: 240, width: 1800, overflow: "hidden" }}>
                <AnimatePresence initial={false}>
                    {step >= 0 && (
                        <motion.div
                            key={current.name}
                            style={{
                                position: "absolute",
                                inset: 0,
                                display: "grid",
                                placeItems: "center",
                                fontSize: 220,
                                fontWeight: 800,
                                letterSpacing: "-0.06em",
                                lineHeight: 1,
                                color: current.color,
                            }}
                            initial={{ y: 240 }}
                            animate={{ y: 0 }}
                            exit={{ y: -240 }}
                            transition={{ duration: 0.38, ease: [0.7, 0, 0.2, 1] }}
                        >
                            {current.name}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div style={{ position: "absolute", top: 700, height: 50, width: 1000, overflow: "hidden", textAlign: "center" }}>
                <AnimatePresence initial={false}>
                    {step >= 0 && (
                        <motion.div
                            key={current.by}
                            className="sub"
                            style={{ position: "absolute", inset: 0 }}
                            initial={{ y: 50, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -50, opacity: 0 }}
                            transition={{ duration: 0.35, ease }}
                        >
                            {current.by}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Progress pips, one per region */}
            <div style={{ position: "absolute", top: 820, display: "flex", gap: 14 }}>
                {REGIONS.map((r, i) => (
                    <motion.div
                        key={r.name}
                        style={{ height: 10, borderRadius: 99 }}
                        initial={{ width: 10, background: "#22352b" }}
                        animate={{
                            width: i === step ? 60 : 10,
                            background: i <= step ? r.color : "#22352b",
                        }}
                        transition={{ duration: 0.3, ease }}
                    />
                ))}
            </div>

            <AnimatePresence>
                {settled && (
                    <motion.div
                        className="sub"
                        style={{ position: "absolute", top: 880, fontSize: 26 }}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, ease, delay: 0.3 }}
                    >
                        Five regions. One app.
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
