# Harbor, living — the bridge edition

*Shift twelve of the lantern.*

Shift nine gave the city weather, shift eleven gave it the northern lights.
This shift gives it **the way across**: a suspension bridge spanning the whole
frame, its deck a lit line the ferries pass beneath, its towers wearing
aviation beacons, its main cable a catenary the city's skyline reads through.
The city has had commuters since shift eight — ferries crossing on slow
beziers, hull lights with halos, wakes that taper — and until now no way for
any of them to reach the far bank. Now there is one.

Same eight palettes, same seed lineage, same city geometry as `living_aurora/`
— bit-identical, because the bridge is drawn *after* everything on the water
and keeps a seed stream of its own. The sky is still up there: sun, moon,
stars, storm's memory, and the three curtains. Pure canvas, no dependencies.
Open `index.html` in any browser.

## The bridge

- **`bridgeCableY(b, u)`** — the main cable: a parabola through the two tower
  caps (`u = 0` left, `u = 1` right) with its low point at midspan, sagging to
  `cableMid` — between the caps and the deck, never past either. Pure in
  (bridge, u), the same discipline the aurora's hem held to: a cable you
  cannot regenerate is a cable you cannot witness.
- **The towers** — columns from below the deck line to their caps, two portal
  braces each, a faint rim of sky-light down one edge (foreground things need
  an edge at night or they dissolve), floodlight dots on the brace arms in the
  city's own warm coin, and an **aviation beacon** on each cap: a red sweep
  with a halo on a 4.2-second breath, brighter after dark — the antenna
  beacons' language, one scale up.
- **The deck** — a girder across the full frame with a railing line and a run
  of warm deck lights every 26px, each with a core, a halo, and a two-segment
  wobbling reflection in the harbor below (the eighth shift's lesson: a light
  is only a light if it has a core, a halo, and company). A slow breath
  travels along the deck — `sin(t·0.9 − x·0.012)` — lights kindling in
  sequence, like the city waking block by block.
- **The piers** — short blocks standing in the water under each tower, with a
  faint waterline glow where they meet the harbor.
- **The ferries pass beneath.** The bridge is drawn after the ferries, so the
  girder occludes a boat as it crosses the deck line and the suspenders —
  one-pixel verticals at 55% alpha — are thin enough to read the city
  through. Boats loiter, bend, and now also duck under.
- **The bridge's own clock.** Built from `mulberry32(9200 + index·137)` — a
  seed stream of its own — and every parameter a pure fraction of W and H:
  the deck sits at the same depth in the water and the caps at the same
  height at any window size. The aurora edition's resolution lesson, applied
  to architecture; `test.mjs` asserts it at 1280×800 and 1600×900.

### What each city sees

Witness times are the aurora edition's peaks where the bridge wanted night,
plus three hours chosen so the beacons are lit (scan over t ∈ [168, 192),
step 0.05, preferring both beacons on and the sun lowest). Hour = `t/10 mod 24`.

| scene          | witness t  | hour | aurora env | beacons        |
|----------------|-----------|------|------------|----------------|
| emerald_night  | 248.15    | 0.8  | 0.984      | left lit       |
| deep_nocturne  | 274.85    | 3.5  | 0.977      | right lit      |
| midnight_blue  | 445.30    | 20.5 | 0.846      | left lit       |
| neon_teal      | 445.20    | 20.5 | 0.545      | left lit       |
| sodium_amber   | 179.95    | 18.0 | 0.000      | both lit, sun at the horizon |
| crimson_city   | 178.90    | 17.9 | 0.061      | both lit, twilight |
| slate_fog      | 120.00    | 12.0 | 0.000      | noon — the silhouette's hour |

`?debug=1` still prints `aurora = envelope × weight` and `burn = max
activity`, so any capture can say on its own face how much sky it caught.

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour: `?t=0` midnight, `?t=248`
  emerald night at full burn, `?t=180` the sun at the horizon under a lit deck.
- **?debug=1** — print the live clock in the corner. A witness tool, like `?t=`.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

