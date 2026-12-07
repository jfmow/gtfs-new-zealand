import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, ChevronRight, Rss, Search, Settings, Star } from "lucide-react"
import type { SceneProps } from "../App"
import { CUES, D } from "../timeline"
import { Breakout, copySpot, ease, rise, FadeUp, LiveDot, Phone, PhoneSpot, RevealLines, RISE, StatusBar, useStep } from "../ui"
import { C, GlassButton, RouteBadge, T, TabBar, font, type RouteName } from "../app-ui"

// The Home tab ("Boards"): greeting, the Go bar, then "Your stops" - one
// train station, the ferry terminal and a bus stop, each a MiniBoard.

type Row = { route: RouteName; to: string; mins: number[]; live?: boolean }
type Board = { name: string; star: string; rows: Row[] }

/** Each row's countdown before the first beat, then after each of BEATS. */
const BOARDS: Board[] = [
    {
        name: "Waitematā",
        star: "#f59e0b",
        rows: [
            { route: "E-W", to: "Manukau", mins: [2, 1, 1, 0], live: true },
            { route: "E-W", to: "Swanson", mins: [5, 4, 4, 4], live: true },
            { route: "S-C", to: "Pukekohe", mins: [9, 8, 8, 8] },
        ],
    },
    {
        name: "Downtown Ferry Terminal",
        star: "#0ea5e9",
        rows: [
            { route: "DEV", to: "Devonport", mins: [3, 2, 2, 2], live: true },
            { route: "MTIA", to: "Waiheke Island", mins: [11, 10, 10, 10] },
        ],
    },
    {
        name: "Wellesley Street",
        star: "#8b5cf6",
        rows: [
            { route: "OUT", to: "St Lukes", mins: [1, 1, 0, 0], live: true },
            { route: "25B", to: "Blockhouse Bay", mins: [4, 3, 3, 3], live: true },
            { route: "NX2", to: "Albany Station", mins: [7, 6, 6, 6] },
        ],
    },
]

const BEATS = [...CUES.departures.ticks]

export function Departures({ local }: SceneProps) {
    const step = useStep(local, BEATS) + 1
    return (
        <div className="layer">
            <div style={copySpot({ left: 170, top: 300, width: 900 })}>
                <FadeUp delay={D} className="eyebrow">
                    <LiveDot /> Live departures
                </FadeUp>
                <RevealLines
                    className="headline"
                    style={{ marginTop: 28 }}
                    delay={D + 0.1}
                    lines={["Know when it's", <span className="accent">really coming.</span>]}
                />
                <FadeUp delay={D + 0.5} className="sub" style={{ marginTop: 36, width: 760 }}>
                    Live countdowns for every train, bus and ferry you take, right on your home screen.
                </FadeUp>
            </div>

            <PhoneSpot at={{ left: 1230, top: 100 }}>
            <motion.div
                style={{ perspective: 1600 }}
                initial={{ y: RISE, rotate: 8 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ ...rise, delay: D + 0.05 }}
            >
                <Phone>
                    <StatusBar time="8:42" />
                    <Home local={local} />
                </Phone>
            </motion.div>
            {/* The station's board lifts out of the screen, its countdowns still ticking */}
            <Breakout local={local} show={CUES.departures.breakout} from={{ x: 29, y: 290 }} at={{ x: -95, y: 330 }} width={300}>
                <div style={{ padding: 2 }}>
                    <MiniBoard board={BOARDS[0]} step={step} bare />
                </div>
            </Breakout>
            </PhoneSpot>
        </div>
    )
}

