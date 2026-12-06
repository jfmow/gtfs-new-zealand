// Synthesises the promo's soundtrack (music + sound effects) to public/soundtrack.wav.
// No samples and no dependencies: every sound is made here, so there is nothing to
// license, and every hit is placed from the same timeline the video uses.
//
//   node audio/synth.mjs
import { writeFileSync, mkdirSync } from "node:fs"
import { STARTS, TOTAL, D, BEAT, CUT } from "../src/timeline.ts"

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

function kick(t, gain = 1) {
    const x = env(sine(0.5, (s) => 44 + 120 * Math.exp(-s * 32)), (s) => Math.exp(-s * 6.5))
    const click = env(svf(noise(0.01), 4000, 0.7, "hp"), (s) => 1 - s / 0.01)
    place(drums, t, mix(x, click), { gain: 0.95 * gain })
    kicks.push(t)
}
function clap(t, gain = 1) {
    const n = svf(noise(0.3), 1600, 1.2, "bp")
    const x = env(n, (s) => {
        const burst = s < 0.03 ? Math.exp(-((s % 0.01) * 300)) : 0
        return Math.max(burst, Math.exp(-(s - 0.02) * 16) * (s > 0.02))
    })
    const body = env(sine(0.15, 185), (s) => Math.exp(-s * 30) * 0.5)
    place(drums, t, mix(x, body), { gain: 0.55 * gain, pan: 0.05, verb: 0.25 })
}
function hat(t, open = false, gain = 1, pan = 0.25) {
    const len = open ? 0.25 : 0.05
    const x = env(svf(noise(len), 8000, 0.8, "hp"), (s) => Math.exp(-s * (open ? 14 : 70)))
    place(drums, t, x, { gain: 0.22 * gain, pan })
}
function crash(t, gain = 1) {
    const x = env(svf(noise(2.2), 5500, 0.6, "hp"), (s) => Math.exp(-s * 2.2))
    place(drums, t, x, { gain: 0.22 * gain, pan: -0.2, verb: 0.3 })
}
function tom(t, midi, gain = 1) {
    const f0 = hz(midi)
    const x = env(sine(0.4, (s) => f0 * (1 + 0.6 * Math.exp(-s * 25))), (s) => Math.exp(-s * 9))
    place(drums, t, x, { gain: 0.6 * gain, verb: 0.2 })
}
function bass(t, midi, len, gain = 1) {
    const f = hz(midi)
    const body = mix(saw(len, f), saw(len, f * 1.005))
    const x = env(svf(body, (s) => 180 + 900 * Math.exp(-s * 14), 1.1), adsr(len, 0.004, 0.03))
    const sub = env(sine(len, f / 2), adsr(len, 0.004, 0.03))
    place(music, t, mix(x, sub), { gain: 0.32 * gain })
}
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
function riser(t, len, gain = 1) {
    const n = svf(noise(len), (s) => 300 * 2 ** ((s / len) * 5), 3, "bp")
    const tone = saw(len, (s) => hz(57) * 2 ** ((s / len) * 2))
    const x = mix(env(n, (s) => (s / len) ** 2), env(svf(tone, 2500), (s) => 0.15 * (s / len) ** 3))
    place(sfx, t, x, { gain: 0.45 * gain, verb: 0.3 })
}
function impact(t, gain = 1) {
    const boom = env(sine(1.8, (s) => 38 + 70 * Math.exp(-s * 10)), (s) => Math.exp(-s * 2.4))
    const air = env(svf(noise(1.2), 1200, 0.5), (s) => Math.exp(-s * 5))
    place(sfx, t, mix(boom, air), { gain: 0.8 * gain, verb: 0.35 })
    kicks.push(t)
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
    place(sfx, t, mix(hum, rumble, hiss), { gain: 0.5, pan })
    for (let s = 0.08; s < len - 0.1; s += 0.19) {
        for (const off of [0, 0.045]) {
            const k = env(svf(noise(0.05), 1800, 2, "bp"), (u) => Math.exp(-u * 120))
            place(sfx, t + s + off, k, { gain: 0.9 * loud(s), pan: pan(s / len) })
        }
    }
}

// ---------------------------------------------------------------- the music

const CHORDS = [
    { root: 45, pad: [57, 60, 64, 71] }, // Am(add9)
    { root: 41, pad: [57, 60, 65, 69] }, // Fmaj7
    { root: 48, pad: [55, 60, 64, 67] }, // C
    { root: 43, pad: [55, 59, 62, 67] }, // G
]
const chordOf = (n) => CHORDS[((n % 4) + 4) % 4]

