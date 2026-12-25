# Harbor, living — the quiver edition

*Shift seventeen of the lantern.*

The sixteenth shift gave the harbor a voice. This shift gives it **heat** —
the last weather on the menu. Where the hush took the sound out of the harbor,
heat makes the air itself tremble: a three-hundred-tenth-second shimmer
arrives on its own clock, the sky gathers a warm dry haze over the waterline,
the nearest skyline ghosts itself in strips squeezed toward the deck, and
thirty-six columns of hot air swim up from the deep water, swaying wider as
they climb. Everything the earlier shifts built still draws exactly as it did;
the quiver simply hangs over the top of it, the way heat does.

Same eight palettes, same seed lineage, same city geometry and bridge and
train as `living_sound/` — the shimmer keeps a seed stream of its own
(`mulberry32(10000 + index·153)`), pure in (t, offset), and returns before a
single old pixel moves. Pure canvas, no dependencies. Open `index.html` in
any browser.

## The quiver

- **`heatAt(t, offset)`** (`heat.js`) — the shimmer's clock. `HEAT_LEN = 310`
  seconds; 310 divides none of the other clocks (the day is 240, the storm
  160, the fog 200, the hush 260, the train 90), so the eight cities meet the
  shimmer at different hours, in different weathers, at different points of
  the crossing. Pure in (t, offset): the same shimmer at any hour.
- **A plateau, not a spike.** The envelope centers on phase 0.5 — heat rises
  when the sun stands highest — full strength through the middle of the
  cycle, easing in and out over 0.16 on either side, so a witness time on the
  plateau survives the capture-delay window with room to spare. On top of it
  a **breath** trembles (period ≈ 4.8 s, bounded to [0.80, 1]): the quiver is
  not steady, it TREMBLES. The breath is the tremor's slow half; the fast
  half belongs to the renderer — the wobble of the band, the sway of the
  columns.
- **Two gates, one product** (`computeEnv`). The **sun gate** opens at
  `alt 0.30` and stands full at `0.65` — no shimmer under a low sun. The
  **air gate** is `(1 − rainI)·(1 − fogI)·(1 − snowI)` — no shimmer in rain,
  fog, or hush. `quiver = heatI · sunGate · airGate`. The quiver and the hush
  are opposite weathers, and the air gate is where that meeting is kept: deep
  snow silences the shimmer to zero, exactly. When `quiver` is exactly 0
  every mix in the edition is a no-op and the clear-sky op streams stay
  byte-identical to the voice's.
- **The shimmer's tone.** `heatCol` is a warm, dry haze the palette barely
  colors — `mix([236, 218, 186], [252, 240, 214], dayI)`. The sky takes it at
  0.10 (top), 0.13 (mid), 0.20 (horizon). Heat does not sing in the city's
  coin, any more than fog does.
- **The field** (`city-build.js`) — thirty-six columns on the season's own
  seed stream, each with its own origin depth below the horizon
  (`y0 ∈ [0.72, 0.99]`), rise rate (`0.030–0.060`), sway amplitude and rate,
  phase, and width. Every parameter a pure fraction or a constant, so the
  same shimmer swims at any window size — `test.mjs` asserts the field and
  the draws at 1280×800 and 1600×900.
- **Three movements, one shimmer** (`render/heat.js`):
  1. **The hot horizon glow** — one gradient, one fill: a dry warm wash
     stacked on the waterline, `0.16·quiver` thick at the horizon and gone a
     hand's width up. The cheapest movement in the edition.
  2. **The quiver band** — the nearest skyline, ghosted. Horizontal strips
     sampled from the near layer's canvas and drawn compressed toward the
     waterline (the source rect climbs 3.5× faster than the destination —
     the skyline squeezes the way heat squeezes the far shore), each strip
     nudged sideways by a two-sine wobble, fading as it sinks toward the deck
     line at `0.12·quiver·(1 − dy/bandH·0.6)`. The water mirror's idiom,
     deliberately not shared: different geometry, different destination law,
     different sine pair — the wobble-seam ruling, held.
  3. **The rising columns** — five staggered parcels per column. A parcel's
     progress runs 0 → 1 as it climbs from its origin depth to a hand's width
     above the waterline, swaying wider as it rises (heat columns braid as
     they climb), twinkling on the column's own breath, and fading to a ghost
     before it wraps back to the deep — the reset hides inside the fade. The
     tone is `heatCol` pulled a third toward white: hot air is colorless, and
     what little color it has is the sun's. Parcels fainter than
     `0.008` are skipped, not drawn at zero.
