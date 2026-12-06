import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { MotionGlobalConfig, processFrame } from "motion/react"
import { App } from "./App"
import { TOTAL } from "./timeline"
import "./styles.css"

// ?render puts Motion on a clock the renderer drives one frame at a time,
// so the exported video has no dropped or uneven frames.
const params = new URLSearchParams(location.search)
const render = params.has("render")

const root = createRoot(document.getElementById("root")!)

if (render) {
    // Mount on the first frame the renderer asks for, so nothing animates
    // on its own while the page loads.
    MotionGlobalConfig.useManualTiming = true
    const start = 1000
    let mounted = false
    Object.assign(window, {
        __PROMO_DURATION: TOTAL,
        __frame: (ms: number) => {
            if (!mounted) {
                mounted = true
                processFrame(start)
                flushSync(() => root.render(<App loop={false} />))
            }
            processFrame(start + ms)
        },
    })
} else {
    root.render(<App loop />)
}
