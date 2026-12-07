/**
 * Scene lengths in seconds, in playback order. Each is a whole number of
 * 2-second bars at 120 BPM, so every cut (0.45 s into a scene, when the wipe
 * covers the frame) lands on a downbeat of the soundtrack.
 */
export const SCENES = [
    { id: "intro", dur: 4 },
    { id: "hook", dur: 4 },
    { id: "departures", dur: 6 },
    { id: "map", dur: 6 },
    { id: "planner", dur: 10 },
    { id: "lock", dur: 6 },
    { id: "regions", dur: 4 },
    { id: "outro", dur: 4 },
] as const

export type SceneId = (typeof SCENES)[number]["id"]

export const STARTS = SCENES.reduce<number[]>((acc, s, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + SCENES[i - 1].dur)
    return acc
}, [])

export const TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].dur

/** Content of every scene after the first waits for the wipe to cover the cut. */
export const D = 0.5

/** Tempo of the soundtrack. Its first downbeat is the first cut point, 0.45 s in. */
export const BPM = 120
export const BEAT = 60 / BPM
export const CUT = 0.45

/** The focus pull across each cut: the scenes cross halfway through it, at CUT. */
export const WIPE = { delay: 0.15, duration: 0.6 }
