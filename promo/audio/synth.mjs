// Synthesises the promo's soundtrack (music + sound effects) to public/soundtrack.wav.
// No samples and no dependencies: every sound is made here, so there is nothing to
// license, and every hit is placed from the same timeline the video uses.
//
//   node audio/synth.mjs
import { writeFileSync, mkdirSync } from "node:fs"
import { STARTS, TOTAL, D, BEAT, CUT, WIPE } from "../src/timeline.ts"

const SR = 48000
const LEN = Math.round(TOTAL * SR)
const BAR = BEAT * 4

const S = Object.fromEntries(["intro", "hook", "departures", "map", "planner", "lock", "regions", "outro"].map((id, i) => [id, STARTS[i]]))
/** Seconds of bar `n` (and beat `b` within it). Bar 0 starts at the first cut point. */
const at = (n, b = 0) => CUT + n * BAR + b * BEAT

// ---------------------------------------------------------------- buses

const bus = () => [new Float32Array(LEN), new Float32Array(LEN)]
const drums = bus() // not ducked
const music = bus() // ducked by the kick
const sfx = bus()
const send = bus() // into the reverb
const kicks = [] // times, for side-chain ducking

/** Mixes a mono sound into a bus at time t, with a pan (-1..1) or a per-sample pan function. */
function place(target, t, x, { gain = 1, pan = 0, verb = 0 } = {}) {
    const start = Math.round(t * SR)
    const panAt = typeof pan === "function" ? pan : () => pan
    const tail = Math.min(x.length, SR * 0.006) // fade every sound's last 6 ms, so nothing clicks
    for (let i = 0; i < x.length; i++) {
        const j = start + i
        if (j < 0 || j >= LEN) continue
        const p = (panAt(i / x.length) + 1) * (Math.PI / 4)
        const v = x[i] * gain * Math.min(1, (x.length - i) / tail)
        const l = v * Math.cos(p)
        const r = v * Math.sin(p)
        target[0][j] += l
        target[1][j] += r
        if (verb) {
            send[0][j] += l * verb
            send[1][j] += r * verb
        }
    }
}

// ---------------------------------------------------------------- building blocks

let seed = 7
const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const noise = (sec) => Float32Array.from({ length: Math.round(sec * SR) }, () => rand() * 2 - 1)
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)
const buf = (sec) => new Float32Array(Math.round(sec * SR))

function blep(t, dt) {
    if (t < dt) return (t /= dt), t + t - t * t - 1
    if (t > 1 - dt) return (t = (t - 1) / dt), t * t + t + t + 1
    return 0
}
/** Band-limited saw. `freq` may be a function of time in seconds. */
function saw(sec, freq, phase0 = rand()) {
    const out = buf(sec)
    const f = typeof freq === "function" ? freq : () => freq
    let ph = phase0
    for (let i = 0; i < out.length; i++) {
        const dt = f(i / SR) / SR
        out[i] = 2 * ph - 1 - blep(ph, dt)
        ph = (ph + dt) % 1
    }
    return out
}
function sine(sec, freq, phase0 = 0) {
    const out = buf(sec)
    const f = typeof freq === "function" ? freq : () => freq
    let ph = phase0
    for (let i = 0; i < out.length; i++) {
        out[i] = Math.sin(2 * Math.PI * ph)
        ph += f(i / SR) / SR
    }
    return out
}
/** State-variable filter. `cutoff` may be a function of time; mode is lp, hp or bp. */
function svf(x, cutoff, q = 0.7, mode = "lp") {
    const c = typeof cutoff === "function" ? cutoff : () => cutoff
    const out = new Float32Array(x.length)
    let low = 0, band = 0
    const damp = 1 / q
    for (let i = 0; i < x.length; i++) {
        const f = 2 * Math.sin((Math.PI * Math.min(c(i / SR), SR / 6)) / SR)
        for (let k = 0; k < 2; k++) { // oversample for stability
            const high = x[i] - low - damp * band
            band += f * high
            low += f * band
            if (k === 1) out[i] = mode === "lp" ? low : mode === "hp" ? high : band
        }
    }
    return out
}
/** Multiplies by an envelope given as a function of time in seconds. */
function env(x, fn) {
    for (let i = 0; i < x.length; i++) x[i] *= fn(i / SR)
    return x
}
const adsr = (len, a, r) => (t) => Math.min(1, t / a) * Math.min(1, Math.max(0, (len - t) / r))
const mix = (...xs) => {
    const out = buf(Math.max(...xs.map((x) => x.length)) / SR)
    for (const x of xs) for (let i = 0; i < x.length; i++) out[i] += x[i]
    return out
}

