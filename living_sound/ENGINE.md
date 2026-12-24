# ENGINE.md — harbor living-canvas mechanical contracts (tip: living_snow, shift 15)

# THIS IS A MAP NOT A RECIPE

## 0. Workflow rules (read first)
- Branching a new `living_<edition>/`: `cp -r living_snow living_<edition>` FIRST, then read/edit only inside the new folder.
  Reading the old tip first forces duplicate reads for `edit_file_tool` (paths differ, read-cache misses).
- Never read root `index.html` in full. Use `search_file_line` for `Living Canvas Editions` (edition card grid, ~line 205)
  and `notes-list` (Vacation Notes list, ~line 403); edit cards there when adding an edition.
- New-system checklist: own seed stream (never the geometry-RNG tail — window size changes call counts), pure-in-t clocks,
  per-frame scalars via `computeEnv`, add file to manifest + `EXPECTED_MANIFEST`, extend `__harbor` keys + the locked
  `Object.keys(H).sort()` list, re-cut budgets/golden deliberately (never slacken a red suite).
- Beware the shift-15 traps: a new style constant must be added to its module's RETURN object (a const without an
  export crashes at first use, not at load); `witness_scan.mjs` is shipped but not in the manifest — keep it out of
  `EXPECTED_MANIFEST` (the test only parses `index.html` tags).

## 1. `<script>` manifest load order (index.html, locked by test.mjs)
```
math.js → style.js → palettes.js → time.js → weather.js → fog.js → snow.js → city-build.js
→ render/city.js → render/bridge.js → render/sky.js → render/water.js
→ render/weather-fx.js → render/fog.js → render/snow.js → render/scene.js → app.js
```
- IIFE pattern: `math.js` owns the only top-level statement, `globalThis.Harbor = {};`. Every other file is
  `(() => { "use strict"; const {..} = Harbor.<ns>; Harbor.<ns> = (() => {...})(); })();` destructuring deps at load.
- Manifest order IS the dependency graph; a wrong order fails loudly at load, never at first frame.
- `app.js` is last and additionally exports the test hook `globalThis.__harbor` (fixed key list, §5).
- `witness_scan.mjs` lives beside the engine, boots it in a `vm` sandbox, and scans t ∈ [0, 120000] at 0.05 steps
  for witness hours (`node witness_scan.mjs`, ~130 s). Not a page script; not in the manifest.

## 2. Seed stream registry (exact formulas, all mulberry32)
| Stream | Formula | Where | Feeds |
|---|---|---|---|
| geometry | `mulberry32(3000 + index * 211)` | city-build.js:19 | layers, stars, shimmer, legacy `fog`, ferries, sunR/moonR, drops, rainGlints (RNG tail) |
| storm | `mulberry32(7000 + index * 97)()` | city-build.js:89 | `s.stormOffset` (single draw) |
| bridge | `mulberry32(9200 + index * 137)` | city-build.js:120 | every `s.bridge.*` field |
| train | `mulberry32(9400 + index * 139)` | city-build.js:142 | `s.train.{offset,lenFrac,bodyFrac}` |
| fog | `mulberry32(9800 + index * 149)` | city-build.js:157 | `s.fogBank.offset` + band phases |
| snow | `mulberry32(9900 + index * 151)` | city-build.js:177 | `s.snowField.offset` + 150 flake param sets |
| grain | `mulberry32(9600)` | app.js:83 | film-grain tile (no per-index stream) |
- Clock constants: `DAY_LEN=240` (time.js), `STORM_LEN=160` (weather.js), `TRAIN_LEN=90` / `TRAIN_ACTIVE=0.62` (time.js),
  `FOG_LEN=200` (fog.js), `SNOW_LEN=260` (snow.js).
- Lightning salt: `stormSeed(s) = s.stormOffset * 997` — shared by flash, bolt, debug HUD.
- test.mjs's `seededMath(seed)` returns an OBJECT with `.random` (a mulberry32 clone), installed as `Math.random` for
  deterministic pass replay; `seededMath(9900).random()` === scene 0's first snow draw (0.906851735431701).

