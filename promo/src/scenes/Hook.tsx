import { useEffect } from "react"
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease } from "../ui"

const WORDS = ["Never", "miss", "your", "train"]

const CAR = 460
const GAP = 14
/** Width of the four cars, nose to tail. */
const CARS = CAR * 4 + GAP * 3
/** The streaks trail this far behind the last car. */
const STREAKS = 900
const TRAIN_START = 2000 // fully off the right edge
const TRAIN_END = -(CARS + GAP + STREAKS + 100) // fully off the left edge, streaks too

export function Hook(_: SceneProps) {
    const x = useMotionValue(TRAIN_START)
    useEffect(() => {
        const run = animate(x, TRAIN_END, { duration: 1.4, delay: D + 1.3, ease: [0.45, 0, 0.55, 1] })
        return () => run.stop()
    }, [x])
    // "again." shows only where the last car has already passed.
    const clip = useTransform(x, (v) => `inset(0 0 0 ${Math.max(0, v + CARS)}px)`)

    return (
        <div className="layer">
            <div className="layer" style={{ display: "grid", placeItems: "center" }}>
                <Words show="lead" />
            </div>
            <motion.div className="layer" style={{ display: "grid", placeItems: "center", clipPath: clip }}>
                <Words show="again" />
            </motion.div>
            <SideTrain x={x} />
        </div>
    )
}

/**
 * The line, laid out the same way twice: once with the words that rise in,
 * once with only "again.", which the train uncovers.
 */
function Words({ show }: { show: "lead" | "again" }) {
    return (
        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "0 48px",
                width: 1600,
                fontSize: 290,
                fontWeight: 400,
                letterSpacing: "0.01em",
                lineHeight: 0.92,
            }}
        >
            {WORDS.map((w, i) => (
                <span className="mask" key={w} style={{ visibility: show === "lead" ? "visible" : "hidden" }}>
                    <motion.span
                        style={{ display: "inline-block" }}
                        initial={show === "lead" ? { y: "105%", rotate: 6 } : false}
                        animate={{ y: "0%", rotate: 0 }}
                        transition={{ duration: 0.7, ease, delay: D + i * 0.12 }}
                    >
                        {w}
                    </motion.span>
                </span>
            ))}
            <span className="mask" style={{ visibility: show === "again" ? "visible" : "hidden" }}>
                <span className="grad-text" style={{ display: "inline-block", paddingRight: 10 }}>
                    again.
                </span>
            </span>
        </div>
    )
}

/** A four-car train that tears across the frame and leaves "again." behind it. */
function SideTrain({ x }: { x: MotionValue<number> }) {
    const cars = [0, 1, 2, 3]
    return (
        <motion.div
            style={{
                position: "absolute",
                top: 600,
                left: 0,
                display: "flex",
                alignItems: "flex-end",
                gap: GAP,
                x,
                filter: "drop-shadow(0 40px 50px rgba(0,0,0,0.6))",
            }}
        >
            {/* The nose leads, so the cab sits first on the left */}
            {cars.map((i) => (
                <Car key={i} cab={i === 0} />
            ))}
            {/* Speed streaks trailing the last car */}
            <div style={{ position: "relative", width: STREAKS, height: 200 }}>
                {[20, 60, 110, 150].map((y, i) => (
                    <div
                        key={y}
                        style={{
                            position: "absolute",
                            left: 0,
                            top: y,
                            height: i % 2 ? 4 : 8,
                            width: STREAKS - i * 140,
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
                width: CAR,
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