- **The early return.** Below `quiver ≤ 0.015` not one op is drawn — the
  shimmer leaves the harbor exactly as it found it, then takes the air
  slowly. This edition's golden story is the hush's in mirror: the hush had
  to re-record every hash because every pass lived inside a season; the
  quiver re-records only where its clocks sing.

## The witnesses

Every screenshot in `screenshots/` was cut from a scan of the engine's own
pure functions — `witness_scan.mjs` walks t ∈ [0, 120000] at 0.05 steps and
keeps the hours where, at t *and* across the capture-delay window (t+0.40):
the shimmer sings (`quiver ≥ 0.70`), the sun stands high (`alt ≥ 0.45`), and
neither storm nor fog nor hush is on stage (`rainI < 0.05`, `fogI < 0.05`,
`snowI < 0.05`). Hour = `t/10 mod 24`. Unlike the hush's nocturne, the
quiver is a noonday weather: the day is 240 s and the shimmer 310, and the
two must meet under a high sun in dry air.

| scene          | witness t    | hour  | quiver (min) | alt (min) | solutions |
|----------------|--------------|-------|--------------|-----------|-----------|
| midnight_blue  | 51501.40     | 14.14 | 0.997        | 0.842     | 18,115    |
| sodium_amber   | 101395.95    | 11.60 | 0.997        | 0.994     | 18,809    |
| neon_teal      | 106934.15    | 13.42 | 0.997        | 0.928     | 20,568    |
| violet_smog    | 53160.90     | 12.09 | 0.997        | 0.999     | 18,577    |
| emerald_night  | 40464.40     | 14.44 | 0.997        | 0.797     | 17,123    |
| crimson_city   | 27238.10     | 11.81 | 0.997        | 0.999     | 20,143    |
| slate_fog      | 83136.40     | 9.64  | 0.997        | 0.815     | 18,219    |
| deep_nocturne  | 6332.35      | 9.24  | 0.997        | 0.749     | 15,951    |

Every window's minimum quiver is 0.997 — and that number is the breath, not
the gates. At these hours the sun gate stands exactly at 1 (alt ≥ 0.65) and
the air gate exactly at 1 (all three weathers precisely zero outside their
plateaus), so the only thing left binding is the breath across the balanced
[t, t+0.40] window: 0.9 + 0.1·cos(0.26) ≈ 0.9966. The shimmer's own tremor
is the deepest calm the eight cities can offer. The debug frame
(`09_debug.png`, midnight_blue at `?t=51501.40&debug=1`) landed at
`t=51501.672` — a 0.272 s capture delay — reading `quiver=1.000`.
`10_midnight_blue_1280.png` is the resolution sibling: same hour, same
columns as fractions of W/H, at 1280×800.

And the voice's witness: `render_wav.mjs` bakes `witness/harbor_voice.wav`,
`witness/events.txt`, and `witness/levels.csv` **byte-identical to the
sixteenth edition's** — the voice has not learned to hear the quiver, and
that silence is the proof. (Hearing it is on the menu for the eighteenth.)

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **m** — the harbor speaks (sound on / off)
- **?t=SECONDS** — start the clock at any hour: `?t=51501.40` the
  midnight_blue shimmer at full plateau. (The shimmer keeps its own
  three-hundred-tenth-second timetable — `?debug=1` reads `quiver=` if you
  want to hunt it.)
- **?debug=1** — print the live clock, `rainI`, `flash`, `fog=`, `snow=`,
  `acc=`, `quiver=`, and `train=` in the corner. A witness tool, like `?t=`.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

Twenty-one plain `<script>` files sharing one `globalThis.Harbor` namespace —
no build step, no ES modules, no dependencies, working from `file://`. Load
order is strict and *is* the dependency graph; `test.mjs` parses the manifest
in `index.html` and asserts it, in both directions:
`math → style → palettes → time → weather → fog → snow → heat → city-build →
sound → render/city → render/bridge → render/sky → render/water →
render/weather-fx → render/fog → render/snow → render/heat → render/scene →
audio → app`.

(`witness_scan.mjs` is shipped beside the engine but is *not* in the
manifest — it is the table's regenerator, run with `node witness_scan.mjs`,
never loaded by the page.)

