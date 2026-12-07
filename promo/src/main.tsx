import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { useRef, useState } from "react"
import { MotionGlobalConfig, processFrame } from "motion/react"
import { App } from "./App"
import { TOTAL } from "./timeline"
import "@fontsource/figtree/500.css"
import "@fontsource/figtree/600.css"
import "@fontsource/figtree/700.css"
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
        // Fonts load only once text uses them; load them all (and the phone frame) before the first frame.
        __fontsReady: Promise.all([
            ...['500 10px Figtree', '600 10px Figtree', '700 10px Figtree', '400 10px Geist', '500 10px Geist', '600 10px Geist', '700 10px Geist', '500 10px "Geist Mono"'].map((f) =>
                document.fonts.load(f),
            ),
            Object.assign(new Image(), { src: "/iphone-16.png" }).decode(),
        ]),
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
    root.render(<Preview />)
}

/**
 * Browsers only play sound after a click, so the preview loops silently until
 * "Play with sound" restarts the picture and the soundtrack together.
 */
function Preview() {
    const [run, setRun] = useState(0)
    const audio = useRef<HTMLAudioElement>(null)
    const start = () => {
        const a = audio.current!
        a.currentTime = 0
        void a.play()
        setRun((r) => r + 1)
    }
    return (
        <>
            <App key={run} loop />
            <audio ref={audio} src="./soundtrack.wav" loop preload="auto" />
            <button className="play" onClick={start}>
                {run ? "↻ Restart" : "▶ Play with sound"}
            </button>
        </>
    )
}