// ---------------------------------------------------------------- instruments

function pad(t, notes, len, { gain = 1, bright = 1400, attack = 0.35 } = {}) {
    for (const [k, m] of notes.entries()) {
        const f = hz(m)
        const voice = mix(saw(len + 0.8, f * 0.997), saw(len + 0.8, f * 1.003), saw(len + 0.8, f / 2))
        const x = env(svf(voice, bright, 0.8), adsr(len + 0.8, attack, 0.8))
        place(music, t, x, { gain: 0.05 * gain, pan: (k / (notes.length - 1 || 1) - 0.5) * 0.8, verb: 0.5 })
    }
}
function pluck(t, midi, gain = 1, pan = 0) {
    const f = hz(midi)
    const x = env(svf(mix(saw(0.4, f), saw(0.4, f * 2.004)), (s) => 300 + 5000 * Math.exp(-s * 18), 1.4), (s) =>
        Math.exp(-s * 9),
    )
    place(music, t, x, { gain: 0.09 * gain, pan, verb: 0.35 })
}
function bell(t, midi, gain = 1, pan = 0) {
    const f = hz(midi)
    const x = mix(
        env(sine(1.6, f), (s) => Math.exp(-s * 3)),
        env(sine(1.6, f * 2.76), (s) => 0.35 * Math.exp(-s * 6)),
        env(sine(1.6, f * 5.4), (s) => 0.15 * Math.exp(-s * 10)),
    )
    place(sfx, t, x, { gain: 0.11 * gain, pan, verb: 0.5 })
}

// ---------------------------------------------------------------- effects

/** Filtered-noise whoosh that peaks at `peak` seconds in, panned from `from` to `to`. */
function whoosh(t, len, { peak = len / 2, from = -0.8, to = 0.8, gain = 1, lo = 400, hi = 5000 } = {}) {
    const shape = (s) => (s < peak ? (s / peak) ** 2 : Math.exp(-(s - peak) * (8 / (len - peak))))
    const n = svf(noise(len), (s) => lo + (hi - lo) * shape(s), 2.2, "bp")
    place(sfx, t, env(n, shape), { gain: 0.5 * gain, pan: (p) => from + (to - from) * p, verb: 0.15 })
}
function tick(t, gain = 1, pan = 0, freq = 3200) {
    const x = env(svf(noise(0.02), freq, 4, "bp"), (s) => Math.exp(-s * 300))
    place(sfx, t, x, { gain: 0.5 * gain, pan })
}
function pop(t, midi = 84, gain = 1, pan = 0) {
    const f = hz(midi)
    const x = env(sine(0.12, (s) => f * (0.7 + 0.3 * Math.min(1, s * 40))), (s) => Math.exp(-s * 40))
    place(sfx, t, x, { gain: 0.25 * gain, pan, verb: 0.15 })
}
/** The train in the hook: hum with a Doppler drop, rumble, and wheels on rail joints. */
function trainPass(t, len) {
    const mid = len * 0.55
    const shift = (s) => 1 + 0.12 * Math.tanh((mid - s) * 5)
    const loud = (s) => Math.exp(-(((s - mid) / (len * 0.28)) ** 2))
    const hum = env(svf(mix(saw(len, (s) => 72 * shift(s)), saw(len, (s) => 108.5 * shift(s))), 700), loud)
    const rumble = env(svf(noise(len), 380, 0.8), loud)
    const hiss = env(svf(noise(len), (s) => 2600 * shift(s), 1.5, "bp"), (s) => 0.6 * loud(s))
    const pan = (p) => 0.9 - 1.8 * p // right to left, like the picture
    place(sfx, t, mix(hum, rumble, hiss), { gain: 0.22, pan })
    for (let s = 0.08; s < len - 0.1; s += 0.19) {
        for (const off of [0, 0.045]) {
            const k = env(svf(noise(0.05), 1800, 2, "bp"), (u) => Math.exp(-u * 120))
            place(sfx, t + s + off, k, { gain: 0.35 * loud(s), pan: pan(s / len) })
        }
    }
}

// ---------------------------------------------------------------- the music
// Calm and warm: a half-time groove at the video's 120 BPM, soft electric-piano
// chords over a I-vi-IV-V loop in C, a round bass, shaker and a light kick.
// No risers, claps or crashes: it sits under the picture rather than pushing it.