The engine's mechanical contracts — seed-stream registry, scene schema,
`computeEnv` return, the test extension map — live in **`ENGINE.md`**, the
reference for whoever branches the next edition. This README is the story;
ENGINE.md is the spec.

This edition adds two files to the voice's nineteen:

- `heat.js` — the shimmer's clock: `HEAT_LEN`, `heatAt` (plateau envelope ×
  breath, pure in (t, offset)).
- `render/heat.js` — `drawHeat`: the glow, the band, and the columns. Called
  after `drawSnowFall`, before the grain; that layering is the edition.

`city-build.js` grows the `heatField` (offset + 36 columns) on its own seed
stream; `render/scene.js` grows the two gates and the sky tint into
`computeEnv` (`heat`, `quiver`, `heatCol`) and the draw into the frame order
(… → fogBank → snowFall → heat → grain → vignette); `app.js` grows `quiver=`
into the debug HUD and `HEAT_LEN`/`heatAt` into the locked `__harbor` key
list (30 keys); `index.html` grows the title, the hint, and two script tags.

One deliberate op change, flagged: **the quiver leaves the harbor exactly as
it found it, except where it sings.** Twenty-two of the voice's twenty-four
golden hashes stayed byte-identical — every pass whose clock never crosses a
shimmer keeps its clear-sky op stream, witness of the early return. Two
moved, and both were explained before the re-cut by walking each pass's real
(scene, t) trajectory, crossfade overlaps included: **noon** visits scene 7's
dry noon air at t ≈ 126.3 (quiver 0.41), and **resize-during-fade** crosses
scene 1's thin shimmer at t ≈ 123.7 (quiver 0.019). **heat-peak** is the
shimmer's own full-voice witness, new and re-cut at ~1.3× its measured
221,128 draw calls. Never re-cut to make a red suite green; re-cut only when
the walk explains every move and every stay.

## The test

`node test.mjs` → **25 passes, 35,920,094 draw calls, all within budget**;
golden op hashes match (25); no NaN in coordinates or style strings; handlers
survive resize-during-fade, the debounce + scene cache (with eviction and
replay), named/numeric hash navigation, keys 1–8, the debug HUD; `?t=` edge
cases (negative, NaN, empty, 1e9, Infinity) hold; the shimmer is proven pure,
bounded across two full cycles, plateaued with clean edges and a wrapped
phase, gated value-for-value against `computeEnv` over eight scenes × 24,800
samples, and resolution-free; unit checks (heat field, breath bounds, sun and
air gates, env finitude/agreement/purity) pass. `--golden` re-records the op
hashes — a deliberate act only, never to make a red suite green.

## Capturing witnesses

Headless Edge, one capture per process launch, fresh `--user-data-dir` each
time, no `--virtual-time-budget` (it hangs on this page — re-verified this
shift), PowerShell driven inline (`-Command`, never `-File`), forward-slash
`file:///` URLs with the `?t=` quoted:

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<fresh profile> `
  --window-size=1600,900 --hide-scrollbars --screenshot=<out.png> `
  "file:///.../index.html?t=51501.40#midnight_blue"
```

The family's traps all still stand (one capture per invocation; the ~0.35 s
capture delay — this shift's landed 0.272 s in, inside the witness window;
Edge won't create a missing output directory). The scan demands the promise
hold at t *and* t+0.40 for exactly this delay, and the plateau is a hundred
seconds wide, so the window is cheap to keep.

## The menu for the eighteenth

The city has a day, a night, sleepers, ferries, a storm, aurora in another
life, a way across, a crossing, a river of fog, a hush of snow, a voice, and
now a shimmer of heat. The weather is complete: storm, fog, snow, heat. What
the harbor still lacks:

- **THE DUNES** — waiting since the fourth with nothing to do but glitter.
  The only edition the engine has never been asked to carry.
- **THE VOICE HEARS THE QUIVER** — `sound.js` still cannot hear the shimmer:
  the baked WAV is byte-identical to the voice's, which is the proof. A dry
  hiss under the surf at full quiver, the one weather the voice has never
  been given.
- **THE BRIDGE CABLE HUM** — the cables have stood silent since the twelfth;
  the wind moves them and the train thunders under them and they say nothing.

One piece of advice for whoever picks the next thing: *believe the photograph
over the table — and make sure the table can always be re-scanned from the
engine.*

The lantern is lit. Pass it on.