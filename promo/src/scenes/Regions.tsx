import { AnimatePresence, motion } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, FadeUp, useStep } from "../ui"
import { VERTICAL } from "../format"

const REGIONS = [
    { name: "Auckland", by: "Auckland Transport", color: "var(--fg)" },
    { name: "Wellington", by: "Metlink", color: "var(--fg)" },
    { name: "Christchurch", by: "Metro", color: "var(--fg)" },
    { name: "Otago", by: "Orbus", color: "var(--fg)" },
    { name: "Queensland", by: "South East · TransLink", color: "var(--fg)" },
]

// One region per beat: each starts sliding a little early so it lands on the beat.
const STEP = 0.5

// Type and positions for each shape; the names sit in the middle of the frame.
const SIZE = VERTICAL ? 140 : 210
/** Room for a line with descenders (Wellington). */
const LINE = SIZE * 1.25
const TOP = VERTICAL ? { eyebrow: 800, by: 1060, pips: 1150, tagline: 1210 } : { eyebrow: 300, by: 700, pips: 790, tagline: 850 }

export function Regions({ local }: SceneProps) {
    const step = useStep(
        local,
        REGIONS.map((_, i) => D + 0.2 + i * STEP),
    )
    const settled = step === REGIONS.length - 1
    const current = REGIONS[Math.max(0, step)]

    return (
        // A slow push in, so the last region doesn't sit still
        <motion.div className="layer" style={{ display: "grid", placeItems: "center" }} initial={{ scale: 0.98 }} animate={{ scale: 1.05 }} transition={{ duration: 4.5, ease: "linear" }}>
            <FadeUp delay={D} className="eyebrow" style={{ position: "absolute", top: TOP.eyebrow }}>
                Wherever you ride
            </FadeUp>

            <div style={{ position: "relative", height: LINE, width: VERTICAL ? 1000 : 1800 }}>
                <AnimatePresence initial={false}>
                    {step >= 0 && (
                        <motion.div
                            key={current.name}
                            style={{
                                position: "absolute",
                                inset: 0,
                                display: "grid",
                                placeItems: "center",
                                fontSize: SIZE,
                                fontWeight: 700,
                                letterSpacing: "-0.05em",
                                lineHeight: 1.25,
                                color: current.color,
                            }}
                            initial={{ y: LINE * 0.45, opacity: 0, filter: "blur(18px)" }}
                            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                            exit={{ y: -LINE * 0.3, opacity: 0, filter: "blur(18px)", transition: { duration: 0.2, ease: [0.5, 0, 1, 1] } }}
                            transition={{ duration: 0.38, ease: [0.2, 0, 0.2, 1], delay: 0.06 }}
                        >
                            {current.name}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div style={{ position: "absolute", top: TOP.by, height: 50, width: 1000, overflow: "hidden", textAlign: "center" }}>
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
            <div style={{ position: "absolute", top: TOP.pips, display: "flex", gap: 14 }}>
                {REGIONS.map((r, i) => (
                    <motion.div
                        key={r.name}
                        style={{ height: 10, borderRadius: 99 }}
                        initial={{ width: 10, background: "#d9e3db" }}
                        animate={{
                            width: i === step ? 60 : 10,
                            background: i <= step ? "#173a2a" : "#d9e3db",
                        }}
                        transition={{ duration: 0.3, ease }}
                    />
                ))}
            </div>

            <AnimatePresence>
                {settled && (
                    <div className="sub" style={{ position: "absolute", top: TOP.tagline, fontSize: 40, display: "flex", gap: "0.26em" }}>
                        {/* A beat apart */}
                        {["Five regions.", "One app."].map((t, i) => (
                            <motion.span
                                key={t}
                                className={i ? "accent" : undefined}
                                initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                                transition={{ duration: 0.45, ease, delay: 0.25 + i * 0.5 }}
                            >
                                {t}
                            </motion.span>
                        ))}
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    )
}
