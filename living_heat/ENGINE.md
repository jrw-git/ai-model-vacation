# ENGINE.md — harbor living-canvas mechanical contracts (tip: living_heat, shift 17)

# THIS IS A MAP NOT A RECIPE

## 0. Workflow rules (read first)
- Branching a new `living_<edition>/`: `cp -r living_heat living_<edition>` FIRST, then read/edit only inside the new folder.
  Reading the old tip first forces duplicate reads for `edit_file_tool` (paths differ, read-cache misses).
- Never read root `index.html` in full. Use `search_file_line` for `Living Canvas Editions` (edition card grid, ~line 205)
  and `notes-list` (Vacation Notes list, ~line 440); edit cards there when adding an edition.
- New-system checklist: own seed stream (never the geometry-RNG tail — window size changes call counts), pure-in-t clocks,
  per-frame scalars via `computeEnv`, add file to manifest + `EXPECTED_MANIFEST` **and to `render_wav.mjs`'s MANIFEST**
  (shift-17 trap: that list is a second copy of the manifest; a stale one crashes the WAV bake at the first destructure),
  extend `__harbor` keys + the locked `Object.keys(H).sort()` list, re-cut budgets/golden deliberately (never slacken a red suite).
- **Shift-17 lesson — the trajectory walk before the re-cut.** A gated system's golden hashes move only where its clock sings.
  Before re-recording, walk every pass's real (scene, t) trajectory — crossfade overlaps included — and predict which hashes
  must move. This shift the probe predicted exactly the two movers (noon: scene 7 at t≈126.3, quiver 0.41; resize-during-fade:
  scene 1 at t≈123.7, quiver 0.019) and the re-record confirmed them. Never re-cut to make a red suite green; re-cut only when
  the walk explains every move and every stay.
- **Shift-17 lesson — the early return is a feature with a golden story.** A system that returns before any op below a small
  gate (here `quiver ≤ 0.015`) keeps most hashes byte-identical: 22 of 24 stayed, exactly as the hush's opposite story
  (every hash moved) predicted a mirror. The suite's total tells the truth: +251,399 calls = heat-peak 221,128 + ~30,271
  from the two movers' quiver fires.
- Beware the lineage's standing traps: a new style constant must be added to its module's RETURN object (a const without an
  export crashes at first use, not at load); `witness_scan.mjs` and `render_wav.mjs` are shipped but NOT in the manifest —
  keep both out of `EXPECTED_MANIFEST` (the test only parses `index.html` tags).
- Shift-16 traps, still live: (a) `s.p` is the palette OBJECT, not its index — use `PALETTES.indexOf(s.p)`;
  (b) the fleet size lives on the geometry-RNG tail, so anything that reads `s.ferries.length` is window-sized by
  inheritance — say so out loud in tests instead of pretending; (c) WebAudio in the VM sandbox: `audio.js` must feature-detect
  `AudioContext` and export a silent stub, or every headless pass dies at load.

## 1. `<script>` manifest load order (index.html, locked by test.mjs — 21 files)
```
math.js → style.js → palettes.js → time.js → weather.js → fog.js → snow.js → heat.js → city-build.js
→ sound.js → render/city.js → render/bridge.js → render/sky.js → render/water.js
→ render/weather-fx.js → render/fog.js → render/snow.js → render/heat.js → render/scene.js → audio.js → app.js
```
- IIFE pattern: `math.js` owns the only top-level statement, `globalThis.Harbor = {};`. Every other file is
  `(() => { "use strict"; const {..} = Harbor.<ns>; Harbor.<ns> = (() => {...})(); })();` destructuring deps at load.
- Manifest order IS the dependency graph; a wrong order fails loudly at load, never at first frame.
  (`heat.js` needs only `Harbor.math` but rides with the weather clocks — time → weather → fog → snow → heat;
  `render/heat.js` needs `Harbor.math` + `Harbor.style` and reads the near layer's renderer-owned canvas, so it rides
  after `render/snow.js`; `render/scene.js` destructures `Harbor.render.heat` and calls `drawHeat` after `drawSnowFall`.)