/** A soft electric piano: sine partials with a gentle attack and a slow fade. */
function keys(t, notes, len, gain = 1) {
    for (const [k, m] of notes.entries()) {
        const f = hz(m)
        const x = mix(
            env(sine(len + 1.2, f), (s) => Math.exp(-s * 1.6)),
            env(sine(len + 1.2, f * 2), (s) => 0.25 * Math.exp(-s * 4)),
            env(sine(len + 1.2, f * 3.01), (s) => 0.06 * Math.exp(-s * 7)),
        )
        env(x, (s) => Math.min(1, s / 0.012) * (1 + 0.08 * Math.sin(2 * Math.PI * 4.5 * s)) * Math.min(1, Math.max(0, (len + 1.2 - s) / 0.6)))
        place(music, t + k * 0.012, x, { gain: 0.07 * gain, pan: (k / (notes.length - 1 || 1) - 0.5) * 0.6, verb: 0.4 })
    }
}
function softKick(t, gain = 1) {
    const x = env(sine(0.35, (s) => 48 + 50 * Math.exp(-s * 30)), (s) => Math.exp(-s * 9))
    place(drums, t, x, { gain: 0.5 * gain })
    kicks.push(t)
}
function shaker(t, gain = 1, pan = 0.3) {
    const x = env(svf(noise(0.07), 7000, 0.7, "hp"), (s) => Math.min(1, s / 0.01) * Math.exp(-s * 45))
    place(drums, t, x, { gain: 0.09 * gain, pan })
}
function rim(t, gain = 1) {
    const x = mix(env(svf(noise(0.04), 2200, 3, "bp"), (s) => Math.exp(-s * 160)), env(sine(0.05, 820), (s) => 0.3 * Math.exp(-s * 120)))
    place(drums, t, x, { gain: 0.22 * gain, pan: -0.1, verb: 0.3 })
}
function roundBass(t, midi, len, gain = 1) {
    const f = hz(midi)
    const x = mix(sine(len, f), env(svf(saw(len, f), 320, 0.7), () => 0.25))
    place(music, t, env(x, adsr(len, 0.03, 0.25)), { gain: 0.26 * gain })
}

const CHORDS = [
    { root: 48, keys: [55, 60, 64, 71] }, // Cmaj7
    { root: 45, keys: [55, 60, 64, 69] }, // Am7
    { root: 41, keys: [57, 60, 64, 69] }, // Fmaj7
    { root: 43, keys: [55, 59, 62, 69] }, // G6/9
]
const chordOf = (n) => CHORDS[((n % 4) + 4) % 4]

/** One bar of the groove. */
function grooveBar(n, { arp = false, drums = true } = {}) {
    const c = chordOf(n)
    keys(at(n), c.keys, BEAT * 2.6, 0.9)
    keys(at(n, 2.5), c.keys.slice(1), BEAT * 1.3, 0.45)
    roundBass(at(n), c.root - 12, BEAT * 2.4)
    roundBass(at(n, 2.5), c.root - 12, BEAT * 1.4, 0.7)
    pad(at(n), c.keys, BAR - 0.05, { gain: 0.35, bright: 800, attack: 0.5 })
    if (drums) {
        softKick(at(n))
        softKick(at(n, 2.5), 0.6)
        rim(at(n, 2))
        for (let k = 0; k < 8; k++) shaker(at(n, k / 2), k % 2 ? 0.6 : 1, k % 2 ? 0.35 : 0.2)
    }
    if (arp) {
        const order = [0, 2, 1, 3, 2, 1]
        for (let k = 0; k < 6; k++) pluck(at(n, 0.5 + k * 0.5), c.keys[order[k]] + 12, 0.45, k % 2 ? 0.35 : -0.35)
    }
}

// Intro, bars 0-1: chords fade in; the icon and wordmark get a soft bell each
pad(0, CHORDS[0].keys, CUT + BAR * 2 - 0.1, { gain: 0.7, bright: 700, attack: 0.6 })
keys(at(0), CHORDS[0].keys, BAR, 0.8)
keys(at(1), CHORDS[1].keys, BAR, 0.8)
roundBass(at(0), 36, BAR * 2 - 0.2, 0.7)
;[79, 84, 88].forEach((m, i) => bell(S.intro + 1.45 + i * 0.08, m, 0.45, -0.3 + i * 0.3))
;[76, 79].forEach((m, i) => bell(S.intro + 2.2 + i * 0.1, m + 12, 0.3, 0.3 - i * 0.2))

