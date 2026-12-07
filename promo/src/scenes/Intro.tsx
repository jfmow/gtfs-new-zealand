import { motion } from "motion/react"
import type { SceneProps } from "../App"
import { ease, spring } from "../ui"
import { VERTICAL } from "../format"

const WORD = "Transit".split("")

export function Intro(_: SceneProps) {
    return (
        <div className="layer" style={{ display: "grid", placeItems: "center" }}>
            {/* A soft bloom of the app's green behind the icon */}
            <motion.div
                style={{
                    position: "absolute",
                    width: 1100,
                    height: 1100,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(23,58,42,0.16), rgba(37,99,235,0.05) 45%, transparent 68%)",
                }}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1.1, opacity: 1 }}
                transition={{ duration: 2.4, ease, delay: 0.2 }}
            />

            <motion.div
                // 16:9 puts the wordmark beside the icon, 9:16 below it.
                style={{ display: "flex", flexDirection: VERTICAL ? "column" : "row", alignItems: "center" }}
                initial={{ scale: 1 }}
                animate={{ scale: [1, 1, 1.06] }}
                transition={{ duration: 3.6, times: [0, 0.6, 1], ease: "easeIn" }}
            >
                <motion.img
                    src="./app-icon.png"
                    width={260}
                    height={260}
                    style={{ display: "block", borderRadius: 260 * 0.2237, boxShadow: "0 30px 80px rgba(13,26,18,0.18)" }}
                    initial={{ scale: 0.5, opacity: 0, filter: "blur(24px)" }}
                    animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
                    transition={{ ...spring, stiffness: 140, damping: 20, delay: 0.2, opacity: { duration: 0.5, delay: 0.2 }, filter: { duration: 0.7, delay: 0.2 } }}
                />
                <motion.div
                    style={{ overflow: "hidden", display: "flex", alignItems: "center" }}
                    initial={VERTICAL ? { height: 0 } : { width: 0 }}
                    animate={VERTICAL ? { height: "auto" } : { width: "auto" }}
                    transition={{ duration: 0.9, ease, delay: 1.3 }}
                >
                    <div style={{ display: "flex", ...(VERTICAL ? { paddingTop: 36 } : { paddingLeft: 44, paddingRight: 8 }) }}>
                        {WORD.map((c, i) => (
                            <motion.span
                                key={i}
                                style={{
                                    fontSize: VERTICAL ? 170 : 210,
                                    fontWeight: 700,
                                    letterSpacing: "-0.05em",
                                    lineHeight: 1.15,
                                    display: "inline-block",
                                }}
                                initial={{ y: 50, opacity: 0, filter: "blur(16px)" }}
                                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                                transition={{ duration: 0.7, ease, delay: 1.4 + i * 0.05 }}
                            >
                                {c}
                            </motion.span>
                        ))}
                    </div>
                </motion.div>
            </motion.div>

            <motion.div
                className="sub"
                style={{ position: "absolute", top: VERTICAL ? 1300 : 760, fontSize: VERTICAL ? 38 : 44, fontWeight: 600, letterSpacing: "-0.01em", color: "var(--fg)", opacity: 0.8 }}
                initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
                animate={{ opacity: 0.85, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.8, ease, delay: 2.2 }}
            >
                Every train, bus and ferry. <span className="accent">Live.</span>
            </motion.div>
        </div>
    )
}