function grooveBar(n, { arp = false, open = true } = {}) {
    const c = chordOf(n)
    for (let b = 0; b < 4; b++) {
        kick(at(n, b))
        hat(at(n, b + 0.5), open && b % 2 === 1, 1)
        hat(at(n, b + 0.25), false, 0.45, -0.3)
        hat(at(n, b + 0.75), false, 0.45, -0.3)
        if (b % 2) clap(at(n, b))
        // Off-beat pumping bass, with an octave jump at the end of the bar
        bass(at(n, b + 0.5), c.root + (b === 3 ? 12 : 0), BEAT / 2 - 0.02)
    }
    bass(at(n, 0), c.root, BEAT / 2 - 0.02, 0.8) // and the downbeat
    pad(at(n), c.pad, BAR - 0.05, { gain: 0.8 })
    if (arp) {
        const tones = [c.pad[0] + 12, c.pad[1] + 12, c.pad[2] + 12, c.pad[3] + 12]
        const order = [0, 1, 2, 3, 2, 1, 2, 3]
        for (let k = 0; k < 16; k++) pluck(at(n, k / 4), tones[order[k % 8]], k % 4 === 0 ? 1 : 0.7, k % 2 ? 0.35 : -0.35)
    }
}

// Pre-roll into the first downbeat
riser(0, CUT, 0.6)

// Intro, bars 0-1: the icon lands on the downbeat, the wordmark on the next
impact(at(0), 0.9)
pad(at(0), [57, 64, 71, 76], BAR * 2 - 0.1, { gain: 1.1, bright: 900, attack: 0.05 })
bass(at(0), 33, BAR * 2 - 0.2, 0.7)
;[81, 84, 88, 93].forEach((m, i) => bell(S.intro + 1.45 + i * 0.06, m, 0.8, -0.4 + i * 0.25))
;[76, 79, 81].forEach((m, i) => bell(S.intro + 2.2 + i * 0.08, m + 12, 0.5, 0.3 - i * 0.2))
for (let b = 2; b < 8; b++) hat(at(0, b), false, 0.3 + b * 0.05)

// Hook, bars 2-3: four-on-the-floor builds under the words, the train passes,
// "again." hits, then a beat of near-silence before the drop
for (let n = 2; n < 4; n++) {
    for (let b = 0; b < 4; b++) {
        if (n === 3 && b === 3) continue
        kick(at(n, b), 0.75)
        hat(at(n, b + 0.5), false, 0.8)
    }
    pad(at(n), chordOf(n - 2).pad, BAR - 0.05, { gain: 0.6, bright: 700 + (n - 2) * 600 })
}
;["Never", "miss", "your", "train"].forEach((_, i) => tick(S.hook + D + i * 0.12 + 0.05, 0.8, -0.3 + i * 0.2, 2200 + i * 300))
for (const [i, t] of [1.0, 1.25, 1.5].entries()) tick(S.hook + D + t, 0.9, 0.1 * i, 2600 + i * 500) // train → bus → ferry → ride
trainPass(S.hook + D + 1.72 - 0.15, 1.7)
impact(S.hook + D + 2.37, 0.8)
crash(S.hook + D + 2.37, 0.7)
for (let k = 0; k < 8; k++) clap(at(3, 2 + k / 4), 0.3 + k * 0.08) // roll into the drop
riser(at(3, 1), BEAT * 3, 0.8)

// Departures, map, planner and Lock Screen, bars 4-15: the main groove
for (let n = 4; n < 16; n++) grooveBar(n, { arp: n >= 7 })
for (const n of [4, 7, 10, 13]) crash(at(n))