// Hook, bars 2-3: shaker comes in under the words; the train passes gently
for (let n = 2; n < 4; n++) {
    grooveBar(n, { drums: false })
    for (let k = 0; k < 8; k++) shaker(at(n, k / 2), (k % 2 ? 0.5 : 0.8) * (n === 2 ? 0.6 : 1))
}
;["Never", "miss", "your", "train"].forEach((_, i) => tick(S.hook + D + i * 0.12 + 0.05, 0.4, -0.3 + i * 0.2, 2600 + i * 300))
for (const [i, t] of [1.0, 1.25, 1.5].entries()) tick(S.hook + D + t, 0.5, 0.1 * i, 2800 + i * 400) // train → bus → ferry → ride
trainPass(S.hook + D + 1.72 - 0.15, 1.7)
;[72, 76, 79].forEach((m, i) => bell(S.hook + D + 2.37 + i * 0.05, m, 0.5, -0.2 + i * 0.2)) // "again."

// Departures to the Lock Screen, bars 4-17: the groove, with an arpeggio from the map on
for (let n = 4; n < 18; n++) grooveBar(n, { arp: n >= 7 })

// Scene sound effects, all taken from the scenes' own delays
for (let i = 0; i < 3; i++) tick(S.departures + D + 0.8 + i * 0.12 + 0.08, 0.35, 0.6, 2600) // stop cards land
tick(S.departures + D + 2.0, 0.4, 0.5, 2400) // countdowns tick down
pop(S.departures + D + 3.0, 76, 0.5, 0.5)
pop(S.departures + D + 3.8, 84, 0.5, 0.5) // "Now"
for (let i = 0; i < 8; i++) pop(S.map + D + 1.1 + i * 0.05, 84 + (i % 4) * 3, 0.25, -0.5 + i * 0.05)
pop(S.map + D + 2.1, 88, 0.45, -0.1) // callout card
for (let i = 0; i < "AUT City Campus".length; i++) if ("AUT City Campus"[i] !== " ") tick(S.planner + D + 0.9 + i * 0.05 + 0.02, 0.35, 0.2, 3000 + (i % 3) * 400)
for (let i = 0; i < 3; i++) whoosh(S.planner + D + 1.6 + i * 0.12, 0.5, { gain: 0.12, from: 0.6, to: 0.4, lo: 600, hi: 2500 })
tick(S.planner + D + 3.0, 0.6, 0.4, 1400) // tap the plan
whoosh(S.planner + D + 3.1, 0.55, { gain: 0.18, from: 0.8, to: 0.2, lo: 400, hi: 2200 }) // Journey slides in
tick(S.planner + D + 4.9, 0.6, 0.4, 1400) // "Start this journey"
whoosh(S.planner + D + 5.0, 0.55, { gain: 0.18, from: 0.8, to: 0.2, lo: 400, hi: 2200 }) // the tracker
tick(S.planner + D + 6.95, 0.35, 0.4, 2400) // countdown ticks over
;[84, 88].forEach((m, i) => bell(S.planner + D + 7.95 + i * 0.1, m, 0.5, 0.4)) // "Your bus is arriving"
whoosh(S.lock + D + 0.1, 0.8, { gain: 0.15, from: 0.5, to: 0.5, lo: 200, hi: 1500 }) // phone rises
for (const t of [1.4, 2.2, 3.0]) tick(S.lock + D + t, 0.35, 0.5, 2800) // stops away counting down
;[88, 84, 91].forEach((m, i) => bell(S.lock + D + 3.1 + i * 0.11, m, 0.55, 0.5)) // notification chime

// Regions, bars 18-19: a soft pluck chord per region
;[0, 1, 2, 3, 4].forEach((i) => {
    const t = S.regions + D + 0.45 + i * 0.5
    const c = CHORDS[i % 4]
    c.keys.slice(0, 3).forEach((m, k) => pluck(t, m + 12, 0.5, -0.3 + k * 0.3))
})
for (let n = 18; n < 20; n++) {
    keys(at(n), chordOf(n - 18 + 2).keys, BAR, 0.6)
    roundBass(at(n), chordOf(n - 18 + 2).root - 12, BAR - 0.2, 0.6)
    pad(at(n), chordOf(n - 18 + 2).keys, BAR - 0.05, { gain: 0.6, bright: 900, attack: 0.3 })
    for (let k = 0; k < 8; k++) shaker(at(n, k / 2), k % 2 ? 0.4 : 0.7)
}

