import { useEffect, useState, type ComponentType } from "react"
import {
    AnimatePresence,
    motion,
    useMotionValueEvent,
    useTime,
    useTransform,
    type MotionValue,
} from "motion/react"
import { SCENES, STARTS, TOTAL } from "./timeline"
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

/** Scales the fixed 1920×1080 stage to fit the window. */
function useFit() {
    const [scale, setScale] = useState(1)
    useEffect(() => {
        const fit = () => setScale(Math.min(innerWidth / 1920, innerHeight / 1080))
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
            <div className="stage" style={{ transform: `scale(${scale})` }}>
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

/** A train-coloured band that sweeps across every cut. */
function Wipe() {
    return (
        <motion.div
            style={{
                position: "absolute",
                top: -200,
                left: 0,
                width: 3000,
                height: 1480,
                display: "flex",
                skewX: -14,
                zIndex: 50,
                pointerEvents: "none",
            }}
            initial={{ x: -3300 }}
            animate={{ x: 2300 }}
            exit={{ opacity: 0, transition: { duration: 0 } }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
        >
            <div style={{ width: 90, background: "var(--cyan)" }} />
            <div style={{ width: 40 }} />
            <div style={{ width: 160, background: "var(--orange)" }} />
            <div style={{ flex: 1, background: "linear-gradient(90deg, var(--pink), #c81f5a 60%, var(--purple))" }} />
            <div style={{ width: 160, background: "var(--lilac)" }} />
        </motion.div>
    )
}
