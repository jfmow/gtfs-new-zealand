import { motion } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, spring } from "../ui"

const PLATFORMS = ["iPhone", "Android", "Web"]

export function Outro(_: SceneProps) {
    return (
        <div className="layer" style={{ display: "grid", placeItems: "center" }}>
            <motion.div
                style={{
                    position: "absolute",
                    width: 1400,
                    height: 1400,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(23,58,42,0.09), transparent 65%)",
                }}
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 1.6, ease, delay: D }}
            />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
                <motion.img
                    src="./app-icon.png"
                    width={200}
                    height={200}
                    style={{ borderRadius: 200 * 0.2237, boxShadow: "0 30px 80px rgba(13,26,18,0.2)" }}
                    initial={{ scale: 0.6, y: 40, opacity: 0, filter: "blur(20px)" }}
                    animate={{ scale: 1, y: 0, opacity: 1, filter: "blur(0px)" }}
                    transition={{ ...spring, stiffness: 160, damping: 20, delay: D + 0.1, opacity: { duration: 0.5, delay: D + 0.1 }, filter: { duration: 0.6, delay: D + 0.1 } }}
                />
                <span className="mask" style={{ marginTop: 28 }}>
                    <motion.div
                        style={{ fontSize: 180, fontWeight: 700, letterSpacing: "-0.05em", lineHeight: 1.1 }}
                        initial={{ y: "30%", opacity: 0, filter: "blur(20px)" }}
                        animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                        transition={{ duration: 0.75, ease, delay: D + 0.4 }}
                    >
                        Transit
                    </motion.div>
                </span>
                <span className="mask" style={{ marginTop: 18 }}>
                    <motion.div
                        style={{ fontSize: 56, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.2 }}
                        initial={{ y: "30%", opacity: 0, filter: "blur(14px)" }}
                        animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                        transition={{ duration: 0.7, ease, delay: D + 0.6 }}
                    >
                        Get there <span className="accent">on time.</span>
                    </motion.div>
                </span>
                <div style={{ display: "flex", gap: 16, marginTop: 56 }}>
                    {PLATFORMS.map((p, i) => (
                        <motion.div
                            key={p}
                            style={{
                                padding: "14px 30px",
                                borderRadius: 99,
                                border: i === 0 ? "1px solid var(--fg)" : "1px solid rgba(255,255,255,0.9)",
                                fontSize: 28,
                                fontWeight: 600,
                                letterSpacing: "-0.01em",
                                background: i === 0 ? "var(--fg)" : "rgba(255,255,255,0.7)",
                                backdropFilter: "blur(16px)",
                                boxShadow: "0 1px 0 #fff inset, 0 16px 34px -14px rgba(13,26,18,0.3)",
                                color: i === 0 ? "var(--bg)" : "var(--fg)",
                            }}
                            initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
                            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                            transition={{ ...spring, delay: D + 1.1 + i * 0.1 }}
                        >
                            {p}
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    )
}
