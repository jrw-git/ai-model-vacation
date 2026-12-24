# ENGINE.md — harbor living-canvas mechanical contracts (tip: living_fog, shift 14)

# THIS IS A MAP NOT A RECIPE

## 0. Workflow rules (read first)
- Branching a new `living_<edition>/`: `cp -r living_fog living_<edition>` FIRST, then read/edit only inside the new folder.
  Reading the old tip first forces duplicate reads for `edit_file_tool` (paths differ, read-cache misses).
- Never read root `index.html` in full. Use `search_file_line` for `Living Canvas Editions` (edition card grid, ~line 205)
  and `notes-list` (Vacation Notes list, ~line 403); edit cards there when adding an edition.
- New-system checklist: own seed stream (never the geometry-RNG tail — window size changes call counts), pure-in-t clocks,
  per-frame scalars via `computeEnv`, add file to manifest + `EXPECTED_MANIFEST`, extend `__harbor` keys + the locked
  `Object.keys(H).sort()` list, re-cut budgets/golden deliberately (never slacken a red suite).

## 1. `<script>` manifest load order (index.html, locked by test.mjs)
```
math.js → style.js → palettes.js → time.js → weather.js → fog.js → city-build.js
→ render/city.js → render/bridge.js → render/sky.js → render/water.js
→ render/weather-fx.js → render/fog.js → render/scene.js → app.js
```
- IIFE pattern: `math.js` owns the only top-level statement, `globalThis.Harbor = {};`. Every other file is
  `(() => { "use strict"; const {..} = Harbor.<ns>; Harbor.<ns> = (() => {...})(); })();` destructuring deps at load.
- Manifest order IS the dependency graph; a wrong order fails loudly at load, never at first frame.
- `app.js` is last and additionally exports the test hook `globalThis.__harbor` (fixed key list, §5).

## 2. Seed stream registry (exact formulas, all mulberry32)
| Stream | Formula | Where | Feeds |
|---|---|---|---|
| geometry | `mulberry32(3000 + index * 211)` | city-build.js:19 | layers, stars, shimmer, legacy `fog`, ferries, sunR/moonR, drops, rainGlints (RNG tail) |
| storm | `mulberry32(7000 + index * 97)()` | city-build.js:89 | `s.stormOffset` (single draw) |
| bridge | `mulberry32(9200 + index * 137)` | city-build.js:120 | every `s.bridge.*` field |
| train | `mulberry32(9400 + index * 139)` | city-build.js:142 | `s.train.{offset,lenFrac,bodyFrac}` |
| fog | `mulberry32(9800 + index * 149)` | city-build.js:157 | `s.fogBank.offset` + band phases |
| grain | `mulberry32(9600)` | app.js:83 | film-grain tile (no per-index stream) |
- Clock constants: `DAY_LEN=240` (time.js), `STORM_LEN=160` (weather.js), `TRAIN_LEN=90` / `TRAIN_ACTIVE=0.62` (time.js), `FOG_LEN=200` (fog.js).
- Lightning salt: `stormSeed(s) = s.stormOffset * 997` — shared by flash, bolt, debug HUD.
- test.mjs's `seededMath(seed)` is a mulberry32 clone installed as `Math.random` for deterministic pass replay.

## 3. Scene schema — exact return of `buildScene(index, W, H)`
```
{ p, horizon, layers, stars, shimmer, fog, ferries, W, H, sunR, moonR,
  stormOffset, drops, rainGlints, bridge, train, fogBank }
```
- `horizon = Math.round(H * 0.70)`.
- ⚠️ Two distinct fog fields, do not conflate:
  - `s.fog` = legacy 2-entry gradient strip drawn BETWEEN city layers: `[{y,h,a,speed,phase}]`, geometry-RNG-fed.
  - `s.fogBank` = shift-14 fog river: `{ offset, bands: [{y,h,a,drift,speed,phase} × 3] }`, pure fractions of H,
    drawn over everything by render/fog.js (after bridge + train).
- `layers[i] = { depth, towers, windows, beacons, groups, canvas, lightKey }` — `canvas`/`lightKey` are
  renderer-owned caches; pure code must never write them (test locks this).
- window entry: `{ x, y, w:5, h:6, c, th, flick, ph, sp, sleepTh, nightOwl }` — `sleepTh = (th*7.31)%1`,
  `nightOwl = (th*3.77)%1 < 0.12`; derived by irrational mixing, never fresh rng draws.
- ferry: `{ p0..p3 (bezier control points), period (70–160 s), offset, green }`; position via `ferryAt(f, t)` → `{x, y, u, raw}`.
- `bridge = { deckY, xA, xB, topA, topB, cableMid, tw, lightEvery:26, lightPhase, beaconPhA, beaconPhB, suspEvery }` — all pure W/H fractions.
- `train = { offset, lenFrac, bodyFrac }` — pure fractions; `drop = {x,y,len,speed,slant,depth}`, `shimmer = {x,y,len,phase,speed}`, `star = {x,y,s,base,phase,speed}`.

## 4. `computeEnv(s, t)` — exact return (render/scene.js; pure in (s,t), zero ctx ops)
```
{ t, cp, alt, top, mid, hor, dayI, warm, night, storm, rainI, flash,
  stormCol, fog, fogI, fogCol, darkness, sleep, starA, sunX, vis,
  lightKey, tr, trCx, layerEnv }
```
- `cp = { phase, alt, sun:{x,y,on}, moon:{x,y,on} }` (cyclePos); `alt = cp.alt`; `sunX = cp.sun.on ? cp.sun.x : W*0.5`.
- `top/mid/hor` = RGB triples (number arrays): `skyAt(alt,p)` blends, then storm-mix
  (`stormCol = mix([12,15,24],[96,104,118],dayI)` at `0.55/0.50/0.45 · rainI` when rainI > 0.01), then fog-mix
  (`fogSky = mix([54,60,74],[172,180,190],dayI)` at `0.42/0.48/0.62 · fogI` when fogI > 0.01). `fogCol = mix(fogSky, hor, 0.30)`.
