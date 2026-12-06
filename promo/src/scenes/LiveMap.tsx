import { motion } from "motion/react"
import { ListFilter, LocateFixed, Rss, Settings } from "lucide-react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { copySpot, ease, FadeUp, LiveDot, Phone, PhoneSpot, RevealLines, spring, StatusBar } from "../ui"
import { VERTICAL } from "../format"
import { C, GlassButton, RouteBadge, StopMarker, T, TabBar, VehicleTag, font, type Mode, type RouteName } from "../app-ui"

// The Map tab in Vehicles mode over a light Apple Maps-style base, with the
// harbour and its ferries along the top. The phone
// screen is 394 × 854; paths are in those pixels.
const RAIL = [
    // Every line runs well past the screen, so trains drive fully out of view.
    "M -100 575 C 70 540, 120 470, 197 430 S 300 330, 490 280",
    "M 145 950 C 160 740, 160 560, 197 430 S 60 270, -100 255",
    "M -100 215 C 70 270, 140 360, 197 430 S 280 590, 490 690",
    "M 490 450 C 330 500, 300 620, 250 700 S 120 800, 30 940",
]
const ROADS = [
    "M -100 250 L 490 300",
    "M 48 202 L 125 950",
    "M -100 385 C 120 360, 260 400, 490 375",
    "M 345 160 C 305 330, 360 500, 295 950",
    "M -100 675 L 490 770",
]
// Harbour: everything above the shoreline is water.
const WATER = "M 0 0 H 394 V 150 C 330 170, 280 165, 240 180 C 180 200, 90 210, 0 200 Z"
const TERMINAL = [240, 186]
const FERRIES = ["M 240 180 C 170 150, 60 140, -100 140", "M 240 180 C 310 150, 380 140, 500 135"]
const SUBURBS = [
    { name: "PARNELL", x: 300, y: 215 },
    { name: "GRAFTON", x: 70, y: 330 },
    { name: "NEWMARKET", x: 238, y: 520 },
    { name: "EPSOM", x: 70, y: 650 },
]
const STATIONS = [
    [197, 430],
    [95, 528],
    [320, 335],
    [232, 230],
    [300, 590],
]
const BUS_STOPS = [
    [62, 376],
    [282, 283],
    [326, 455],
]

type Vehicle = { name: RouteName; mode: Mode; path: string; from: number; speed: number }
const VEHICLES: Vehicle[] = [
    { name: "EAST", mode: "train", path: RAIL[0], from: 0.1, speed: 0.12 },
    { name: "EAST", mode: "train", path: RAIL[0], from: 0.62, speed: 0.1 },
    { name: "WEST", mode: "train", path: RAIL[1], from: 0.25, speed: 0.11 },
    { name: "STH", mode: "train", path: RAIL[2], from: 0.4, speed: 0.11 },
    { name: "ONE", mode: "train", path: RAIL[3], from: 0.12, speed: 0.12 },
    { name: "25B", mode: "bus", path: ROADS[3], from: 0.2, speed: 0.06 },
    { name: "70", mode: "bus", path: ROADS[2], from: 0.15, speed: 0.07 },
    { name: "25L", mode: "bus", path: ROADS[1], from: 0.5, speed: 0.05 },
    { name: "DEV", mode: "ferry", path: FERRIES[0], from: 0.14, speed: 0.08 },
    { name: "WHK", mode: "ferry", path: FERRIES[1], from: 0.12, speed: 0.07 },
]

