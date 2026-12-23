# REFACTORING_MULTIFILE_PLAN — Phase 3: the living_train module split
## (multi-session edition — one step per session, context-budgeted)

**Handoff document for fresh sessions.** Written 2026-12-22 (planning +
critical-review pass), restructured 2026-12-23 into a multi-step process
because a single session's context is not enough to run Phase 3 in one go.
Nothing has been executed yet — this is the plan, reviewed and corrected,
ready to run.

**How to use this file:** this is a *process*, not a read-once doc. Each
session runs exactly one step (see §2 Session Protocol). The progress
tracker (§3) is the map; your step's section in §9 is the work order. The
settled design decisions (§7) must not be relitigated mid-execution.

---

## 1. The goal, in one paragraph

`living_train/city.js` (1,492 lines) becomes a set of plain `<script>` files
sharing one `globalThis.Harbor` namespace — no build step, no ES modules, no
dependencies, still working from `file://`. The split is **pure motion**
except for one deliberate semantic addition (`computeEnv`, Step 4), so every
step's witness is: **golden op hashes byte-identical** (see §6). The suite
(`node test.mjs`) is green after every step. Each step is one commit; each
commit is one session.

---

## 2. Session protocol (context discipline — read this every session)

1. **One session = one step.** Do not start the next step in the same
   session, even if context feels spare. The tracker exists so the next
   session starts fresh with a full context window.
2. **Session start:**
   - Read this file: §2, §3 (tracker), §4 (constraints), your step's section
     in §9, and §7 (design decisions) if your step touches them. Do **not**
     read §10–11 unless your step's "Read" list says so.
   - Read `PROJECT_NOTES.md` **§1 only** (the guardrails — the binding
     contract). Do not read the whole file.
   - Verify state: `git status` clean; `git log --oneline -3` matches the
     tracker's expected HEAD (or is ahead of it only by tracker updates);
     `cd living_train && node test.mjs` green (~20–25s). If the tracker and
     git disagree, **trust git** and fix the tracker first.
3. **During the step:** read only the line ranges your step's "Read" list
   names — never the whole of `city.js`. Grep before you read. Moved lines
   should be copied, not retyped from memory.
4. **Session end (all four, in order):**
   - Suite green **and** golden hashes identical (compare pass log against
     the step-0 table — a count that moves in one pass but not its siblings
     means a code path changed; the pass log tells you which).
   - Commit with the message named in the step.
   - Update the tracker row in §3 (status + commit hash) and commit that.
   - **Stop.** Leave a one-line note in the tracker's "Next session" column.

If a step turns out larger than one session: stop at a green commit, update
the tracker with exactly what remains, and hand off. Never leave the tree
mid-step uncommitted unless the suite is red *and* the red is understood —
in that case, write down the failure mode in the tracker before stopping.

---

## 3. Progress tracker (update every session)

**State at time of writing (2026-12-23):** branch `main`, working tree
clean, HEAD `56ac164`. Code identical to `5d788e3` / `82fbc84` — commits
`bdeedc2`, `044b4b6`, `56ac164` touched only this plan file. Suite verified
green 2026-12-23: 12 passes, 27,139,490 draw calls, all within budget,
counts match the witness table in §11 exactly. Phases 0–2 and the Phase 4
perf pass are complete; Phase 3 (this plan) is the open committed work.
`living_train/` holds: `city.js` (1,492 lines), `test.mjs` (586 lines),
`index.html` (56 lines, one `<script src="city.js">` at line 55),
`README.md`, `screenshots/`.

**Update after Step 0 (2026-12-23):** HEAD `399f0d4` — `--golden` mode landed,
`golden.json` committed with all 13 pass labels (no subset fallback needed:
recording measured at 38.6s vs 21.8s baseline = 1.8×, under the 3× threshold).
Ordinary runs now assert every pass's op hash against `golden.json` and take
~38s; the guard was verified firing (corrupted `noon` hash → named failure →
restored). The contract extension is recorded in PROJECT_NOTES §1. Counts
unchanged, matching §11 exactly.

**Update after Step 2a (2026-12-23):** HEAD `9855c5a` — `math.js` (Harbor.math:
mulberry32, lerp, clamp, smooth, mod1, mix, rgb, bezier3; the sole top-level
statement, the `globalThis.Harbor` bootstrap) and `style.js` (Harbor.style:
ALPHA_STEPS, colorLUTs, alphaLUT, rgbaQ, WIN_AB, RAIN_AB, drawHalo) extracted;
city.js 1,492 → 1,421 lines with a temporary destructure header from Harbor.*
(removed in Step 4b); manifest now `["math.js", "style.js", "city.js"]`.
Pure motion: 12 passes, 27,139,490 draw calls, all counts match §11 exactly,
golden hashes identical (13 passes), snapshot A/B matches. Note: §5's line
ranges predate this step — in the new city.js, blocks shift by +6 (header),
−52 (palettes end at 134; clocks 136–265), −60 (nightFactor 595; drawScene
598), −73 (from the old renderer header on); re-verify with grep before
reading, per §2.

