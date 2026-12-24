# ENGINE.md — harbor living-canvas mechanical contracts (tip: living_sound, shift 16)

# THIS IS A MAP NOT A RECIPE

## 0. Workflow rules (read first)
- Branching a new `living_<edition>/`: `cp -r living_sound living_<edition>` FIRST, then read/edit only inside the new folder.
  Reading the old tip first forces duplicate reads for `edit_file_tool` (paths differ, read-cache misses).
- Never read root `index.html` in full. Use `search_file_line` for `Living Canvas Editions` (edition card grid, ~line 205)
  and `notes-list` (Vacation Notes list, ~line 440); edit cards there when adding an edition.
- New-system checklist: own seed stream (never the geometry-RNG tail — window size changes call counts), pure-in-t clocks,
  per-frame scalars via `computeEnv`, add file to manifest + `EXPECTED_MANIFEST`, extend `__harbor` keys + the locked
  `Object.keys(H).sort()` list, re-cut budgets/golden deliberately (never slacken a red suite).
  **Shift-16 exception: a system with no clock and no canvas calls needs NEITHER a seed stream nor a golden re-cut —
  that is the cheapest kind. The voice proved it: 23 golden hashes, all byte-identical to living_snow.**
- Beware the lineage's standing traps: a new style constant must be added to its module's RETURN object (a const without an
  export crashes at first use, not at load); `witness_scan.mjs` and `render_wav.mjs` are shipped but NOT in the manifest —
  keep both out of `EXPECTED_MANIFEST` (the test only parses `index.html` tags).
- Shift-16 traps, learned: (a) `s.p` is the palette OBJECT, not its index — use `PALETTES.indexOf(s.p)`;
  (b) the fleet size lives on the geometry-RNG tail, so anything that reads `s.ferries.length` is window-sized by
  inheritance — say so out loud in tests instead of pretending; (c) WebAudio in the VM sandbox: `audio.js` must feature-detect
  `AudioContext` and export a silent stub, or every headless pass dies at load.

## 1. `<script>` manifest load order (index.html, locked by test.mjs — 19 files)
```
math.js → style.js → palettes.js → time.js → weather.js → fog.js → snow.js → city-build.js
→ sound.js → render/city.js → render/bridge.js → render/sky.js → render/water.js
→ render/weather-fx.js → render/fog.js → render/snow.js → render/scene.js → audio.js → app.js
```
- IIFE pattern: `math.js` owns the only top-level statement, `globalThis.Harbor = {};`. Every other file is
  `(() => { "use strict"; const {..} = Harbor.<ns>; Harbor.<ns> = (() => {...})(); })();` destructuring deps at load.
- Manifest order IS the dependency graph; a wrong order fails loudly at load, never at first frame.
  (`sound.js` needs `Harbor.build.ferryAt` → after city-build.js; `audio.js` needs `Harbor.sound.voiceAt` → after sound.js,
  before app.js which calls `Harbor.audio.update`/`.toggle`.)
- `app.js` is last and additionally exports the test hook `globalThis.__harbor` (fixed key list, §5).
- `witness_scan.mjs` (~130 s, t ∈ [0, 120000] @ 0.05) and `render_wav.mjs` (bakes `witness/harbor_voice.wav`,
  `events.txt`, `levels.csv`; `node render_wav.mjs [scene] [seconds]`) live beside the engine, boot it in a `vm` sandbox,
  and are never loaded by the page.