- `storm = { ph, cx, rainI }` (stormAt); `fog = { ph, fogI }` (fogAt); `tr = { active, n, ph, dir, p }` (trainAt);
  `trCx = tr.active ? trainCenterFrac(tr, s.train.lenFrac) * W : null`.
- `dayI = clamp(alt*2.2, 0, 1)`; `warm = clamp(1 − |alt|*3.5, 0, 1)`; `night = 0.30 + 0.70*(1 − dayI)`.
- `darkness = clamp((0.10 − alt)*2.8 + 0.30*rainI + 0.10*fogI, 0, 1)`;
  `starA = clamp((0.02 − alt)*3, 0, 1) * (1 − 0.92*rainI) * (1 − 0.80*fogI)`; `vis = 1 − 0.85*rainI`.
- `lightKey = Math.round(sunX/10)*64 + Math.round(alt*24)` (injective; sun-bucket span 49 < 64).
- `layerEnv = { p, W, horizon, hor, sunX, alt, dayI, warm }` — renderLayer's existing env contract.
- `sleep = sleepAt(cp.phase)`. Sole consumer: `drawScene(ctx, s, env, grainPattern)`; draw order:
  sky → layers (+legacy fog strips between i=1/i=2) → wet sheen → light pollution → water → weather-fx →
  bridge → train → fogBank → grain → vignette.

## 5. test.mjs extension map (935 lines; anchors verified 2026-12)
- `EXPECTED_MANIFEST` — line 32 (array of the 15 filenames, §1 order); asserted via `deepStrictEqual` vs parsed
  `<script>` tags at lines 35–37. Missing OR extra tag fails; add new files here deliberately.
- `DRAW_BUDGETS` — lines 78–105, keyed by pass label (23 entries). Budgets = measured counts × ~1.3 headroom;
  re-cut on purpose when op shape changes, never slacken to green a red suite.
- Locked export list — `assert.deepStrictEqual(Object.keys(H).sort(), [...])` at lines 580–585, the 24 keys:
  `DAY_LEN, FOG_LEN, PALETTES, STORM_LEN, TRAIN_ACTIVE, TRAIN_LEN, bezier3, bridgeCableY, buildScene, computeEnv,
  cyclePos, deckLightDim, ferryAt, fogAt, lightningAt, litAmount, mod1, skyAt, sleepAt, stats, stormAt, stormSeed,
  trainAt, trainCenterFrac`. Adding a `__harbor` key REQUIRES adding it here.
- `computeEnv` assertions — block at lines 846–928:
  - finitude (~859–882): 14 scalar fields `[t, alt, dayI, warm, night, rainI, flash, darkness, sleep, starA, sunX,
    vis, lightKey, fogI]` + `fog.{ph,fogI}` + `fogCol[]` + `cp.{alt,phase}` + `tr.p` + `trCx` (when non-null).
  - agreement (~884–905): `assert.equal/deepEqual` vs direct `stormAt/lightningAt/trainAt/fogAt/trainCenterFrac/sleepAt`
    calls, plus the inline `lightKey`, `darkness`, `starA` formulas re-evaluated on env's own fields.
  - purity (~907–928): same (s,t) → deep-equal env; scene fields, `layers[].lightKey`, and rain buckets untouched.
  - sample times include storm-peak and fog-peak: `((0.5 − offset) % 1) · LEN` per scene, plus fixed 0/17.3/1234.5/99999.
- Budget measurement: mock ctx in `runPass` counts `drawCalls++` on `fillRect`/`fill`/`stroke` only (~lines 195–203);
  enforced at lines 315–320 against `DRAW_BUDGETS[label]`. Passes also floor at `drawCalls > 10000`.
- Pass authoring: `runPass(search, label, opts)` — opts: `frames` (default 600), `script` (frame-indexed events
  `key/click/hashchange/resize/sethash/setw`), `hash`, `seed` (seeded Math.random replay), `record`, `checks`
  (`Map<frame, fn(api)>` for mid-run assertions). VM sandbox is 1280×800; scripts run per-file in manifest order.
- Golden op-stream: `runPass` hashes every canvas op (fillRect/fill/stroke/translate/scale/gradients/colorStops/
  drawImage) with incremental FNV-1a (~lines 143–150). `node test.mjs` asserts every label present in `golden.json`
  (lines 324–330); `node test.mjs --golden` records all pass hashes to `golden.json` (write at lines 930–933).
  Deliberate op-stream change: edit engine → run `node test.mjs --golden` → commit new `golden.json` + re-cut
  `DRAW_BUDGETS` entries in the SAME change; investigate any moved hash, never re-cut to make a red suite green.
- Other locks: `PALETTE_NAMES` (lines 65–68, 8 names — rename must update both sides); `STATS` resize/cache asserts
  (~lines 468–504: startup 1 resize / 8 builds, 150 ms debounce, 3-size recency cache with eviction/rebuild);
  `sleepAt` curve checks; ferry finitude across all 8 scenes at t ∈ {0, 17.3, 1234.5, 99999}; `lightKey` collision
  test (sun bucket 0–200 × alt bucket −24..24); `fogBank.bands` resolution-independence (1280×800 vs 1600×900).