export function LiveMap(_: SceneProps) {
    return (
        <div className="layer">
            <PhoneSpot at={{ left: 140, top: 100 }}>
            <motion.div
                initial={{ scale: 0.7, opacity: 0, rotate: -6 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ ...spring, stiffness: 120, damping: 18, delay: D }}
            >
                <Phone screen="#f2efe9">
                    <MapScreen />
                    <StatusBar />
                </Phone>
            </motion.div>
            </PhoneSpot>

            {/* The vehicle's next stop, as its board row. In 9:16 it pops out over the phone's edge. */}
            <motion.div
                data-audit={VERTICAL ? "overlay" : undefined}
                style={{
                    position: "absolute",
                    left: VERTICAL ? 600 : 610,
                    top: VERTICAL ? 1260 : 330,
                    width: 430,
                    zIndex: 10,
                    borderRadius: 16,
                    background: C.card,
                    border: `1px solid ${C.border}`,
                    boxShadow: "0 30px 60px rgba(13,26,18,0.18)",
                    overflow: "hidden",
                }}
                initial={{ opacity: 0, scale: 0.6, x: -80 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                transition={{ ...spring, delay: D + 2.1 }}
            >
                <div style={{ ...T.cardTitle, color: C.foreground, padding: "12px 14px 8px" }}>Panmure</div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px 12px", borderTop: `1px solid ${C.border}` }}>
                    <div style={{ minWidth: 44 }}>
                        <RouteBadge name="EAST" />
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ ...T.bodyMedium, color: C.foreground }}>Manukau</div>
                        <div style={{ ...T.meta, color: C.mutedForeground, display: "flex", gap: 10, whiteSpace: "nowrap" }}>
                            <span>2 stops away</span>
                            <span>6 cars</span>
                            <span>Seats free</span>
                        </div>
                    </div>
                    <Rss size={11} color={C.live} strokeWidth={2.6} />
                    <span style={{ ...T.minutes, color: C.live }}>4 min</span>
                </div>
            </motion.div>

            <div style={copySpot({ left: 1110, top: 330, width: 740 })}>
                <FadeUp delay={D + 0.2} className="eyebrow">
                    <LiveDot /> Live map
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.3}
                    lines={["Watch it all", <span className="grad-text">move.</span>]}
                />
                <FadeUp delay={D + 0.7} className="sub" style={{ marginTop: 36, width: 680 }}>
                    Every train, bus and ferry, live on the map. See where it really is, not where the timetable says.
                </FadeUp>
            </div>
        </div>
    )
}