## 3. Scene schema — exact return of `buildScene(index, W, H)`
```
{ p, horizon, layers, stars, shimmer, fog, ferries, W, H, sunR, moonR,
  stormOffset, drops, rainGlints, bridge, train, fogBank, snowField }
```
- `horizon = Math.round(H * 0.70)`.
- ⚠️ Three distinct weather fields, do not conflate:
  - `s.fog` = legacy 2-entry gradient strip drawn BETWEEN city layers: `[{y,h,a,speed,phase}]`, geometry-RNG-fed.
  - `s.fogBank` = shift-14 fog river: `{ offset, bands: [{y,h,a,drift,speed,phase} × 3] }`, pure fractions of H,
    drawn over everything by render/fog.js (after bridge + train).
  - `s.snowField` = shift-15 hush: `{ offset, flakes: [{depth,sz,fallF,swayA,swayS,phase} × 150] }`, pure fractions of
    W/H; `depth = 0.3 + rng·0.7` drives size/speed/opacity together (`sz = 1.0 + 1.6·depth + rng·0.9`); drawn by
    render/snow.js's three functions (roofs per layer, settle after train, fall after fog bank).
- `layers[i] = { depth, towers, windows, beacons, groups, canvas, lightKey }` — `canvas`/`lightKey` are
  renderer-owned caches; pure code must never write them (test locks this). SNOW caps stay per-frame overlays —
  `acc` is deliberately NOT in `lightKey`.
- window entry: `{ x, y, w:5, h:6, c, th, flick, ph, sp, sleepTh, nightOwl }` — `sleepTh = (th*7.31)%1`,
  `nightOwl = (th*3.77)%1 < 0.12`; derived by irrational mixing, never fresh rng draws.
- ferry: `{ p0..p3 (bezier control points), period (70–160 s), offset, green }`; position via `ferryAt(f, t)` → `{x, y, u, raw}`.
- `bridge = { deckY, xA, xB, topA, topB, cableMid, tw, lightEvery:26, lightPhase, beaconPhA, beaconPhB, suspEvery }` — all pure W/H fractions.
- `train = { offset, lenFrac, bodyFrac }` — pure fractions; `drop = {x,y,len,speed,slant,depth}`, `shimmer = {x,y,len,phase,speed}`, `star = {x,y,s,base,phase,speed}`.

## 4. `computeEnv(s, t)` — exact return (render/scene.js; pure in (s,t), zero ctx ops)
```
{ t, cp, alt, top, mid, hor, dayI, warm, night, storm, rainI, flash,
  stormCol, fog, fogI, fogCol, snow, snowI, acc, darkness, sleep, starA,
  sunX, vis, lightKey, tr, trCx, layerEnv }
```
- `cp = { phase, alt, sun:{x,y,on}, moon:{x,y,on} }` (cyclePos); `alt = cp.alt`; `sunX = cp.sun.on ? cp.sun.x : W*0.5`.
- `top/mid/hor` = RGB triples (number arrays): `skyAt(alt,p)` blends, then storm-mix
  (`stormCol = mix([12,15,24],[96,104,118],dayI)` at `0.55/0.50/0.45 · rainI` when rainI > 0.01), then fog-mix
  (`fogSky = mix([54,60,74],[172,180,190],dayI)` at `0.42/0.48/0.62 · fogI` when fogI > 0.01), then snow-mix
  (`snowSky = mix([96,104,122],[188,194,206],dayI)` at `0.38/0.44/0.55 · snowI` when snowI > 0.01).
  `fogCol = mix(fogSky, hor, 0.30)`.
- `storm = { ph, cx, rainI }` (stormAt); `fog = { ph, fogI }` (fogAt); `snow = { ph, snowI, acc }` (snowAt —
  plateau env centered ph 0.40, gust breath `0.95 + 0.05·sin(t·0.45 + offset·2π)` ∈ [0.90,1],
  `acc = grow(ph 0.06→0.58) × melt(ph 0.62→0.98)`, `acc(0) = 0`); `tr = { active, n, ph, dir, p }` (trainAt);
  `trCx = tr.active ? trainCenterFrac(tr, s.train.lenFrac) * W : null`.
- `dayI = clamp(alt*2.2, 0, 1)`; `warm = clamp(1 − |alt|*3.5, 0, 1)`; `night = 0.30 + 0.70*(1 − dayI)`.
- `darkness = clamp((0.10 − alt)*2.8 + 0.30*rainI + 0.10*fogI + 0.14*snowI, 0, 1)`;
  `starA = clamp((0.02 − alt)*3, 0, 1) * (1 − 0.92*rainI) * (1 − 0.80*fogI) * (1 − 0.88*snowI)`;
  `vis = (1 − 0.85*rainI) * (1 − 0.40*snowI)`.
- `lightKey = Math.round(sunX/10)*64 + Math.round(alt*24)` (injective; sun-bucket span 49 < 64).
- `layerEnv = { p, W, horizon, hor, sunX, alt, dayI, warm }` — renderLayer's existing env contract.
- `sleep = sleepAt(cp.phase)`. Sole consumer: `drawScene(ctx, s, env, grainPattern)`; draw order:
  sky → layers (+legacy fog strips between i=1/i=2; +snowRoofs caps per layer after beacons) → wet sheen →
  light pollution → water → weather-fx → bridge → train → snowSettle → fogBank → snowFall → grain → vignette.