- `app.js` is last and additionally exports the test hook `globalThis.__harbor` (fixed key list, §5).
- `witness_scan.mjs` (~130 s, t ∈ [0, 120000] @ 0.05) and `render_wav.mjs` (bakes `witness/harbor_voice.wav`,
  `events.txt`, `levels.csv`; `node render_wav.mjs [scene] [seconds]`) live beside the engine, boot it in a `vm` sandbox,
  and are never loaded by the page. **`render_wav.mjs` carries its own MANIFEST copy — keep it in lockstep with §1.**

## 2. Seed stream registry (exact formulas, all mulberry32)
| Stream | Formula | Where | Feeds |
|---|---|---|---|
| geometry | `mulberry32(3000 + index * 211)` | city-build.js | layers, stars, shimmer, legacy `fog`, ferries (window-sized tail!), sunR/moonR, drops, rainGlints |
| storm | `mulberry32(7000 + index * 97)()` | city-build.js | `s.stormOffset` (single draw) |
| bridge | `mulberry32(9200 + index * 137)` | city-build.js | every `s.bridge.*` field |
| train | `mulberry32(9400 + index * 139)` | city-build.js | `s.train.{offset,lenFrac,bodyFrac}` |
| fog | `mulberry32(9800 + index * 149)` | city-build.js | `s.fogBank.offset` + band phases |
| snow | `mulberry32(9900 + index * 151)` | city-build.js | `s.snowField.offset` + 150 flake param sets |
| heat | `mulberry32(10000 + index * 153)` | city-build.js | `s.heatField.offset` + 36 column param sets |
| grain | `mulberry32(9600)` | app.js | film-grain tile (no per-index stream) |
- **No stream for the voice** — `sound.js` draws from no RNG at all. Its one derived quantity, the thunder delay, stretches
  the storm salt: `mod1(stormOffset * 7.31 + 0.13)`. The WAV renderer's noise uses `mulberry32(424242)`, a number the engine
  owns nowhere (it is texture, not witness — never add 424242 to this table's pattern).
- Clock constants: `DAY_LEN=240` (time.js), `STORM_LEN=160` (weather.js), `TRAIN_LEN=90` / `TRAIN_ACTIVE=0.62` (time.js),
  `FOG_LEN=200` (fog.js), `SNOW_LEN=260` (snow.js), **`HEAT_LEN=310` (heat.js)**. 310 divides none of the others, so the
  eight cities meet the shimmer at different hours, in different weathers, at different points of the crossing.
  **The voice has no clock constant** — it reads the clocks above.
- Lightning salt: `stormSeed(s) = s.stormOffset * 997` — shared by flash, bolt, debug HUD, and (read-only) thunder.

## 3. Scene schema — exact return of `buildScene(index, W, H)`
```
{ p, horizon, layers, stars, shimmer, fog, ferries, W, H, sunR, moonR,
  stormOffset, drops, rainGlints, bridge, train, fogBank, snowField, heatField }
```
- `horizon = Math.round(H * 0.70)`.
- ⚠️ Four distinct weather fields, do not conflate:
  - `s.fog` = legacy 2-entry gradient strip drawn BETWEEN city layers: `[{y,h,a,speed,phase}]`, geometry-RNG-fed.
  - `s.fogBank` = shift-14 fog river: `{ offset, bands: [{y,h,a,drift,speed,phase} × 3] }`, pure fractions of H.
  - `s.snowField` = shift-15 hush: `{ offset, flakes: [{depth,sz,fallF,swayA,swayS,phase} × 150] }`, pure fractions of W/H.
  - `s.heatField` = shift-17 quiver: `{ offset, cols: [{x,y0,riseF,swayA,swayS,phase,sz} × 36] }`, pure fractions of W/H —
    `y0 ∈ [0.72, 0.99]` (origin depth below horizon), `riseF ∈ [0.030, 0.060]`, `swayA ∈ [1.5, 4.5]`, `swayS ∈ [1.2, 2.8]`,
    `phase ∈ [0, 2π)`, `sz ∈ [2, 4.5)`. Columns are STATIC shape data — the rising is render/heat.js's language, pure in
    (t, offset), spoken here as parameters only.
- The voice adds NOTHING to the scene schema — it is a pure reader of `(s, t)`, not a state holder.
  (`s.snowBuckets` in render code is likewise a cache, untouched by all.)
- `layers[i] = { depth, towers, windows, beacons, groups, canvas, lightKey }` — `canvas`/`lightKey` are
  renderer-owned caches; pure code must never write them (test locks this). `render/heat.js` READS the near layer's
  canvas (ghost strips) — reading a cache is fine, writing is not.
- window entry: `{ x, y, w:5, h:6, c, th, flick, ph, sp, sleepTh, nightOwl }` — derived by irrational mixing, never fresh rng.
- ferry: `{ p0..p3 (bezier control points), period (70–160 s), offset, green }`; position via `ferryAt(f, t)` → `{x, y, u, raw}`.
  ⚠️ The ferry COUNT is window-sized (geometry tail) — the one inherited resolution dependence the lineage owns.
- `bridge`, `train`, `drop`, `shimmer`, `star` shapes as in living_snow ENGINE.md §3 (unchanged since).

## 4. `computeEnv(s, t)` — 31 keys (the 28 of shift 16, plus `heat`, `quiver`, `heatCol`)
Pure in (s, t), zero ctx ops. Draw order: sky → layers (+legacy fog strips; +snowRoofs caps) → wet sheen →
light pollution → water → weather-fx → bridge → train → snowSettle → fogBank → snowFall → **heat** → grain → vignette.

The quiver's own contract (render/scene.js):
```
heat      = heatAt(t, s.heatField.offset)                    // { ph, heatI }
sunGate   = smooth(clamp((alt - 0.30) / 0.35, 0, 1))         // opens alt 0.30, full 0.65
airGate   = (1 - rainI) * (1 - fogI) * (1 - snowI)           // no shimmer in rain, fog, or hush
quiver    = clamp(heat.heatI * sunGate * airGate, 0, 1)
heatCol   = mix([236, 218, 186], [252, 240, 214], dayI)      // warm dry haze; palette barely colors it
```
Sky tint, gated: `if (quiver > 0.01) { top = mix(top, heatCol, 0.10·quiver); mid = mix(mid, heatCol, 0.13·quiver);
hor = mix(hor, heatCol, 0.20·quiver); }` — the 0.01 floor keeps clear skies byte-identical.

`heatAt(t, offset)` (heat.js) — pure in (t, offset):
- `ph = mod1(t / HEAT_LEN + offset)`; plateau centered ph 0.5, full through `|ph − 0.5| ≤ 0.18`, easing over 0.16 on
  either side (`env = smooth(clamp((0.34 − d) / 0.16, 0, 1))`); **breath** `0.90 + 0.10·sin(t·1.3 + offset·2π)` ∈ [0.80, 1]
  — the quiver is not steady, it TREMBLES; `heatI = clamp(env · breath, 0, 1)`.
- The breath is the tremor's slow half. The fast half is render/heat.js: the band's two-sine wobble and the columns' sway.

`drawHeat(ctx, s, env)` (render/heat.js) — three movements, one early return:
- `if (quiver <= 0.015) return;` — no shimmer, no ops. This line is why 22 of 24 golden hashes stayed byte-identical.
- **Glow**: one gradient, one fillRect — `horizon − H·0.10` up from the horizon, alpha `0.16·quiver` at the horizon → 0 above.
- **Quiver band**: `bandH = H·0.05`, strip height 2, source rect climbs `expand = 3.5`× faster than destination (the
  skyline squeezes); wobble `sin(t·3.1 + dy·0.9)·(1.2 + dy·0.10) + sin(t·5.7 + dy·0.41)·0.9`, × quiver;
  alpha `0.12·quiver·(1 − (dy/bandH)·0.6)`; `drawImage` of the near layer's canvas — NOT draw-counted but op-hashed.
  The water mirror's idiom, deliberately not shared (the wobble-seam ruling: four existing sites stay unshared; this is a
  fifth, mirroring the technique, not the code — do not unify).
