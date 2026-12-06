import { motion } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, FadeUp, LiveDot, Phone, RevealLines, spring, StatusBar, TrainIcon } from "../ui"

// Phone screen is 394 × 854; paths are in those pixels.
const LINES = [
    { color: "var(--pink)", d: "M -20 560 C 70 540, 120 470, 197 430 S 300 330, 420 300" },
    { color: "var(--cyan)", d: "M 150 880 C 160 740, 160 560, 197 430 S 250 210, 250 -30" },
    { color: "var(--orange)", d: "M -20 240 C 70 270, 140 360, 197 430 S 280 590, 420 660" },
    { color: "#b392ff", d: "M 420 470 C 330 500, 300 620, 250 700 S 120 800, 60 880" },
]

const STATIONS = [
    [197, 430],
    [95, 528],
    [320, 335],
    [168, 640],
    [232, 230],
    [96, 300],
    [300, 590],
    [262, 712],
]

const TRAINS = [
    { line: 0, dur: 7, from: 0.08 },
    { line: 0, dur: 7, from: 0.62 },
    { line: 1, dur: 8, from: 0.22 },
    { line: 2, dur: 7.5, from: 0.4 },
    { line: 3, dur: 6.5, from: 0.1 },
]

export function LiveMap(_: SceneProps) {
    return (
        <div className="layer">
            <motion.div
                style={{ position: "absolute", left: 230, top: 100 }}
                initial={{ scale: 0.7, opacity: 0, rotate: -6 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ ...spring, stiffness: 120, damping: 18, delay: D }}
            >
                <Phone screen="#0b1712">
                    <MapScreen />
                    <StatusBar />
                </Phone>
            </motion.div>

            {/* A callout card that pops out of the phone */}
            <motion.div
                style={{
                    position: "absolute",
                    left: 560,
                    top: 330,
                    padding: "18px 22px",
                    borderRadius: 22,
                    background: "rgba(17,30,23,0.92)",
                    border: "1.5px solid var(--line)",
                    boxShadow: "0 30px 60px rgba(0,0,0,0.5)",
                    display: "flex",
                    gap: 16,
                    alignItems: "center",
                    backdropFilter: "blur(10px)",
                }}
                initial={{ opacity: 0, scale: 0.6, x: -80 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                transition={{ ...spring, delay: D + 2.1 }}
            >
                <div style={{ width: 52, height: 52, borderRadius: 16, background: "var(--pink)", display: "grid", placeItems: "center" }}>
                    <TrainIcon size={28} color="#0b0b10" />
                </div>
                <div>
                    <div style={{ fontSize: 22, fontWeight: 700 }}>Eastern Line · to Manukau</div>
                    <div style={{ fontSize: 17, color: "var(--muted)", display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
                        <LiveDot size={8} /> 42 km/h · Panmure in 2 min
                    </div>
                </div>
            </motion.div>

            <div style={{ position: "absolute", left: 1000, top: 330, width: 800 }}>
                <FadeUp delay={D + 0.2} className="eyebrow">
                    <LiveDot /> Live map
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.3}
                    lines={["Watch every", <span className="grad-text">train move.</span>]}
                />
                <FadeUp delay={D + 0.7} className="sub" style={{ marginTop: 36, width: 680 }}>
                    See where your train really is, not where the timetable thinks it should be.
                </FadeUp>
            </div>
        </div>
    )
}

function MapScreen() {
    return (
        <div style={{ position: "absolute", inset: 0 }}>
            <svg width={394} height={854} style={{ position: "absolute", inset: 0 }}>
                {/* Harbour */}
                <motion.path
                    d="M 230 0 C 260 90, 330 120, 394 110 L 394 0 Z"
                    fill="#0c2a33"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: D + 0.2, duration: 0.8 }}
                />
                <motion.path
                    d="M 0 700 C 60 690, 90 760, 70 854 L 0 854 Z"
                    fill="#0c2a33"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: D + 0.2, duration: 0.8 }}
                />
                {/* Street grid */}
                {Array.from({ length: 14 }).map((_, i) => (
                    <motion.line
                        key={`h${i}`}
                        x1={-20}
                        x2={414}
                        y1={i * 64 + 20}
                        y2={i * 64 - 20}
                        stroke="#1a2c23"
                        strokeWidth={i % 3 ? 1.5 : 4}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, ease, delay: D + 0.2 + i * 0.025 }}
                    />
                ))}
                {Array.from({ length: 8 }).map((_, i) => (
                    <motion.line
                        key={`v${i}`}
                        x1={i * 58 + 10}
                        x2={i * 58 - 30}
                        y1={-20}
                        y2={874}
                        stroke="#1a2c23"
                        strokeWidth={i % 3 ? 1.5 : 4}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, ease, delay: D + 0.25 + i * 0.03 }}
                    />
                ))}
                {LINES.map((l, i) => (
                    <g key={i}>
                        <motion.path
                            d={l.d}
                            stroke={l.color}
                            strokeOpacity={0.25}
                            strokeWidth={16}
                            fill="none"
                            strokeLinecap="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 1.2, ease, delay: D + 0.5 + i * 0.12 }}
                        />
                        <motion.path
                            d={l.d}
                            stroke={l.color}
                            strokeWidth={6}
                            fill="none"
                            strokeLinecap="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 1.2, ease, delay: D + 0.5 + i * 0.12 }}
                        />
                    </g>
                ))}
                {STATIONS.map(([x, y], i) => (
                    <motion.circle
                        key={i}
                        cx={x}
                        cy={y}
                        r={i === 0 ? 11 : 7}
                        fill="#0b1712"
                        stroke="#fff"
                        strokeWidth={3.5}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 16, delay: D + 1.1 + i * 0.05 }}
                    />
                ))}
            </svg>

            {/* Trains ride the same paths with CSS offset-path */}
            {TRAINS.map((t, i) => (
                <motion.div
                    key={i}
                    style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        width: 40,
                        height: 22,
                        marginLeft: -20,
                        marginTop: -11,
                        borderRadius: 8,
                        background: LINES[t.line].color,
                        border: "3px solid #fff",
                        boxShadow: "0 4px 14px rgba(0,0,0,0.6)",
                        offsetPath: `path("${LINES[t.line].d}")`,
                        offsetRotate: "auto",
                        offsetAnchor: "center",
                    }}
                    initial={{ offsetDistance: `${t.from * 100}%`, scale: 0 }}
                    animate={{ offsetDistance: `${(t.from + 4.8 / t.dur) * 100}%`, scale: 1 }}
                    transition={{
                        offsetDistance: { duration: 4.8, ease: "linear", delay: D + 0.4 },
                        scale: { type: "spring", stiffness: 400, damping: 15, delay: D + 1.4 + i * 0.08 },
                    }}
                />
            ))}

            {/* You are here */}
            <motion.div
                style={{ position: "absolute", left: 120, top: 455 }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ ...spring, delay: D + 1.6 }}
            >
                <LiveDot size={18} color="var(--cyan)" />
            </motion.div>

            {/* Search pill */}
            <motion.div
                style={{
                    position: "absolute",
                    left: 18,
                    right: 18,
                    bottom: 34,
                    height: 64,
                    borderRadius: 22,
                    background: "rgba(17,30,23,0.94)",
                    border: "1.5px solid var(--line)",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "0 20px",
                    fontSize: 19,
                    color: "var(--muted)",
                }}
                initial={{ y: 120 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.8, ease, delay: D + 0.9 }}
            >
                <span style={{ width: 16, height: 16, borderRadius: 99, border: "3px solid var(--muted)" }} />
                Where to?
            </motion.div>
        </div>
    )
}
