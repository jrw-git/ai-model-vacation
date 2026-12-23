# REFACTORING_MULTIFILE_PLAN — Phase 3: the living_train module split

**Handoff document for a fresh session.** Written 2026-12-22 after a planning
+ critical-review pass. Nothing here has been executed yet — this is the plan,
reviewed and corrected, ready to run. Read this file top to bottom, then
`PROJECT_NOTES.md` §1 (the guardrails/contract — the binding rules), then
start at Step 0.

---

## 0. State at time of writing

- Repo: `C:/BionicWorkspace/projects/ai_model_vacation`, branch `main`,
  working tree **clean**, HEAD `5d788e3` (code identical to `82fbc84`).
- `node test.mjs` in `living_train/` is **green**: 12 passes, 27,139,490 draw
  calls, all within budget, ~20s. This is the precondition; re-verify at
  Step 0 before anything moves.
- Phases 0–2 and the Phase 4 perf pass are complete. Phase 3 (this plan) is
  the open committed work.
- `living_train/` currently holds: `city.js` (1,492 lines), `test.mjs`
  (586 lines), `index.html` (56 lines, one `<script src="city.js">` at
  line 55), `README.md`, `screenshots/`.

## 1. Hard constraints (from PROJECT_NOTES §1 — non-negotiable)

- Must keep working from `file://` with no build step ⇒ plain `<script>`
  tags, **no ES modules** (CORS-blocked on `file://`), no dependencies.
- `node test.mjs` green after every step; start only with the suite green
  immediately before.
- Phase 3 is **not** a deliberate op change. Therefore every step's op stream
  must be **byte-identical** (see §4, golden hashes). Draw-call counts must
  not move either. Any movement = stop and investigate; never re-cut budgets
  or golden hashes to make a red suite green.
- Do not touch: `ALPHA_STEPS` (512), `WIN_AB` (64), `RAIN_AB` (24), the seed
  streams (`mulberry32(3000 + i·211)`, storm `7000 + i·97`, bridge
  `9200 + i·137`, train `9400 + i·139`, grain `9600`), draw order, or the
  per-item style batching patterns.
- The per-pass log is the witness table: when a count moves, check `passLog`
  to see *which* pass moved before touching anything.

## 2. Current structure of city.js (verified line ranges)

| Block | Lines | Contents |
|---|---|---|
| Palettes | 63–129 | `PALETTES` (8 entries) |
| Math/color helpers | 131–161 | `mulberry32`, `lerp`, `clamp`, `smooth`, `mod1`, `mix`, `rgb` |
| Style LUTs | 163–189 | `ALPHA_STEPS`, `colorLUTs`, `alphaLUT`, `rgbaQ`, `WIN_AB`, `RAIN_AB` |
| Clocks | 192–318 | `DAY_LEN`, `cyclePos`, `sleepAt`, `skyAt`; storm: `STORM_LEN`, `stormAt`, `stormSeed`, `lightningAt`; bridge: `bridgeCableY`; train: `TRAIN_LEN`, `TRAIN_ACTIVE`, `trainAt`, `trainCenterFrac`, `deckLightDim` |
| Scene build | 320–582 | `buildScene`, `bezier3`, `ferryAt`, `buildLayer` |
| Relit engine | 584–650 | `renderLayer(layer, env)`, `front0(p)` — paints a layer's offscreen canvas; **a renderer, not a builder** |
| drawScene + drawHalo | 650–995 | the orchestrator (~325 lines) with inline sections (sky, stars, sun/moon, fog, layer loop + lightKey cache, sheen, light pollution, water, mirror reflections, window glints, columns, shimmer, rain glints, veil, rain buckets, lightning, grain, vignette) and closures `drawFog`, `column`; `nightFactor` at 655 |
| Renderers | 999–1325 | `litAmount`, `drawLitWindows`, `drawFerries`, `warm0`, `drawBridge`, `drawTrain`, `drawBeacons` |
| Grain + app | 1327–1489 | `makeGrainTile`, `STATS`, the `main()` IIFE (scene cache, debounce, keys, `?t=`, `?debug=1` HUD), `__harbor` export |

