// Checks every part of the promo for text or images that are cut off: clipped by a
// container, hanging off the frame, or overlapping a phone they aren't on.
// Prints each problem once, with the time ranges it shows for.
//
//   npm run build && node audit.mjs [--step 0.0667] [--format vertical]
import { preview } from "vite"
import { chromium } from "playwright"

const argOf = (name, fallback) => (process.argv.includes(`--${name}`) ? Number(process.argv[process.argv.indexOf(`--${name}`) + 1]) : fallback)
const step = argOf("step", 1 / 15)
const vertical = process.argv.includes("vertical")
const server = await preview({ preview: { port: 4181, strictPort: true }, logLevel: "warn" })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: vertical ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } })
await page.goto(`http://localhost:4181/?render${vertical ? "&format=vertical" : ""}`)
await page.waitForFunction(() => "__frame" in window)
await page.evaluate(() => window.__fontsReady)
const duration = await page.evaluate(() => window.__PROMO_DURATION)
if (!duration) throw new Error("page did not report its duration")

/** Runs in the page: what is visibly cut off right now. */
function inspect() {
    const stage = document.querySelector(".stage").getBoundingClientRect()
    const opacityOf = (el) => {
        let o = 1
        for (let e = el; e && e !== document.body; e = e.parentElement) {
            const cs = getComputedStyle(e)
            if (cs.display === "none" || cs.visibility === "hidden") return 0
            o *= Number(cs.opacity)
        }
        return o
    }
    const ctx = document.createElement("canvas").getContext("2d")
    /**
     * The box the letters actually cover. A text range's box is the font's whole
     * ascent and descent, which is taller than the glyphs (much taller for Bebas
     * Neue), so measure the ink with canvas and place it on the baseline.
     */
    const inkRect = (el, r, text) => {
        const cs = getComputedStyle(el)
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing
        const m = ctx.measureText(text.trim())
        const lines = Math.max(1, Math.round(r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)))
        const lineBox = r.height / lines
        const pad = (lineBox - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2
        const baseline = r.top + pad + m.fontBoundingBoxAscent
        const lastBaseline = baseline + (lines - 1) * lineBox
        return {
            left: r.left,
            right: r.right,
            top: baseline - m.actualBoundingBoxAscent,
            bottom: lastBaseline + m.actualBoundingBoxDescent,
            width: r.width,
            height: lastBaseline + m.actualBoundingBoxDescent - (baseline - m.actualBoundingBoxAscent),
        }
    }
    // Only phones that can be seen: the next scene's phone is mounted invisibly during the wipe.
    const phones = [...document.querySelectorAll("[data-audit=phone]")].filter((el) => opacityOf(el) > 0.15).map((el) => ({ el, r: el.getBoundingClientRect() }))
    const out = []
    const label = (el, text) => {
        const scene = el.closest(".layer")?.parentElement?.querySelector(".layer") ? "" : ""
        return (text || el.getAttribute("src") || el.tagName).trim().slice(0, 40) + scene
    }
    const check = (el, r, text) => {
        if (r.width < 2 || r.height < 2) return
        if (opacityOf(el) < 0.15) return
        const name = label(el, text)
        const slack = 1.5
        // Off the frame
        if (r.left < stage.left - slack || r.right > stage.right + slack || r.top < stage.top - slack || r.bottom > stage.bottom + slack) {
            const inside = r.right > stage.left && r.left < stage.right && r.bottom > stage.top && r.top < stage.bottom
            if (inside) out.push(`OFF-FRAME  ${name}`)
        }
        // Clipped by a container that hides overflow (masks, cards, phone screens)
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
            const cs = getComputedStyle(a)
            if (cs.overflow === "visible" && cs.overflowX === "visible" && cs.overflowY === "visible") continue
            const ar = a.getBoundingClientRect()
            const cut = r.left < ar.left - slack || r.right > ar.right + slack || r.top < ar.top - slack || r.bottom > ar.bottom + slack
            const showing = r.right > ar.left && r.left < ar.right && r.bottom > ar.top && r.top < ar.bottom
            if (cut && showing) {
                out.push(`CLIPPED    ${name}  (by ${a.className || a.tagName.toLowerCase()}${a.dataset.audit ? " " + a.dataset.audit : ""})`)
                break
            }
        }
        // Over a phone it isn't part of
        for (const p of phones) {
            if (p.el.contains(el)) continue
            const ix = Math.min(r.right, p.r.right) - Math.max(r.left, p.r.left)
            const iy = Math.min(r.bottom, p.r.bottom) - Math.max(r.top, p.r.top)
            if (ix > 4 && iy > 4 && !el.closest("[data-audit=overlay]")) out.push(`OVER-PHONE ${name}`)
        }
    }
    const walker = document.createTreeWalker(document.querySelector(".stage"), NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim()) continue
        const range = document.createRange()
        range.selectNodeContents(n)
        check(n.parentElement, inkRect(n.parentElement, range.getBoundingClientRect(), n.textContent), n.textContent)
    }
    for (const img of document.querySelectorAll(".stage img")) check(img, img.getBoundingClientRect())
    return [...new Set(out)]
}

const seen = new Map() // problem -> [[from, to], ...]
for (let t = 0; t < duration; t += step) {
    const found = await page.evaluate(
        async ([ms, fn]) => {
            window.__frame(ms)
            await new Promise((r) => setTimeout(r, 0))
            await new Promise((r) => setTimeout(r, 0))
            window.__frame(ms)
            return eval(`(${fn})`)()
        },
        [t * 1000, inspect.toString()],
    )
    for (const p of found) {
        const ranges = seen.get(p) ?? []
        const last = ranges[ranges.length - 1]
        if (last && t - last[1] <= step * 1.5) last[1] = t
        else ranges.push([t, t])
        seen.set(p, ranges)
    }
}

const fmt = (r) => r.map(([a, b]) => (b - a < 0.01 ? `${a.toFixed(2)}` : `${a.toFixed(2)}–${b.toFixed(2)}`)).join(", ")
const minLength = argOf("min", 0)
for (const [p, ranges] of [...seen].sort((a, b) => a[1][0][0] - b[1][0][0])) {
    const long = ranges.filter(([a, b]) => b - a >= minLength)
    if (long.length) console.log(`${p.padEnd(80)} ${fmt(long)}`)
}
console.log(`checked ${Math.ceil(duration / step)} frames`)
await browser.close()
server.httpServer.close()
