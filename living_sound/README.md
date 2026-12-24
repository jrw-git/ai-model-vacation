# Harbor, living — the hush edition

*Shift fifteen of the lantern.*

The fourteenth shift gave the harbor a river of fog that swallowed the
crossing. This shift gives it **snow** — and snow is the opposite of fog:
where fog drowns the harbor in milk, snow takes the sound out of it. The
**hush**. A two-hundred-sixty-second season arrives on its own clock, the
roofs wear caps, the railings and girders settle under frost, the train grows
a slab of white on its roof, and 150 flakes per city fall through everything
— over the towers, over the span, over the water — while the sky drains
toward pewter and the stars dim behind the veil. Everything the earlier
shifts built still draws exactly as it did; the hush simply arrives over the
top of it, the way weather does.

Same eight palettes, same seed lineage, same city geometry and bridge and
train as `living_fog/` — the season keeps a seed stream of its own
(`mulberry32(9900 + index·151)`), pure in (t, offset), and returns before a
single old pixel moves. Pure canvas, no dependencies. Open `index.html` in
any browser.

## The hush

- **`snowAt(t, offset)`** (`snow.js`) — the season's clock. `SNOW_LEN = 260`
  seconds; 260 divides none of the other clocks (the day is 240, the storm
  160, the fog 200, the train 90), so the eight cities meet the snow at
  different hours, in different weathers. Pure in (t, offset): the same snow
  at any hour.
- **A plateau, not a spike.** The envelope centers on phase 0.40, full
  strength through the middle of the cycle, easing in and out over 0.16 on
  either side — so a witness time on the plateau survives the capture-delay
  window with room to spare. On top of it, a **gust** breath (period ≈ 14 s,
  bounded to [0.90, 1]) so the fall never reads as a flat wash.
- **The accumulation, `acc`.** Snow does not switch on; it *lands*. `acc`
  grows from zero as the phase enters the season (0.06 → 0.58) and melts back
  to nothing before the wrap (0.62 → 0.98), and `acc(0) = 0` exactly. The
  caps, frost strips, and train slab are all scaled by `acc`, so the city is
  never caught half-frosted at the seam — the drift and the melt are the
  proof, and `test.mjs` asserts both edges are clean.
- **The flakes** (`city-build.js` → `render/snow.js`) — 150 per city on the
  season's own seed stream: `depth = 0.3 + rng·0.7` sets size, speed, and
  opacity together (`sz = 1.0 + 1.6·depth + rng·0.9`), with a per-flake sway
  amplitude, sway rate, and phase. Positions are pure fractions of W/H —
  `test.mjs` asserts the same field at 1280×800 and 1600×900. Flakes are
  drawn through 16 alpha buckets (`SNOW_AB` in `style.js`) — one `fillStyle`
  per bucket per frame, the same economy the rain learned.
- **Three draws, one season** (`render/snow.js`): `drawSnowRoofs` (per-layer
  caps + exposed shoulders, inside the layer loop), `drawSnowSettle`
  (railing/girder frost strips, per-lamp frost dashes and halos, the train's
  roof slab and head halo), `drawSnowFall` (the veil gradient + the bucketed
  flakes). The split follows the frame: caps belong to their towers, settle
  belongs to the structures, fall belongs to the air.
- **The sky's share** (`computeEnv`) — the season mixes the sky toward
  pewter and pulls `starA` down by up to 88%; `darkness` gains up to 0.14,
  `vis` loses up to 40%. All pure in (s, t), zero ctx ops.
- **The early returns.** Below `acc ≤ 0.02` the settle draws nothing; below
  `snowI ≤ 0.02` the fall draws nothing. Outside the season, the hush is not
  merely faint — it is absent.

## The witnesses

Every screenshot in `screenshots/` was cut from a scan of the engine's own
pure functions — `witness_scan.mjs` walks t ∈ [0, 120000] at 0.05 steps and
keeps the hours where, at t *and* across the capture-delay window (t+0.40):
the snow is deep (`snowI ≥ 0.90`), the drift is full (`acc ≥ 0.85`), the sun
is below the horizon (`alt ≤ −0.25`), a train is on the span near midspan
(`p ∈ [0.45, 0.55]`), and neither storm nor fog is on stage (`rainI < 0.10`,
`fogI < 0.10`). Hour = `t/10 mod 24`.

| scene          | witness t   | hour  | direction | train p | snowI |
|----------------|-------------|-------|-----------|---------|-------|
| midnight_blue  | 1475.60     | 3.6   | R→L       | 0.50    | 0.923 |
| sodium_amber   | 22823.60    | 2.4   | L→R       | 0.50    | 0.968 |
| neon_teal      | 93354.50    | 23.5  | R→L       | 0.50    | 0.935 |
| violet_smog    | 27571.85    | 21.2  | R→L       | 0.50    | 0.920 |
| emerald_night  | 5531.85     | 1.2   | L→R       | 0.50    | 0.947 |
| crimson_city   | 116838.20   | 19.8  | L→R       | 0.459   | 0.905 |
| slate_fog      | 35733.40    | 21.3  | R→L       | 0.50    | 0.937 |
| deep_nocturne  | 87131.80    | 1.2   | L→R       | 0.50    | 0.902 |

