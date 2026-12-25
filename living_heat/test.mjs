/*
 * Headless invariant test for city.js (the shift-three discipline, extended).
 * Fakes the DOM and canvas context, runs real frames through the real code
 * path at five different hours of the day cycle (midnight, the small hours,
 * sunrise, noon, sunset — via ?t=), checks that every coordinate and color
 * string handed to the canvas is finite and NaN-free, fires every handler
 * mid-animation (including resize during a fade, named-hash navigation, and
 * the full 1–8 keyboard range), proves the resize debounce collapses a drag
 * burst to one rebuild and that a return to a known size hits the scene
 * cache, locks the engine's determinism with a seeded op-stream snapshot, and
 * covers the two deferred blind spots (PROJECT_NOTES §3): scene-cache
 * eviction at the cap of 3 (with a byte-identical seeded replay) and the
 * ?t= parsing edges (negatives, NaN, empty, huge, Infinity) end-to-end.
 *
 * Run: node test.mjs            — ordinary run (asserts golden.json if present)
 *      node test.mjs --golden  — record every pass's op hash to golden.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

// The manifest: index.html's <script src="..."> tags, in order, are the
// single source of truth for which engine files run and in what order
// (REFACTORING_MULTIFILE_PLAN §7.2). The expected-list assertion catches a
// missing AND an extra tag in both directions; the manifest grows one
// step at a time as Phase 3 extracts files (Step 2a: math.js, style.js;
// Step 2b: palettes.js, time.js, weather.js; Step 3a: city-build.js;
// Step 3b: render/city.js; Step 3c: render/bridge.js, render/water.js,
// render/scene.js, app.js — city.js removed; Step 4c: render/sky.js,
// render/weather-fx.js). Shift fourteen added the fog river: fog.js after
// weather.js, render/fog.js after render/weather-fx.js. Shift fifteen added
// the hush: snow.js after fog.js, render/snow.js after render/fog.js.
// Shift sixteen added the voice: sound.js after city-build.js (it reads
// Harbor.build.ferryAt) and audio.js after render/scene.js — neither makes a
// canvas call, so every golden hash must stay byte-identical to the hush's.
// Shift seventeen added the quiver: heat.js after snow.js and render/heat.js
// after render/snow.js — the shimmer reads the day and the weather, never the
// voice, so the voice's own hashes stay byte-identical to the hush's.
const EXPECTED_MANIFEST = ["math.js", "style.js", "palettes.js", "time.js", "weather.js", "fog.js", "snow.js", "heat.js", "city-build.js", "sound.js", "render/city.js", "render/bridge.js", "render/sky.js", "render/water.js", "render/weather-fx.js", "render/fog.js", "render/snow.js", "render/heat.js", "render/scene.js", "audio.js", "app.js"];
{
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const tags = [...html.matchAll(/<script\s+src="([^"]+)"\s*><\/script>/g)].map((m) => m[1]);
  assert.deepStrictEqual(tags, EXPECTED_MANIFEST,
    "index.html script manifest must equal the expected list (missing or extra tags both fail; update EXPECTED_MANIFEST deliberately when the split adds files)");
}
const engineFiles = EXPECTED_MANIFEST.map((name) => ({
  name,
  code: readFileSync(new URL(`./${name}`, import.meta.url), "utf8"),
}));

// Golden op-hash witness (REFACTORING_MULTIFILE_PLAN §6.2): `--golden` records
// every pass's FNV-1a op hash and writes golden.json; ordinary runs then
// assert each recorded pass's hash against it, so a pure-motion refactor that
// swaps arguments or misorders a mix() fails even when counts and snapshots
// agree. golden.json holds only the labels to assert — trimming it to the
// representative subset (§6.2 fallback) is a deliberate, recorded decision.
// Re-cutting golden hashes is allowed only alongside an explicitly flagged
// op change, never to make a red suite green.
const GOLDEN = process.argv.includes("--golden");
const goldenPath = new URL("./golden.json", import.meta.url);
let goldenData = null;
if (!GOLDEN) {
  try { goldenData = JSON.parse(readFileSync(goldenPath, "utf8")); } catch { goldenData = null; }
}
const goldenHashes = {}; // label -> opHash, filled by runPass when recording

let lastSandbox = null; // the most recent pass's VM sandbox, for unit checks

// The eight palette names, in order — the spec the keyboard and hash tests
// check against, kept here so a palette rename must update both sides.
const PALETTE_NAMES = [
  "midnight_blue", "sodium_amber", "neon_teal", "violet_smog",
  "emerald_night", "crimson_city", "slate_fog", "deep_nocturne",
];

// Draw-call budgets per pass: the measured witness count with ~30% headroom.
// The counts are deterministic (pure in t), so these are tight by design — a
// 10× regression cannot slip through, and a deliberate op-shape change must
// re-cut them on purpose, never by slackening a pass.
// Shift fourteen re-cut: the fog river is cheap on most passes (fogI < 0.02
// early-returns, so the clear-sky op stream is the thirteenth edition's),
// but the passes whose clock crosses a river paid for bands and wash and
// head-halo — sunrise, sunset, and the small-hours stretch — so the cuts move
// with the measurements, deliberately, at ~1.3×.
// Shift fifteen re-cut: the hush follows the same rules — snowI ≤ 0.02
// early-returns keep the clear-sky op streams byte-identical to the
// fourteenth edition's — but the passes whose clock crosses a season paid
// for caps, shoulders, frost, flakes, and veil, and snow-peak is the hush's
// own full-voice witness. The cuts move with the measurements, at ~1.3×.
// Shift seventeen re-cut: the quiver early-returns below quiver 0.015, so
// every pass whose clock never sings keeps its byte-identical op stream —
// including all the golden witnesses — while heat-peak pays for the glow,
// the horizon band, and the rising columns. The cuts move with the
// measurements, at ~1.3×.
const DRAW_BUDGETS = {
  "snow-peak": 1_700_000,
  "heat-peak": 287_500,
  midnight: 7_610_000,
  "small hours": 2_510_000,
  sunrise: 2_410_000,
  noon: 1_360_000,
  sunset: 6_565_000,
  "debug-hud": 915_000,
  "named-hash": 2_425_000,
  "numeric-hash": 2_280_000,
  "resize-during-fade": 910_000,
  "resize-debounce": 1_400_000,
  "keyboard-1-to-8": 11_935_000,
  "snapshot-A": 895_000,
  "snapshot-B": 895_000,
  "scene-cache-eviction": 885_000,
  "scene-cache-eviction-replay": 885_000,
  "t-edge-base0": 505_000,
  "t-edge-neg": 505_000,
  "t-edge-nan": 505_000,
  "t-edge-empty": 505_000,
  "t-edge-huge": 98_500,
  "t-edge-cap": 98_500,
  "t-edge-inf": 98_500,
  "t-edge-sun": 325_500,
};

// A deterministic stand-in for Math.random, from the engine's own RNG lineage,
// so a recorded pass can be replayed and compared op for op.
function seededMath(seed) {
  let a = seed >>> 0;
  const rand = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const m = Object.create(Math);
  m.random = rand;
  return m;
}

// The default handler-firing script: handlers fired mid-animation, after the
// first frame has settled.
const DEFAULT_SCRIPT = [
  [100, "key", "6"],
  [200, "key", "ArrowRight"],
  [300, "click"],
  [400, "hashchange"],
  [500, "resize"],
];

function runPass(search, label, opts = {}) {
  const {
    frames = 600,
    script = DEFAULT_SCRIPT,
    hash = "",
    seed = null,
    record = false,
    checks = null, // Map<frame, fn(api)> for mid-run assertions
  } = opts;

  // Record when explicitly asked (snapshots), when capturing goldens, or
  // when this pass's hash is asserted against golden.json.
  const rec = record || GOLDEN || (goldenData !== null && label in goldenData);

  let drawCalls = 0;
  const offenders = [];

  // Incremental FNV-1a over the op stream — order-sensitive, bounded memory.
  let opHash = 0x811c9dc5;
  function noteOp(s) {
    for (let i = 0; i < s.length; i++) {
      opHash ^= s.charCodeAt(i);
      opHash = Math.imul(opHash, 0x01000193);
    }
  }

  function checkNums(name, args) {
    for (const a of args) {
      if (typeof a === "number" && !Number.isFinite(a)) {
        offenders.push(`${label} ${name}(${args.join(",")})`);
      }
    }
  }

  // Style strings are the other half of the NaN surface: a fillStyle of
  // "rgba(...,NaN)" is silently ignored by a real browser, so a NaN alpha
  // would read as a stale paint, not a crash. Catch it at the assignment.
  function checkStyle(name, v) {
    if (typeof v === "string" && /NaN|Infinity|undefined/.test(v)) {
      offenders.push(`${label} ${name}:"${v}"`);
    }
  }

  function makeGradient() {
    return {
      addColorStop(stop, color) {
        checkNums("addColorStop", [stop]);
        if (typeof color !== "string" || /NaN|Infinity|undefined/.test(color)) {
          offenders.push(`${label} colorStop:${color}`);
        }
        if (rec) noteOp(`stop(${stop},${color})`);
      },
    };
  }

  function makeCtx(canvas) {
    let _fill = "#000";
    let _stroke = "#000";
    return {
      canvas,
      get fillStyle() { return _fill; },
      set fillStyle(v) { checkStyle("fillStyle", v); _fill = v; },
      get strokeStyle() { return _stroke; },
      set strokeStyle(v) { checkStyle("strokeStyle", v); _stroke = v; },
      lineWidth: 1,
      globalAlpha: 1,
      font: "",
      fillRect(...a) { drawCalls++; checkNums("fillRect", a); if (rec) noteOp(`fillRect(${a.join(",")}) ${_fill}`); },
      clearRect(...a) { checkNums("clearRect", a); },
      beginPath() {},
      closePath() {},
      moveTo(...a) { checkNums("moveTo", a); },
      lineTo(...a) { checkNums("lineTo", a); },
      arc(...a) { checkNums("arc", a); },
      fill() { drawCalls++; if (rec) noteOp(`fill ${_fill}`); },
      stroke() { drawCalls++; if (rec) noteOp(`stroke ${_stroke} ${this.lineWidth}`); },
      fillText(...a) { checkNums("fillText", a); },
      save() {},
      restore() {},
      translate(...a) { checkNums("translate", a); if (rec) noteOp(`translate(${a.join(",")})`); },
      scale(...a) { checkNums("scale", a); if (rec) noteOp(`scale(${a.join(",")})`); },
      drawImage(img, ...a) {
        if (!img) offenders.push(`${label} drawImage(null)`);
        checkNums("drawImage", a);
        if (rec && img) noteOp(`drawImage(${img.width}x${img.height},${a.join(",")}) ${this.globalAlpha}`);
      },
      createLinearGradient(...a) { checkNums("createLinearGradient", a); if (rec) noteOp(`linGrad(${a.join(",")})`); return makeGradient(); },
      createRadialGradient(...a) { checkNums("createRadialGradient", a); if (rec) noteOp(`radGrad(${a.join(",")})`); return makeGradient(); },
      createPattern() { return { pattern: true }; },
      createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
      putImageData() {},
    };
  }

  function makeCanvas() {
    const canvas = {
      width: 0, height: 0,
      _ctx: null,
      getContext() { if (!this._ctx) this._ctx = makeCtx(this); return this._ctx; },
      addEventListener(type, fn) { (canvas._handlers ??= {})[type] = fn; },
    };
    return canvas;
  }

  const cityCanvas = makeCanvas();
  const elements = {
    city: cityCanvas,
    // seeded with index.html's hardcoded defaults — show() early-returns
    // when the target scene is already current, so the initial labels come
    // from the markup, not the engine
    "scene-name": { textContent: "midnight blue" },
    "scene-count": { textContent: "01 / 08" },
    hint: { classList: { add() {} } },
  };

  const rafQueue = [];
  const listeners = {};
  // A real timer queue, so the resize debounce is observable: setTimeout
  // schedules against sim time, clearTimeout cancels, and due timers fire
  // before each frame's rAF callback.
  const timers = new Map();
  let timerSeq = 1;
  let simTime = 0;
  const sandbox = {
    console,
    Math: seed === null ? Math : seededMath(seed),
    Float64Array,
    Uint8ClampedArray,
    URLSearchParams,
    document: {
      getElementById: (id) => elements[id],
      createElement: () => makeCanvas(),
    },
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener(type, fn) { listeners[type] = fn; },
    },
    location: { search, hash },
    performance: { now: () => simTime },
    requestAnimationFrame(fn) { rafQueue.push(fn); },
    setTimeout(fn, ms) {
      const id = timerSeq++;
      timers.set(id, { fn, at: simTime + (ms || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
  };
  sandbox.globalThis = sandbox;
  // Per-file execution in manifest order — the same execution model as
  // separate <script> tags (Node's vm does not share top-level lexical
  // declarations across runInNewContext calls, which is exactly why the
  // engine's files will use IIFEs + globalThis.Harbor). Per-file filenames
  // localize wiring errors in stack traces.
  for (const f of engineFiles) {
    vm.runInNewContext(f.code, sandbox, { filename: f.name });
  }
  lastSandbox = sandbox;

  for (let i = 0; i < frames; i++) {
    simTime += 16.7;
    for (const [id, tm] of [...timers]) {
      if (tm.at <= simTime) { timers.delete(id); tm.fn(); }
    }
    const fn = rafQueue.shift();
    assert.ok(fn, `${label} frame ${i}: no animation callback queued`);
    fn(simTime);
    for (const [fi, type, arg] of script) {
      if (fi !== i) continue;
      if (type === "key") listeners.keydown({ key: arg });
      else if (type === "click") cityCanvas._handlers.click();
      else if (type === "hashchange") listeners.hashchange();
      else if (type === "resize") listeners.resize();
      else if (type === "sethash") sandbox.location.hash = arg;
      else if (type === "setw") {
        sandbox.window.innerWidth = arg;
        sandbox.window.innerHeight = Math.round(arg * 0.625);
      } else assert.fail(`${label}: unknown script event ${type}`);
    }
    if (checks && checks.has(i)) checks.get(i)({ elements, listeners, cityCanvas, sandbox });
  }

  assert.equal(offenders.length, 0, `non-finite/NaN canvas values:\n${offenders.slice(0, 10).join("\n")}`);
  assert.ok(drawCalls > 10000, `${label}: expected plenty of draw calls, got ${drawCalls}`);
  // Draw-call budget: the per-pass witness count with headroom. A perf
  // regression that multiplies the frame's work fails here instead of hiding
  // inside a total. Budgets live in DRAW_BUDGETS, keyed by pass label.
  const maxDraw = DRAW_BUDGETS[label];
  if (maxDraw !== undefined) {
    assert.ok(drawCalls <= maxDraw,
      `${label}: draw-call budget blown — ${drawCalls.toLocaleString()} > ${maxDraw.toLocaleString()}`);
  }
  assert.match(elements["scene-count"].textContent, /^\d{2} \/ 08$/);
  assert.match(elements["scene-name"].textContent, /^[a-z ]+$/);
  passLog.push(`${label}: ${drawCalls.toLocaleString()}`);
  if (GOLDEN || (goldenData !== null && label in goldenData)) {
    goldenHashes[label] = opHash;
    if (goldenData !== null && label in goldenData) {
      assert.equal(opHash, goldenData[label],
        `${label}: golden op hash moved (${opHash} vs ${goldenData[label]}) — Phase 3 is pure motion; investigate, never re-cut to make a red suite green`);
    }
  }
  return { drawCalls, opHash };
}

// Per-pass witness counts, printed at the end — the tuning table the budgets
// below are cut from.
const passLog = [];

// Five hours of the cycle: midnight, the small hours (sleep at full),
// sunrise, noon, sunset. The day is 240s, so ?t=0/30/60/120/180 land there.
let total = 0;
for (const [t, label] of [[0, "midnight"], [30, "small hours"], [60, "sunrise"], [120, "noon"], [180, "sunset"]]) {
  total += runPass(`?t=${t}`, label).drawCalls;
}

// The debug HUD (?debug=1) is a real code path — it recomputes storm,
// lightning, and the train every frame and draws text. No pass may skip it.
total += runPass("?t=60&debug=1", "debug-hud", { frames: 150 }).drawCalls;

// The hush at full voice: the snow season's own peak — phase 0.5 of the
// cycle, cut from scene 0's clock (its offset is the first draw of the
// engine's own 9900 seed stream, the same seed mulberry32 in city-build.js
// takes). 260 is snow.js's SNOW_LEN, hardcoded here so this pass witnesses
// the clock rather than importing its constant.
const off0 = seededMath(9900).random();
const tPeak = ((0.5 - off0 + 1) % 1) * 260 + 520;
total += runPass(`?t=${tPeak}&debug=1`, "snow-peak", { frames: 150 }).drawCalls;

// The quiver at full voice: the shimmer's own peak — the hour when the heat
// plateau, the high sun, and the dry air all agree. Unlike the other weather
// passes, the hour is not cut from one clock alone: the quiver is gated by
// four (the day, the storm, the fog, the hush), so the selector re-derives
// the quiver from all of them — the same expressions the engine's own
// computeEnv uses, locked value-for-value against it by the env-agreement
// block below, which samples this very t and (for scene 0) demands the hour
// still sings. 310 is heat.js's HEAT_LEN, hardcoded here so this pass
// witnesses the clock rather than importing its constant.
const offH0 = seededMath(10000).random();
const offStorm0 = seededMath(7000).random();
const offFog0 = seededMath(9800).random();
const offSnow0 = seededMath(9900).random();
function quiverProxy(t) {
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth01 = (u) => { const c = clamp01(u); return c * c * (3 - 2 * c); };
  const TAU = Math.PI * 2;
  const phH = ((t / 310 + offH0) % 1 + 1) % 1;
  const heatI = clamp01(smooth01((0.34 - Math.abs(phH - 0.5)) / 0.16) *
    (0.90 + 0.10 * Math.sin(t * 1.3 + offH0 * TAU)));
  const alt = -Math.cos((((t / 240) % 1) + 1) % 1 * TAU);
  const phS = ((t / 160 + offStorm0) % 1 + 1) % 1;
  const rainI = smooth01(1 - Math.abs(phS - 0.5) / 0.34);
  const phF = ((t / 200 + offFog0) % 1 + 1) % 1;
  const fogI = clamp01(smooth01((0.34 - Math.abs(phF - 0.5)) / 0.16) *
    (0.86 + 0.14 * Math.sin(t * 0.7 + offFog0 * TAU)));
  const phN = ((t / 260 + offSnow0) % 1 + 1) % 1;
  const snowI = clamp01(smooth01((0.34 - Math.abs(phN - 0.40)) / 0.16) *
    (0.95 + 0.05 * Math.sin(t * 0.45 + offSnow0 * TAU)));
  return clamp01(heatI * smooth01((alt - 0.30) / 0.35) * (1 - rainI) * (1 - fogI) * (1 - snowI));
}
let bestQuiverT = 0, bestQuiver = -1;
for (let t = 0; t < 310 * 25; t += 0.5) {
  const q = quiverProxy(t);
  if (q > bestQuiver) { bestQuiver = q; bestQuiverT = t; }
}
assert.ok(bestQuiver >= 0.7,
  `the quiver never sings over 25 shimmer cycles (best ${bestQuiver.toFixed(3)}) — the clocks are broken`);
total += runPass(`?t=${bestQuiverT}&debug=1`, "heat-peak", { frames: 150 }).drawCalls;

// Named-hash navigation: the hash can change mid-run to a palette name, and
// the scene must follow.
total += runPass("", "named-hash", {
  frames: 200,
  script: [[50, "sethash", "neon_teal"], [51, "hashchange"]],
  checks: new Map([[150, ({ elements }) => {
    assert.equal(elements["scene-name"].textContent, "neon teal");
    assert.equal(elements["scene-count"].textContent, "03 / 08");
  }]]),
}).drawCalls;

// Numeric-hash navigation, same idea.
total += runPass("", "numeric-hash", {
  frames: 200,
  script: [[50, "sethash", "5"], [51, "hashchange"]],
  checks: new Map([[150, ({ elements }) => {
    assert.equal(elements["scene-count"].textContent, "05 / 08");
  }]]),
}).drawCalls;

// Resize during a fade: the click at frame 50 starts a 1.4s crossfade; the
// window change + resize at frame 60 rebuilds every scene underneath it, at a
// different size. Both scenes must survive the swap with finite geometry.
total += runPass("?t=120", "resize-during-fade", {
  frames: 400,
  script: [[50, "click"], [60, "setw", 1600], [61, "resize"], [300, "key", "3"]],
  checks: new Map([[399, ({ elements }) => {
    assert.equal(elements["scene-count"].textContent, "03 / 08");
  }]]),
}).drawCalls;

// Resize debounce: a drag burst fires resize events every ~33ms — well
// inside the 150ms debounce — so the scene table must stay untouched until
// the drag goes quiet, then rebuild exactly once; and a later return to the
// initial size must come from the scene cache, not fresh geometry.
{
  const stats = (sandbox) => sandbox.__harbor.stats;
  total += runPass("?t=60", "resize-debounce", {
    frames: 400,
    script: [
      // the drag burst: four sizes, each 2 frames (~33ms) after the last
      [10, "setw", 1000], [11, "resize"],
      [12, "setw", 1050], [13, "resize"],
      [14, "setw", 1100], [15, "resize"],
      [16, "setw", 1000], [17, "resize"], // settles on 1000x625
      // the return trip: back to the startup size, which the cache has seen
      [120, "setw", 1280], [121, "resize"],
    ],
    checks: new Map([
      // frame 25: the last event was at frame 17 (~284ms); the debounce
      // fires at ~434ms (frame 26) — the table must still be the startup one
      [25, ({ sandbox }) => {
        assert.equal(stats(sandbox).resizes, 1, "the drag burst must not rebuild mid-drag");
        assert.equal(stats(sandbox).builds, 8, "only the startup build should exist");
      }],
      // frame 40: the debounce has settled — one rebuild, fresh geometry
      [40, ({ sandbox }) => {
        assert.equal(stats(sandbox).resizes, 2, "the settled size must rebuild exactly once");
        assert.equal(stats(sandbox).builds, 16, "the settled size must build fresh geometry");
      }],
      // frame 140: back at 1280x800 — a cache hit, so no new geometry
      [140, ({ sandbox }) => {
        assert.equal(stats(sandbox).resizes, 3, "the return trip must swap the table back");
        assert.equal(stats(sandbox).builds, 16, "a known size must come from the cache");
      }],
    ]),
  }).drawCalls;
}

// Keyboard 1..8: every palette reachable by number, with the label matching.
{
  const script = [];
  const checks = new Map();
  for (let k = 1; k <= 8; k++) {
    script.push([k * 100, "key", String(k)]);
    checks.set(k * 100 + 60, ({ elements }) => {
      assert.equal(elements["scene-count"].textContent, `${String(k).padStart(2, "0")} / 08`);
      assert.equal(elements["scene-name"].textContent, PALETTE_NAMES[k - 1].replace(/_/g, " "));
    });
  }
  // Shift sixteen: 'm' rides the same keyboard. It toggles the (stubbed) voice
  // and must NOT change the scene — and because the harness has no
  // AudioContext, the toggle is a no-op stub, so this press cannot move the
  // op stream either: the golden hash for this pass stays the hush's.
  script.push([450, "key", "m"], [460, "key", "M"]);
  checks.set(480, ({ elements }) => {
    assert.equal(elements["scene-count"].textContent, "04 / 08",
      "'m' must toggle the voice, not drift the scene");
  });
  total += runPass("?t=0", "keyboard-1-to-8", { frames: 900, script, checks }).drawCalls;
}

// Determinism snapshot: with a seeded RNG, the same t must produce an
// identical op stream — every fill, gradient stop, and transform — twice in a
// row. This is the lock the refactors must not break: if a future change
// makes the engine depend on anything but t (wall-clock, unseeded random,
// iteration order), the two hashes diverge.
{
  const snapOpts = { frames: 150, seed: 424242, record: true, script: [[100, "key", "4"]] };
  const a = runPass("?t=60&debug=1", "snapshot-A", snapOpts);
  const b = runPass("?t=60&debug=1", "snapshot-B", snapOpts);
  assert.equal(a.opHash, b.opHash, "the same t and seed must produce an identical op stream");
  assert.ok(a.opHash !== 0x811c9dc5, "the op stream was empty — recording is broken");
}

// Scene-cache eviction (the deferred blind spot from PROJECT_NOTES §3):
// the resize-debounce pass only exercises two sizes, so the recency-ordered
// cache (keyed "WxH", cap 3) never evicts there. This pass drives four sizes,
// so eviction actually happens. The contract under test (app.js + PROJECT_NOTES
// §1): STATS.resizes counts table swaps, STATS.builds counts real geometry
// work (8 scenes per miss); a return to a retained size is a cache hit (no
// new builds), a return to an evicted size rebuilds with fresh geometry.
// The whole churn is then replayed seeded and recorded: the replay's op hash
// must equal the first run's — the eviction/rebuild path is byte-reproducible,
// i.e. a rebuilt scene draws exactly what a fresh build drew.
{
  const EV_SCRIPT = [
    [10, "setw", 1000], [11, "resize"],   // B — miss
    [40, "setw", 1050], [41, "resize"],   // C — miss
    [70, "setw", 1100], [71, "resize"],   // D — miss; evicts A (1280, oldest)
    [100, "setw", 1050], [101, "resize"], // C again — retained, cache hit
    [130, "setw", 1280], [131, "resize"], // A again — evicted, rebuild
    [160, "setw", 1050], [161, "resize"], // C again — still retained, hit
    [190, "setw", 1000], [191, "resize"], // B again — evicted, rebuild
  ];
  const EV_CHECKS = new Map([
    // startup: the synchronous first build
    [5, ({ sandbox }) => {
      assert.equal(sandbox.__harbor.stats.resizes, 1, "startup must build once");
      assert.equal(sandbox.__harbor.stats.builds, 8, "startup builds 8 scenes");
    }],
    // each settle: one table swap, eight fresh scenes
    [24, ({ sandbox }) => {
      assert.equal(sandbox.__harbor.stats.resizes, 2);
      assert.equal(sandbox.__harbor.stats.builds, 16);
    }],
    [54, ({ sandbox }) => {
      assert.equal(sandbox.__harbor.stats.resizes, 3);
      assert.equal(sandbox.__harbor.stats.builds, 24);
    }],
    // the fourth distinct size: still a fresh build, and the cache is now
    // full — the startup size is the oldest entry and must have been evicted
    [84, ({ sandbox }) => {
      assert.equal(sandbox.__harbor.stats.resizes, 4, "the fourth size must swap the table");
      assert.equal(sandbox.__harbor.stats.builds, 32, "the cache cap must not defer the build");
    }],
    // back to C: retained (B, C, D in cache) — a hit, no new geometry
    [114, ({ sandbox }) => {
      assert.equal(sandbox.__harbor.stats.resizes, 5, "a cache hit must still swap the table");
      assert.equal(sandbox.__harbor.stats.builds, 32, "a retained size must come from the cache");
    }],
    // back to A: evicted at D's insert — a miss, fresh geometry
    [144, ({ sandbox }) => {
      assert.equal(sandbox.__harbor.stats.resizes, 6);
      assert.equal(sandbox.__harbor.stats.builds, 40, "an evicted size must rebuild with fresh geometry");
    }],
    // back to C again: C survived (recency refreshed at frame 101's hit)
    [174, ({ sandbox }) => {
      assert.equal(sandbox.__harbor.stats.resizes, 7);
      assert.equal(sandbox.__harbor.stats.builds, 40, "a retained size must still hit after an eviction");
    }],
    // back to B: evicted when A was re-inserted — a miss again
    [204, ({ sandbox }) => {
      assert.equal(sandbox.__harbor.stats.resizes, 8);
      assert.equal(sandbox.__harbor.stats.builds, 48, "the second eviction must rebuild too");
    }],
  ]);
  const evOpts = { frames: 240, seed: 909090, record: true, script: EV_SCRIPT, checks: EV_CHECKS };
  const e1 = runPass("?t=60", "scene-cache-eviction", evOpts);
  const e2 = runPass("?t=60", "scene-cache-eviction-replay", evOpts);
  assert.equal(e1.opHash, e2.opHash,
    "the cache churn (misses, evictions, rebuilds) must replay byte-identically — " +
    "a rebuilt scene must draw exactly what a fresh build drew");
  assert.ok(e1.opHash !== 0x811c9dc5, "the eviction pass recorded an empty op stream");
  total += e1.drawCalls + e2.drawCalls;
}

// ?t= edge cases (the other deferred blind spot from PROJECT_NOTES §3):
// app.js parses with clamp(parseFloat(params.get("t")) || 0, 0, 1e7). This
// is NOT a pure-parsing concern — T0 offsets the render clock, so the parsed
// value is observable end-to-end in the op stream. Negatives, NaN text, and
// an empty value all clamp to 0 (midnight); a huge value and Infinity clamp
// to 1e7. Each edge is recorded and compared against its canonical
// equivalent; the cross inequalities keep the comparisons from passing
// vacuously. The day-clock WRAP is tested at the unit level below instead:
// end-to-end wrap equality is not testable, because the storm (160s), train (90s),
// and fog (200s) clocks have periods that don't divide DAY_LEN (240s), and at
// t ≈ 1500 float rounding breaks byte-equality even at their 1440s common
// multiple (verified: 58 of 60 frames mismatch at the ulp level).
{
  const opts = { frames: 60, seed: 31337, record: true };
  const base0 = runPass("?t=0", "t-edge-base0", opts);
  const neg = runPass("?t=-30", "t-edge-neg", opts);
  const nan = runPass("?t=abc", "t-edge-nan", opts);
  const empty = runPass("?t=", "t-edge-empty", opts);
  const huge = runPass("?t=1e9", "t-edge-huge", opts);
  const cap = runPass("?t=1e7", "t-edge-cap", opts);
  const inf = runPass("?t=Infinity", "t-edge-inf", opts);
  const sun = runPass("?t=60", "t-edge-sun", opts);
  total += base0.drawCalls + neg.drawCalls + nan.drawCalls + empty.drawCalls +
    huge.drawCalls + cap.drawCalls + inf.drawCalls + sun.drawCalls;

  // below zero and unparseable all land on 0 — midnight, byte for byte
  assert.equal(neg.opHash, base0.opHash, "?t=-30 must clamp to 0 (midnight)");
  assert.equal(nan.opHash, base0.opHash, "?t=abc must fall back to 0 (midnight)");
  assert.equal(empty.opHash, base0.opHash, "?t= (empty) must fall back to 0 (midnight)");
  // huge values and Infinity land on the 1e7 cap — byte for byte
  assert.equal(cap.opHash, huge.opHash, "?t=1e7 must equal the clamped ?t=1e9");
  assert.equal(inf.opHash, huge.opHash, "?t=Infinity must clamp to the 1e7 cap");
  // non-vacuity: the canonical times must actually differ, or the equalities
  // above would prove nothing
  assert.notEqual(base0.opHash, huge.opHash, "t=0 and the 1e7 cap must render differently — the edge comparisons are vacuous otherwise");
  assert.notEqual(base0.opHash, sun.opHash, "midnight and sunrise must render differently");
  assert.notEqual(huge.opHash, sun.opHash, "the 1e7 cap and sunrise must render differently");

  // The day-clock wrap, at the level where the arithmetic is exact: the day
  // cycle is mod DAY_LEN, so t = 240 and t = 480 land on midnight exactly
  // (240/240 and 480/240 are exact in binary floating point). This is the
  // observable half of "huge t wraps through the cycle"; the end-to-end
  // equivalence is out of reach for the float reasons named above.
  const H = lastSandbox.__harbor;
  const s = H.buildScene(0, 1280, 800);
  const p0 = H.cyclePos(s, 0);
  assert.deepStrictEqual(H.cyclePos(s, 240), p0, "the day clock must wrap at DAY_LEN");
  assert.deepStrictEqual(H.cyclePos(s, 480), p0, "the day clock must wrap at 2·DAY_LEN");
  assert.notDeepStrictEqual(H.cyclePos(s, 120), p0, "noon must differ from midnight — the wrap check is vacuous otherwise");
}

// Unit checks on the mechanics, through the test hook app.js exports.
// The sandbox from the last pass still holds __harbor.
{
  const H = lastSandbox.__harbor;
  assert.ok(H, "the engine did not export the __harbor test hook");

  // The export surface is locked: the tests below consume exactly these
  // keys, so the module split must carry them all across with identical
  // names (REFACTORING_MULTIFILE_PLAN §7.5). A dropped or renamed export
  // fails here; an added one fails until it is added to this list
  // deliberately (computeEnv landed with Step 4a).
  assert.deepStrictEqual(
    Object.keys(H).sort(),
    ["DAY_LEN", "FOG_LEN", "HEAT_LEN", "PALETTES", "SNOW_LEN", "STORM_LEN", "TRAIN_ACTIVE", "TRAIN_LEN", "bezier3",
     "bridgeCableY", "buildScene", "computeEnv", "cyclePos", "deckLightDim",
     "ferryAt", "fogAt", "heatAt", "lightningAt", "litAmount", "mod1", "skyAt", "sleepAt", "snowAt",
     "stats", "stormAt", "stormSeed", "thunderDelay", "trainAt", "trainCenterFrac", "voiceAt"],
    "__harbor export surface changed — the split must preserve identical keys");

  // sleep curve: dark at midnight and noon, full at 3am, gone before sunrise
  assert.equal(H.sleepAt(0), 0);
  assert.equal(H.sleepAt(0.125), 1);
  assert.equal(H.sleepAt(0.25), 0);
  assert.equal(H.sleepAt(0.5), 0);
  assert.ok(H.sleepAt(0.1) > 0 && H.sleepAt(0.1) < 1, "sleep should ramp gradually");

  // the light-cache key must be injective over its reachable domain: two
  // distinct (sun-bucket, altitude-bucket) pairs may never share a key, or
  // two lighting states would share one cached facade. The formula lives
  // inline in drawScene; this locks its arithmetic (bucket span 49 < 64).
  {
    const seen = new Set();
    for (let s = 0; s <= 200; s++) {
      for (let a = -24; a <= 24; a++) {
        const k = s * 64 + a;
        assert.ok(!seen.has(k), `lightKey collision at sunBucket=${s}, altBucket=${a}`);
        seen.add(k);
      }
    }
  }

  // every scene fields ferries on the water, with finite bezier positions
  for (let i = 0; i < H.PALETTES.length; i++) {
    const s = H.buildScene(i, 1280, 800);
    assert.ok(s.ferries.length >= 5, `scene ${i}: expected ferries`);
    for (const f of s.ferries) {
      for (const t of [0, 17.3, 1234.5, 99999]) {
        const pos = H.ferryAt(f, t);
        assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.y), `scene ${i}: ferry NaN at t=${t}`);
        assert.ok(pos.u >= 0 && pos.u < 1, `scene ${i}: ferry u out of range`);
      }
    }
  }

  // litAmount: kindles by darkness, sleeps unless night-owl, never negative
  const win = { th: 0.2, flick: false, nightOwl: false, sleepTh: 0.5, sp: 1, ph: 0 };
  const awake = H.litAmount(win, 1, 0, 0);
  assert.ok(awake > 0.7, `expected a fully kindled window, got ${awake}`);
  assert.equal(H.litAmount(win, 1, 1, 0), 0, "a sleeper should be fully out at sleep=1");
  const owl = { ...win, nightOwl: true };
  assert.equal(H.litAmount(owl, 1, 1, 0), awake, "night-owls never sleep");
  assert.equal(H.litAmount(win, 0, 0, 0), 0, "no darkness, no light");
  for (const sleep of [0, 0.3, 0.5, 0.7, 1]) {
    for (const darkness of [0, 0.5, 1]) {
      const a = H.litAmount(win, darkness, sleep, 12.3);
      assert.ok(a >= 0 && a <= 1, `litAmount out of range: ${a}`);
    }
  }

  // the small hours must actually darken the city: count lit windows at
  // midnight vs 3am with identical darkness
  const s0 = H.buildScene(0, 1280, 800);
  const ws = s0.layers.flatMap((L) => L.windows);
  const darkness = 1;
  let litMid = 0, litSmall = 0;
  for (const wd of ws) {
    if (H.litAmount(wd, darkness, 0, 0) > 0.03) litMid++;
    if (H.litAmount(wd, darkness, 1, 0) > 0.03) litSmall++;
  }
  const frac = litSmall / litMid;
  assert.ok(frac > 0.05 && frac < 0.35,
    `small hours should leave ~12% of windows lit, got ${(frac * 100).toFixed(1)}%`);

  // the storm: every scene carries rain data, the cell sweeps on its rails,
  // intensity stays bounded and actually peaks, and lightning is rare but real
  for (let i = 0; i < H.PALETTES.length; i++) {
    const s = H.buildScene(i, 1280, 800);
    assert.ok(s.drops.length >= 200, `scene ${i}: expected rain drops`);
    assert.ok(s.rainGlints.length >= 50, `scene ${i}: expected rain glints`);
    let maxI = 0, strikes = 0;
    for (let t = 0; t < 400; t += 0.25) {
      const st = H.stormAt(t, s.stormOffset);
      assert.ok(st.rainI >= 0 && st.rainI <= 1, `scene ${i}: rainI out of range`);
      assert.ok(st.cx >= -0.25 && st.cx <= 1.25, `scene ${i}: cell drifted off the rails`);
      maxI = Math.max(maxI, st.rainI);
      const fl = H.lightningAt(t, st.rainI, s.stormOffset * 997);
      assert.ok(fl >= 0 && fl <= 1, `scene ${i}: flash out of range`);
      if (fl > 0.01) strikes++;
    }
    assert.ok(maxI > 0.95, `scene ${i}: the storm never fully arrived`);
    assert.ok(strikes > 0, `scene ${i}: no lightning ever struck`);
    assert.ok(strikes < 100, `scene ${i}: lightning schedule too busy (${strikes} slots)`);
  }

  // determinism: same t, same storm, same strike — twice
  {
    const a = H.stormAt(123.456, 0.5), b = H.stormAt(123.456, 0.5);
    assert.equal(a.rainI, b.rainI);
    assert.equal(H.lightningAt(64.02, 1, 3.7), H.lightningAt(64.02, 1, 3.7));
  }

  // the fog: every scene carries a river on its own seed stream; the clock is
  // pure, bounded, actually arrives, and wraps with the cycle
  for (let i = 0; i < H.PALETTES.length; i++) {
    const s = H.buildScene(i, 1280, 800);
    const fb = s.fogBank;
    assert.ok(fb, `scene ${i}: no fog bank`);
    assert.ok(fb.offset >= 0 && fb.offset < 1, `scene ${i}: fog offset out of range`);
    assert.equal(fb.bands.length, 3, `scene ${i}: the bank must carry three bands`);
    for (const b of fb.bands) {
      assert.ok(b.y >= 0 && b.y < 1 && b.h > 0 && b.y + b.h <= 1.05,
        `scene ${i}: fog band escaped the frame`);
    }
    let maxI = 0;
    for (let t = 0; t < 400; t += 0.25) {
      const f = H.fogAt(t, fb.offset);
      assert.ok(f.fogI >= 0 && f.fogI <= 1, `scene ${i}: fogI out of range`);
      assert.ok(f.ph >= 0 && f.ph < 1, `scene ${i}: fog phase out of range`);
      maxI = Math.max(maxI, f.fogI);
    }
    assert.ok(maxI > 0.95, `scene ${i}: the river never fully arrived`);
    // the plateau: the river holds full strength through the middle of its
    // cycle — the margin a witness time is cut from
    const mid = H.fogAt(0.5 * H.FOG_LEN, 0); // offset 0: phase exactly 0.5
    assert.ok(mid.fogI > 0.8, `the plateau must hold dense fog, got ${mid.fogI}`);
    const edge = H.fogAt(0, 0); // offset 0: phase exactly 0 — the far edge
    assert.ok(edge.fogI < 0.02, `the cycle edges must clear, got ${edge.fogI}`);
  }

  // the fog is pure and it wraps: same (t, offset), same river, twice; and a
  // full cycle later the phase comes back around EXACTLY — the envelope, the
  // thing the plateau promises, is pure in the phase. (The swell deliberately
  // does not wrap: it is a breath, not a beat, and a river should not tick.)
  {
    const a = H.fogAt(123.456, 0.42), b = H.fogAt(123.456, 0.42);
    assert.deepEqual(a, b, "the fog clock must be pure");
    const r1 = H.fogAt(10, 0.3), r2 = H.fogAt(10 + H.FOG_LEN, 0.3);
    assert.equal(r1.ph, r2.ph, "the fog phase must wrap at FOG_LEN exactly");
  }

  // the bridge: every scene carries one, built on its own seed stream; the
  // cable is a catenary that stays inside its band, hits the tower tops at
  // the ends and its low point at midspan, and never rises above them
  for (let i = 0; i < H.PALETTES.length; i++) {
    const s = H.buildScene(i, 1280, 800);
    const b = s.bridge;
    assert.ok(b, `scene ${i}: no bridge`);
    assert.ok(b.deckY > s.horizon && b.deckY < s.H, `scene ${i}: deck outside the water`);
    assert.ok(b.topA > 0 && b.topB > 0 && b.topA < b.deckY && b.topB < b.deckY,
      `scene ${i}: tower caps must sit above the deck`);
    assert.ok(b.cableMid > Math.max(b.topA, b.topB) && b.cableMid < b.deckY,
      `scene ${i}: the cable's low point must sag between the caps and the deck`);
    // the parabola through two unequal caps can dip a touch past cableMid at
    // its vertex — by at most half the cap-height difference — so the band's
    // upper bound accounts for exactly that
    const lo = Math.min(b.topA, b.topB);
    const hi = b.cableMid + Math.abs(b.topB - b.topA) / 2 + 1e-9;
    for (const u of [0, 0.13, 0.25, 0.5, 0.75, 0.87, 1]) {
      const y = H.bridgeCableY(b, u);
      assert.ok(Number.isFinite(y), `scene ${i}: cable NaN at u=${u}`);
      assert.ok(y >= lo - 1e-9 && y <= hi,
        `scene ${i}: cable escaped its band at u=${u}`);
    }
    assert.equal(H.bridgeCableY(b, 0), b.topA, "cable must meet the left cap");
    assert.equal(H.bridgeCableY(b, 1), b.topB, "cable must meet the right cap");
    assert.ok(Math.abs(H.bridgeCableY(b, 0.5) - b.cableMid) < 1e-9,
      "cable's low point must be at midspan");
    // the ferries still cross the water the bridge stands in
    assert.ok(s.ferries.length >= 5, `scene ${i}: the bridge ate the ferries`);
  }

  // the bridge scales: same fractions of W and H at two resolutions — the
  // deck sits at the same depth in the water, the caps at the same height
  {
    const s1 = H.buildScene(3, 1280, 800);
    const s2 = H.buildScene(3, 1600, 900);
    const d1 = (s1.bridge.deckY - s1.horizon) / (s1.H - s1.horizon);
    const d2 = (s2.bridge.deckY - s2.horizon) / (s2.H - s2.horizon);
    assert.ok(Math.abs(d1 - d2) < 1e-9, "deck depth must scale with the water");
    const c1 = s1.bridge.topA / s1.horizon;
    const c2 = s2.bridge.topA / s2.horizon;
    assert.ok(Math.abs(c1 - c2) < 1e-9, "tower caps must scale with the horizon");
  }

  // the train: every scene carries a timetable on its own seed stream; the
  // schedule is pure, bounded, alternating, and the span does breathe
  for (let i = 0; i < H.PALETTES.length; i++) {
    const s = H.buildScene(i, 1280, 800);
    const tr0 = s.train;
    assert.ok(tr0, `scene ${i}: no train`);
    assert.ok(tr0.offset >= 0 && tr0.offset < 1, `scene ${i}: train offset out of range`);
    assert.ok(tr0.lenFrac >= 0.14 && tr0.lenFrac <= 0.20, `scene ${i}: train length out of range`);
    assert.ok(tr0.bodyFrac >= 0.016 && tr0.bodyFrac <= 0.020, `scene ${i}: train body out of range`);

    let activeCount = 0, samples = 0, lastDir = 0, dirFlips = 0;
    for (let t = 0; t < 900; t += 0.1) {
      const tr = H.trainAt(t, tr0.offset);
      samples++;
      if (tr.active) {
        activeCount++;
        assert.ok(tr.p >= 0 && tr.p < 1, `scene ${i}: train p out of range`);
        const cx = H.trainCenterFrac(tr, tr0.lenFrac);
        assert.ok(Number.isFinite(cx), `scene ${i}: train center NaN at t=${t}`);
        assert.ok(cx > -tr0.lenFrac - 0.06 && cx < 1 + tr0.lenFrac + 0.06,
          `scene ${i}: train ran off its margins`);
      } else {
        assert.equal(tr.p, -1, `scene ${i}: an idle train must report p = -1`);
      }
      if (lastDir !== 0 && tr.dir !== lastDir) dirFlips++;
      lastDir = tr.dir;
    }
    const frac = activeCount / samples;
    assert.ok(Math.abs(frac - H.TRAIN_ACTIVE) < 0.02,
      `scene ${i}: train on the span ${(frac * 100).toFixed(1)}% of the time, expected ~${H.TRAIN_ACTIVE * 100}%`);
    assert.ok(dirFlips > 5, `scene ${i}: the train never changed direction`);
  }

  // the timetable is deterministic and alternating: same t, same train —
  // twice; and consecutive cycles always run opposite ways
  {
    const a = H.trainAt(321.654, 0.37), b = H.trainAt(321.654, 0.37);
    assert.deepEqual(a, b, "the timetable must be pure");
    for (let n = 0; n < 6; n++) {
      const t1 = (n + 0.1) * H.TRAIN_LEN; // offset 0: mid-cycle of cycle n
      const t2 = (n + 1.1) * H.TRAIN_LEN;
      assert.notEqual(H.trainAt(t1, 0).dir, H.trainAt(t2, 0).dir,
        "consecutive cycles must alternate direction");
    }
  }

  // the deck lights make way: full brightness with no train, dimmed under
  // one, untouched far away, and never negative
  {
    assert.equal(H.deckLightDim(640, null, 100), 1);
    assert.ok(H.deckLightDim(640, 640, 100) < 0.4, "the light under the train must dim");
    assert.equal(H.deckLightDim(640, 2000, 100), 1, "a distant train must not touch the deck");
    for (const x of [0, 137, 640, 1279]) {
      for (const cx of [null, 0, 640, 1280]) {
        const d = H.deckLightDim(x, cx, 110);
        assert.ok(d >= 0.3 && d <= 1, `deckLightDim out of range: ${d}`);
      }
    }
  }

  // the train scales: same fractions at two resolutions — the same offset,
  // the same length fraction, the same body fraction; the bridge's lesson
  // applied to a timetable
  {
    const s1 = H.buildScene(5, 1280, 800);
    const s2 = H.buildScene(5, 1600, 900);
    assert.equal(s1.train.offset, s2.train.offset, "the timetable must not depend on the window");
    assert.equal(s1.train.lenFrac, s2.train.lenFrac, "train length must be a pure fraction");
    assert.equal(s1.train.bodyFrac, s2.train.bodyFrac, "train body must be a pure fraction");
  }

  // the fog scales: same offset, same bands, at two resolutions — the train's
  // lesson applied to the weather; the same river swallows the same deck at
  // any window size
  {
    const s1 = H.buildScene(6, 1280, 800);
    const s2 = H.buildScene(6, 1600, 900);
    assert.equal(s1.fogBank.offset, s2.fogBank.offset, "the fog clock must not depend on the window");
    assert.deepStrictEqual(s1.fogBank.bands, s2.fogBank.bands, "the bands must be pure fractions");
  }

  // the hush: every scene carries a snow field on its own seed stream; the
  // clock is pure, bounded, actually arrives, the drift melts to bare roofs
  // before the wrap, and the season's promise window (deep in the plateau)
  // holds both fall and drift at full voice
  for (let i = 0; i < H.PALETTES.length; i++) {
    const s = H.buildScene(i, 1280, 800);
    const sf = s.snowField;
    assert.ok(sf, `scene ${i}: no snow field`);
    assert.ok(sf.offset >= 0 && sf.offset < 1, `scene ${i}: snow offset out of range`);
    assert.ok(sf.flakes.length >= 100, `scene ${i}: the field is too sparse (${sf.flakes.length} flakes)`);
    for (const f of sf.flakes) {
      assert.ok(f.x >= 0 && f.x < 1 && f.y >= 0 && f.y < 1, `scene ${i}: flake escaped the unit square`);
      assert.ok(f.depth >= 0.3 && f.depth <= 1, `scene ${i}: flake depth out of range`);
      assert.ok(f.sz >= 1 && f.sz <= 4.5, `scene ${i}: flake size out of range`);
      assert.ok(f.fallF >= 0.05 && f.fallF <= 0.11, `scene ${i}: flake fall rate out of range`);
      assert.ok(f.swayA >= 0.004 && f.swayA <= 0.016, `scene ${i}: flake sway out of range`);
      assert.ok(f.swayS >= 0.3 && f.swayS <= 1.2, `scene ${i}: flake sway rate out of range`);
      assert.ok(f.phase >= 0 && f.phase < Math.PI * 2, `scene ${i}: flake phase out of range`);
    }
    let maxI = 0;
    for (let t = 0; t < 2 * H.SNOW_LEN; t += 0.25) {
      const n = H.snowAt(t, sf.offset);
      assert.ok(n.snowI >= 0 && n.snowI <= 1, `scene ${i}: snowI out of range`);
      assert.ok(n.acc >= 0 && n.acc <= 1, `scene ${i}: acc out of range`);
      assert.ok(n.ph >= 0 && n.ph < 1, `scene ${i}: snow phase out of range`);
      maxI = Math.max(maxI, n.snowI);
    }
    assert.ok(maxI > 0.95, `scene ${i}: the hush never fully arrived`);
    // the promise window: deep in the plateau, the fall AND the drift both
    // hold at full voice — the window the witness scan cuts its frames from
    for (const off of [0, 0.25, 0.5, 0.75]) {
      for (let ph = 0.48; ph <= 0.58; ph += 0.02) {
        const n = H.snowAt((ph - off) * H.SNOW_LEN, off);
        assert.ok(n.snowI >= 0.89, `scene ${i}: the promise window's fall drooped (snowI=${n.snowI})`);
        assert.ok(n.acc >= 0.89, `scene ${i}: the promise window's drift drooped (acc=${n.acc})`);
      }
    }
  }

  // the hush's shape: plateau, clean edges, and a drift that melts to bare
  // roofs before the cycle ends — the season never wraps mid-blizzard
  {
    const mid = H.snowAt(0.40 * H.SNOW_LEN, 0); // offset 0: phase 0.40, plateau center
    assert.ok(mid.snowI > 0.8, `the plateau must hold dense snow, got ${mid.snowI}`);
    const edge = H.snowAt(0, 0); // offset 0: phase exactly 0 — the bare edge
    assert.ok(edge.snowI < 0.02, `the cycle edge must clear, got ${edge.snowI}`);
    assert.equal(edge.acc, 0, "the cycle edge must be bare roofs, got drift");
    const late = H.snowAt(0.99 * H.SNOW_LEN, 0);
    assert.ok(late.acc < 0.01, `the drift must melt before the wrap, got acc=${late.acc}`);
    // purity: same (t, offset), same season, twice
    const a = H.snowAt(123.456, 0.42), b = H.snowAt(123.456, 0.42);
    assert.deepEqual(a, b, "the snow clock must be pure");
    // the phase wraps exactly at SNOW_LEN; the gust deliberately doesn't —
    // it is a breath, not a beat (the fog swell's ruling, held)
    const r1 = H.snowAt(10, 0.3), r2 = H.snowAt(10 + H.SNOW_LEN, 0.3);
    assert.equal(r1.ph, r2.ph, "the snow phase must wrap at SNOW_LEN exactly");
  }

  // the hush scales: same offset, same flakes, at two resolutions — the fog's
  // lesson applied to the season; the same fall at any window size
  {
    const s1 = H.buildScene(1, 1280, 800);
    const s2 = H.buildScene(1, 1600, 900);
    assert.equal(s1.snowField.offset, s2.snowField.offset, "the snow clock must not depend on the window");
    assert.deepStrictEqual(s1.snowField.flakes, s2.snowField.flakes, "the flakes must be pure fractions");
  }

  // the quiver (shift seventeen): every scene carries a heat field on its
  // own seed stream; the clock is pure, bounded, actually arrives, and the
  // gates are kept — no shimmer under a low sun, none in rain, fog, or snow
  for (let i = 0; i < H.PALETTES.length; i++) {
    const s = H.buildScene(i, 1280, 800);
    const hf = s.heatField;
    assert.ok(hf, `scene ${i}: no heat field`);
    assert.ok(hf.offset >= 0 && hf.offset < 1, `scene ${i}: heat offset out of range`);
    assert.ok(hf.cols.length >= 24, `scene ${i}: the field is too sparse (${hf.cols.length} columns)`);
    for (const c of hf.cols) {
      assert.ok(c.x >= 0 && c.x < 1, `scene ${i}: column escaped the unit square`);
      assert.ok(c.y0 >= 0.72 && c.y0 <= 0.99, `scene ${i}: column origin out of range`);
      assert.ok(c.riseF >= 0.030 && c.riseF <= 0.060, `scene ${i}: column rise rate out of range`);
      assert.ok(c.swayA >= 1.5 && c.swayA <= 4.5, `scene ${i}: column sway out of range`);
      assert.ok(c.swayS >= 1.2 && c.swayS <= 2.8, `scene ${i}: column sway rate out of range`);
      assert.ok(c.phase >= 0 && c.phase < Math.PI * 2, `scene ${i}: column phase out of range`);
      assert.ok(c.sz >= 2 && c.sz <= 4.5, `scene ${i}: column size out of range`);
    }
    let maxI = 0;
    for (let t = 0; t < 2 * H.HEAT_LEN; t += 0.25) {
      const h = H.heatAt(t, hf.offset);
      assert.ok(h.heatI >= 0 && h.heatI <= 1, `scene ${i}: heatI out of range`);
      assert.ok(h.ph >= 0 && h.ph < 1, `scene ${i}: heat phase out of range`);
      maxI = Math.max(maxI, h.heatI);
    }
    assert.ok(maxI > 0.95, `scene ${i}: the quiver never fully arrived`);
    // the promise window: deep in the plateau the envelope holds at full, so
    // the heat is exactly its breath — [0.80, 1] — and the window the witness
    // scan cuts its frames from never droops below the breath's floor
    for (const off of [0, 0.25, 0.5, 0.75]) {
      for (let ph = 0.42; ph <= 0.58; ph += 0.02) {
        const h = H.heatAt((ph - off) * H.HEAT_LEN, off);
        assert.ok(h.heatI >= 0.79, `scene ${i}: the promise window's heat drooped (heatI=${h.heatI})`);
        assert.ok(h.heatI <= 1, `scene ${i}: the promise window's heat overflowed (heatI=${h.heatI})`);
      }
    }
  }

  // the quiver's shape: plateau, clean edges, a breath that never stills —
  // and the gates that keep the shimmer and the hush apart
  {
    const mid = H.heatAt(0.50 * H.HEAT_LEN, 0); // offset 0: phase 0.50, plateau center
    assert.ok(mid.heatI > 0.8, `the plateau must hold dense heat, got ${mid.heatI}`);
    const edge = H.heatAt(0, 0); // offset 0: phase exactly 0 — the cool edge
    assert.ok(edge.heatI < 0.02, `the cycle edge must clear, got ${edge.heatI}`);
    // purity: same (t, offset), same shimmer, twice
    const a = H.heatAt(123.456, 0.42), b = H.heatAt(123.456, 0.42);
    assert.deepEqual(a, b, "the heat clock must be pure");
    // the phase wraps exactly at HEAT_LEN; the breath deliberately doesn't —
    // it is a tremor, not a beat (the fog swell's and hush gust's ruling, held)
    const r1 = H.heatAt(10, 0.3), r2 = H.heatAt(10 + H.HEAT_LEN, 0.3);
    assert.equal(r1.ph, r2.ph, "the heat phase must wrap at HEAT_LEN exactly");
    // the gates: quiver is heat × sun × air — zero under a low sun, never
    // above the heat it gates. (Value-for-value agreement with computeEnv is
    // locked in the env-agreement block; this scans the gates' behavior.)
    const clamp01g = (x) => Math.min(1, Math.max(0, x));
    const smooth01g = (u) => { const c = clamp01g(u); return c * c * (3 - 2 * c); };
    for (let i = 0; i < H.PALETTES.length; i++) {
      const s = H.buildScene(i, 1280, 800);
      for (let t = 0; t < 310 * 40; t += 0.5) {
        const env = H.computeEnv(s, t);
        const sunGate = smooth01g((env.cp.alt - 0.30) / 0.35);
        const airGate = (1 - env.rainI) * (1 - env.fogI) * (1 - env.snowI);
        assert.equal(env.quiver, clamp01g(H.heatAt(t, s.heatField.offset).heatI * sunGate * airGate),
          `scene ${i}: env.quiver drifted at t=${t}`);
        assert.ok(env.quiver <= env.heat.heatI + 1e-12, `scene ${i}: quiver above its heat`);
        if (env.cp.alt <= 0.30) {
          assert.equal(env.quiver, 0, `scene ${i}: shimmer under a low sun at t=${t}`);
        }
      }
    }
  }

  // the quiver scales: same offset, same columns, at two resolutions — the
  // fog's and hush's lesson applied to the shimmer; the same heat at any size
  {
    const s1 = H.buildScene(3, 1280, 800);
    const s2 = H.buildScene(3, 1600, 900);
    assert.equal(s1.heatField.offset, s2.heatField.offset, "the heat clock must not depend on the window");
    assert.deepStrictEqual(s1.heatField.cols, s2.heatField.cols, "the columns must be pure fractions");
  }

  // the voice (shift sixteen): the plan must be pure in (s, t), bounded at
  // every hour, resolution-free by construction (it never looks at W or H),
  // and every voice must stay faithful to the clock that birthed it — the
  // horn never sounds over an empty span, thunder never precedes a cell
  // overhead, the ferries' blasts only at lap edges, and the muffle only
  // thickens when a weather says so.
  {
    for (let i = 0; i < H.PALETTES.length; i++) {
      const s = H.buildScene(i, 1280, 800);
      const delay = H.thunderDelay(s);
      assert.ok(delay >= 0.6 && delay <= 2.8, `scene ${i}: thunder delay out of range (${delay})`);
      let hornsHeard = 0, thundersHeard = 0, ferryBlasts = 0;
      for (let t = 0; t < 600; t += 0.05) {
        const v = H.voiceAt(s, t);
        for (const k of ["t", "phase", "alt", "night", "drone", "swell", "rain",
                         "thunder", "wind", "muffle", "trainHorn"]) {
          assert.ok(Number.isFinite(v[k]), `scene ${i}: voice.${k} not finite at t=${t}`);
        }
        // bounds: the stated ranges, re-derived here, not copied
        assert.ok(v.drone >= 0.15 && v.drone <= 0.38, `scene ${i}: drone out of range (${v.drone})`);
        assert.ok(v.swell >= 0 && v.swell <= 1, `scene ${i}: swell out of range`);
        assert.ok(v.trainHorn >= 0 && v.trainHorn <= 1, `scene ${i}: trainHorn out of range`);
        assert.ok(v.thunder >= 0 && v.thunder <= 1 && v.wind >= 0 && v.wind <= 1,
          `scene ${i}: thunder/wind out of range`);
        assert.ok(v.muffle >= 0 && v.muffle <= 0.92, `scene ${i}: muffle out of range`);
        // agreement with the clocks that feed it, value for value
        assert.equal(v.rain, H.stormAt(t, s.stormOffset).rainI,
          `scene ${i}: voice.rain drifted at t=${t}`);
        const fogI = H.fogAt(t, s.fogBank.offset).fogI;
        const snow = H.snowAt(t, s.snowField.offset);
        assert.equal(v.muffle, Math.max(0, Math.min(0.92,
            0.55 * snow.snowI * (0.5 + 0.5 * snow.acc) + 0.30 * fogI + 0.12 * v.rain)),
          `scene ${i}: voice.muffle drifted at t=${t}`);
        assert.equal(v.wind, Math.max(0, Math.min(1, 0.55 * snow.snowI + 0.35 * v.rain)),
          `scene ${i}: voice.wind drifted at t=${t}`);
        // the horn: only over an occupied span, inside the blast windows
        if (v.trainHorn > 0) {
          const tr = H.trainAt(t, s.train.offset);
          assert.ok(tr.active && tr.p >= 0.835,
            `scene ${i}: the horn sounded over an empty or mid-span bridge (p=${tr.p})`);
          hornsHeard++;
        }
        // the thunder: only after a cell was overhead within the delay window
        if (v.thunder > 0.001) {
          let cell = false;
          for (let dt = 0; dt <= delay + 0.05; dt += 0.05) {
            if (H.stormAt(t - dt, s.stormOffset).rainI >= 0.45) { cell = true; break; }
          }
          assert.ok(cell, `scene ${i}: thunder without a cell at t=${t}`);
          thundersHeard++;
        }
        // the ferries: one envelope per ferry, blasts only at the lap edge
        assert.equal(v.ferryHorns.length, s.ferries.length,
          `scene ${i}: a ferry lost or gained its voice`);
        for (let fi = 0; fi < v.ferryHorns.length; fi++) {
          const h = v.ferryHorns[fi];
          assert.ok(h >= 0 && h <= 1, `scene ${i}: ferry horn out of range`);
          if (h > 0) {
            const f = s.ferries[fi];
            const u = ((t / f.period + f.offset) % 1 + 1) % 1;
            assert.ok(u < 0.018, `scene ${i}: ferry ${fi} blasted mid-lap (u=${u})`);
            ferryBlasts++;
          }
        }
      }
      // non-vacuity: over 600 seconds the suite must actually HEAR something,
      // or the faithfulness checks above would prove nothing
      assert.ok(hornsHeard > 0, `scene ${i}: the train never horned in 600 s`);
      assert.ok(thundersHeard > 0, `scene ${i}: the storm never thundered in 600 s`);
      assert.ok(ferryBlasts > 0, `scene ${i}: no ferry ever sounded up in 600 s`);
      // purity: same (s, t), same voice, twice
      const v1 = H.voiceAt(s, 321.654);
      const v2 = H.voiceAt(s, 321.654);
      assert.deepEqual(v1, v2, "the voice must be pure: same (s, t), same mix");
    }
    // resolution freedom — with the ferries' one legacy exception. The voice
    // never looks at W or H, so every scalar is identical at 1280×800 and
    // 1600×900. The ferries' VOICES are the exception the engine carried long
    // before the voice existed: their count and lap parameters come from the
    // geometry RNG tail (city-build.js), which is consumed differently at
    // different window sizes, so one window may keep eight boats and another
    // six. Rebuilding them on their own seed stream would move the op stream —
    // and this edition's whole promise is that it adds no pixels. What holds
    // at every resolution is the invariant: blasts only at lap edges, one
    // envelope per boat the window actually keeps.
    {
      const s1 = H.buildScene(3, 1280, 800);
      const s2 = H.buildScene(3, 1600, 900);
      const scalars = ["t", "phase", "alt", "night", "drone", "swell", "rain",
        "thunder", "wind", "muffle", "trainHorn", "hornDir", "hornOct"];
      for (const t of [0, 17.3, 1234.5, 99999]) {
        const v1 = H.voiceAt(s1, t);
        const v2 = H.voiceAt(s2, t);
        for (const k of scalars) {
          assert.equal(v1[k], v2[k], `the voice must not depend on the window size: voice.${k} moved at t=${t}`);
        }
        assert.equal(v2.ferryHorns.length, s2.ferries.length,
          "each window keeps its own fleet, and each fleet keeps its own voice");
        for (let fi = 0; fi < v2.ferryHorns.length; fi++) {
          if (v2.ferryHorns[fi] > 0) {
            const f = s2.ferries[fi];
            const u = ((t / f.period + f.offset) % 1 + 1) % 1;
            assert.ok(u < 0.018, "the lap-edge invariant must hold at every resolution");
          }
        }
      }
    }
  }

  // computeEnv (Step 4a): the flat per-frame env must be finite everywhere,
  // agree with the direct clock calls value for value (the unit-level net for
  // the F1-class value bugs the inline lightKey test above cannot catch), and
  // be pure — same (s, t), same env, and the scene untouched.
  {
    const clamp01 = (x) => Math.min(1, Math.max(0, x));
    const smooth01 = (u) => { const c = clamp01(u); return c * c * (3 - 2 * c); };
    for (let i = 0; i < H.PALETTES.length; i++) {
      const s = H.buildScene(i, 1280, 800);
      // fixed samples plus one at the storm's peak, one at the fog's peak,
      // one at the hush's peak (phase 0.5, deep in the plateau), one at the
      // quiver's peak (phase 0.5, deep in the plateau), and the heat-peak
      // pass's own hour — the selector's argmax — so the storm-mixed sky path
      // (rainI = 1), the fog-tinted path (fogI near 1), the snow-tinted path
      // (snowI near 1), the heat-tinted path (quiver near 1), and the pass's
      // witness hour are all exercised in every scene
      const tSamples = [0, 17.3, 1234.5, 99999, ((0.5 - s.stormOffset) % 1 + 1) % 1 * H.STORM_LEN,
        ((0.5 - s.fogBank.offset) % 1 + 1) % 1 * H.FOG_LEN,
        ((0.5 - s.snowField.offset) % 1 + 1) % 1 * H.SNOW_LEN,
        ((0.5 - s.heatField.offset) % 1 + 1) % 1 * H.HEAT_LEN,
        bestQuiverT];
      for (const t of tSamples) {
        const env = H.computeEnv(s, t);

        // finitude: every numeric field finite, at every sample
        for (const k of ["t", "alt", "dayI", "warm", "night", "rainI", "flash",
                         "darkness", "sleep", "starA", "sunX", "vis", "lightKey", "fogI",
                         "snowI", "acc", "quiver"]) {
          assert.ok(Number.isFinite(env[k]), `scene ${i}: env.${k} not finite at t=${t}`);
        }
        assert.ok(Number.isFinite(env.fog.ph) && Number.isFinite(env.fog.fogI),
          `scene ${i}: env.fog not finite at t=${t}`);
        assert.ok(Number.isFinite(env.snow.ph) && Number.isFinite(env.snow.snowI) &&
          Number.isFinite(env.snow.acc), `scene ${i}: env.snow not finite at t=${t}`);
        assert.ok(Number.isFinite(env.heat.ph) && Number.isFinite(env.heat.heatI),
          `scene ${i}: env.heat not finite at t=${t}`);
        for (const v of env.fogCol) {
          assert.ok(Number.isFinite(v), `scene ${i}: env.fogCol not finite at t=${t}`);
        }
        for (const v of env.heatCol) {
          assert.ok(Number.isFinite(v), `scene ${i}: env.heatCol not finite at t=${t}`);
        }
        assert.ok(Number.isFinite(env.cp.alt) && Number.isFinite(env.cp.phase),
          `scene ${i}: env.cp not finite at t=${t}`);
        assert.ok(Number.isFinite(env.tr.p), `scene ${i}: env.tr.p not finite at t=${t}`);
        if (env.trCx !== null) {
          assert.ok(Number.isFinite(env.trCx), `scene ${i}: env.trCx not finite at t=${t}`);
        }

        // agreement: env must equal the direct calls, value for value
        assert.equal(env.rainI, H.stormAt(t, s.stormOffset).rainI,
          `scene ${i}: env.rainI drifted at t=${t}`);
        assert.equal(env.flash, H.lightningAt(t, env.rainI, H.stormSeed(s)),
          `scene ${i}: env.flash drifted at t=${t}`);
        assert.deepEqual(env.tr, H.trainAt(t, s.train.offset),
          `scene ${i}: env.tr drifted at t=${t}`);
        assert.deepEqual(env.fog, H.fogAt(t, s.fogBank.offset),
          `scene ${i}: env.fog drifted at t=${t}`);
        assert.deepEqual(env.snow, H.snowAt(t, s.snowField.offset),
          `scene ${i}: env.snow drifted at t=${t}`);
        assert.deepEqual(env.heat, H.heatAt(t, s.heatField.offset),
          `scene ${i}: env.heat drifted at t=${t}`);
        assert.equal(env.trCx, env.tr.active ? H.trainCenterFrac(env.tr, s.train.lenFrac) * s.W : null,
          `scene ${i}: env.trCx drifted at t=${t}`);
        // the legacy lightKey formula, evaluated on env's own sunX/alt
        assert.equal(env.lightKey, Math.round(env.sunX / 10) * 64 + Math.round(env.alt * 24),
          `scene ${i}: env.lightKey drifted at t=${t}`);
        assert.equal(env.darkness, clamp01((0.10 - env.cp.alt) * 2.8 + 0.30 * env.rainI + 0.10 * env.fogI + 0.14 * env.snowI),
          `scene ${i}: env.darkness drifted at t=${t}`);
        assert.equal(env.sleep, H.sleepAt(env.cp.phase),
          `scene ${i}: env.sleep drifted at t=${t}`);
        assert.equal(env.starA, clamp01((0.02 - env.cp.alt) * 3) * (1 - 0.92 * env.rainI) * (1 - 0.80 * env.fogI) * (1 - 0.88 * env.snowI),
          `scene ${i}: env.starA drifted at t=${t}`);
        // the quiver, re-derived from env's own heat and weather — the gates
        // in the engine's own order: (heatI · sunGate) · airGate
        const sgQ = smooth01((env.cp.alt - 0.30) / 0.35);
        const agQ = (1 - env.rainI) * (1 - env.fogI) * (1 - env.snowI);
        assert.equal(env.quiver, clamp01(env.heat.heatI * sgQ * agQ),
          `scene ${i}: env.quiver drifted at t=${t}`);
        if (i === 0 && t === bestQuiverT) {
          assert.ok(env.quiver >= 0.7,
            `scene 0: the heat-peak hour is not a quiver hour (quiver=${env.quiver.toFixed(3)}) — the selector drifted from the engine`);
        }
      }
    }

    // purity: same (s, t) → deep-equal env; and the scene is untouched —
    // no JSON snapshot (the scene holds canvases/ctx), spot-check the fields
    // instead, including the caches the renderers own
    {
      const s = H.buildScene(2, 1280, 800);
      const before = {
        W: s.W, H: s.H, horizon: s.horizon,
        stormOffset: s.stormOffset,
        fogOffset: s.fogBank.offset,
        snowOffset: s.snowField.offset,
        heatOffset: s.heatField.offset,
        trainOffset: s.train.offset, lenFrac: s.train.lenFrac,
        lightKeys: s.layers.map((L) => L.lightKey),
        buckets: s.rainBuckets ?? null,
        snowBuckets: s.snowBuckets ?? null,
      };
      const e1 = H.computeEnv(s, 321.654);
      const e2 = H.computeEnv(s, 321.654);
      assert.deepEqual(e1, e2, "computeEnv must be pure: same (s, t), same env");
      assert.equal(s.W, before.W);
      assert.equal(s.H, before.H);
      assert.equal(s.horizon, before.horizon);
      assert.equal(s.stormOffset, before.stormOffset);
      assert.equal(s.fogBank.offset, before.fogOffset);
      assert.equal(s.snowField.offset, before.snowOffset);
      assert.equal(s.heatField.offset, before.heatOffset);
      assert.equal(s.train.offset, before.trainOffset);
      assert.equal(s.train.lenFrac, before.lenFrac);
      assert.deepEqual(s.layers.map((L) => L.lightKey), before.lightKeys,
        "computeEnv must not touch the layer lightKey cache");
      assert.equal(s.rainBuckets ?? null, before.buckets,
        "computeEnv must not create rain buckets");
      assert.equal(s.snowBuckets ?? null, before.snowBuckets,
        "computeEnv must not create snow buckets");
    }
  }
}

if (GOLDEN) {
  writeFileSync(goldenPath, JSON.stringify(goldenHashes, null, 2) + "\n");
  console.log(`golden.json written — ${Object.keys(goldenHashes).length} pass hashes recorded`);
}

for (const line of passLog) console.log(`  ${line}`);
console.log(`OK — 25 passes, ${total.toLocaleString()} draw calls (all within budget), no NaN in coordinates or style strings, handlers survived (incl. resize-during-fade, resize debounce + scene cache, named hash, keys 1–8, debug HUD); seeded op-stream snapshots match; scene-cache eviction + ?t= edge cases hold; the fog river is pure, bounded, plateaued, and resolution-free; the hush is pure, bounded, plateaued, drifts and melts clean, and resolution-free; the quiver is pure, bounded, gated by sun and air, and resolution-free${goldenData ? `; golden op hashes match (${Object.keys(goldenData).length} passes)` : ""}; all unit checks passed.`);