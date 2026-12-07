import { useEffect, useState, type ComponentType } from "react"
import {
    AnimatePresence,
    motion,
    useMotionValueEvent,
    useTime,
    useTransform,
    type MotionValue,
} from "motion/react"
import { SCENES, STARTS, TOTAL, WIPE } from "./timeline"
import { H, VERTICAL, W } from "./format"
import { Background } from "./ui"
import { Intro } from "./scenes/Intro"
import { Hook } from "./scenes/Hook"
import { Departures } from "./scenes/Departures"
import { LiveMap } from "./scenes/LiveMap"
import { Planner } from "./scenes/Planner"
import { LockScreen } from "./scenes/LockScreen"
import { Regions } from "./scenes/Regions"
import { Outro } from "./scenes/Outro"

export type SceneProps = { local: MotionValue<number> }

const COMPONENTS: Record<string, ComponentType<SceneProps>> = {
    intro: Intro,
    hook: Hook,
    departures: Departures,
    map: LiveMap,
    planner: Planner,
    lock: LockScreen,
    regions: Regions,
    outro: Outro,
}

function sceneAt(s: number) {
    let i = 0
    while (i + 1 < STARTS.length && s >= STARTS[i + 1]) i++
    return i
}

/** Scales the fixed-size stage to fit the window. */
function useFit() {
    const [scale, setScale] = useState(1)
    useEffect(() => {
        const fit = () => setScale(Math.min(innerWidth / W, innerHeight / H))
        fit()
        addEventListener("resize", fit)
        return () => removeEventListener("resize", fit)
    }, [])
    return scale
}

export function App({ loop }: { loop: boolean }) {
    const time = useTime()
    // Seconds into the promo: wraps when looping, holds on the last frame otherwise.
    const seconds = useTransform(time, (ms) => {
        const s = ms / 1000
        return loop ? s % TOTAL : Math.min(s, TOTAL - 0.001)
    })
    const [index, setIndex] = useState(0)
    useMotionValueEvent(seconds, "change", (s) => {
        const next = sceneAt(s)
        if (next !== index) setIndex(next)
    })
    const scale = useFit()
    const scene = SCENES[index]
    const Scene = COMPONENTS[scene.id]

    return (
        <div className="viewport">
            <div className={VERTICAL ? "stage vertical" : "stage"} style={{ width: W, height: H, transform: `scale(${scale})` }}>
                <Background seconds={seconds} />
                <AnimatePresence>
                    <SceneHost key={`${scene.id}`} index={index} seconds={seconds}>
                        {(local) => <Scene local={local} />}
                    </SceneHost>
                </AnimatePresence>
                <AnimatePresence>{index > 0 && <Wipe key={index} />}</AnimatePresence>
            </div>
        </div>
    )
}

function SceneHost({
    index,
    seconds,
    children,
}: {
    index: number
    seconds: MotionValue<number>
    children: (local: MotionValue<number>) => React.ReactNode
}) {
    const local = useTransform(seconds, (s) => s - STARTS[index])
    const cut = { delay: 0.42, duration: 0.04 }
    return (
        <motion.div
            className="layer"
            initial={{ opacity: index === 0 ? 1 : 0 }}
            animate={{ opacity: 1, transition: cut }}
            exit={{ opacity: 0, transition: cut }}
        >
            {children(local)}
        </motion.div>
    )
}

/** A band in the app's green that sweeps across every cut. */
function Wipe() {
    return (
        <motion.div
            style={{
                position: "absolute",
                top: -200,
                left: 0,
                width: 4500,
                height: H + 400,
                display: "flex",
                skewX: -14,
                zIndex: 50,
                pointerEvents: "none",
            }}
            // The band is skewed, so it travels far enough that its slanted edges clear the frame.
            initial={{ x: VERTICAL ? -5100 : -4800 }}
            animate={{ x: VERTICAL ? 1600 : 2300 }}
            exit={{ opacity: 0, transition: { duration: 0 } }}
            // It starts a beat late and moves fast, so it still covers the frame at the cut (0.45 s in).
            transition={{ duration: WIPE.duration, delay: WIPE.delay, ease: [0.76, 0, 0.24, 1] }}
        >
            <div style={{ width: 70, background: "var(--muted-bg)" }} />
            <div style={{ width: 30 }} />
            <div style={{ flex: 1, background: "var(--primary)" }} />
            <div style={{ width: 120, background: "var(--muted-bg)" }} />
        </motion.div>
    )
}
