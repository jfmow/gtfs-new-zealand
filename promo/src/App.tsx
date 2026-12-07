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
import { Background, Grain } from "./ui"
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
                <Grain />
            </div>
        </div>
    )
}

/**
 * Each cut is a focus pull: the old scene falls back and blurs out as the new
 * one comes forward out of a blur, crossing at CUT, on the downbeat.
 */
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
    const t = { delay: WIPE.delay, duration: WIPE.duration, ease: [0.65, 0, 0.35, 1] as const }
    return (
        <motion.div
            className="layer"
            initial={index === 0 ? false : { opacity: 0, scale: 1.12, filter: "blur(28px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: t }}
            exit={{ opacity: 0, scale: 0.9, filter: "blur(24px)", transition: { ...t, delay: WIPE.delay - 0.05 } }}
        >
            {children(local)}
        </motion.div>
    )
}