function MapScreen() {
    return (
        <div style={{ position: "absolute", inset: 0 }}>
            <svg width={394} height={854} style={{ position: "absolute", inset: 0 }}>
                {/* Parks */}
                <path d="M 150 600 C 190 580, 230 610, 220 660 C 200 700, 150 690, 140 650 Z" fill="#cfe8c4" />
                <path d="M 20 420 C 50 400, 90 410, 85 450 C 70 480, 30 470, 20 450 Z" fill="#cfe8c4" />
                <path d="M 0 700 C 60 690, 90 760, 70 854 L 0 854 Z" fill="#a9d3f2" />
                {/* Streets */}
                {Array.from({ length: 14 }).map((_, i) => (
                    <motion.line
                        key={`h${i}`}
                        x1={-20}
                        x2={414}
                        y1={i * 64 + 20}
                        y2={i * 64 - 20}
                        stroke="#ffffff"
                        strokeWidth={2}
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
                        stroke="#ffffff"
                        strokeWidth={2}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, ease, delay: D + 0.25 + i * 0.03 }}
                    />
                ))}
                {ROADS.map((d, i) => (
                    <motion.path
                        key={"edge" + d}
                        d={d}
                        stroke="#dcd5c9"
                        strokeWidth={10}
                        fill="none"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1, ease, delay: D + 0.3 + i * 0.06 }}
                    />
                ))}
                {ROADS.map((d, i) => (
                    <motion.path
                        key={d}
                        d={d}
                        stroke="#ffffff"
                        strokeWidth={7}
                        fill="none"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1, ease, delay: D + 0.3 + i * 0.06 }}
                    />
                ))}
                {/* Rail, drawn the way the base map draws it: grey with ties */}
                {RAIL.map((d, i) => (
                    <g key={d}>
                        <motion.path
                            d={d}
                            stroke="#9aa0a6"
                            strokeWidth={3}
                            fill="none"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 1.1, ease, delay: D + 0.5 + i * 0.1 }}
                        />
                        <motion.path
                            d={d}
                            stroke="#9aa0a6"
                            strokeWidth={7}
                            strokeDasharray="1.5 7"
                            fill="none"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.5, delay: D + 1.3 + i * 0.1 }}
                        />
                    </g>
                ))}
                {/* The harbour sits over the street grid; ferry routes cross it */}
                <path d={WATER} fill="#a9d3f2" />
                {FERRIES.map((d, i) => (
                    <motion.path
                        key={d}
                        d={d}
                        stroke="#5d9ccc"
                        strokeWidth={2.5}
                        strokeDasharray="6 6"
                        fill="none"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1, ease, delay: D + 0.6 + i * 0.1 }}
                    />
                ))}
                <motion.text
                    x={110}
                    y={124}
                    textAnchor="middle"
                    fill="#4a86b8"
                    style={{ ...font.medium, fontSize: 11, letterSpacing: "0.1em", fontStyle: "italic" }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6, delay: D + 0.8 }}
                >
                    WAITEMATĀ HARBOUR
                </motion.text>
                {SUBURBS.map((s, i) => (
                    <motion.text
                        key={s.name}
                        x={s.x}
                        y={s.y}
                        textAnchor="middle"
                        fill="#8a8f96"
                        style={{ ...font.semibold, fontSize: 10, letterSpacing: "0.12em" }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.6, delay: D + 0.8 + i * 0.08 }}
                    >
                        {s.name}
                    </motion.text>
                ))}
            </svg>

            {STATIONS.map(([x, y], i) => (
                <motion.div
                    key={i}
                    style={{ position: "absolute", left: x - 17, top: y - 17 }}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 16, delay: D + 1.1 + i * 0.05 }}
                >
                    <StopMarker />
                </motion.div>
            ))}

            {BUS_STOPS.map(([x, y], i) => (
                <motion.div
                    key={"bus" + i}
                    style={{ position: "absolute", left: x - 14, top: y - 14 }}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 16, delay: D + 1.2 + i * 0.05 }}
                >
                    <StopMarker major={false} mode="bus" />
                </motion.div>
            ))}
            <motion.div
                style={{ position: "absolute", left: TERMINAL[0] - 17, top: TERMINAL[1] - 17 }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 16, delay: D + 1.05 }}
            >
                <StopMarker mode="ferry" />
            </motion.div>

            {/* Vehicles ride the same paths with CSS offset-path, staying upright */}
            {VEHICLES.map((v, i) => (
                <motion.div
                    key={i}
                    style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        offsetPath: `path("${v.path}")`,
                        offsetRotate: "0deg",
                        offsetAnchor: "center",
                        zIndex: 2,
                    }}
                    initial={{ offsetDistance: `${v.from * 100}%`, scale: 0 }}
                    animate={{ offsetDistance: `${Math.min(1, v.from + v.speed * 5.5) * 100}%`, scale: 1 }}
                    transition={{
                        offsetDistance: { duration: 5.5, ease: "linear", delay: D + 0.4 },
                        scale: { type: "spring", stiffness: 400, damping: 15, delay: D + 1.4 + i * 0.07 },
                    }}
                >
                    <VehicleTag name={v.name} mode={v.mode} />
                </motion.div>
            ))}

            {/* You are here */}
            <motion.div
                style={{ position: "absolute", left: 112, top: 452, zIndex: 1 }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ ...spring, delay: D + 1.6 }}
            >
                <div style={{ width: 20, height: 20, borderRadius: 10, background: "#0a84ff", border: "3px solid #fff", boxShadow: "0 0 0 8px rgba(10,132,255,0.2)" }} />
            </motion.div>

            {/* Top bar: Stops / Vehicles, then filter and settings */}
            <motion.div
                style={{ position: "absolute", top: 62, left: 16, right: 16, display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 4 }}
                initial={{ y: -80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.7, ease, delay: D + 0.7 }}
            >
                <div style={{ display: "flex", padding: 3, borderRadius: 22, background: C.card + "EE", border: `0.5px solid ${C.border}` }}>
                    {["Stops", "Vehicles"].map((m) => (
                        <div
                            key={m}
                            style={{
                                ...font.medium,
                                fontSize: 14,
                                padding: "9px 16px",
                                borderRadius: 19,
                                background: m === "Vehicles" ? C.primary : "transparent",
                                color: m === "Vehicles" ? C.primaryForeground : C.foreground,
                            }}
                        >
                            {m}
                        </div>
                    ))}
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                    <GlassButton icon={ListFilter} size={40} />
                    <GlassButton icon={Settings} size={40} />
                </div>
            </motion.div>

            <motion.div
                style={{ position: "absolute", right: 16, bottom: 104, zIndex: 4 }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ ...spring, delay: D + 1 }}
            >
                <GlassButton icon={LocateFixed} size={44} />
            </motion.div>

            <motion.div initial={{ y: 120 }} animate={{ y: 0 }} transition={{ duration: 0.8, ease, delay: D + 0.8 }}>
                <TabBar selected="Map" />
            </motion.div>
        </div>
    )
}
