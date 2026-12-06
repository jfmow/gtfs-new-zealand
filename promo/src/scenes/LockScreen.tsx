import { motion, useTransform } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, FadeUp, LiveDot, Phone, RevealLines, spring, StatusBar, TrainIcon } from "../ui"

const STOPS = ["Waitematā", "Te Waihorotiu", "Karanga-a-Hape", "Maungawhau", "Kingsland"]

export function LockScreen({ local }: SceneProps) {
    return (
        <div className="layer">
            <div style={{ position: "absolute", left: 170, top: 320, width: 820 }}>
                <FadeUp delay={D} className="eyebrow">
                    <LiveDot /> Live Activities &amp; alerts
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.1}
                    lines={["Your trip, on the", <span className="grad-text">Lock Screen.</span>]}
                />
                <FadeUp delay={D + 0.5} className="sub" style={{ marginTop: 36, width: 700 }}>
                    A live countdown, every stop, and a nudge when it's time to get off.
                </FadeUp>
            </div>

            <motion.div
                style={{ position: "absolute", left: 1200, top: 100 }}
                initial={{ y: 1000, rotate: -6 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ ...spring, stiffness: 90, damping: 18, delay: D + 0.1 }}
            >
                <Phone screen="linear-gradient(170deg, #3a1d5c 0%, #6a1d4f 45%, #ff2f6d 120%)">
                    <StatusBar time="" color="#fff" />
                    <LockContent local={local} />
                </Phone>
            </motion.div>
        </div>
    )
}

function LockContent({ local }: SceneProps) {
    // The train moves from Te Waihorotiu towards Kingsland as the scene plays.
    const progress = useTransform(local, [D + 0.8, D + 4.6], [0.25, 0.78], { clamp: true })
    const left = useTransform(progress, (p) => `${p * 100}%`)
    const mins = useTransform(local, (s): string => (s < D + 2.6 ? "4" : s < D + 3.9 ? "3" : "2"))

    return (
        <div style={{ position: "absolute", inset: 0, color: "#fff" }}>
            <div style={{ textAlign: "center", marginTop: 92 }}>
                <div style={{ fontSize: 22, fontWeight: 600, opacity: 0.85 }}>Sunday 6 December</div>
                <div style={{ fontSize: 118, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1, marginTop: 4 }}>8:52</div>
            </div>

            {/* Notification drops in from the top */}
            <motion.div
                style={{
                    position: "absolute",
                    left: 14,
                    right: 14,
                    top: 330,
                    padding: 16,
                    borderRadius: 26,
                    background: "rgba(30,20,40,0.55)",
                    backdropFilter: "blur(20px)",
                    display: "flex",
                    gap: 14,
                    alignItems: "center",
                    boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
                }}
                initial={{ opacity: 0, y: -60, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...spring, delay: D + 3.1 }}
            >
                <img src="./icon-round.png" width={46} height={46} style={{ borderRadius: 12, background: "#1d1030" }} />
                <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 700 }}>
                        Get off at the next stop <span style={{ opacity: 0.6, fontWeight: 500 }}>now</span>
                    </div>
                    <div style={{ fontSize: 15, opacity: 0.8, marginTop: 2 }}>Kingsland · doors on the left</div>
                </div>
            </motion.div>

            {/* Live Activity */}
            <motion.div
                style={{
                    position: "absolute",
                    left: 14,
                    right: 14,
                    bottom: 110,
                    padding: "20px 20px 22px",
                    borderRadius: 30,
                    background: "rgba(10,8,16,0.72)",
                    backdropFilter: "blur(24px)",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
                }}
                initial={{ opacity: 0, y: 80 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease, delay: D + 0.6 }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 13, background: "var(--cyan)", display: "grid", placeItems: "center" }}>
                        <TrainIcon size={26} color="#0b0b10" />
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 18, fontWeight: 700 }}>Western Line</div>
                        <div style={{ fontSize: 14, opacity: 0.65 }}>to Kingsland · on time</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}>
                            <motion.span>{mins}</motion.span>
                            <span style={{ fontSize: 17, fontWeight: 600, opacity: 0.7 }}> min</span>
                        </div>
                    </div>
                </div>

                <div style={{ position: "relative", height: 26, marginTop: 20 }}>
                    <div style={{ position: "absolute", top: 11, left: 0, right: 0, height: 4, borderRadius: 4, background: "rgba(255,255,255,0.18)" }} />
                    <motion.div
                        style={{ position: "absolute", top: 11, left: 0, height: 4, borderRadius: 4, background: "var(--cyan)", width: left }}
                    />
                    {STOPS.map((s, i) => (
                        <div
                            key={s}
                            style={{
                                position: "absolute",
                                top: 6,
                                left: `${(i / (STOPS.length - 1)) * 100}%`,
                                width: 14,
                                height: 14,
                                marginLeft: i === 0 ? 0 : i === STOPS.length - 1 ? -14 : -7,
                                borderRadius: 99,
                                background: "#0a0810",
                                border: "3px solid rgba(255,255,255,0.7)",
                            }}
                        />
                    ))}
                    <motion.div
                        style={{
                            position: "absolute",
                            top: -3,
                            left,
                            marginLeft: -16,
                            width: 32,
                            height: 32,
                            borderRadius: 99,
                            background: "var(--cyan)",
                            border: "3px solid #fff",
                            display: "grid",
                            placeItems: "center",
                            boxShadow: "0 0 20px rgba(76,201,255,0.8)",
                        }}
                    >
                        <TrainIcon size={16} color="#0b0b10" />
                    </motion.div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 13, opacity: 0.7 }}>
                    <span>Waitematā</span>
                    <span>Kingsland</span>
                </div>
            </motion.div>

            <div style={{ position: "absolute", bottom: 20, left: "50%", width: 140, height: 5, marginLeft: -70, borderRadius: 9, background: "#fff" }} />
        </div>
    )
}