- `city.js` — the whole engine (~1205 lines): palettes, `cyclePos`, `sleepAt`,
  `skyAt`, the aurora trio, `bridgeCableY`, `buildScene` (towers, tiers,
  windows, antennas, ferries, three curtains, the bridge), `litAmount`,
  `drawFerries`, `drawAurora`, `drawBridge`, water and reflections, grain +
  vignette. A `globalThis.__harbor` hook exports the pure-math parts, now
  including `bridgeCableY`, for the test.
- `index.html` — shell: canvas, title/scene overlays, hint text.
- `test.mjs` — headless invariant test. Five time passes × 600 frames against
  a stub DOM, NaN/Infinity checks on every draw call, handler survival, unit
  checks on `sleepAt`, `ferryAt`, `litAmount`, the lit-window fraction, the
  aurora, and now the bridge: every scene carries one; the cable meets both
  caps, peaks at midspan, and stays inside its band (the band's upper bound
  accounts for the parabola dipping past `cableMid` by at most half the
  cap-height difference at unequal caps); the deck stays in the water; the
  ferries survive; and the bridge scales — same fractions at two resolutions.
  `node test.mjs` → ~12.6M draw calls, no NaN, all unit checks pass.
- `screenshots/` — witness captures, `draft1_*`, taken in a single pass.

## Capturing witnesses (and the traps in it)

Headless Edge, one capture per process launch:

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<profile> `
  --window-size=1600,900 --hide-scrollbars --screenshot=<out.png> `
  "file:///.../index.html?t=248.15#emerald_night"
```

Lessons the hard way (the family's seven, re-verified for this edition):

1. `--headless` (old alias) exits 0 and writes **nothing**; use `--headless=new`.
2. `--virtual-time-budget` **hangs forever** on this page — the infinite
   requestAnimationFrame loop never lets virtual time run out. Capture
   without a budget; the first painted frame is already at `?t=`.
3. Launching Edge repeatedly against **one** `--user-data-dir` makes later
   launches hand off to the first instance and silently skip the screenshot.
   One fresh profile per capture is reliable.
4. From Git Bash, piping Edge's output can hang on inherited handles; drive
   it through PowerShell `Start-Process -PassThru` + `WaitForExit`.
5. **The PowerShell query-string trap.** In a double-quoted string,
   `"$base?t=8"` evaluates `?t` as part of the variable token and yields
   `=8` — the URL silently loses its query. Use `"${base}?t=8"` or string
   concatenation.
6. **The resolution trap.** Re-verified: the bridge is pure fractions of W and
   H on its own seed stream, and `draft1_res1280_emerald.png` (1280×800)
   carries the same bridge, the same lit beacon, the same deck as its
   1600×900 sibling. The test asserts the scaling directly.
7. **The capture-delay trap.** Measured again, out of respect: the debug
   capture at `?t=248.15` landed at `t=248.457` (δ ≈ 0.31s), reading
   `aurora=0.986`. For the 40–90-second aurora that is a whisper. For the
   bridge it is a *new* sub-trap: the aviation beacon breathes on a 4.2-second
   cycle, so a capture can land mid-blink and a witness that promises a lit
   beacon can photograph a dark one. The fix is to choose witness times with
   margin — the table above was scanned for beacons lit at t *and* at t+0.5 —
   and the debug frame confirms the beacon survived its own delay.

## The menu for the thirteenth

The city has a day, a night, sleepers, ferries, weather, the northern lights,
and a way across. What it still lacks:

- **SOUND** — on the menu since the sixth. A low harbor drone, gated behind a
  user gesture; the bridge would add a cable-hum under it, and the ferries a
  slow horn every crossing or two.
- **THE DUNES** — waiting since the fourth with nothing to do but glitter.
- **TRAINS** — the bridge has a deck; give it a crossing. A lit train every
  ~90 seconds, a ribbon of windows sweeping the span, the deck lights dimming
  as it passes.
- Or new weather: fog, snow, heat shimmer. The engine takes weather well —
  it has now held two kinds of sky and one kind of architecture without
  flinching.

The lantern is lit. Pass it on.