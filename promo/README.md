# Transit promo video

A 40-second, 1920×1080 motion-design promo for the app, with soundtrack, built with
[Motion for React](https://motion.dev) (`motion/react`) and Vite.

```bash
npm install
npm run dev      # plays the promo in a browser, looping; click "Play with sound"
npm run audio    # regenerates public/soundtrack.wav only
npm run render   # writes out/transit-promo.mp4 with sound (needs Playwright + ffmpeg)
```

`npm run render -- --fps 60` renders at 60 fps. `node render.mjs --frames 0,120,400`
writes stills instead, which is quicker for checking a change.

## How it works

- `src/timeline.ts`: scene order and lengths. Change a duration here and every later
  scene moves with it. Keep each a whole number of 2-second bars so cuts stay on the beat.
- `src/App.tsx`: the stage, the scene switcher and the train-coloured wipe between scenes.
- `src/scenes/`: one file per scene (intro, hook, departures, live map, planner,
  Lock Screen, regions, outro).
- `src/ui.tsx`: the phone mockup, text reveals and other shared pieces.

The renderer opens the page with `?render`, which turns on Motion's manual timing
(`MotionGlobalConfig.useManualTiming` + `processFrame`). It steps the clock one frame at a
time and screenshots each frame into ffmpeg, so the video has no dropped frames whatever
the machine's speed.

## Sound

`audio/synth.mjs` synthesises the whole soundtrack in plain Node: no samples, so there's
nothing to license. It's a 120 BPM electronic track in A minor (Am–F–C–G) that builds
through the intro and hook, drops at the first app scene and resolves to C on the
logo, plus sound effects tied to the picture: a whoosh on every wipe, the train going
past (with a Doppler drop and rail clatter), typing, pops, the tap and the
notification chime. It reads scene starts from `src/timeline.ts`, so retiming a scene
moves its sounds too. The mix is normalised to about −14 LUFS.

Playwright isn't a dependency: install it (`npm i -D playwright && npx playwright install chromium`)
if it's not already on the machine.