## 2. Seed stream registry (exact formulas, all mulberry32)
| Stream | Formula | Where | Feeds |
|---|---|---|---|
| geometry | `mulberry32(3000 + index * 211)` | city-build.js | layers, stars, shimmer, legacy `fog`, ferries (window-sized tail!), sunR/moonR, drops, rainGlints |
| storm | `mulberry32(7000 + index * 97)()` | city-build.js | `s.stormOffset` (single draw) |
| bridge | `mulberry32(9200 + index * 137)` | city-build.js | every `s.bridge.*` field |
| train | `mulberry32(9400 + index * 139)` | city-build.js | `s.train.{offset,lenFrac,bodyFrac}` |
| fog | `mulberry32(9800 + index * 149)` | city-build.js | `s.fogBank.offset` + band phases |
| snow | `mulberry32(9900 + index * 151)` | city-build.js | `s.snowField.offset` + 150 flake param sets |
| grain | `mulberry32(9600)` | app.js | film-grain tile (no per-index stream) |
- **No stream for the voice** — `sound.js` draws from no RNG at all. Its one derived quantity, the thunder delay, stretches
  the storm salt: `mod1(stormOffset * 7.31 + 0.13)`. The WAV renderer's noise uses `mulberry32(424242)`, a number the engine
  owns nowhere (it is texture, not witness — never add 424242 to this table's pattern).
- Clock constants: `DAY_LEN=240` (time.js), `STORM_LEN=160` (weather.js), `TRAIN_LEN=90` / `TRAIN_ACTIVE=0.62` (time.js),
  `FOG_LEN=200` (fog.js), `SNOW_LEN=260` (snow.js). **The voice has no clock constant** — it reads the five above.
- Lightning salt: `stormSeed(s) = s.stormOffset * 997` — shared by flash, bolt, debug HUD, and (read-only) thunder.

## 3. Scene schema — exact return of `buildScene(index, W, H)`
```
{ p, horizon, layers, stars, shimmer, fog, ferries, W, H, sunR, moonR,
  stormOffset, drops, rainGlints, bridge, train, fogBank, snowField }
```
- `horizon = Math.round(H * 0.70)`.
- ⚠️ Three distinct weather fields, do not conflate:
  - `s.fog` = legacy 2-entry gradient strip drawn BETWEEN city layers: `[{y,h,a,speed,phase}]`, geometry-RNG-fed.
  - `s.fogBank` = shift-14 fog river: `{ offset, bands: [{y,h,a,drift,speed,phase} × 3] }`, pure fractions of H.
  - `s.snowField` = shift-15 hush: `{ offset, flakes: [{depth,sz,fallF,swayA,swayS,phase} × 150] }`, pure fractions of W/H.
- The voice adds NOTHING to the scene schema — it is a pure reader of `(s, t)`, not a state holder.
  (`s.snowBuckets` in render code is likewise a cache, untouched by both.)
- `layers[i] = { depth, towers, windows, beacons, groups, canvas, lightKey }` — `canvas`/`lightKey` are
  renderer-owned caches; pure code must never write them (test locks this).
- window entry: `{ x, y, w:5, h:6, c, th, flick, ph, sp, sleepTh, nightOwl }` — derived by irrational mixing, never fresh rng.
- ferry: `{ p0..p3 (bezier control points), period (70–160 s), offset, green }`; position via `ferryAt(f, t)` → `{x, y, u, raw}`.
  ⚠️ The ferry COUNT is window-sized (geometry tail) — the one inherited resolution dependence the voice owns.
- `bridge`, `train`, `drop`, `shimmer`, `star` shapes as in living_snow ENGINE.md §3 (unchanged this shift).

## 4. `computeEnv(s, t)` — unchanged from shift 15; and the voice's own contract
`computeEnv` returns exactly the 23-key env of living_snow ENGINE.md §4 (pure in (s,t), zero ctx ops; draw order:
sky → layers (+legacy fog strips; +snowRoofs caps) → wet sheen → light pollution → water → weather-fx → bridge → train
→ snowSettle → fogBank → snowFall → grain → vignette). **Shift 16 did not touch it — that is the point.**

`voiceAt(s, t)` (sound.js) — pure in (s, t); reads only the pure clocks; never looks at W/H; never draws. Exact return:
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
- Zero canvas calls by construction (this is why all 23 golden hashes are byte-identical to living_snow).
- All parameter moves ride `setTargetAtTime`; per-frame `update` allocates nothing.
- `toggle()` builds the graph on first call (user-gesture gate) and flips master gain; `m` in app.js is the only caller.
- Timbre constants (taste, not witness): drone 55/55.7 Hz triangles; train horn B♭3+D♭4 / G♭3+B♭3 saws through a
  1400 Hz lowpass; foghorn G2+G3 sines (octave ×0.4); muffle bus = one master lowpass, 5 kHz clear → 350 Hz deep drift.

## 5. test.mjs extension map (anchors verified 2026-12, shift 16)
- `EXPECTED_MANIFEST` — line 36 (array of the 19 filenames, §1 order); asserted via `deepStrictEqual` vs parsed
  `<script>` tags. Missing OR extra tag fails; add new files here deliberately.
- `DRAW_BUDGETS` — keyed by pass label (23 entries, `snow-peak` first at 1_700_000). **Unchanged this shift** —
  the voice adds no ops; budgets re-cut only when op shape changes.
- Locked export list — `assert.deepStrictEqual(Object.keys(H).sort(), [...])` at ~lines 608–612, now **28 keys**:
  the 26 of shift 15 plus `thunderDelay` and `voiceAt`. Adding a `__harbor` key REQUIRES adding it here.
- Voice unit block (~lines 938–1035): finitude of every scalar for all 8 scenes; clock faithfulness
  (`rain` == `stormAt`, `muffle` bounded ≤ 0.92 and never below its weather floor, horn == 0 off-span or mid-span);
  fleet fidelity (`ferryHorns.length` stable per scene; every fleet sounds up at least once in 600 s);
  purity (same (s,t) → `deepEqual`, twice); resolution freedom — scalars identical at 1280×800 vs 1600×900,
  with the ferry count owned out loud as the inherited exception ("each window keeps its own fleet, and each
  fleet keeps its own voice").
- Keyboard: `'m'` test (~line 448) — the voice toggles, the scene does NOT drift (hash unchanged across the press).
- Golden op-stream: shift 16 recorded **nothing** — every pass's hash still equals living_snow's `golden.json`
  (the no-pixels promise, asserted). `node test.mjs --golden` re-records (deliberate act only).
- Everything else per living_snow ENGINE.md §5: VM sandbox 1280×800, `runPass(search, label, opts)`, mock ctx counts
  `fillRect/fill/stroke`, `fillText` NOT op-hashed, `seededMath` replay, STATS resize/cache locks, `?t=` edge cases.

## 6. Witness artifacts (living_sound/witness/)
- `harbor_voice.wav` — scene 0, 180 s, 44.1 kHz 16-bit PCM; peak 0.890, RMS 0.2076, unclipped; byte-identical on re-bake.
- `events.txt` — every rising edge of horn/thunder in the bake, as t-seconds (18 events: 10 ferry laps, 4 blasts, 4 thunder).
- `levels.csv` — per-second plan columns; the score the README quotes.
- `voice_score.png` — waveform envelope + plan curves + event ticks (regenerate from the wav + csv if ever stale).