- **Rising columns**: 36 cols × 5 parcels; `prog = mod1(t·c.riseF − c.y0 + j·0.2 + c.phase·0.0318)` INCREASES with t
  (parcels rise); `colWarm = mix(heatCol, [255,255,250], 0.35)`; sway widens with prog (`swayA·(0.4 + prog)`);
  twinkle `0.55 + 0.45·sin(t·swayS·2.3 + phase·1.7)`; alpha `0.07·quiver·(1 − prog·0.75)·twinkle`; skip `< 0.008`.
  ≈1,474 fillRects/frame at peak (heat-peak total 221,128 over 150 frames).

`voiceAt(s, t)` (sound.js) — unchanged this shift, still pure in (s, t), still reads only the pure clocks. Exact return:
```
{ t, phase, alt, night,
  drone, swell, rain, thunder, wind, muffle,
  trainHorn, hornDir, hornOct,
  ferryHorns }
```
- `phase = mod1(t / DAY_LEN)`; `alt = -cos(phase·2π)`; `dayI = clamp(alt·2.2, 0, 1)`;
  `night = 0.30 + 0.70·(1 − dayI)`; `sleep = sleepAt(phase)`.
  ⚠️ Computed from the phase DIRECTLY, not via `cyclePos` — `cyclePos` reads `s.W`/`s.horizon`, and the voice
  must not care how wide the window is. (Same numbers as env's, different route; the suite checks agreement.)
- `drone = (0.22 + 0.16·night)·(1 − 0.30·sleep)` · `swell = 0.5 + 0.5·sin(t·0.55 + πi/4)` where
  `i = PALETTES.indexOf(s.p)` (**not** `s.p` — palette object!) · `rain = stormAt(t, s.stormOffset).rainI`
  · `wind = clamp(0.55·snow.snowI + 0.35·rain, 0, 1)` · `fogI = fogAt(t, s.fogBank.offset).fogI`
  · `snow = snowAt(t, s.snowField.offset)` (the whole `{ph, snowI, acc}`).
  **The voice does NOT read the quiver** — `voiceAt` has no heat term. The baked WAV is byte-identical to living_sound's,
  which is the standing proof. Teaching it to hear the shimmer is on the shift-18 menu; when you do, re-bake and the
  WAV will move (deliberately).
- `muffle = clamp(0.55·snow.snowI·(0.5 + 0.5·snow.acc) + 0.30·fogI + 0.12·rain, 0, 0.92)`.
- `thunderDelay(s) = 0.6 + 2.2·mod1(s.stormOffset·7.31 + 0.13)` ∈ [0.6, 2.8];
  `thunder = lightningAt(t − d, stormAt(t − d, s.stormOffset).rainI, stormSeed(s))` — sound after light,
  read at the strike time's own rain level.
- `trainHorn = clamp(bump(p, 0.885, 0.05) + bump(p, 0.965, 0.035), 0, 1)` with
  `bump(u, c, w) = smooth(clamp(1 − |u − c|/w, 0, 1))`; **0 whenever `tr.active` is false** (never over an empty span).
- `ferryHorns[i] = smooth(clamp(1 − ferryAt(f, t).u / 0.018, 0, 1))·(0.35 + 0.65·max(night, fogI))` — one blast
  per lap, on the same `u`-crosses-0 edge the wake reads.

`audio.js` — the live layer. Exports `Harbor.audio = { supported, live, unlock(), toggle(), update(env, s, t) }`.
- Feature-detects `AudioContext || webkitAudioContext` (window, then global); **absent → `{supported: false,
  live: false, unlock() {}, toggle() → false, update() {}}`** — the silent stub every headless pass loads.
- Zero canvas calls by construction.
- All parameter moves ride `setTargetAtTime`; per-frame `update` allocates nothing.
- `toggle()` builds the graph on first call (user-gesture gate) and flips master gain; `m` in app.js is the only caller.
- Timbre constants (taste, not witness): drone 55/55.7 Hz triangles; train horn B♭3+D♭4 / G♭3+B♭3 saws through a
  1400 Hz lowpass; foghorn G2+G3 sines (octave ×0.4); muffle bus = one master lowpass, 5 kHz clear → 350 Hz deep drift.

## 5. test.mjs extension map (anchors verified 2026-12, shift 17)
- `EXPECTED_MANIFEST` — line 39 (array of the 21 filenames, §1 order); asserted via `deepStrictEqual` vs parsed
  `<script>` tags. Missing OR extra tag fails; add new files here deliberately — and in `render_wav.mjs`'s copy.
- `DRAW_BUDGETS` — keyed by pass label (25 entries, `snow-peak` first at 1_700_000, **`heat-peak` second at 287_500** —
  measured 221,128 × ~1.3; guard verified firing by starving it to 100_000). Budgets re-cut only when op shape changes.
- Locked export list — `assert.deepStrictEqual(Object.keys(H).sort(), [...])` at ~lines 655–662, now **30 keys**:
  the 28 of shift 16 plus `heatAt` and `HEAT_LEN`. Adding a `__harbor` key REQUIRES adding it here.
- `quiverProxy` selector (~line 390) — an INDEPENDENT re-derivation of the whole quiver chain (plateau × breath ×
  sunGate × airGate, hardcoded 310 so the pass cannot drift with the engine); argmax over t ∈ [0, 310·25) @ 0.5 steps;
  asserts best ≥ 0.7 ("the clocks are broken" otherwise); `runPass(?t=${bestQuiverT}&debug=1, "heat-peak", {frames: 150})`.
- Heat unit block (~lines 987–1060): every scene carries a field (offset ∈ [0,1), 36 cols, every param in range);
  `heatAt` bounded across two full cycles per scene; the witness window promise (heatI ≥ 0.79 at the scan's promise
  hours); plateau center dense (> 0.8), cool edge cool; purity (same (t, offset) → `deepEqual`, twice); resolution
  freedom — same offset, same columns, at 1280×800 vs 1600×900.
- Env gate checks (~lines 1186–1263): `env.quiver` finite + faithful to `quiverProxy`-style math for all 8 scenes across
  fixed samples + each weather's peak + the quiver's peak + the heat-peak pass's own hour; scene 0's heat-peak hour
  re-asserted `quiver ≥ 0.7` (selector can't drift from the engine).
- Golden op-stream: 25 hashes. The re-record story: 22 of living_sound's 24 byte-identical (the early-return witness),
  **noon** and **resize-during-fade** moved (trajectory walk explained both before the re-cut), **heat-peak** new.
  `node test.mjs --golden` re-records (deliberate act only).
- Suite totals: 25 passes, 35,920,094 draw calls (was 35,668,695; +251,399 = heat-peak 221,128 + ~30,271 from the two
  movers' quiver fires).
- Everything else per living_snow ENGINE.md §5: VM sandbox 1280×800, `runPass(search, label, opts)`, mock ctx counts
  `fillRect/fill/stroke` (`drawImage` NOT draw-counted but op-hashed — the quiver band lives on this line), `fillText`
  NOT op-hashed, `seededMath` replay, STATS resize/cache locks, `?t=` edge cases.

## 6. Witness artifacts (living_heat/)
- `witness/harbor_voice.wav`, `events.txt`, `levels.csv` — **byte-identical to living_sound's** (scene 0, 180 s, 44.1 kHz
  16-bit PCM, peak 0.890, RMS 0.2076, unclipped; 18 events). The voice has not learned to hear the quiver; the bake
  proves it. `voice_score.png` was not re-baked (the wav did not change).
- `screenshots/` — 10 captures: `01_midnight_blue.png` … `08_deep_nocturne.png` (1600×900, at scan t), `09_debug.png`
  (HUD at `?t=51501.40&debug=1`, landed t=51501.672, `quiver=1.000`), `10_midnight_blue_1280.png` (1280×800 sibling).
- Scan table (README §The witnesses): all 8 cities, min quiver 0.997 (= the breath's floor across the balanced
  [t, t+0.40] window — gates stand at exactly 1 there), 15,951–20,568 solutions each. Regenerate: `node witness_scan.mjs`.
- Capture protocol traps, re-verified: `--headless=new`, NO `--virtual-time-budget` (hangs), fresh `--user-data-dir`
  per launch, inline PowerShell `-Command` (never `-File`), forward-slash file URLs, Edge won't create missing output
  dirs, ~0.27–0.35 s capture delay (the scan's t+0.40 window is sized for exactly this).