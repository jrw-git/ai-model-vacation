# Harbor, living — the crossing edition

*Shift thirteen of the lantern.*

The bridge edition gave the harbor a way across. This shift gives it
something to carry: **a lit train**, crossing the span roughly every ninety
seconds — alternating direction, a ribbon of warm windows, a white head and a
red tail — while the deck lights dim to let it pass and the harbor wears a
moving smear of its run. The city has had commuters since the eighth shift and
a bridge since the twelfth; until now the deck carried nothing but light. Now
it carries a crossing.

Same eight palettes, same seed lineage, same city geometry as `living_aurora/`
and `living_bridge/` — bit-identical, because the train is drawn *after* the
bridge and keeps a seed stream of its own. The sky is unchanged from the bridge
edition: sun, moon, stars, and the storm, all still up there. Pure canvas, no
dependencies. Open `index.html` in any browser.

## The train

- **`trainAt(t, offset)`** — the timetable. The clock is cut into ninety-second
  cycles (`TRAIN_LEN`); within a cycle the train is on the span for the first
  62% (`TRAIN_ACTIVE`) and off for the rest. The cycle number decides the
  direction — left-to-right, then right-to-left, forever — so any witness time
  knows which way the run is headed. Pure in (t, offset): the same t, the same
  train, at any hour.
- **`trainCenterFrac(tr, lenFrac)`** — where the train's center sits, as a pure
  fraction of the frame width. It enters and leaves past margins of
  `lenFrac + 0.05` on both sides, so the run slides on and off the frame like
  something with momentum instead of popping at the edge.
- **The deck makes way.** `deckLightDim(x, trCx, trHalf)` is the bridge's
  courtesy: as the train passes, the deck lights under it dim — down to
  `1 − 0.68` at the core of the run — so the crossing reads as an event the
  infrastructure responds to, not a sprite laid on top. The dimming is pure
  math; `test.mjs` proves the deck yields without a single pixel.
- **The body** — a dark slab riding the railing line, with a lighter roof line
  so the silhouette has a top edge (the eighth shift's lesson: a night
  silhouette without an edge dissolves).
- **The ribbon of windows** — evenly spaced, warm, each breathing faintly on
  its own phase (`sin(t·2.2 + k·1.7)`), so the run reads as *occupied* rather
  than printed.
- **The head and the tail** — a white-hot light with a halo leaning into the
  run at the front; a dim red light trailing behind. Railways keep their
  colors.
- **The harbor's share** — after dark, a moving smear under the girder: the
  train's own reflection, broken by the water in wobbling two-segment dashes,
  like everything else in this harbor.
- **The train's own clock.** Built from `mulberry32(9400 + index·139)` — a seed
  stream of its own — and every parameter a pure fraction of W and H: the
  length (`lenFrac`), the body height (`bodyFrac`), the offset. The bridge's
  resolution lesson, applied to a timetable; `test.mjs` asserts the same
  fractions at 1280×800 and 1600×900.

### What each city sees

The timetable runs on the ninety-second cycle, so each city's train is at a
different phase of the crossing at any hour. The witness times below are
scanned for a train at **midspan** (p ≈ 0.50), fully on the span through the
capture-delay window, under a night sky, with at least one tower beacon lit
with margin through that same window. Hour = `t/10 mod 24`. The margin is the
best cap's lit margin across the delay bracket (t+0.25 and t+0.40).

| scene          | witness t  | hour | direction | train p | beacons (caps · margin) |
|----------------|-----------|------|-----------|---------|-------------------------|
| midnight_blue  | 935.60    | 21.6 | R→L       | 0.50    | 1 · 0.63                |
| sodium_amber   | 773.60    | 5.4  | R→L       | 0.50    | 2 · 0.64                |
| neon_teal      | 204.50    | 20.4 | L→R       | 0.50    | 1 · 0.63                |
| violet_smog    | 1381.85   | 18.2 | L→R       | 0.50    | 2 · 0.50                |
| emerald_night  | 491.80    | 1.2  | L→R       | 0.50    | 2 · 0.15                |
| crimson_city   | 291.10    | 5.1  | R→L       | 0.51    | 2 · 0.57                |
| slate_fog      | 723.40    | 0.3  | L→R       | 0.50    | 2 · 0.64                |
| deep_nocturne  | 731.80    | 1.2  | L→R       | 0.50    | 1 · 0.62                |

Every one of these was photographed, and every photograph agrees with its row:
the headlight on the side the row promises, the run at midspan, a beacon lit on
the caps it promises. The emerald debug frame — captured 0.26 s past its
witness (`t=492.056` against `t=491.80`) — reads `train=0.50`, the run still at
midspan, halo and all. A ninety-second headway makes the capture delay a
whisper: 0.26 s is half a percent of a crossing.

## The anti-phase trap (why the table promises one beacon, not two)

