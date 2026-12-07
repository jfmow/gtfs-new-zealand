# Transit promo video

A 44-second, 1920×1080 motion-design promo for the app, with soundtrack, built with
[Motion for React](https://motion.dev) (`motion/react`) and Vite.

```bash
npm install
npm run dev      # plays the promo in a browser, looping; click "Play with sound"
npm run audio    # regenerates public/soundtrack.wav only
npm run render   # writes out/transit-promo.mp4 with sound (needs Playwright + ffmpeg)
npm run audit    # lists anything cut off: clipped text, text off the frame or over a phone
npm run render:vertical  # the 9:16 cut for socials: out/transit-promo-vertical.mp4
npm run audit:vertical   # the same check on the 9:16 cut
```

The audit steps through the video 15 times a second and measures each piece of
text by its actual letter shapes. `--min 0.25` hides problems shorter than a
quarter-second, which are the deliberate reveals (text coming into focus, a
number flipping). Expected in its output: vehicles driving off the edge of the live map
(TMK, E-W, MTIA, S-C), and the iPhone frame running off the picture while a phone rises
into view and while the planner's camera is inside the phone (23.0–31.5 s).

## Type and colour

The video's own type is Figtree (`@fontsource/figtree`, SIL Open Font License). The
phone screens keep the app's Geist so they look like the app. Colours are the app's
light palette only: its dark green for the train, labels and soft background light, its
"live" blue for emphasis, and its greys.

## Style

Modern product-film motion: words come into focus one by one (rising, unblurring);
every cut is a focus pull, the old scene falling back into a blur as the new one comes
forward out of one, crossing on the downbeat; phones turn gently toward the copy as the
camera pushes in slowly; and pieces of the UI (a station board, the trip summary, the
next step, the stop count) lift out of the phone as larger floating cards
(`Breakout` in `src/ui.tsx`). Nothing sits: once a screen is in, something on it changes
within about a second, and no hold is longer than about a second and a half. Labels sit in frosted pills; drifting light, a faint
dot grid and film grain sit behind and over everything.

`npm run render -- --fps 60` renders at 60 fps. `node render.mjs --frames 0,120,400`
writes stills instead, which is quicker for checking a change, and
`npm run stills -- --sheet 0.25 --from 18 --to 32` writes one contact sheet with a still
every quarter-second (`out/sheet.jpg`; add `--format vertical` for 9:16).

## How it works

- `src/timeline.ts`: scene order and lengths. Change a duration here and every later
  scene moves with it. Keep each a whole number of 2-second bars so cuts stay on the beat.
  `CUES` in the same file is when things happen inside each scene; the scenes and the
  soundtrack both read it, so a moved cue takes its sound with it.
- `src/format.ts`: the two shapes. `?format=vertical` (in the preview too) switches the
  stage to 1080×1920; scenes read `VERTICAL` and stack the copy above a larger phone,
  keeping the copy in the top of the frame that social apps leave clear. Timing is
  shared, so both cuts use the same soundtrack.
- `src/App.tsx`: the stage, the scene switcher and the focus-pull transition between scenes.
- `src/scenes/`: one file per scene (intro, hook, departures, live map, planner,
  Lock Screen, regions, outro).
- `src/ui.tsx`: the phone mockup (the iPhone 16 frame, `public/iphone-16.png`, over a
  394×854 screen), text reveals and other shared pieces.
- `src/app-ui.tsx`: the app's own look for the phone screens: the light palette,
  type scale, route badges, glass buttons, chips, leg bar, map markers and tab bar,
  copied from `mobile/src/theme` and `mobile/src/components`. The screens are the Home
  tab (saved train, ferry and bus stops as `MiniBoard`s), the Map tab (trains, buses
  and harbour ferries), the Planner tab (`PlanCard`, Kingsland to AUT City Campus on the 22N bus), whose first plan opens the
  Journey screen (`journey-detail.tsx`) and then the live tracker (`journey/track/[id].tsx`), and the trip Live
  Activity (`targets/widgets/TripLiveActivity.swift`) on the same 22N trip, with the Lock Screen
  clock ticking a minute on at every stop. The status bar (`StatusBar` in `src/ui.tsx`) is drawn
  after iOS 18's, and its clock follows the story: 8:42 at Home, 8:43 to 9:00 through the planner. Departure times are made up,
  but route names and colours are the real ones from Auckland Transport's feed (routes
  the feed gives no colour show in the app's grey).
- `src/scenes/trip.ts`: the trip the planner zooms through, as functions of time: where you
  and the buses are, the tracker's words and numbers, its map camera and the phone's clock.
  The streets, route and all eight stops are real. The times, the late bus, the missed bus and
  the detour are made up, but add up: each change moves the arrival (8:56, 8:58, 9:00).
- `public/fonts`, `public/app-icon.png`: Geist and the app icon, from `mobile/assets`.

The renderer opens the page with `?render`, which turns on Motion's manual timing
(`MotionGlobalConfig.useManualTiming` + `processFrame`). It steps the clock one frame at a
time and screenshots each frame into ffmpeg, so the video has no dropped frames whatever
the machine's speed.

## Sound

`audio/synth.mjs` synthesises the whole soundtrack in plain Node: no samples, so there's
nothing to license. It's a calm, half-time groove at 120 BPM: soft electric-piano chords
over a C–Am–F–G loop, a round bass, shaker and a light kick, resolving to C on the
logo. Sound effects follow the picture, kept gentle: a soft whoosh on every cut, the
train going past, typing, the taps, the camera going into the phone, a soft chime per
alert and the notification. It reads scene starts and cues from `src/timeline.ts`, so
retiming either moves the sounds and the music's sections too. The mix is normalised to about −16 LUFS.

Rendering and the audit need Playwright's browser: `npx playwright install chromium`.

## The map

The live-map scene is real central Auckland. `npm run map` (Python, with
`pip install shapely mapbox-vector-tile`) rebuilds `src/map-data.json`, and
`src/journey-map.json`: Kingsland to the city, in its own frame (with land past its edges
for the moving camera) and with every stop on the ride, for the 22N journey. It takes water,
parks, roads and suburb names from OpenStreetMap, as OpenMapTiles vector tiles from
OpenFreeMap. The route lines and stops are the busiest shape of each route in Auckland
Transport's GTFS feed, downloaded from gtfs.at.govt.nz (or pass a feed's zip). Everything
is projected to the phone screen's pixels, and vehicles drive along those shapes. Map
data © OpenStreetMap contributors (ODbL), which the map credits on screen. Transit data
© Auckland Transport (CC BY 4.0).
