/**
 * Scene lengths in seconds, in playback order. Each is a whole number of
 * 2-second bars at 120 BPM, so every cut (0.45 s into a scene, when the wipe
 * covers the frame) lands on a downbeat of the soundtrack.
 */
export const SCENES = [
    { id: "intro", dur: 4 },
    { id: "hook", dur: 4 },
    { id: "departures", dur: 4 },
    { id: "map", dur: 6 },
    { id: "planner", dur: 14 },
    { id: "lock", dur: 4 },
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

/**
 * When things happen, in seconds into their own scene. The scenes and the
 * soundtrack (audio/synth.mjs) both read these, so a moved cue takes its sound
 * with it. Beats fall at CUT + n * BEAT: x.45 and x.95.
 */
export const CUES = {
    intro: {
        /** The tagline, a piece a beat: "Every train," "bus" "and ferry." "Live." */
        tagline: [1.95, 2.45, 2.95, 3.45],
    },
    departures: {
        breakout: D + 1.15,
        /** Countdowns tick down. */
        ticks: [D + 1.7, D + 2.45, D + 3.2],
    },
    map: {
        callout: D + 1.75,
        /** The callout's train gets a stop closer, then the callout moves to the ferry, which does too. */
        ticks: [D + 2.95, D + 3.95, D + 4.95],
    },
    planner: {
        type: D + 0.55,
        /** Seconds per typed letter. */
        typeStep: 0.04,
        results: D + 1.2,
        /** Tap the first plan: its Journey screen slides in. */
        tap: 2.95,
        detail: 3.07,
        /** Tap "Start this journey": the live tracker opens, and the camera goes in after it. */
        start: 4.45,
        track: 4.57,
        zoomIn: [4.75, 5.6],
        /** Banner: "Your bus is 2 min late". */
        late: [5.45, 6.65],
        /** The late bus leaves without you. */
        missed: 6.95,
        /** Tap "New route". */
        reroute: 8.2,
        /** The next 22N pulls in, and you're on it. */
        board: 8.95,
        detour: [9.6, 10.75],
        getOff: [11.05, 12.0],
        alight: 11.95,
        arrive: 12.95,
        zoomOut: [12.95, 13.75],
    },
    lock: {
        /** Stops away counting down, the clock a minute on each time. */
        stops: [D + 0.6, D + 1.25, D + 1.9, D + 2.55],
        notify: D + 2.7,
    },
    outro: {
        platforms: D + 0.8,
        /** The highlight moves along the platforms, then home. */
        highlight: [2.45, 2.95],
    },
} as const
