/** Scene lengths in seconds, in playback order. */
export const SCENES = [
    { id: "intro", dur: 3.6 },
    { id: "hook", dur: 3.4 },
    { id: "departures", dur: 5.6 },
    { id: "map", dur: 5.4 },
    { id: "planner", dur: 5.6 },
    { id: "lock", dur: 5.4 },
    { id: "regions", dur: 3.8 },
    { id: "outro", dur: 4.6 },
] as const

export type SceneId = (typeof SCENES)[number]["id"]

export const STARTS = SCENES.reduce<number[]>((acc, s, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + SCENES[i - 1].dur)
    return acc
}, [])

export const TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].dur

/** Content of every scene after the first waits for the wipe to cover the cut. */
export const D = 0.5