**Update after Step 2b (2026-12-23):** HEAD `432bec2` — `palettes.js` (Harbor.palettes:
PALETTES), `time.js` (Harbor.time: DAY_LEN, cyclePos, sleepAt, skyAt, nightFactor,
bridgeCableY, TRAIN_LEN, TRAIN_ACTIVE, trainAt, trainCenterFrac, deckLightDim), and
`weather.js` (Harbor.weather: STORM_LEN, stormAt, stormSeed, lightningAt) extracted;
city.js 1,421 → 1,218 lines, temporary destructure header now pulls from all five
Harbor.* namespaces (removed in Step 4b); manifest now
`["math.js", "style.js", "palettes.js", "time.js", "weather.js", "city.js"]`.
Pure motion: 12 passes, 27,139,490 draw calls, all counts match §11 exactly, golden
hashes identical (13 passes), snapshot A/B matches. Note for Step 3a: §5's ranges are
stale again — in the new city.js, scene build starts at line 70 (`buildScene` 71),
the relit engine at 321 (`renderLayer` 327, `front0` 393), `nightFactor` is gone
(moved to time.js), `drawScene` at 396; re-verify with grep before reading, per §2.

**Update after Step 3a (2026-12-23):** HEAD `43cb7f0` — `city-build.js`
(Harbor.build: buildScene, buildLayer, ferryAt) extracted; pure geometry/motion,
no painting code (verified by grep). city.js 1,218 → 968 lines; temporary
destructure header now also pulls `buildScene, ferryAt` from `Harbor.build`
(removed in Step 4b); manifest now
`["math.js", "style.js", "palettes.js", "time.js", "weather.js", "city-build.js", "city.js"]`.
Pure motion: 12 passes, 27,139,490 draw calls, all counts match §11 exactly,
golden hashes identical (13 passes), snapshot A/B matches. Note for Step 3b:
§5's ranges are stale again — in the new city.js the relit engine
(`renderLayer` 77, `front0` 143) and `drawScene` (146) start right after the
destructure header; re-verify with grep before reading, per §2.

**Update after Step 3b (2026-12-23):** HEAD `c3fec89` — `render/city.js`
(Harbor.render.city: `renderLayer`, `front0`, `litAmount`, `drawLitWindows`,
`drawBeacons`) extracted verbatim, signatures unchanged (unification is
Step 4b); city.js 967 → 843 lines, temporary destructure header now also
pulls those five from `Harbor.render.city` (removed in Step 4b); manifest
now `["math.js", "style.js", "palettes.js", "time.js", "weather.js",
"city-build.js", "render/city.js", "city.js"]`. Pure motion: 12 passes,
27,139,490 draw calls, all counts match §11 exactly, golden hashes identical
(13 passes), snapshot A/B matches. Note for Step 3c: §5's ranges are stale
again — in the new city.js `drawScene` starts at 74, then `drawFerries`
(403), `warm0` (452), `drawBridge` (462), `drawTrain` (613), grain (678),
app (694); re-verify with grep before reading, per §2.

**Update after Step 3c (2026-12-23):** HEAD `cf7207c` (split 1: `49da21d`) —
Step 3c done, split at a witnessable boundary as §9 permits: split 1
(`49da21d`) extracted `render/bridge.js` (Harbor.render.bridge: `warm0`,
`drawBridge`, `drawTrain`) and `render/water.js` (Harbor.render.water:
`drawFerries`; the inline water sections of drawScene arrive in 4c), suite
verified green at that commit; split 2 (`cf7207c`) moved `drawScene` VERBATIM
into `render/scene.js` (Harbor.render.scene, closures `drawFog`/`column`
intact) and the grain block + `STATS` + main() IIFE + debug HUD + `__harbor`
export into `app.js` (identical key list per §7.5, values pulled from
Harbor.*; edition header comment moved to top of app.js), then **city.js
deleted** — the monolith is gone. Final manifest `["math.js", "style.js",
"palettes.js", "time.js", "weather.js", "city-build.js", "render/city.js",
"render/bridge.js", "render/water.js", "render/scene.js", "app.js"]`.
Pure motion (diff-verified byte-identical slices): 12 passes, 27,139,490 draw
calls, all counts match §11 exactly, golden hashes identical (13 passes),
key-lock green, snapshot A/B matches. Note for Step 4a: no city.js remains;
`computeEnv` still lives inline in main() inside app.js.