Known duplication the split must kill: the debug HUD in `frame()`
re-derives `stormAt`/`lightningAt`/`trainAt` that `drawScene` already
computed; `drawTrain` recomputes `cx = trainCenterFrac(tr, …) * W` which is
identical to `drawScene`'s `trCx`.

## 3. Target layout and load order

```
living_train/
  index.html          — N plain <script> tags, in dependency order (THE manifest)
  test.mjs            — parses index.html for the file list; per-file vm runs
  README.md           — updated file map
  math.js             — mulberry32, lerp, clamp, smooth, mod1, mix, rgb, bezier3
  style.js            — ALPHA_STEPS, colorLUTs, alphaLUT, rgbaQ, WIN_AB, RAIN_AB, drawHalo
  palettes.js         — PALETTES
  time.js             — DAY_LEN, cyclePos, sleepAt, skyAt, nightFactor,
                        bridgeCableY, TRAIN_LEN, TRAIN_ACTIVE, trainAt,
                        trainCenterFrac, deckLightDim        (all the clocks)
  weather.js          — STORM_LEN, stormAt, stormSeed, lightningAt
  city-build.js       — buildScene, buildLayer, ferryAt   (pure geometry/motion, no painting)
  render/
    city.js           — renderLayer, front0, drawLitWindows, litAmount, drawBeacons,
                        fog + layer loop + lightKey cache + sheen + light pollution
                        (section fns arrive in Step 4)
    sky.js            — sky gradient, stars, twilight glow, sun, moon   (Step 4)
    water.js          — water, mirror reflections, window glints, columns,
                        shimmer, rain glints, drawFerries               (Step 4 for sections)
    weather-fx.js     — veil, rain buckets, lightning flash + bolt      (Step 4)
    bridge.js         — drawBridge, drawTrain, warm0
    scene.js          — computeEnv + drawScene orchestration + grain/vignette
  app.js              — makeGrainTile, STATS, main() IIFE, debug HUD, __harbor export
```

**Load order is strict** (each file destructures its dependencies at load
time): `math → style → palettes → time → weather → city-build → render/* → app`.
The manifest order *is* the dependency graph; a load-order mistake must fail
loudly at load (TypeError), never at first frame.