## 5. test.mjs extension map (1031 lines; anchors verified 2026-12)
- `EXPECTED_MANIFEST` — line 33 (array of the 17 filenames, §1 order); asserted via `deepStrictEqual` vs parsed
  `<script>` tags at lines 37–38. Missing OR extra tag fails; add new files here deliberately.
- `DRAW_BUDGETS` — lines 84–110, keyed by pass label (23 entries, `snow-peak` first at 1_700_000). Budgets = measured
  counts × ~1.3 headroom; re-cut on purpose when op shape changes, never slacken to green a red suite.
- Locked export list — `assert.deepStrictEqual(Object.keys(H).sort(), [...])` at lines 595–601, the 26 keys:
  `DAY_LEN, FOG_LEN, PALETTES, SNOW_LEN, STORM_LEN, TRAIN_ACTIVE, TRAIN_LEN, bezier3, bridgeCableY, buildScene,
  computeEnv, cyclePos, deckLightDim, ferryAt, fogAt, lightningAt, litAmount, mod1, skyAt, sleepAt, snowAt, stats,
  stormAt, stormSeed, trainAt, trainCenterFrac`. Adding a `__harbor` key REQUIRES adding it here.
- Snow unit blocks (~lines 876–928): field shape + purity; bounds over 2 full cycles; plateau at ph 0.40
  (`snowAt(0.40·SNOW_LEN, 0)` at full env); clean edges (`snowAt(0,0)` bare, `snowAt(0.99·SNOW_LEN,0)` melted);
  melting drift (`acc` strictly down before wrap); promise window (ph ∈ [0.48, 0.58] at 0.89 threshold — float slack
  under the 0.90 gust floor); resolution independence (1280×800 vs 1600×900 flake fractions).
- `computeEnv` assertions — block at ~lines 940–1005:
  - finitude (~950–961): scalars incl. `snow.{ph,snowI,acc}` + `fog.{ph,fogI}` + `fogCol[]` + `cp.{alt,phase}` +
    `tr.p` + `trCx` (when non-null).
  - agreement (~964–984): `assert.equal/deepEqual` vs direct `stormAt/lightningAt/trainAt/fogAt/snowAt/
    trainCenterFrac/sleepAt` calls, plus the inline `lightKey`, `darkness`, `starA` formulas re-evaluated on env's
    own fields (all three carry their snow terms).
  - purity (~989–1005): same (s,t) → deep-equal env; scene fields, `layers[].lightKey`, rain buckets,
    `snowField.offset`, and `s.snowBuckets` untouched.
  - sample times include storm-peak, fog-peak, and snow-peak: `((0.5 − offset) % 1) · LEN` per scene
    (snow-peak pass: `tPeak = ((0.5−off0+1)%1)·260 + 520`, off0 = `seededMath(9900).random()`, line 363),
    plus fixed 0/17.3/1234.5/99999.
- Budget measurement: mock ctx in `runPass` counts `drawCalls++` on `fillRect`/`fill`/`stroke` only; enforced against
  `DRAW_BUDGETS[label]`. Passes also floor at `drawCalls > 10000`.
- Pass authoring: `runPass(search, label, opts)` — opts: `frames` (default 600), `script` (frame-indexed events
  `key/click/hashchange/resize/sethash/setw`), `hash`, `seed` (seeded Math.random replay), `record`, `checks`
  (`Map<frame, fn(api)>` for mid-run assertions). VM sandbox is 1280×800; scripts run per-file in manifest order.
- Golden op-stream: `runPass` hashes every canvas op (fillRect/fill/stroke/translate/scale/gradients/colorStops/
  drawImage) with incremental FNV-1a; `fillText` is NOT op-hashed (HUD changes are golden-safe). Shift 15 moved EVERY
  pass's hash — the 260 s season leaves no fully-clear window in the suite, so the clear-sky-identity claim has no
  pass to prove it; 23 passes re-recorded deliberately instead. `node test.mjs --golden` re-records (write at ~1025).
- Other locks: `PALETTE_NAMES` (lines 65–68, 8 names — rename must update both sides); `STATS` resize/cache asserts
  (startup 1 resize / 8 builds, 150 ms debounce, 3-size recency cache with eviction/rebuild); `sleepAt` curve checks;
  ferry finitude across all 8 scenes; `lightKey` collision test; `fogBank.bands` + `snowField.flakes`
  resolution-independence.