| Step | Content (one line) | Status | Commit | Next session |
|---|---|---|---|---|
| 0 | Preconditions + `--golden` mode + capture `golden.json` | ☑ done 2026-12-23 | `399f0d4` | Step 1 — harness readiness |
| 1 | Harness readiness (manifest parse, per-file vm, `__harbor` key lock) | ☑ done 2026-12-23 | `04b6de0` | Step 2a — math.js + style.js |
| 2a | `math.js` + `style.js` | ☑ done 2026-12-23 | `9855c5a` | Step 2b done — see row below |
| 2b | `palettes.js` + `time.js` + `weather.js` | ☑ done 2026-12-23 | `432bec2` | Step 3a — city-build.js |
| 3a | `city-build.js` | ☑ done 2026-12-23 | `43cb7f0` | Step 3b — render/city.js |
| 3b | `render/city.js` + small renderers | ☑ done 2026-12-23 | `c3fec89` | Step 3c — bridge, water, scene, app |
| 3c | `render/bridge.js`, `render/water.js`, `render/scene.js`, `app.js` | ☑ done 2026-12-23 | `49da21d` + `cf7207c` (split: bridge+water, then scene+app) | Step 4a — computeEnv |
| 4a | `computeEnv` as pure fn + unit tests (no behavior change) | ☑ done 2026-12-23 | `026fbdc` | Step 4b — drawScene consumes env; signatures unified |
| 4b | `drawScene` consumes env; renderer signatures unified | ☑ done 2026-12-23 | `abc8deb` | Step 4c — inline-section extraction |
| 4c | Inline-section extraction (sky / water / weather-fx) | ☑ done 2026-12-23 | `9332059` | Step 4d — HUD dedup |
| 4d | HUD dedup | ☑ done 2026-12-23 | `a8914ce` | Step 5 — close-out |
| 5 | Close-out (README, PROJECT_NOTES, wobble comment, diff review) | ☑ done 2026-12-23 | `243bcfc` | **Phase 3 COMPLETE** — nothing remains in this plan |