The twelfth edition's witness rule required *both* tower beacons lit at t, at
t+0.31, and at t+0.5. That rule is **mathematically impossible in four of the
eight cities** — not because the scan failed, but because the beacon phases
forbid it. The tower beacons breathe on `sin(t·1.5 + ph) > 0.35`: lit whenever
the sine exceeds 0.35, a window `2·(π/2 − asin 0.35) ≈ 2.426` radians wide. A
witness must hold a beacon lit across the 0.5-second sampling span — 0.75
radians of phase at 1.5 rad/s — so a beacon's *valid start* is a window
`2.426 − 0.75 ≈ 1.676` radians wide. Two beacons can both comply at once only
if their phase separation (folded to `[0, π]`) is under 1.676 radians.

In `midnight_blue`, `neon_teal`, `emerald_night`, and `deep_nocturne` the
separation is 1.9–2.9 radians — the caps are anti-phase past the point where
both can ever agree. No scan, how clever, can conjure a time when they are
both lit through the window; the arithmetic says no. So this edition's scan
gates on *one* cap lit with margin ≥ 0.10 at t+0.25 and t+0.40, bracketing the
measured capture delay. The promise is relaxed, not broken: a witness still
shows a lit beacon; it simply no longer promises two where the phases refuse.
The other four cities keep both caps, and the table says which is which.

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour: `?t=0` midnight, `?t=491.8` the
  emerald train at midspan. (The train keeps its own ninety-second timetable —
  `?debug=1` reads `train=` if you want to hunt a crossing.)
- **?debug=1** — print the live clock, `rainI`, `flash`, and `train=` in the
  corner. A witness tool, like `?t=`. `train=` reads the run's position on the
  span (0–1) or `off` between crossings.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

The engine is thirteen plain `<script>` files sharing one `globalThis.Harbor`
namespace — no build step, no ES modules, no dependencies, still working from
`file://`. **Load order is strict:** each file destructures its dependencies
at load time, so a load-order mistake fails loudly at load (TypeError), never
at first frame. The order *is* the dependency graph:
`math → style → palettes → time → weather → city-build → render/* → app`.
The `<script>` tags in `index.html` are the manifest — `test.mjs` parses them
and asserts the list, in both directions.

- `math.js` — `mulberry32`, `lerp`, `clamp`, `smooth`, `mod1`, `mix`, `rgb`,
  `bezier3`; also the `globalThis.Harbor` bootstrap (the only top-level
  statement in the codebase).
- `style.js` — the style LUTs: `ALPHA_STEPS` (512 steps), `colorLUTs`,
  `alphaLUT`, `rgbaQ`, the `WIN_AB` (64) / `RAIN_AB` (24) bucket counts,
  `drawHalo`.
- `palettes.js` — `PALETTES`, the eight cities.
- `time.js` — all the clocks: `DAY_LEN`, `cyclePos`, `sleepAt`, `skyAt`,
  `nightFactor`, `bridgeCableY`, `TRAIN_LEN`, `TRAIN_ACTIVE`, `trainAt`,
  `trainCenterFrac`, `deckLightDim`.
- `weather.js` — the storm's own clock: `STORM_LEN`, `stormAt`, `stormSeed`,
  `lightningAt`.
- `city-build.js` — pure geometry/motion, no painting: `buildScene` (towers,
  tiers, windows, antennas, ferries, rain drops and glints, the bridge, the
  train), `buildLayer`, `ferryAt`.
- `render/city.js` — the relit engine: `renderLayer`, `front0`, `litAmount`,
  `drawLitWindows`, `drawBeacons`.
- `render/bridge.js` — `warm0`, `drawBridge`, `drawTrain`: the bridge, its
  beacons and deck lights, the train and its wobbling smear.
