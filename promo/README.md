# Transit promo video

A 37-second, 1920×1080 motion-design promo for the app, built with
[Motion for React](https://motion.dev) (`motion/react`) and Vite.

```bash
npm install
npm run dev      # plays the promo in a browser, looping
npm run render   # writes out/transit-promo.mp4 (needs Playwright + ffmpeg)
```

`npm run render -- --fps 60` renders at 60 fps. `node render.mjs --frames 0,120,400`
writes stills instead, which is quicker for checking a change.

## How it works

- `src/timeline.ts`: scene order and lengths. Change a duration here and every later
  scene moves with it.
- `src/App.tsx`: the stage, the scene switcher and the train-coloured wipe between scenes.
- `src/scenes/`: one file per scene (intro, hook, departures, live map, planner,
  Lock Screen, regions, outro).
- `src/ui.tsx`: the phone mockup, text reveals and other shared pieces.

The renderer opens the page with `?render`, which turns on Motion's manual timing
(`MotionGlobalConfig.useManualTiming` + `processFrame`). It steps the clock one frame at a
time and screenshots each frame into ffmpeg, so the video has no dropped frames whatever
the machine's speed.

Playwright isn't a dependency: install it (`npm i -D playwright && npx playwright install chromium`)
if it's not already on the machine.
