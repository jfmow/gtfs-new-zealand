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
                    background: "radial-gradient(circle, rgba(255,47,109,0.28), rgba(58,29,92,0.2) 40%, transparent 65%)",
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
                    style={{ borderRadius: 200 * 0.2237, boxShadow: "0 30px 80px rgba(255,47,109,0.35)" }}
                    initial={{ scale: 0, rotate: 30, y: 40 }}
                    animate={{ scale: 1, rotate: 0, y: 0 }}
                    transition={{ ...spring, stiffness: 200, damping: 13, delay: D + 0.1 }}
                />
                <span className="mask" style={{ marginTop: 28 }}>
                    <motion.div
                        style={{ fontSize: 230, fontWeight: 400, letterSpacing: "0.02em", lineHeight: 0.9 }}
                        initial={{ y: "110%" }}
                        animate={{ y: "0%" }}
                        transition={{ duration: 0.9, ease, delay: D + 0.45 }}
                    >
                        Transit
                    </motion.div>
                </span>
                <span className="mask" style={{ marginTop: 18 }}>
                    <motion.div
                        style={{ fontSize: 76, fontWeight: 400, letterSpacing: "0.04em", lineHeight: 1 }}
                        initial={{ y: "110%" }}
                        animate={{ y: "0%" }}
                        transition={{ duration: 0.9, ease, delay: D + 0.65 }}
                    >
                        Get there <span className="grad-text">on time.</span>
                    </motion.div>
                </span>
                <div style={{ display: "flex", gap: 16, marginTop: 56 }}>
                    {PLATFORMS.map((p, i) => (
                        <motion.div
                            key={p}
                            style={{
                                padding: "14px 30px",
                                borderRadius: 99,
                                border: "2px solid rgba(238,244,239,0.25)",
                                fontSize: 36,
                                fontWeight: 400,
                                letterSpacing: "0.06em",
                                background: i === 0 ? "var(--fg)" : "transparent",
                                color: i === 0 ? "var(--bg)" : "var(--fg)",
                            }}
                            initial={{ opacity: 0, y: 30, scale: 0.8 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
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