- `render/sky.js` — `drawSky`: sky gradient, stars, twilight glow, sun, moon.
- `render/water.js` — `drawWater` (water, mirror reflections, window glints,
  the traveler's column, shimmer, rain glints) and `drawFerries`.
- `render/weather-fx.js` — `drawWeatherFx`: rain veil, rain buckets, the
  lightning flash + bolt.
- `render/scene.js` — `computeEnv` (every per-frame scalar, computed once as
  a flat pure env) and `drawScene`, the frame orchestrator (fog, layer loop,
  light pollution, sheen, grain, vignette).
- `app.js` — `makeGrainTile`, `STATS`, the `main()` IIFE (scene cache, resize
  debounce, keys, `?t=`, the `?debug=1` HUD), and the `__harbor` export hook
  for the test.
- `index.html` — shell: canvas, title/scene overlays, hint text, and the
  script manifest.
- `test.mjs` — headless invariant test. Twelve passes against a stub DOM
  (time passes, named/numeric hash witnesses, resize-during-fade, resize
  debounce + scene cache, keyboard 1–8, debug HUD, seeded snapshot A/B),
  NaN/Infinity checks on every draw call, per-pass draw-call budgets
  (`DRAW_BUDGETS`), golden op-hash assertions against `golden.json`, and the
  unit section (sleep curve, ferry/cable/train checks, the lightKey
  injectivity lock, `computeEnv` finitude/agreement/purity). `node test.mjs`
  → 27,139,490 draw calls, all within budget, golden hashes match; `--golden`
  re-records — a deliberate act only, never to make a red suite green.
- `golden.json` — pass label → golden op hash: the byte-level witness of the
  module split (Phase 3).
- `screenshots/` — witness captures, `draft1_*`: the eight midspan witnesses
  (one per palette, direction as tabled), the emerald debug frame
  (`t=492.056`, `train=0.50`, the run surviving its own capture delay), and
  the 1280×800 resolution sibling.

## Capturing witnesses (and the traps in it)

Headless Edge, one capture per process launch:

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<profile> `
  --window-size=1600,900 --hide-scrollbars --screenshot=<out.png> `
  "file:///.../index.html?t=491.8#emerald_night"
```

Lessons the hard way (the family's eight, re-verified for this edition, plus
two new ones):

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
6. **The resolution trap.** Re-verified: the bridge *and the train* are pure
   fractions of W and H on their own seed streams, and `draft1_res1280_emerald.png`
   (1280×800) carries the same bridge, the same deck, the same train at the
   same timetable as its 1600×900 sibling. The skyline is width-dependent by
   design — a wider window fields more buildings — so the city behind the
   bridge differs between the two frames; the bridge and the run do not. The
   test asserts the scaling directly.
7. **The capture-delay trap.** Measured again, out of respect: this edition's
   debug capture at `?t=491.8` landed at `t=492.056` (δ ≈ 0.26s), reading
   `train=0.50`. For a ninety-second crossing that is a whisper — the train
   has barely moved. The scan brackets the delay anyway: the train must be
   fully on the span at t, t+0.31, *and* t+0.5, and a beacon must hold margin
   at t+0.25 and t+0.40. The margin is what keeps a witness honest when the
   clock lands late.
8. **The loop trap.** A PowerShell `foreach` loop over captures died with
   "Multiple targets are not supported in headless mode" and exit 13, writing
   nothing — while the identical arguments as single `Start-Process` calls,
   one fresh profile each, sailed through. One capture per invocation, then;
   the loop is where profiles go to die.
9. **The anti-phase trap.** New this edition, and the reason the table above
   promises one beacon instead of two: in four cities the tower beacons are
   phased so far apart that no time exists when both are lit through the
   capture window. The math is in the section above; the lesson is the same as
   the seventh — *believe the photograph over the table* — run one step
   earlier. Check the arithmetic before you promise a witness the pixels
   cannot keep.
10. **The output-directory trap.** New, and small: Edge will **not** create a
    missing output directory. A `--screenshot=` path whose folder does not
    exist fails silently (exit 0, no file). Create the destination folder
    first, or the capture vanishes without a word.

## The perf pass

The night city used to hand the canvas thousands of freshly-built style
strings per frame — one `rgba(...)` per lit window, per star, per rain drop —
and the storm stroked its 420 drops one path at a time. Three changes, and no
pixel moved on purpose:

- **Style LUTs.** Every hot loop quantizes alpha anyway, so each colour now
  owns a lazily-built table of pre-formatted `rgba` strings — one per 1/512
  of opacity (`alphaLUT` / `rgbaQ`) — and the loops hand the canvas a string
  it already owns. The quantization is under half a percent of opacity: the
  eye cannot see it, the op stream can (deliberately, once).
- **Batched facade fills.** `drawLitWindows` gathers windows into
  per-colour, per-alpha-bucket lists — 64 buckets, grouped at build time — so
  the style is set once per bucket instead of once per window. Windows within
  a layer never overlap, so bucket order is pixel-identical to window order.
- **Batched rain.** One path per (line-width, alpha bucket) — 24 alpha
  buckets per width — instead of one path per drop. This is the one deliberate
  op-shape change of the pass: the storm's strokes dropped from 420 per frame
  to a few dozen, and the witness total moved from 29,038,273 to 27,139,490
  draw calls.

And because a count that can drift is not a witness: `test.mjs` now holds a
per-pass draw-call budget (`DRAW_BUDGETS`, the measured counts with ~30%
headroom) and prints the per-pass log. A regression that multiplies the
frame's work fails the suite by name; a deliberate op-shape change re-cuts
the budgets on purpose, never by slackening a pass.

## The menu for the fourteenth

The city has a day, a night, sleepers, ferries, weather, a way across, and
now a crossing. What it still lacks:

- **SOUND** — on the menu since the sixth. A low harbor drone, gated behind a
  user gesture; the bridge would add a cable-hum under it, the ferries a slow
  horn every crossing or two, and the train — at last — a reason for a horn
  of its own as it clears the span.
- **THE DUNES** — waiting since the fourth with nothing to do but glitter.
- **New weather** — fog, snow, heat shimmer. The engine takes weather well; it
  has now held two kinds of sky, one kind of architecture, and one kind of
  timetable without flinching. A fog that swallows the train mid-span, or a
  snow that settles on the deck lights as they dim, would be very much in
  keeping.

One piece of advice for whoever picks the next thing: the beacon lesson is not
"choose times with margin." It is "believe the photograph over the table — and
check the table's arithmetic before you trust it." The phases said no in four
cities; the scan learned to ask for less; the photographs agreed.

The lantern is lit. Pass it on.