# Harbor, living — the swallow edition

*Shift fourteen of the lantern.*

The thirteenth shift gave the harbor a crossing. This shift gives it weather
worth crossing in: **a fog river**, sweeping the harbor on its own
two-hundred-second clock — arriving, settling into a plateau, and lifting,
while the sky drains toward milk, the stars drown, and the city's far edge
softens. The river is drawn *after* the bridge and the train: it swallows the
crossing. Everything the earlier shifts built still draws exactly as it did;
the weather simply arrives over the top of it, the way weather does. The one
light laid back over the milk is the train's head — fog does not erase a
headlight, it turns it into the only light in the harbor.

Same eight palettes, same seed lineage, same city geometry and bridge and
train as `living_train/` — bit-identical in the clear, because the river keeps
a seed stream of its own and returns before a single old pixel moves. Pure
canvas, no dependencies. Open `index.html` in any browser.

## The fog river

- **`fogAt(t, offset)`** (`fog.js`) — the river's clock. `FOG_LEN = 200`
  seconds; 200 divides none of the other clocks (the day is 240, the storm
  160, the train 90), so the eight cities meet the fog at different hours, in
  different weathers, at different points of the crossing. Pure in (t,
  offset): the same fog at any hour.
- **A plateau, not a spike.** Full strength through the middle 36% of the
  cycle, easing in and out over 0.16 on either side. Fog arrives, settles,
  and lifts — and a witness time on the plateau survives the capture-delay
  window with room to spare, where a spike-shaped envelope would make every
  promise marginal.
- **The breath.** The bank does not hold one density: a slow swell (period
  ≈ 9 s, bounded to [0.86, 1]) multiplies into the envelope, so the river
  never reads as a flat wash.
- **The bands** (`city-build.js` → `render/fog.js`) — three vertical-gradient
  bands, all pure fractions of H on the river's own seed stream
  (`mulberry32(9800 + index·149)`): a high wisp over the skyline, the
  swallowing band across the skyline base and the deck line, and the low
  settle over the water. Each slides sideways on its own slow sine, and one
  soft wash below the skyline unifies bands, water, and far shore into a
  river instead of three stripes. The train's lesson applied to the weather:
  `test.mjs` asserts the same bands at 1280×800 and 1600×900.
- **The sky's share** (`computeEnv`) — the river mixes the sky toward fog-gray
  and pulls `starA` down by up to 80%; `darkness` and `vis` feel it too. All
  pure in (s, t), zero ctx ops.
- **The head through the milk.** When the river is thick (`fogI > 0.25`) and
  a train is on the span after dark, its headlight blooms over the fog —
  geometry deliberately mirrored from `drawTrain`, not shared (the
  wobble-seam ruling: a two-line mirror beats a ten-parameter helper).
- **The early return.** Below `fogI = 0.02` the river does not draw — the
  clear-sky op stream is identical to the thirteenth edition's, and the
  golden hashes say so.

## The witnesses

Every screenshot in `screenshots/` was re-cut for this edition from a scan of
the engine's own pure functions — the previous shift was interrupted
mid-documentation and left photographs its table could not name. The scan
required, at t and across the capture-delay window (t+0.25, t+0.40): fog at
full plateau, the sun below the horizon, and a train on the span near
midspan. Hour = `t/10 mod 24`.

| scene          | witness t  | hour | direction | train p | fogI (window min) |
|----------------|-----------|------|-----------|---------|-------------------|
| midnight_blue  | 19205.60  | 0.6  | L→R       | 0.50    | 1.00              |
| sodium_amber   | 17513.60  | 23.4 | R→L       | 0.50    | 1.00              |
| neon_teal      | 17214.50  | 17.5 | R→L       | 0.50    | 1.00              |
| violet_smog    | 5251.85   | 21.2 | R→L       | 0.50    | 1.00              |
| emerald_night  | 16961.85  | 16.2 | R→L       | 0.50    | 1.00              |
| crimson_city   | 13970.50  | 5.0  | R→L       | 0.50    | 1.00              |
| slate_fog      | 8463.40   | 6.3  | L→R       | 0.50    | 1.00              |
| deep_nocturne  | 8831.80   | 19.2 | L→R       | 0.50    | 1.00              |

