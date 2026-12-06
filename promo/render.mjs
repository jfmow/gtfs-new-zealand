// Renders the built promo (dist/) to out/transit-promo.mp4, one frame at a time.
// Usage: npm run render  [-- --fps 60] [-- --frames 1,90,200 to dump stills instead]
//        [-- --format vertical for the 9:16 cut, written to out/transit-promo-vertical.mp4]
import { spawn } from "node:child_process"
import { existsSync, mkdirSync } from "node:fs"
import { preview } from "vite"
import { chromium } from "playwright"

const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`)
    return i > -1 ? process.argv[i + 1] : fallback
}
const fps = Number(arg("fps", 30))
const stills = arg("frames")?.split(",").map(Number)
const vertical = arg("format") === "vertical"
const [width, height] = vertical ? [1080, 1920] : [1920, 1080]
const name = vertical ? "transit-promo-vertical" : "transit-promo"

mkdirSync("out", { recursive: true })
const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: "warn" })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
page.on("pageerror", (e) => console.error("page error:", e.message))
await page.goto(`http://localhost:4179/?render${vertical ? "&format=vertical" : ""}`)
await page.waitForFunction(() => "__frame" in window)
await page.evaluate(() => window.__fontsReady)
await page.evaluate(() => document.fonts.ready)
await page.waitForFunction(() => [...document.images].every((i) => i.complete))

const duration = await page.evaluate(() => window.__PROMO_DURATION)
const total = Math.round(duration * fps)

// Advance Motion's clock, let React commit whatever that changed, then draw again.
const step = (ms) =>
    page.evaluate(async (ms) => {
        window.__frame(ms)
        await new Promise((r) => setTimeout(r, 0))
        await new Promise((r) => setTimeout(r, 0))
        window.__frame(ms)
    }, ms)

if (stills) {
    let f = 0
    for (const target of [...stills].sort((a, b) => a - b)) {
        for (; f <= target; f++) await step((f * 1000) / fps)
        await page.screenshot({ path: `out/${vertical ? "v-" : ""}frame-${String(target).padStart(4, "0")}.png` })
        console.log("still", target)
    }
} else {
    // The soundtrack comes from `npm run audio`; without it the video is silent.
    const audio = existsSync("public/soundtrack.wav")
        ? ["-i", "public/soundtrack.wav", "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "256k", "-shortest"]
        : (console.warn("no public/soundtrack.wav: rendering without sound"), [])
    const ffmpeg = spawn(
        "ffmpeg",
        ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
         ...audio,
         "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
         `out/${name}.mp4`],
        { stdio: ["pipe", "inherit", "inherit"] },
    )
    for (let f = 0; f < total; f++) {
        await step((f * 1000) / fps)
        const jpg = await page.screenshot({ type: "jpeg", quality: 95 })
        if (!ffmpeg.stdin.write(jpg)) await new Promise((r) => ffmpeg.stdin.once("drain", r))
        if (f % fps === 0) process.stdout.write(`\r${f}/${total} frames`)
    }
    ffmpeg.stdin.end()
    await new Promise((r) => ffmpeg.on("close", r))
    console.log(`\nwrote out/${name}.mp4 (${total} frames @ ${fps}fps)`)
}

await browser.close()
server.httpServer.close()