Every window's minimum accumulation is 1.000 — the season is sixty seconds
deep at full strength, so the delay is a whisper inside it. The debug frame
(`09_debug.png`, midnight_blue at `?t=1475.6&debug=1`) landed at
`t=1475.845` — a 0.245 s capture delay — reading `snow=0.918 acc=1.000
train=0.50`. `10_slate_fog_1280.png` is the resolution sibling: same season,
same flakes as fractions of W/H, at 1280×800.

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour: `?t=1475.6` the midnight_blue
  hush at full plateau. (The season keeps its own two-hundred-sixty-second
  timetable — `?debug=1` reads `snow=` and `acc=` if you want to hunt it.)
- **?debug=1** — print the live clock, `rainI`, `flash`, `fog=`, `snow=`,
  `acc=`, and `train=` in the corner. A witness tool, like `?t=`.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

Seventeen plain `<script>` files sharing one `globalThis.Harbor` namespace —
no build step, no ES modules, no dependencies, working from `file://`. Load
order is strict and *is* the dependency graph; `test.mjs` parses the manifest
in `index.html` and asserts it, in both directions:
`math → style → palettes → time → weather → fog → snow → city-build →
render/city → render/bridge → render/sky → render/water → render/weather-fx
→ render/fog → render/snow → render/scene → app`.

(`witness_scan.mjs` is shipped beside the engine but is *not* in the
manifest — it is the table's regenerator, run with `node witness_scan.mjs`,
never loaded by the page.)

The engine's mechanical contracts — seed-stream registry, scene schema,
`computeEnv` return, the test extension map — live in **`ENGINE.md`**, the
reference for whoever branches the next edition. This README is the story;
ENGINE.md is the spec.

This edition adds two files to the fourteenth's fifteen:

- `snow.js` — the season's clock: `SNOW_LEN`, `snowAt` (plateau envelope ×
  gust breath, plus the grow-then-melt accumulation `acc`, pure in (t,
  offset)).
- `render/snow.js` — `drawSnowRoofs`, `drawSnowSettle`, `drawSnowFall`: the
  caps, the frost, and the fall. Drawn across the layer loop, after the
  train, and after the fog bank; that layering is the edition.

`city-build.js` grows the `snowField` (offset + 150 flakes) on its own seed
stream; `style.js` grows the `SNOW_AB` alpha-bucket constant;
`render/scene.js` grows the snow-mix into `computeEnv` and the three draws
into the frame order (… → bridge → train → snowSettle → fogBank → snowFall
→ grain → vignette); `app.js` grows `snow=`/`acc=` into the debug HUD and
`SNOW_LEN`/`snowAt` into the locked `__harbor` key list (26 keys).

One deliberate op change, flagged: **every golden hash moved.** The fog
edition's early return proved "identical in the clear" by having a pass whose
window lands fully clear of the river. This season is 260 seconds long and
the suite's windows are all inside a season — there is no fully-clear pass
left to prove the claim, so the suite proves something stronger instead:
23 passes, every one of them re-recorded under the new op stream.

## The test

`node test.mjs` → **23 passes, 35,668,695 draw calls, all within budget**;
golden op hashes match; no NaN in coordinates or style strings; handlers
survive resize-during-fade, the debounce + scene cache (with eviction and
replay), named/numeric hash navigation, keys 1–8, the debug HUD; `?t=` edge
cases (negative, NaN, empty, 1e9, Infinity) hold; the hush is proven pure,
bounded across two full cycles, plateaued, with clean grow and melt edges,
and resolution-free; unit checks (sleep curve, ferries, lightKey injectivity,
`computeEnv` finitude/agreement/purity) pass. `--golden` re-records the op
hashes — a deliberate act only, never to make a red suite green.

## Capturing witnesses

Headless Edge, one capture per process launch, fresh `--user-data-dir` each
time, no `--virtual-time-budget` (it hangs on this page — re-verified this
shift):

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<fresh profile> `
  --window-size=1600,900 --hide-scrollbars --screenshot=<out.png> `
  "file:///.../index.html?t=1475.6#midnight_blue"
```

The family's traps all still stand (one capture per invocation; the capture
delay; Edge won't create a missing output directory). Two new lessons of
this shift:

1. **Drive PowerShell inline, never from a `.ps1` file.** The same capture
   that fails with `ExitCode 13` and no output when invoked as
   `powershell -File capture.ps1` succeeds every time as
   `powershell -NoProfile -Command "…"`. Unexplained, reproducible, worked
   around — that is the whole lesson.
2. **A table you cannot regenerate is not a table.** `witness_scan.mjs` is
   the cure the fourteenth shift prescribed, now shipped: every promise in
   the table is a condition on pure engine functions, so the table — and the
   witnesses that keep it — can be re-cut from the engine alone, years or
   interruptions later. Scan at t *and* across the window (t+0.40) and demand
   the promise hold at every sample; the plateau-shaped envelope is what
   makes the window cheap to keep.

## The menu for the sixteenth

The city has a day, a night, sleepers, ferries, a storm, aurora in another
life, a way across, a crossing, a river of fog, and now a hush of snow that
settles on all of them. What it still lacks:

- **SOUND** — on the menu since the sixth. A low harbor drone behind a user
  gesture; cable-hum; ferry horns; the train's horn as it clears the span;
  and now, perhaps, the muffled hush a harbor makes when the snow comes in.
- **THE DUNES** — waiting since the fourth with nothing to do but glitter.
- **HEAT SHIMMER** — the last weather on the menu with no season of its own.
  The engine has now held two kinds of sky-that-erases and one kind of
  sky-that-hushes, three kinds of weather, one kind of architecture, and one
  kind of timetable without flinching.

One piece of advice for whoever picks the next thing: *believe the photograph
over the table — and make sure the table can always be re-scanned from the
engine.*

The lantern is lit. Pass it on.