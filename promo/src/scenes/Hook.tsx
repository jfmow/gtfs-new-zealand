import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react"
import type { SceneProps } from "../App"
import { D } from "../timeline"
import { ease, useStep } from "../ui"
import { VERTICAL } from "../format"

const WORDS = ["Never", "miss", "your"]
/** The last word spins through the modes before landing on "ride". */
const SLOT = ["train", "bus", "ferry", "ride"]
export const SLOT_AT = [D + 1.0, D + 1.25, D + 1.5]
export const TRAIN_AT = D + 1.72

const CAR = 460
const GAP = 14
/** Width of the four cars, nose to tail. */
const CARS = CAR * 4 + GAP * 3
/** The streaks trail this far behind the last car. */
const STREAKS = 900
/** The train's height: it runs centred on the line "again." is on (measured once the type has loaded). */
const TRAIN_H = 210
const TRAIN_START = 2000 // fully off the right edge
const TRAIN_END = -(CARS + GAP + STREAKS + 100) // fully off the left edge, streaks too

export function Hook({ local }: SceneProps) {
    const x = useMotionValue(TRAIN_START)
    useEffect(() => {
        const run = animate(x, TRAIN_END, { duration: 1.4, delay: TRAIN_AT, ease: [0.45, 0, 0.55, 1] })
        return () => run.stop()
    }, [x])
    // "again." shows only where the last car has already passed.
    const slot = SLOT[useStep(local, SLOT_AT) + 1]
    const clip = useTransform(x, (v) => `inset(0 0 0 ${Math.max(0, v + CARS)}px)`)
    const again = useRef<HTMLSpanElement>(null)
    const [trainTop, setTrainTop] = useState(VERTICAL ? 1000 : 500)
    useLayoutEffect(() => {
        const measure = () => {
            const el = again.current
            const layer = el?.closest(".layer") as HTMLElement | null
            if (!el || !layer) return
            const r = el.getBoundingClientRect()
            const lr = layer.getBoundingClientRect()
            const k = lr.height / layer.offsetHeight // the preview scales the stage
            setTrainTop((r.top - lr.top + r.height / 2) / k - TRAIN_H / 2)
        }
        measure()
        document.fonts.ready.then(measure)
    }, [])

    return (
        // A slow push in, so the line never sits still once it's all there
        <motion.div className="layer" initial={{ scale: 0.97 }} animate={{ scale: 1.06 }} transition={{ duration: 4.5, ease: "linear" }}>
            <div className="layer" style={{ display: "grid", placeItems: "center" }}>
                <Words show="lead" slot={slot} />
            </div>
            <motion.div className="layer" style={{ display: "grid", placeItems: "center", clipPath: clip }}>
                <Words show="again" slot={slot} againRef={again} />
            </motion.div>
            <SideTrain x={x} top={trainTop} />
        </motion.div>
    )
}

/**
 * The line, laid out the same way twice: once with the words that rise in,
 * once with only "again.", which the train uncovers. The slot's width is
 * measured per word and animated, so the line re-centres smoothly and both
 * copies stay in step.
 */
function Words({ show, slot, againRef }: { show: "lead" | "again"; slot: string; againRef?: React.Ref<HTMLSpanElement> }) {
    const lead = show === "lead"
    const hide = (on: boolean) => ({ opacity: on ? 1 : 0 })
    const measure = useRef<HTMLSpanElement>(null)
    const [widths, setWidths] = useState<Record<string, number>>({})
    useLayoutEffect(() => {
        const read = () => {
            const spans = [...(measure.current?.children ?? [])] as HTMLElement[]
            setWidths(Object.fromEntries(spans.map((el) => [el.textContent!, el.offsetWidth])))
        }
        read()
        document.fonts.ready.then(read)
    }, [])
    return (
        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                // 9:16 stacks the line in three: NEVER MISS / YOUR TRAIN / AGAIN.
                gap: VERTICAL ? "0 36px" : "0 46px",
                width: VERTICAL ? 940 : 1600,
                fontSize: VERTICAL ? 150 : 190,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                lineHeight: 1.08,
            }}
        >
            <span ref={measure} aria-hidden style={{ position: "absolute", visibility: "hidden", whiteSpace: "nowrap" }}>
                {SLOT.map((w) => (
                    <span key={w} style={{ display: "inline-block", paddingRight: w === "ride" ? 10 : 0 }}>
                        {w}
                    </span>
                ))}
            </span>
            {WORDS.map((w, i) => (
                <span className="mask" key={w} style={hide(lead)}>
                    <motion.span
                        style={{ display: "inline-block" }}
                        initial={lead ? { y: "105%", rotate: 6 } : false}
                        animate={{ y: "0%", rotate: 0 }}
                        transition={{ duration: 0.7, ease, delay: D + i * 0.12 }}
                    >
                        {w}
                    </motion.span>
                </span>
            ))}
            {/* The slot: each mode rolls up out of the mask as the next rolls in */}
            <motion.span
                className="mask"
                style={{ ...hide(lead), position: "relative", height: "1.26em", marginBottom: "-0.18em", flex: "none" }}
                initial={false}
                animate={{ width: widths[slot] ?? "auto" }}
                transition={{ duration: 0.22, ease }}
            >
                <AnimatePresence initial={false}>
                    <motion.span
                        key={slot}
                        className={slot === "ride" ? "accent" : undefined}
                        style={{ position: "absolute", left: 0, top: 0, display: "inline-block", whiteSpace: "nowrap", paddingRight: slot === "ride" ? 10 : 0 }}
                        initial={slot === "train" ? (lead ? { y: "105%", rotate: 6 } : false) : { y: "105%" }}
                        animate={{ y: "0%", rotate: 0 }}
                        exit={{ y: "-105%", transition: { duration: 0.22, ease } }}
                        transition={slot === "train" ? { duration: 0.7, ease, delay: D + 3 * 0.12 } : { duration: 0.22, ease }}
                    >
                        {slot}
                    </motion.span>
                </AnimatePresence>
            </motion.span>
            <span className="mask" style={hide(!lead)}>
                <span ref={againRef} className="accent" style={{ display: "inline-block", paddingRight: 10 }}>
                    again.
                </span>
            </span>
        </div>
    )
}

/** A four-car train that tears across the frame and leaves "again." behind it. */
function SideTrain({ x, top }: { x: MotionValue<number>; top: number }) {
    const cars = [0, 1, 2, 3]
    return (
        <motion.div
            style={{
                position: "absolute",
                top,
                left: 0,
                display: "flex",
                alignItems: "flex-end",
                gap: GAP,
                x,
                filter: "drop-shadow(0 30px 40px rgba(13,26,18,0.25))",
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
                            background: `linear-gradient(90deg, ${i % 2 ? "var(--muted)" : "var(--primary)"}, transparent)`,
                            opacity: 0.35,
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
                background: "linear-gradient(180deg, var(--muted-bg) 0 46%, var(--primary) 46% 100%)",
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
                            background: "linear-gradient(180deg, #4b6b5b, var(--primary))",
                            border: "5px solid #c9d6cc",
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
                            background: "linear-gradient(180deg, #4b6b5b, var(--primary))",
                            border: "5px solid #c9d6cc",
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
                            background: "#f6f9f6",
                            boxShadow: "0 0 24px 6px rgba(246,249,246,0.5)",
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