**Deviations from the original handoff proposal, deliberate:**
- `renderLayer` goes to `render/city.js`, not `city-build.js` — it is the
  per-frame "relit engine" (paints to an offscreen canvas, called from
  drawScene's layer loop when `lightKey` changes) and already takes the
  `env` shape. `city-build.js` stays pure geometry.
- `style.js` is a new file (the handoff's list omitted the LUTs' home).
- `nightFactor` lives in `time.js` (it is a light scalar; computeEnv folds it
  into `env.night`).
- The wobble-reflection seam is **not unified** (see §5.6).

## 4. Witness strategy — golden op hashes (the key correction)

The original plan relied on "draw-call counts identical + snapshot A/B
matches." **That is insufficient:**

- Snapshot A/B compares two runs of the *same* code — it catches
  nondeterminism, never wrongness.
- Counts catch op-*shape* changes only. A refactor that swaps two arguments,
  misorders a `mix()`, or reads `env.night` where `env.dayI` was meant
  produces identical counts and identical snapshot agreement while painting
  different pixels. The suite would go green on a visual regression.

**Fix: golden op hashes.** `test.mjs`'s `runPass` already computes an FNV-1a
`opHash` over the full op stream (fillRect args + fillStyle, gradient stops,
transforms, drawImage geometry — the bytes that matter) and returns
`{ drawCalls, opHash }`. Recording is gated on `record: true`, currently only
the two snapshot passes.

Plan:
1. Add a `--golden` CLI mode to `test.mjs`: enables `record` for all 12
   passes and writes `golden.json` (pass label → hash).
2. Run it **once, before the split**, at the green commit. Capture the file.
3. Normal runs assert each pass's hash against `golden.json`.
4. Cost: recording builds an op string per draw call; the 27M-call suite will
   slow (estimate 2–4×; measure). If too slow, fall back to golden hashes on
   a representative subset: snapshot-A/B are free (already recorded) plus
   `midnight`, `noon`, `sunset`, `debug-hud` (star/sun/storm/HUD paths).
5. This is a **deliberate contract extension**: record it in PROJECT_NOTES §1
   with the same discipline as budgets — re-cut only alongside an explicitly
   flagged op change, never to make a red suite green.

With golden hashes, even the `computeEnv` step becomes "byte-identical or
stop" — the whole refactor gets one uniform, strong witness.

**The witness ladder, strongest first:** golden op hashes (bytes) >
per-pass draw-call counts (shape) > snapshot A/B (nondeterminism) > budgets
(regression caps). Every step is judged against the top two.

## 5. Design decisions (settled in review — do not relitigate mid-execution)

### 5.1 Namespace mechanics: `globalThis.Harbor` + IIFEs

```js
// math.js — the only file with a top-level statement:
globalThis.Harbor = {};
Harbor.math = (() => { "use strict"; /* … */ return { mulberry32, lerp, clamp, smooth, mod1, mix, rgb, bezier3 }; })();

// every other file:
(() => {
  "use strict";
  const { mod1, clamp, mix } = Harbor.math;   // load-time destructure ⇒ order enforced, fails loudly
  Harbor.time = (() => { /* … */ return { cyclePos, sleepAt, skyAt, nightFactor, /* …clocks */ }; })();
})();

// app.js — last: main() IIFE + STATS + the __harbor export (identical key list,
// values pulled from Harbor.*, e.g. mod1: Harbor.math.mod1)
```

Why this shape:
- No global lexical collisions: everything lives in IIFEs; only `Harbor` is
  global. (Top-level `const`/`let` in classic scripts land in the shared
  global lexical environment — two files declaring the same name is a
  SyntaxError. IIFEs make that impossible.)
- Call sites stay **byte-identical** (file-top destructure keeps bare names),
  so the diff is moved lines, nothing else.
- Load-order mistakes fail at load with a filename, not at first frame.
- `"use strict"` per file, at the top.

### 5.2 test.mjs: per-file vm execution, NOT concatenation

An earlier draft proposed concatenating all files into one string. **Wrong.**
The vm lexical-sharing problem (Node's `vm` does not share top-level
`let`/`const` across `runInContext` calls, while browsers do) only exists if
files have top-level lexical declarations — the IIFE + `globalThis.Harbor`
pattern eliminates them. Therefore:

- `test.mjs` parses `index.html`'s `<script src="...">` tags (one regex) as
  the **single source of truth** for the file list and order; asserts the
  list equals an expected constant (catches missing *and* extra tags).
- Executes each file with `vm.runInContext(code, sandbox, { filename: name })`
  in manifest order — same execution model as separate script tags, and
  per-file filenames in stack traces localize wiring errors.
- The sandbox construction (fake DOM, seeded Math, timer queue) is unchanged.

### 5.3 computeEnv — the only semantic change

```js
computeEnv(s, t) → flat object:
  t, cp, alt,
  top, mid, hor,            // sky colors AFTER storm mixing (drawBridge consumes hor!)
  dayI, warm, night,        // night = nightFactor(dayI), precomputed
  storm, rainI, flash, stormCol,
  darkness, sleep, starA, sunX, vis,
  lightKey,                 // the legacy inline expression, moved verbatim
  tr, trCx,                 // trainAt + trainCenterFrac computed once (trCx null when inactive)
  layerEnv,                 // { p, W, horizon, hor, sunX, alt, dayI, warm } — renderLayer's existing contract
```

- Flat, ~20 fields — matches the current local-variable style; do not nest
  (except `layerEnv`, which is `renderLayer`'s existing shape).
- `drawScene(ctx, s, env, grainPattern)` — `t` lives in env; `grainPattern`
  stays a parameter (app state, not per-scene).
- Fade draws two scenes ⇒ two `computeEnv` calls per fading frame; the debug
  HUD calls `computeEnv(scenes[current], t)` itself instead of re-deriving
  three sub-values. HUD `fillText` output must be character-identical (the
  `debug-hud` pass proves it).
- **Purity invariant (new):** `computeEnv` reads `s`, never writes. All scene
  mutation (`layer.canvas`, `layer.lightKey`, `s.rainBuckets`, bucket clears)
  stays in renderers. Enforced by a unit test (§6).
- Fold in the two freebie dedups, both provably value-identical:
  `drawTrain` reads `env.trCx` instead of recomputing; the `tr.p = -1` /
  `trCx = null` sentinel stays **as-is** (the `hasTrain` flag is deferred
  polish — it touches `deckLightDim`'s tested contract).
- `lightKey` expression moves verbatim into computeEnv. The
  `{sunBucket, altBucket}` cleanup stays deferred; the injectivity test locks
  the current arithmetic (bucket span 49 < 64).
- Naming fog to watch: three `warm`s exist — `env.warm` (golden-hour scalar),
  `warm0(p)` (bridge color fn), and a local `const warm = warm0(p)` in
  `drawBridge`/`drawTrain`. They don't collide (locals shadow inside their
  functions). Optionally name the scalar `env.warmth` since it's free to
  choose; keep `layerEnv.warm` as-is (existing contract).

### 5.4 Renderer signature unification (Step 4 only)

| Function | Current | After |
|---|---|---|
| `renderLayer(layer, env)` | `(layer, env)` | **unchanged — already the target shape** |
| `drawLitWindows` | `(ctx, L, darkness, sleep, t)` | `(ctx, L, env)` |
| `drawFerries` | `(ctx, s, t, dayI)` | `(ctx, s, env)` |
| `drawBridge` | `(ctx, s, t, dayI, hor, trCx)` | `(ctx, s, env)` — env subsumes `hor` (post-storm!) and `trCx` |
| `drawTrain` | `(ctx, s, t, dayI, tr)` | `(ctx, s, env)` — env.tr |
| `drawBeacons` | `(ctx, L, t, dayI)` | `(ctx, L, env)` |
| `drawScene` | `(ctx, s, t, grainPattern)` | `(ctx, s, env, grainPattern)` |

Cautions:
- **All signature changes happen in Step 4 only.** Motion steps are verbatim
  moves of already-separate functions. Mixing the two destroys the
  "diff = moved lines" witness.
- `env.hor` must be the storm-mixed horizon color (it is, per current
  drawScene) — `drawBridge` consuming it is exactly the kind of swap that
  golden hashes catch and unit agreement tests don't (render-side).
- The inline sections of `drawScene` (sky, water, rain, lightning, grain…)
  extract into `render/sky.js`, `render/water.js`, `render/weather-fx.js`
  **in Step 4**, as env-taking functions — extracting them earlier would
  require inventing signatures, i.e. semantic edits disguised as motion.
  Closures `drawFog` and `column` may stay closures inside drawScene or
  become env-taking fns; either is fine, decide while moving.

### 5.5 __harbor export surface (must survive with identical keys)

Current export list (tests consume these; the unit section at the end of
`test.mjs` reads them via `lastSandbox.__harbor`):

`PALETTES, cyclePos, sleepAt, skyAt, buildScene, ferryAt, litAmount, DAY_LEN,
stormAt, lightningAt, STORM_LEN, bridgeCableY, trainAt, trainCenterFrac,
deckLightDim, TRAIN_LEN, TRAIN_ACTIVE, mod1, bezier3, stormSeed, stats`

After the split: same keys, values pulled from `Harbor.*`. **Add** `computeEnv`
(Step 4) — it is pure in `(scene, t)` and the perfect test hook.

### 5.6 drawWobbleReflection seam — DO NOT unify in Phase 3

Verified: the four sites differ in geometry *and* sine law — ferry (2×6 + 2×5,
ω=2.1, phase from `pos.x`+`f.offset`), deck lights (2×5 + 2×4, ω=1.7, phase
from `x`, dim-modulated alphas), beacons (3×(2×5) loop, per-segment ω=1.9+k·1.3
and amplitude 2+k), train smear (3×5 + 2×4, ω=2.4/1.8, moving x). A unifying
helper needs ~10 parameters and risks pixel drift for duplication not actually
removed. **Decision: leave the four sites in place; add a comment block in
`render/` documenting why they are deliberately not shared; revisit only if a
fifth site appears.** This keeps Phase 3 pure motion.

## 6. Test additions (landed in Steps 1, 4, 5)

1. **Step 1 — harness readiness:**
   - `index.html` parse → manifest; assert equals expected file list (both
     directions: missing and extra tags fail).
   - Per-file vm execution (replaces single `city.js` run; no-op while the
     manifest is `["city.js"]`).
   - **`__harbor` key lock:** `Object.keys(lastSandbox.__harbor).sort()`
     deep-equals the expected list (§5.5). Makes "exports survive the split"
     mechanically enforced.
2. **Step 4 — golden hashes:** `--golden` mode + `golden.json` assertions
   (§4). Capture golden.json *before* Step 2 (Step 0).
3. **Step 4/5 — computeEnv unit tests** (in the existing style of the
   harness's unit section, via `__harbor.computeEnv`):
   - **Finitude:** every numeric env field finite, all 8 scenes × t samples
     (same pattern as the ferry/cable/train checks).
   - **Agreement:** `env.rainI === stormAt(t, s.stormOffset).rainI`;
     `env.flash === lightningAt(t, rainI, stormSeed(s))`; `env.tr`
     deep-equals `trainAt(t, s.train.offset)`; `env.trCx === (tr.active ?
     trainCenterFrac(tr, s.train.lenFrac) * W : null)`; `env.lightKey` equals
     the legacy inline formula (`Math.round(sunX/10)*64 + Math.round(alt*24)`)
     evaluated on env's own `sunX`/`alt`; `env.darkness`/`sleep`/`starA`
     against direct calls. This is the test that catches F1-class value bugs
     at the unit level.
   - **Purity:** `computeEnv(s, t)` twice → deep-equal; spot-check that `s`
     fields are unmodified (no JSON snapshot — the scene holds canvases/ctx).
   - Note: the existing lightKey injectivity test locks the formula *inline
     in the test*, not the code — it passes even if computeEnv drifts. The
     agreement check closes that.

## 7. Step plan

Each step ends with: suite green → compare pass log AND golden hashes against
the step-0 table → commit. Per the guardrails, a count that moves in one pass
but not its siblings means a code path changed — the pass log tells you which.

| Step | Content | Witness / exit criteria |
|---|---|---|
| **0. Precondition + golden capture** | Confirm suite green + clean tree (was true at `5d788e3`). Implement `--golden` mode in `test.mjs`; capture `golden.json` at the green commit. Record the golden-hash contract extension in PROJECT_NOTES §1. | Suite green; golden.json committed; counts match PROJECT_NOTES §3 table. |
| **1. Harness readiness** | index.html-parse manifest + expected-list assertion; per-file vm execution; `__harbor` key-lock test. No engine code moves. | Suite green; counts AND golden hashes identical. |
| **2. Scaffold + pure modules** | `globalThis.Harbor` bootstrap in `math.js`; extract `math.js`, `style.js`, `palettes.js`, `time.js`, `weather.js`. `city.js` shrinks, destructures from `Harbor.*` at top (temporary header, removed in Step 4 when it becomes app.js). index.html + manifest updated. | Counts + golden hashes identical; snapshot A/B still matches. |
| **3. Motion split** | Extract `city-build.js` (buildScene, buildLayer, ferryAt), then render files — **only already-separate functions**: drawFerries, drawBridge, drawTrain, drawLitWindows, drawBeacons, renderLayer (+front0), drawHalo, litAmount, warm0, makeGrainTile. `drawScene` stays whole in `render/scene.js` with closures intact. `renderLayer` → `render/city.js` (NOT city-build). | Counts + golden hashes identical; per-file vm filenames localize any wiring error. Biggest motion — compare the full pass log, not just totals. |
| **4. computeEnv** | The only semantic step: env object (§5.3), renderer signature unification (§5.4), inline-section extraction into render/sky.js, render/water.js, render/weather-fx.js, HUD dedup, trCx/drawTrain dedup, remove city.js's temporary destructure header, export `computeEnv` via `__harbor`, add the computeEnv unit tests (§6.3). | Golden hashes identical — **any movement = stop and investigate; never re-cut**. debug-hud pass proves HUD text equality. Unit tests green. |
| **5. Close-out** | `__harbor` key audit (add computeEnv to the lock list); README file map; wobble-reflection comment in render/; PROJECT_NOTES §3 update (file map, commit lineage; witness table unchanged since counts didn't move); final full-suite run. | Final green; `git diff` review that Step 4's diff contains only intended changes. |

Steps 2 could split into two commits (math+style, then palettes+time+weather)
if it feels large; preference is one — all pure motion, same witness.

## 8. Risks and do-not-touch list

- **Duplicate identifiers / load order** — fail fast by design (SyntaxError at
  parse, TypeError at load); the manifest check in Step 1 closes the loop.
- **vm vs browser semantics** — per-file vm execution with `globalThis.Harbor`
  is the same execution model as separate script tags (§5.2). Do not
  reintroduce top-level `let`/`const` in any file.
- **Golden hashes are the primary witness.** Counts and snapshots are
  secondary. A green suite with a moved golden hash is a RED suite.
- **Do not touch:** ALPHA_STEPS/WIN_AB/RAIN_AB, seed streams, draw order,
  batching patterns, the `show()` early-return quirk (initial labels live in
  index.html markup; the fake DOM seeds those defaults), the harness's real
  timer queue (the resize-debounce pass depends on it), `?t=` parsing
  (`clamp(parseFloat(...) || 0, 0, 1e7)` stays in app.js).
- **Out of scope, deliberately deferred** (the "remaining polish" list in
  PROJECT_NOTES §3): `lightKey` `{sunBucket, altBucket}` cleanup; `hasTrain`
  flag replacing the `tr.p = -1`/`trCx = null` sentinel; test blind spots
  (scene-cache eviction at cap 3, `?t=` negatives/huge values end-to-end,
  drawBridge/drawTrain consuming deckLightDim/trainAt consistently). These
  may interleave *after* Step 4 while the code is fresh — except the blind
  -spot tests, which are nice to land right after Step 4's first green run.

## 9. Quick reference — facts a fresh session will need

- **Suite:** `cd living_train && node test.mjs` (~20s, ~25s with golden
  recording). 12 passes. Budgets in `DRAW_BUDGETS` (test.mjs), measured ×1.3.
- **Per-pass witness counts (budget caps in parens), verified 2026-12-22:**
  midnight 5,576,044 (7.25M) · small hours 1,738,336 (2.26M) · sunrise
  1,102,735 (1.435M) · noon 671,480 (875K) · sunset 4,214,390 (5.48M) ·
  debug-hud 517,718 (675K) · named-hash 1,772,859 (2.305M) · numeric-hash
  1,665,541 (2.165M) · resize-during-fade 466,868 (610K) · resize-debounce
  741,427 (965K) · keyboard-1-to-8 8,672,092 (11.275M) · snapshot-A/B 520,561
  each (678K).
- **Harness internals (test.mjs):** `runPass(search, label, opts)` returns
  `{ drawCalls, opHash }`; `record: true` enables op recording; `seed` swaps
  in `seededMath` (the engine itself never calls Math.random — determinism
  was Phase 0's job); sandbox provides fake DOM (`document.getElementById`,
  `createElement` → canvas), `window` (1280×800), `location`, `performance.now`
  = sim time, rAF queue, real timer queue; `sandbox.globalThis = sandbox`.
  Unit checks read `lastSandbox.__harbor`.
- **lightKey:** `Math.round(sunX / 10) * 64 + Math.round(cp.alt * 24)`, cached
  per layer as `L.lightKey`; collision-free because bucket span (49) < 64;
  locked by an injectivity test in the unit section.
- **Train sentinel:** `trainAt` returns `p: -1` when inactive; `drawScene`
  maps to `trCx = null`; `deckLightDim(x, trCx, trHalf)` returns 1 for
  null/undefined. Three check sites — sentinel stays, `hasTrain` deferred.
- **Scene cache:** keyed `"WxH"`, recency-ordered, cap 3; `STATS.resizes`
  counts table swaps, `STATS.builds` counts real geometry work; the
  resize-debounce pass asserts mid-run values (1/8 → 2/16 → 3/16).
- **Commit lineage (newest first):** `5d788e3` fold GUARDRAILS into
  PROJECT_NOTES · `8003990` guardrails prototype · `82fbc84` phase 4 perf ·
  `39455a8` GUARDRAILS.md · `4aab640` phase 2 debounce+cache · `ceed6ea`
  phase 1 extractions · `560d684` determinism fixes · `255dbec` phase 1.
  2 commits ahead of origin, unpushed — do not push unless asked.

The lantern is lit. Pass it on.