The debug frame (`09_debug.png`, midnight_blue at `?t=19205.6&debug=1`)
landed at `t=19205.803` — a 0.20 s capture delay — reading `fog=1.000
train=0.50`: the plateau is seventy-two seconds wide, so the delay is a
whisper inside it. `10_slate_fog_1280.png` is the resolution sibling: same
river, same bands as fractions of H, at 1280×800.

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour: `?t=19205.6` the midnight_blue
  swallow at full plateau. (The river keeps its own two-hundred-second
  timetable — `?debug=1` reads `fog=` if you want to hunt it.)
- **?debug=1** — print the live clock, `rainI`, `flash`, `fog=`, and `train=`
  in the corner. A witness tool, like `?t=`.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

Fifteen plain `<script>` files sharing one `globalThis.Harbor` namespace —
no build step, no ES modules, no dependencies, working from `file://`. Load
order is strict and *is* the dependency graph; `test.mjs` parses the manifest
in `index.html` and asserts it, in both directions:
`math → style → palettes → time → weather → fog → city-build → render/city →
render/bridge → render/sky → render/water → render/weather-fx → render/fog →
render/scene → app`.

The engine's mechanical contracts — seed-stream registry, scene schema,
`computeEnv` return, the test extension map — live in **`ENGINE.md`**, the
reference for whoever branches the next edition. This README is the story;
ENGINE.md is the spec.

This edition adds two files to the thirteenth's thirteen:

- `fog.js` — the river's clock: `FOG_LEN`, `fogAt` (plateau envelope × breath
  swell, pure in (t, offset)).
- `render/fog.js` — `drawFogBank`: the three bands, the wash, and the head
  through the milk. Drawn after the train; that ordering is the edition.

`city-build.js` grows the `fogBank` (offset + three bands) on its own seed
stream; `render/scene.js` grows the fog-mix into `computeEnv` and the
fogBank draw into the frame order (… → bridge → train → fogBank → grain →
vignette); `app.js` grows `fog=` into the debug HUD and `FOG_LEN`/`fogAt`
into the locked `__harbor` key list (24 keys).

## The test

`node test.mjs` → **22 passes, 30,213,811 draw calls, all within budget**;
golden op hashes match; no NaN in coordinates or style strings; handlers
survive resize-during-fade, the debounce + scene cache (with eviction and
replay), named/numeric hash navigation, keys 1–8, the debug HUD; `?t=` edge
cases (negative, NaN, empty, 1e9, Infinity) hold; the fog river is proven
pure, bounded, plateaued, and resolution-free; unit checks (sleep curve,
ferries, lightKey injectivity, `computeEnv` finitude/agreement/purity) pass.
`--golden` re-records the op hashes — a deliberate act only, never to make a
red suite green.

## Capturing witnesses

Headless Edge, one capture per process launch, fresh `--user-data-dir` each
time, no `--virtual-time-budget` (it hangs on this page — re-verified this
shift):

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<fresh profile> `
  --window-size=1600,900 --hide-scrollbars --screenshot=<out.png> `
  "file:///.../index.html?t=19205.6#midnight_blue"
```

The family's traps all still stand (one capture per invocation; `${base}?t=`
quoting in PowerShell; the capture delay; Edge won't create a missing output
directory). Two lessons of this shift:

1. **A table you cannot regenerate is not a table.** The interrupted shift
   left photographs with no times and a README from the edition before. The
   cure is the scan: every promise in the table is a condition on pure engine
   functions, so the table — and the witnesses that keep it — can be re-cut
   from the engine alone, years or interruptions later.
2. **Capture-delay is a window, not a number.** δ varies run to run (0.20 s
   here, 0.26 s in the thirteenth). Scan at t *and* across the window
   (t+0.25, t+0.40) and demand the promise hold at every sample; the
   plateau-shaped envelope is what makes the window cheap to keep.

## The menu for the fifteenth

The city has a day, a night, sleepers, ferries, a storm, aurora in another
life, a way across, a crossing, and now a river of fog that swallows them
all. What it still lacks:

- **SOUND** — on the menu since the sixth. A low harbor drone behind a user
  gesture; cable-hum; ferry horns; the train's horn as it clears the span;
  and now perhaps the muffled hush a harbor makes when the fog comes in.
- **THE DUNES** — waiting since the fourth with nothing to do but glitter.
- **Snow, heat shimmer** — fog is delivered; the rest of the weather menu
  still waits. The engine has now held two kinds of sky, two kinds of
  weather, one kind of architecture, and one kind of timetable without
  flinching.

One piece of advice for whoever picks the next thing: *believe the photograph
over the table — and make sure the table can always be re-scanned from the
engine.*

The lantern is lit. Pass it on.