**Update after Step 4a (2026-12-23):** HEAD `026fbdc` — `computeEnv(s, t)`
added to `render/scene.js` per §7.3: the flat ~22-field env (t, cp, alt, top,
mid, hor post-storm, dayI, warm, night via `nightFactor(dayI)`, storm, rainI,
flash, stormCol, darkness, sleep, starA, sunX, vis, lightKey with the legacy
inline expression moved verbatim, tr, trCx null when inactive, layerEnv);
purity invariant held (reads `s`, never writes — all mutation stays in
renderers). Exported via `__harbor` and added to the key lock; the three §8.2
unit tests landed (finitude 8 scenes × 5 t samples incl. each scene's storm
peak, agreement against the direct clock calls incl. the lightKey formula on
env's own sunX/alt, purity double-call + scene spot-checks). `drawScene` does
NOT consume env yet — dead code except for tests, zero-op by construction.
Witness: 12 passes, 27,139,490 draw calls, all counts match §11 exactly,
golden hashes identical (13 passes), snapshot A/B matches, key lock green.
Note for Step 4b: scene.js's Harbor.time destructure now includes
`nightFactor`; nothing else in the render path changed.

**Update after Step 4b (2026-12-23):** HEAD `abc8deb` — `drawScene(ctx, s,
env, grainPattern)`: env computed once at each call site in `app.js` (the fade
path's two scenes ⇒ two `computeEnv` calls per fading frame) and destructured
into the old local names inside drawScene, so the body is untouched; the
inline sections (sky / water / weather-fx) stay inline for Step 4c.
Renderer signatures unified per §7.4: `drawLitWindows(ctx, L, env)`,
`drawFerries(ctx, s, env)` (reads env.night — water.js no longer destructures
`nightFactor`), `drawBridge(ctx, s, env)` (env.hor is the storm-mixed
horizon), `drawTrain(ctx, s, env)` (reads env.tr and env.trCx — the trCx
dedup landed; the tr.p = -1 / trCx = null sentinel stays as-is, no hasTrain
flag), `drawBeacons(ctx, L, env)`; `renderLayer(layer, env)` unchanged and
now receives `env.layerEnv`. The temporary drawScene-local `env`/`lightKey`
derivations and the train recompute are gone; the debug HUD still re-derives
its own three sub-values (Step 4d). Witness: 12 passes, 27,139,490 draw
calls, all counts match §11 exactly, golden hashes identical (13 passes),
snapshot A/B matches, key lock green.

**Update after Step 4c (2026-12-23):** HEAD `9332059` — the three inline
sections of `drawScene` extracted verbatim into env-taking functions:
`render/sky.js` (Harbor.render.sky: `drawSky` — sky gradient, stars,
twilight glow, sun, moon), `render/water.js` extended (Harbor.render.water:
`drawWater` — water, mirror reflections, window glints, the `drawFerries`
call, the `column` closure which moved with its consumer, shimmer, rain
glints), and the new `render/weather-fx.js` (Harbor.render.weatherFx:
`drawWeatherFx` — rain veil, rain buckets — `s.rainBuckets` stays scene
state mutated by the renderer — lightning flash + bolt). `drawFog` stayed a
closure inside drawScene with the layer loop (its consumer); scene.js keeps
the layer loop, sheen, light pollution, bridge/train calls, grain, vignette.
Manifest now `["math.js", "style.js", "palettes.js", "time.js", "weather.js",
"city-build.js", "render/city.js", "render/bridge.js", "render/sky.js",
"render/water.js", "render/weather-fx.js", "render/scene.js", "app.js"]`.
Pure motion (single commit, no split): 12 passes, 27,139,490 draw calls, all
counts match §11 exactly, golden hashes identical (13 passes), snapshot A/B
matches, key lock green.

**Update after Step 5 (2026-12-23):** HEAD `243bcfc` — close-out done:
`__harbor` key audit (22 keys = §7.5 + `computeEnv`; key-lock list matches);
README file map updated to the final 13-file layout with the load-order rule;
wobble-reflection comment block added atop `render/scene.js` (§7.6 — the four
sites deliberately not shared); PROJECT_NOTES §3 updated (file map, commit
lineage; witness table unchanged — no counts moved); full Phase-3 diff review
clean, Step 4b's diff contains only intended changes; the unused
`stormAt`/`lightningAt`/`stormSeed`/`trainAt` destructure pruned from app.js
(Step 4d's flagged cleanup — binding-only, op stream unmoved). Witness:
12 passes, 27,139,490 draw calls, all counts match §11 exactly, golden hashes
identical (13 passes), snapshot A/B matches, key lock green.

**Update after Step 4d (2026-12-23):** HEAD `a8914ce` — the debug HUD in
`app.js`'s `frame()` now calls `computeEnv(scenes[current], t)` and reads
`env.rainI`/`env.flash`/`env.tr` instead of re-deriving `stormAt`/
`lightningAt`/`trainAt` itself — the last known duplication from §5 is dead.
`computeEnv` is pure and zero-op, so the op stream cannot move; the `fillText`
template is the same expressions in the same order, and the `debug-hud` golden
hash proves character-identical output. Note: the load-time destructure of
`stormAt, lightningAt, stormSeed` (Harbor.weather) and `trainAt` (Harbor.time)
at the top of app.js is now unused there — left untouched per the step's scope
rule ("no other part of app.js"); Step 5's close-out may prune it. Witness:
12 passes, 27,139,490 draw calls, all counts match §11 exactly, golden hashes
identical (13 passes), snapshot A/B matches, key lock green.

---

## 4. Hard constraints (from PROJECT_NOTES §1 — non-negotiable)

- Must keep working from `file://` with no build step ⇒ plain `<script>`
  tags, **no ES modules** (CORS-blocked on `file://`), no dependencies.
- `node test.mjs` green after every step; start only with the suite green
  immediately before.
- Phase 3 is **not** a deliberate op change. Therefore every step's op stream
  must be **byte-identical** (§6, golden hashes). Draw-call counts must not
  move either. Any movement = stop and investigate; never re-cut budgets or
  golden hashes to make a red suite green.
- Do not touch: `ALPHA_STEPS` (512), `WIN_AB` (64), `RAIN_AB` (24), the seed
  streams (`mulberry32(3000 + i·211)`, storm `7000 + i·97`, bridge
  `9200 + i·137`, train `9400 + i·139`, grain `9600`), draw order, or the
  per-item style batching patterns.
- The per-pass log is the witness table: when a count moves, check `passLog`
  to see *which* pass moved before touching anything.

---

## 5. Current structure of city.js (line ranges re-verified 2026-12-23)

| Block | Lines | Contents |
|---|---|---|
| Palettes | 58–128 | `PALETTES` (8 entries) |
| Math/color helpers | 130–153 | `mulberry32`, `lerp`, `clamp`, `smooth`, `mod1`, `mix`, `rgb` |
| Style LUTs | 155–186 | `ALPHA_STEPS`, `colorLUTs`, `alphaLUT`, `rgbaQ`, `WIN_AB`, `RAIN_AB` |
| Clocks | 188–317 | day: `DAY_LEN`, `cyclePos`, `sleepAt`, `skyAt` · weather: `STORM_LEN`, `stormAt`, `stormSeed`, `lightningAt` · bridge: `bridgeCableY` · train: `TRAIN_LEN`, `TRAIN_ACTIVE`, `trainAt`, `trainCenterFrac`, `deckLightDim` |
| Scene build | 319–576 | `buildScene`, `bezier3` (461), `ferryAt` (468), `buildLayer` (482) |
| Relit engine | 578–650 | `renderLayer` (584), `front0` (650) — paints a layer's offscreen canvas; **a renderer, not a builder** |
| nightFactor + drawHalo | 655–668 | `nightFactor` (655), `drawHalo` (662) |
| drawScene | 671–993 | the orchestrator with inline sections (sky, stars, sun/moon, fog, layer loop + lightKey cache, sheen, light pollution, water, mirror reflections, window glints, columns, shimmer, rain glints, veil, rain buckets, lightning, grain, vignette) and closures `drawFog`, `column` |
| Renderers | 995–1324 | `litAmount` (999), `drawLitWindows` (1012), `drawFerries` (1042), `warm0` (1091), `drawBridge` (1101), `drawTrain` (1252), `drawBeacons` (1317) |
| Grain + app | 1326–1492 | `makeGrainTile` (1327), `STATS` (1347), the `main()` IIFE (scene cache, debounce, keys, `?t=`, `?debug=1` HUD), `__harbor` export (1487) |

Known duplication the split must kill: the debug HUD in `frame()`
re-derives `stormAt`/`lightningAt`/`trainAt` that `drawScene` already
computed; `drawTrain` recomputes `cx = trainCenterFrac(tr, …) * W` which is
identical to `drawScene`'s `trCx`.

---

## 6. Target layout, load order, and the witness strategy

### 6.1 Target layout

```
living_train/
  index.html          — N plain <script> tags, in dependency order (THE manifest)
  golden.json         — pass label → golden op hash (captured at Step 0)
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
    city.js           — renderLayer, front0, litAmount, drawLitWindows, drawBeacons,
                        fog + layer loop + lightKey cache + sheen + light pollution
                        (sections arrive in Step 4c)
    sky.js            — sky gradient, stars, twilight glow, sun, moon   (Step 4c)
    water.js          — water, mirror reflections, window glints, columns,
                        shimmer, rain glints, drawFerries               (sections: 4c)
    weather-fx.js     — veil, rain buckets, lightning flash + bolt      (created 4c)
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
- The wobble-reflection seam is **not unified** (see §7.6).

### 6.2 Witness strategy — golden op hashes (the key correction)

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

Plan (executed at Step 0):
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

---

## 7. Design decisions (settled in review — do not relitigate mid-execution)

### 7.1 Namespace mechanics: `globalThis.Harbor` + IIFEs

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

### 7.2 test.mjs: per-file vm execution, NOT concatenation

An earlier draft proposed concatenating all files into one string. **Wrong.**
The vm lexical-sharing problem (Node's `vm` does not share top-level
`let`/`const` across `runInContext` calls, while browsers do) only exists if
files have top-level lexical declarations — the IIFE + `globalThis.Harbor`
pattern eliminates them. Therefore:

- `test.mjs` parses `index.html`'s `<script src="...">` tags (one regex) as
  the **single source of truth** for the file list and order; asserts the
  list equals an expected constant (catches missing *and* extra tags).
- Executes each file with `vm.runInNewContext(code, sandbox, { filename: name })`
  in manifest order — same execution model as separate script tags, and
  per-file filenames in stack traces localize wiring errors. (Note: the
  current code uses `runInNewContext`; keep that.)
- The sandbox construction (fake DOM, seeded Math, timer queue) is unchanged.

### 7.3 computeEnv — the only semantic change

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
  stays in renderers. Enforced by a unit test (§8).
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

### 7.4 Renderer signature unification (Step 4b only)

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
- **All signature changes happen in Step 4b only.** Motion steps are verbatim
  moves of already-separate functions. Mixing the two destroys the
  "diff = moved lines" witness.
- `env.hor` must be the storm-mixed horizon color (it is, per current
  drawScene) — `drawBridge` consuming it is exactly the kind of swap that
  golden hashes catch and unit agreement tests don't (render-side).
- The inline sections of `drawScene` (sky, water, rain, lightning, grain…)
  extract into `render/sky.js`, `render/water.js`, `render/weather-fx.js`
  **in Step 4c**, as env-taking functions — extracting them earlier would
  require inventing signatures, i.e. semantic edits disguised as motion.
  Closures `drawFog` and `column` may stay closures inside drawScene or
  become env-taking fns; either is fine, decide while moving.

### 7.5 __harbor export surface (must survive with identical keys)

Current export list (tests consume these; the unit section at the end of
`test.mjs` reads them via `lastSandbox.__harbor`):

`PALETTES, cyclePos, sleepAt, skyAt, buildScene, ferryAt, litAmount, DAY_LEN,
stormAt, lightningAt, STORM_LEN, bridgeCableY, trainAt, trainCenterFrac,
deckLightDim, TRAIN_LEN, TRAIN_ACTIVE, mod1, bezier3, stormSeed, stats`

After the split: same keys, values pulled from `Harbor.*`. **Add** `computeEnv`
(Step 4a) — it is pure in `(scene, t)` and the perfect test hook.

### 7.6 drawWobbleReflection seam — DO NOT unify in Phase 3

Verified: the four sites differ in geometry *and* sine law — ferry (2×6 + 2×5,
ω=2.1, phase from `pos.x`+`f.offset`), deck lights (2×5 + 2×4, ω=1.7, phase
from `x`, dim-modulated alphas), beacons (3×(2×5) loop, per-segment ω=1.9+k·1.3
and amplitude 2+k), train smear (3×5 + 2×4, ω=2.4/1.8, moving x). A unifying
helper needs ~10 parameters and risks pixel drift for duplication not actually
removed. **Decision: leave the four sites in place; add a comment block in
`render/` documenting why they are deliberately not shared; revisit only if a
fifth site appears.** This keeps Phase 3 pure motion.

---

## 8. Test additions (landed in Steps 1, 4a)

1. **Step 1 — harness readiness:**
   - `index.html` parse → manifest; assert equals expected file list (both
     directions: missing and extra tags fail).
   - Per-file vm execution (replaces single `city.js` run; no-op while the
     manifest is `["city.js"]`).
   - **`__harbor` key lock:** `Object.keys(lastSandbox.__harbor).sort()`
     deep-equals the expected list (§7.5). Makes "exports survive the split"
     mechanically enforced.
2. **Step 4a — computeEnv unit tests** (in the existing style of the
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

---

## 9. The step plan — work orders, one session each

Each step ends with: suite green → compare pass log AND golden hashes against
the step-0 table → commit → update the tracker (§3) → stop.

### Step 0 — Precondition + golden capture

- **Read:** `test.mjs` (the `runPass` function and the snapshot section);
  `PROJECT_NOTES.md` §1.
- **Do:** confirm suite green + clean tree. Implement `--golden` CLI mode in
  `test.mjs` (record all 12 passes, write `golden.json`). Measure the
  recording run's wall time; if it is more than ~3× the ~20s baseline, fall
  back to the subset in §6.2 and record that decision in the tracker. Record
  the golden-hash contract extension in `PROJECT_NOTES.md` §1.
- **Witness:** suite green with assertions on; counts match the §11 table;
  `golden.json` committed.
- **Commit:** `living_train: phase 3 step 0 — golden op-hash capture (--golden mode)`.

### Step 1 — Harness readiness

- **Read:** `test.mjs` (sandbox construction + the `vm.runInNewContext` call,
  ~lines 200–260, and the unit section); `index.html`.
- **Do:** index.html-parse manifest + expected-list assertion (both
  directions); per-file vm execution in manifest order (no-op while the
  manifest is `["city.js"]`); `__harbor` key-lock test (§8.1). **No engine
  code moves.**
- **Witness:** counts + golden hashes identical; snapshot A/B still matches.
- **Commit:** `living_train: phase 3 step 1 — harness readiness (manifest, per-file vm, key lock)`.

### Step 2a — math.js + style.js

- **Read:** `city.js` lines 130–186 (helpers + LUTs), 461–466 (`bezier3`),
  662–668 (`drawHalo`). §7.1.
- **Do:** create `math.js` (the `globalThis.Harbor` bootstrap lives here —
  it is the only file with a top-level statement — plus the `Harbor.math`
  IIFE: `mulberry32, lerp, clamp, smooth, mod1, mix, rgb, bezier3`); create
  `style.js` (`Harbor.style`: `ALPHA_STEPS, colorLUTs, alphaLUT, rgbaQ,
  WIN_AB, RAIN_AB, drawHalo`). `city.js` shrinks and destructures from
  `Harbor.*` at top (temporary header, removed in Step 4b when the remainder
  becomes `app.js`/`render/scene.js`). `index.html` script tags + the
  expected-manifest constant updated.
- **Witness:** counts + golden hashes identical.
- **Commit:** `living_train: phase 3 step 2a — extract math.js + style.js`.

### Step 2b — palettes.js + time.js + weather.js

- **Read:** `city.js` lines 58–128 (palettes), 188–317 (clocks), 655
  (`nightFactor`), and the temporary header from 2a.
- **Do:** extract `palettes.js` (`Harbor.palettes`), `time.js`
  (`Harbor.time`: all day/train clocks + `bridgeCableY` + `nightFactor`),
  `weather.js` (`Harbor.weather`: `STORM_LEN, stormAt, stormSeed,
  lightningAt`). Update `index.html` + expected manifest.
- **Witness:** counts + golden hashes identical; snapshot A/B still matches.
- **Commit:** `living_train: phase 3 step 2b — extract palettes.js, time.js, weather.js`.

### Step 3a — city-build.js

- **Read:** `city.js` lines 319–576 (`buildScene`, `ferryAt`, `buildLayer`;
  `bezier3` already moved in 2a).
- **Do:** extract `city-build.js` (`Harbor.build`: `buildScene, buildLayer,
  ferryAt`) — pure geometry/motion, no painting. Update manifest.
- **Witness:** counts + golden hashes identical.
- **Commit:** `living_train: phase 3 step 3a — extract city-build.js`.

### Step 3b — render/city.js + small renderers

- **Read:** `city.js` lines 578–650 (`renderLayer`, `front0`), 995–1040
  (`litAmount`, `drawLitWindows`), 1317–1324 (`drawBeacons`).
- **Do:** create `render/city.js` (`Harbor.render.city`: `renderLayer`,
  `front0`, `litAmount`, `drawLitWindows`, `drawBeacons`). Verbatim moves —
  these functions are already separate; signatures unchanged. Update
  manifest.
- **Witness:** counts + golden hashes identical; compare the **full pass
  log**, not just totals.
- **Commit:** `living_train: phase 3 step 3b — extract render/city.js`.

### Step 3c — bridge, water (drawFerries), scene, app

- **Read:** `city.js` lines 1042–1089 (`drawFerries`), 1091–1315 (`warm0`,
  `drawBridge`, `drawTrain`), 671–993 (`drawScene` — moved verbatim,
  closures intact), 1326–1492 (`makeGrainTile`, `STATS`, `main()`,
  `__harbor`).
- **Do:** create `render/bridge.js` (`warm0, drawBridge, drawTrain`);
  `render/water.js` (`drawFerries` only for now — the inline water sections
  arrive in 4c); `render/scene.js` (`drawScene` verbatim, closures `drawFog`
  and `column` intact); `app.js` (`makeGrainTile`, `STATS`, the `main()`
  IIFE, debug HUD, and the `__harbor` export — identical key list per §7.5,
  values pulled from `Harbor.*`). Update `index.html` to the final manifest;
  **delete `city.js`**. (`render/weather-fx.js` is created in 4c, not here.)
- **Witness:** counts + golden hashes identical; `__harbor` key lock green.
- **Commit:** `living_train: phase 3 step 3c — render/bridge.js, render/water.js, render/scene.js, app.js; city.js removed`.

### Step 4a — computeEnv as a pure function + unit tests

- **Read:** §7.3 and §7.5; `render/scene.js` (`drawScene` — catalog every
  inline derivation computeEnv will precompute); `test.mjs` unit section.
- **Do:** add `computeEnv(s, t)` to `render/scene.js` exactly per §7.3 —
  `lightKey` expression moved verbatim, `nightFactor` folded into `env.night`,
  `tr`/`trCx` computed once. Export it via `__harbor` and add it to the key
  lock. Add the three unit tests (§8.2). **`drawScene` does not consume env
  yet** — computeEnv is dead code except for tests, so this step is a zero-op
  change by construction.
- **Witness:** counts + golden hashes identical (they cannot move — nothing
  in the render path changed); unit tests green.
- **Commit:** `living_train: phase 3 step 4a — computeEnv + unit tests (no behavior change)`.

### Step 4b — drawScene consumes env; signatures unified

- **Read:** §7.3, §7.4; current `drawScene` and the five renderers' bodies.
- **Do:** `drawScene(ctx, s, env, grainPattern)` — compute env once and
  destructure into the existing local names so the body's diff stays minimal.
  Unify the signatures per §7.4 (`drawLitWindows`, `drawFerries`, `drawBridge`,
  `drawTrain`, `drawBeacons`). Fold in the `drawTrain` `trCx` dedup (reads
  `env.trCx`). Remove any leftover temporary destructure headers. The
  sentinel (`tr.p = -1` / `trCx = null`) stays as-is.
- **Witness:** golden hashes identical — **any movement = stop and
  investigate; never re-cut**. This is the highest-risk step; if context is
  running low, stop here at a green commit even mid-unification, and note
  exactly which signatures remain in the tracker.
- **Commit:** `living_train: phase 3 step 4b — computeEnv wired in; renderer signatures unified`.

### Step 4c — inline-section extraction

- **Read:** `render/scene.js` (`drawScene` inline sections only).
- **Do:** move the sky/stars/twilight/sun/moon block into `render/sky.js`;
  the water/mirror-reflections/glints/columns/shimmer/rain-glints block into
  `render/water.js`; the veil/rain-buckets/lightning block into the new
  `render/weather-fx.js`. Each becomes an env-taking function. Closures
  `drawFog`/`column` move with their consumer (or stay closures — either is
  fine per §7.4).
- **Witness:** counts + golden hashes identical; compare the full pass log.
- **Commit:** `living_train: phase 3 step 4c — extract render/sky.js, render/water.js, render/weather-fx.js`.

### Step 4d — HUD dedup

- **Read:** `app.js` (the `frame()` debug-HUD section).
- **Do:** the debug HUD calls `computeEnv(scenes[current], t)` instead of
  re-deriving `stormAt`/`lightningAt`/`trainAt`. HUD `fillText` output must
  be character-identical.
- **Witness:** golden hashes identical; the `debug-hud` pass proves HUD text
  equality.
- **Commit:** `living_train: phase 3 step 4d — debug HUD consumes computeEnv`.

### Step 5 — Close-out

- **Read:** `git diff` across the whole Phase 3; `README.md`;
  `PROJECT_NOTES.md` §3.
- **Do:** `__harbor` key audit (computeEnv already in the lock list from 4a);
  README file map; wobble-reflection comment block in `render/` (§7.6);
  `PROJECT_NOTES.md` §3 update (file map, commit lineage; witness table
  unchanged since counts didn't move); final full-suite run; review that
  Step 4b's diff contains only intended changes.
- **Witness:** final green; diff review clean.
- **Commit:** `living_train: phase 3 step 5 — close-out (docs, wobble comment, notes update)`.

**Optional, after Step 4's first green run** (the deferred blind-spot tests
from PROJECT_NOTES §3 — nice to land while the code is fresh, but out of
Phase 3's scope): scene-cache eviction (cap 3), `?t=` negatives/huge values
end-to-end, drawBridge/drawTrain consuming `deckLightDim`/`trainAt`
consistently.

If any step feels too large for one session, split it at a commit boundary
you can witness (e.g. 3c → bridge first, then scene+app; 4c → sky first,
then water, then weather-fx) and record the split in the tracker. The rule
is never: an uncommitted half-step across sessions.

---

## 10. Risks and do-not-touch list

- **Duplicate identifiers / load order** — fail fast by design (SyntaxError at
  parse, TypeError at load); the manifest check in Step 1 closes the loop.
- **vm vs browser semantics** — per-file vm execution with
  `globalThis.Harbor` is the same execution model as separate script tags
  (§7.2). Do not reintroduce top-level `let`/`const` in any file.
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
  (see §9's optional note). These may interleave *after* Step 4 while the
  code is fresh.

---

## 11. Quick reference — facts a fresh session will need

- **Suite:** `cd living_train && node test.mjs` (~20s, ~25s with golden
  recording). 12 passes. Budgets in `DRAW_BUDGETS` (test.mjs), measured ×1.3.
- **Per-pass witness counts (budget caps in parens), verified 2026-12-23:**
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
  `createElement` → canvas), `window` (1280×800), `location`,
  `performance.now` = sim time, rAF queue, real timer queue;
  `sandbox.globalThis = sandbox`. Unit checks read `lastSandbox.__harbor`.
- **lightKey:** `Math.round(sunX / 10) * 64 + Math.round(cp.alt * 24)`, cached
  per layer as `L.lightKey`; collision-free because bucket span (49) < 64;
  locked by an injectivity test in the unit section.
- **Train sentinel:** `trainAt` returns `p: -1` when inactive; `drawScene`
  maps to `trCx = null`; `deckLightDim(x, trCx, trHalf)` returns 1 for
  null/undefined. Three check sites — sentinel stays, `hasTrain` deferred.
- **Scene cache:** keyed `"WxH"`, recency-ordered, cap 3; `STATS.resizes`
  counts table swaps, `STATS.builds` counts real geometry work; the
  resize-debounce pass asserts mid-run values (1/8 → 2/16 → 3/16).
- **Commit lineage (newest first):** `56ac164` revert "unsure" · `044b4b6`
  "unsure" · `bdeedc2` plan file added · `5d788e3` fold GUARDRAILS into
  PROJECT_NOTES · `8003990` guardrails prototype · `82fbc84` phase 4 perf ·
  `39455a8` GUARDRAILS.md · `4aab640` phase 2 debounce+cache · `ceed6ea`
  phase 1 extractions · `560d684` determinism fixes · `255dbec` phase 1.
  Ahead of origin, unpushed — do not push unless asked.

The lantern is lit. Pass it on.