// Scene sound effects, all taken from the scenes' own delays
for (let i = 0; i < 3; i++) tick(S.departures + D + 0.8 + i * 0.12 + 0.08, 0.5, 0.6, 2600) // stop cards land
for (let s = 1; s < 5; s++) tick(S.departures + D + s, 0.25, 0.5, 4200) // the countdown's seconds
tick(S.departures + D + 2.0, 0.6, 0.5, 2400) // countdown flips to 1 min
pop(S.departures + D + 3.0, 76, 0.9, 0.5) // countdowns tick down
pop(S.departures + D + 3.05, 71, 0.7, 0.5)
pop(S.departures + D + 3.8, 88, 0.8, 0.5) // "Now"
for (let i = 0; i < 8; i++) pop(S.map + D + 1.1 + i * 0.05, 84 + (i % 4) * 3, 0.45, -0.5 + i * 0.05)
pop(S.map + D + 2.1, 88, 0.8, -0.1) // callout card
for (let i = 0; i < "Devonport".length; i++) tick(S.planner + D + 0.9 + i * 0.07 + 0.02, 0.6, 0.2, 3000 + (i % 3) * 400)
for (let i = 0; i < 3; i++) whoosh(S.planner + D + 1.6 + i * 0.12, 0.5, { gain: 0.25, from: 0.6, to: 0.4, lo: 600, hi: 3500 })
pop(S.planner + D + 2.8, 91, 0.7, 0.4) // "Fastest" chip
tick(S.planner + D + 3.9, 1, 0.4, 1400) // the tap
pop(S.planner + D + 3.95, 79, 0.6, 0.4)
whoosh(S.lock + D + 0.1, 0.8, { gain: 0.35, from: 0.5, to: 0.5, lo: 200, hi: 1800 }) // phone rises
whoosh(S.lock + D + 0.5, 0.6, { gain: 0.2, from: 0.5, to: 0.5, lo: 500, hi: 3000 })
for (const t of [1.4, 2.2, 3.0]) tick(S.lock + D + t, 0.5, 0.5, 2800) // stops away counting down
;[88, 84, 91].forEach((m, i) => bell(S.lock + D + 3.1 + i * 0.11, m, 0.9, 0.5)) // notification chime

// Regions, bars 16-17: one hit per region, climbing, then a roll into the outro
;[0, 1, 2, 3, 4].forEach((i) => {
    const t = S.regions + D + 0.45 + i * 0.5
    kick(t)
    tom(t, 45 + i * 3)
    const c = CHORDS[i % 4]
    c.pad.slice(0, 3).forEach((m, k) => pluck(t, m + 12, 0.9, -0.3 + k * 0.3))
    bass(t, c.root, 0.45)
})
for (let b = 0; b < 8; b++) hat(at(16, b + 0.5), false, 0.7)
pad(at(16), CHORDS[0].pad, BAR - 0.05, { gain: 0.7, bright: 900 })
pad(at(17), CHORDS[3].pad, BAR - 0.1, { gain: 0.8, bright: 1600 })
for (let k = 0; k < 8; k++) clap(at(17, 2 + k / 4), 0.25 + k * 0.08)
riser(at(17), BAR, 1)

// Outro, bars 18+: land on C, ring out
impact(at(18), 1)
crash(at(18), 1)
kick(at(18))
pad(at(18), [48, 55, 60, 64, 67, 74], TOTAL - at(18) - 0.6, { gain: 1.2, bright: 1800, attack: 0.02 })
bass(at(18), 36, TOTAL - at(18) - 0.6, 0.8)
;[72, 76, 79, 84, 86].forEach((m, i) => bell(at(18, 1) + i * 0.09, m, 0.7, -0.5 + i * 0.25))

// A whoosh across every cut, peaking as the wipe covers the frame
for (const s of STARTS.slice(1)) whoosh(s, 0.95, { peak: CUT + 0.02, gain: 0.9 })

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

/** Side-chain: the music bus dips under every kick and impact. */
kicks.sort((a, b) => a - b)
const duck = new Float32Array(LEN).fill(1)
for (const k of kicks) {
    const s = Math.round(k * SR)
    for (let i = 0; i < SR * 0.3 && s + i < LEN; i++) {
        if (s + i < 0) continue
        duck[s + i] = Math.min(duck[s + i], 1 - 0.65 * Math.exp(-i / SR / 0.09))
    }
}

const [rvL, rvR] = reverb(send)
const out = [new Float32Array(LEN), new Float32Array(LEN)]
for (let c = 0; c < 2; c++) {
    const rv = c ? rvR : rvL
    for (let i = 0; i < LEN; i++) out[c][i] = drums[c][i] + music[c][i] * duck[i] + sfx[c][i] + rv[i] * 0.45
}

// Level: aim the groove at about -14 dBFS RMS, then soft-limit the peaks.
let sum = 0, count = 0
for (let i = Math.round(at(4) * SR); i < Math.round(at(16) * SR); i++) {
    sum += out[0][i] ** 2 + out[1][i] ** 2
    count += 2
}
const scale = 0.2 / Math.sqrt(sum / count)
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