function Home({ local }: SceneProps) {
    const step = useStep(local, BEATS) + 1
    return (
        <div style={{ paddingTop: 59 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 16px 0" }}>
                <div
                    style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        height: 44,
                        padding: "0 14px",
                        borderRadius: 16,
                        border: `1px solid ${C.border}`,
                        background: C.background,
                    }}
                >
                    <Search size={14} color={C.mutedForeground} strokeWidth={2.4} />
                    <span style={{ ...T.body, color: C.mutedForeground }}>Where to?</span>
                </div>
                <GlassButton icon={Settings} size={40} />
            </div>

            <div style={{ padding: "8px 16px 0" }}>
                <div style={{ ...font.semibold, fontSize: 24, color: C.foreground, marginTop: 4 }}>Good morning</div>
                <div style={{ ...T.meta, color: C.mutedForeground, marginTop: 2 }}>Monday 7 December · Auckland</div>

                {/* The Go bar: the next way to a saved place */}
                <motion.div
                    style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 12, background: C.primary, marginTop: 16 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease, delay: D + 0.4 }}
                >
                    <div style={{ width: 34, height: 34, borderRadius: 17, background: C.primaryForeground, display: "grid", placeItems: "center", flex: "none" }}>
                        <ArrowRight size={18} color={C.primary} strokeWidth={2.5} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ ...T.bodyMedium, flex: 1, color: C.primaryForeground }}>Go to Work</span>
                            <span style={{ ...T.metaMedium, color: C.primaryForeground }}>{step >= 2 ? "Leave in 3 min" : "Leave in 4 min"}</span>
                        </div>
                        <span style={{ ...T.meta, color: C.primaryForeground, opacity: 0.85, whiteSpace: "nowrap" }}>E-W 8:47am from Waitematā · arrive 9:09am</span>
                    </div>
                </motion.div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 22, marginBottom: 10 }}>
                    <span style={{ ...T.cardTitle, color: C.foreground }}>Your stops</span>
                    <span style={{ ...T.metaMedium, color: C.mutedForeground }}>Edit</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {BOARDS.map((b, i) => (
                        <motion.div
                            key={b.name}
                            initial={{ opacity: 0, y: 40 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, ease, delay: D + 0.5 + i * 0.1 }}
                        >
                            <MiniBoard board={b} step={step} />
                        </motion.div>
                    ))}
                </div>
            </div>
            <TabBar selected="Home" />
        </div>
    )
}

/** `MiniBoard`: star tile, stop name, chevron; then compact `DepartureRow`s. */
function MiniBoard({ board, step, bare }: { board: Board; step: number; bare?: boolean }) {
    return (
        <div style={bare ? { paddingBottom: 3 } : { borderRadius: 16, border: `1px solid ${C.border}`, background: C.card, overflow: "hidden", paddingBottom: 3, boxShadow: "0 1px 1.5px rgba(0,0,0,0.05)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px 8px" }}>
                <div style={{ width: 24, height: 24, borderRadius: 7, background: board.star + "2E", display: "grid", placeItems: "center", flex: "none" }}>
                    <Star size={10} color={board.star} fill={board.star} />
                </div>
                <span style={{ ...T.cardTitle, flex: 1, color: C.foreground, whiteSpace: "nowrap" }}>{board.name}</span>
                <ChevronRight size={12} color={C.mutedForeground + "B3"} strokeWidth={2.6} />
            </div>
            {board.rows.map((r) => (
                <div key={r.route + r.to} style={{ borderTop: `1px solid ${C.border}`, marginLeft: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px 9px 0" }}>
                        <div style={{ minWidth: 40 }}>
                            <RouteBadge name={r.route} size={11} />
                        </div>
                        <span style={{ ...T.body, flex: 1, color: C.foreground, whiteSpace: "nowrap" }}>{r.to}</span>
                        {r.live && <Rss size={11} color={C.live} strokeWidth={2.6} />}
                        <Countdown mins={r.mins[step]} live={!!r.live} />
                    </div>
                </div>
            ))}
        </div>
    )
}

function Countdown({ mins, live }: { mins: number; live: boolean }) {
    const label = mins < 1 ? "Now" : `${mins} min`
    return (
        <div style={{ height: 20, overflow: "hidden", position: "relative" }}>
            <AnimatePresence initial={false} mode="popLayout">
                <motion.div
                    key={label}
                    style={{ ...T.minutes, fontSize: 15, lineHeight: "20px", color: live ? C.live : C.foreground, whiteSpace: "nowrap" }}
                    initial={{ y: 20 }}
                    animate={{ y: 0 }}
                    exit={{ y: -20 }}
                    transition={{ duration: 0.4, ease }}
                >
                    {label}
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
