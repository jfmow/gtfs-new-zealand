import { motion } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease } from "../ui"

const WORDS = ["Never", "miss", "your", "train"]

export function Hook(_: SceneProps) {
    return (
        <div className="layer" style={{ display: "grid", placeItems: "center" }}>
            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: "0 44px",
                    width: 1500,
                    fontSize: 200,
                    fontWeight: 800,
                    letterSpacing: "-0.055em",
                    lineHeight: 1.02,
                }}
            >
                {WORDS.map((w, i) => (
                    <span className="mask" key={w}>
                        <motion.span
                            style={{ display: "inline-block" }}
                            initial={{ y: "105%", rotate: 6 }}
                            animate={{ y: "0%", rotate: 0 }}
                            transition={{ duration: 0.7, ease, delay: D + i * 0.12 }}
                        >
                            {w}
                        </motion.span>
                    </span>
                ))}
                <span className="mask">
                    <motion.span
                        className="grad-text"
                        style={{ display: "inline-block", paddingRight: 10 }}
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.01, delay: D + 1.62 }}
                    >
                        again.
                    </motion.span>
                </span>
            </div>
            <SideTrain />
        </div>
    )
}

/** A four-car train that tears across the frame and leaves "again." behind it. */
function SideTrain() {
    const cars = [0, 1, 2, 3]
    return (
        <motion.div
            style={{
                position: "absolute",
                top: 600,
                left: 0,
                display: "flex",
                alignItems: "flex-end",
                gap: 14,
                filter: "drop-shadow(0 40px 50px rgba(0,0,0,0.6))",
            }}
            initial={{ x: 2000 }}
            animate={{ x: -2300 }}
            transition={{ duration: 1.25, delay: D + 1.05, ease: [0.45, 0, 0.55, 1] }}
        >
            {/* The nose leads, so the cab sits first on the left */}
            {cars.map((i) => (
                <Car key={i} cab={i === 0} />
            ))}
            {/* Speed streaks trailing the last car */}
            <div style={{ position: "relative", width: 900, height: 200 }}>
                {[20, 60, 110, 150].map((y, i) => (
                    <div
                        key={y}
                        style={{
                            position: "absolute",
                            left: 0,
                            top: y,
                            height: i % 2 ? 4 : 8,
                            width: 900 - i * 140,
                            borderRadius: 4,
                            background: `linear-gradient(90deg, ${i % 2 ? "var(--cyan)" : "var(--pink)"}, transparent)`,
                            opacity: 0.7,
                        }}
                    />
                ))}
            </div>
        </motion.div>
    )
}

function Car({ cab }: { cab: boolean }) {
    return (
        <div
            style={{
                position: "relative",
                width: 460,
                height: 210,
                borderRadius: cab ? "120px 22px 22px 40px" : 22,
                background: "linear-gradient(180deg, var(--lilac) 0 46%, var(--pink) 46% 100%)",
                overflow: "hidden",
                flex: "none",
            }}
        >
            <div style={{ position: "absolute", top: 34, left: cab ? 120 : 30, right: 30, display: "flex", gap: 16 }}>
                {Array.from({ length: cab ? 4 : 6 }).map((_, i) => (
                    <div
                        key={i}
                        style={{
                            flex: 1,
                            height: 54,
                            borderRadius: 12,
                            background: "linear-gradient(180deg, #8fe0ff, var(--cyan))",
                            border: "5px solid #6c6577",
                        }}
                    />
                ))}
            </div>
            {cab && (
                <>
                    <div
                        style={{
                            position: "absolute",
                            top: 40,
                            left: 26,
                            width: 80,
                            height: 60,
                            borderRadius: "40px 10px 10px 10px",
                            background: "linear-gradient(180deg, #8fe0ff, var(--cyan))",
                            border: "5px solid #6c6577",
                        }}
                    />
                    <div
                        style={{
                            position: "absolute",
                            top: 130,
                            left: 18,
                            width: 46,
                            height: 22,
                            borderRadius: 10,
                            background: "var(--orange)",
                            boxShadow: "0 0 30px 10px rgba(255,154,46,0.6)",
                        }}
                    />
                </>
            )}
            <div style={{ position: "absolute", bottom: 26, left: 0, right: 0, height: 6, background: "rgba(255,255,255,0.35)" }} />
            {!cab && (
                <div
                    style={{
                        position: "absolute",
                        top: 112,
                        left: "50%",
                        marginLeft: -40,
                        width: 80,
                        height: 72,
                        borderRadius: 10,
                        background: "rgba(0,0,0,0.18)",
                    }}
                />
            )}
        </div>
    )
}