// Outro, bars 20+: home to C, ringing out
const outroLen = TOTAL - at(20) - 0.4
keys(at(20), [48, 55, 60, 64, 67, 71], outroLen, 0.9)
pad(at(20), [48, 55, 60, 64, 67, 74], outroLen, { gain: 0.8, bright: 1100, attack: 0.3 })
roundBass(at(20), 36, outroLen, 0.7)
softKick(at(20), 0.6)
;[72, 76, 79, 84].forEach((m, i) => bell(at(20, 1) + i * 0.12, m, 0.4, -0.4 + i * 0.25))

// A soft whoosh across every cut, peaking as the wipe covers the frame
for (const st of STARTS.slice(1)) whoosh(st + WIPE.delay, WIPE.duration + 0.05, { peak: CUT - WIPE.delay + 0.02, gain: 0.35, lo: 300, hi: 2600 })

// ---------------------------------------------------------------- mixdown

function reverb([inL, inR]) {
    const combs = [1557, 1617, 1491, 1422, 1277, 1356]
    const aps = [556, 441, 341]
    const run = (x, spread) => {
        const out = new Float32Array(x.length)
        for (const d0 of combs) {
            const d = d0 + spread
            const line = new Float32Array(d)
            let idx = 0, lp = 0
            for (let i = 0; i < x.length; i++) {
                const y = line[idx]
                lp = y * 0.75 + lp * 0.25
                line[idx] = x[i] + lp * 0.83
                idx = (idx + 1) % d
                out[i] += y / combs.length
            }
        }
        for (const d0 of aps) {
            const d = d0 + spread
            const line = new Float32Array(d)
            let idx = 0
            for (let i = 0; i < x.length; i++) {
                const b = line[idx]
                const y = -out[i] + b
                line[idx] = out[i] + b * 0.5
                idx = (idx + 1) % d
                out[i] = y
            }
        }
        return out
    }
    return [run(inL, 0), run(inR, 23)]
}

/** Side-chain: the music bus dips a little under every kick. */
kicks.sort((a, b) => a - b)
const duck = new Float32Array(LEN).fill(1)
for (const k of kicks) {
    const s = Math.round(k * SR)
    for (let i = 0; i < SR * 0.3 && s + i < LEN; i++) {
        if (s + i < 0) continue
        duck[s + i] = Math.min(duck[s + i], 1 - 0.2 * Math.exp(-i / SR / 0.12))
    }
}

const [rvL, rvR] = reverb(send)
const out = [new Float32Array(LEN), new Float32Array(LEN)]
for (let c = 0; c < 2; c++) {
    const rv = c ? rvR : rvL
    for (let i = 0; i < LEN; i++) out[c][i] = drums[c][i] + music[c][i] * duck[i] + sfx[c][i] + rv[i] * 0.45
}

// Level: aim the groove at about -15 dBFS RMS, then soft-limit the peaks.
let sum = 0, count = 0
for (let i = Math.round(at(4) * SR); i < Math.round(at(16) * SR); i++) {
    sum += out[0][i] ** 2 + out[1][i] ** 2
    count += 2
}
const scale = 0.18 / Math.sqrt(sum / count)
const fadeOut = 1.2
for (let c = 0; c < 2; c++) {
    for (let i = 0; i < LEN; i++) {
        const t = i / SR
        const fade = Math.min(1, t / 0.01, (TOTAL - t) / fadeOut)
        out[c][i] = 0.95 * Math.tanh(out[c][i] * scale) * Math.max(0, fade)
    }
}

// ---------------------------------------------------------------- write a 16-bit WAV

const data = Buffer.alloc(LEN * 4)
for (let i = 0; i < LEN; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[0][i])) * 32767), i * 4)
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[1][i])) * 32767), i * 4 + 2)
}
const header = Buffer.alloc(44)
header.write("RIFF", 0)
header.writeUInt32LE(36 + data.length, 4)
header.write("WAVEfmt ", 8)
header.writeUInt32LE(16, 16)
header.writeUInt16LE(1, 20)
header.writeUInt16LE(2, 22)
header.writeUInt32LE(SR, 24)
header.writeUInt32LE(SR * 4, 28)
header.writeUInt16LE(4, 32)
header.writeUInt16LE(16, 34)
header.write("data", 36)
header.writeUInt32LE(data.length, 40)
mkdirSync(new URL("../public/", import.meta.url), { recursive: true })
writeFileSync(new URL("../public/soundtrack.wav", import.meta.url), Buffer.concat([header, data]))
console.log(`wrote public/soundtrack.wav (${TOTAL}s, ${SR} Hz stereo)`)
