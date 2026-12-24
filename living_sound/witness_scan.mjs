/*
 * witness_scan.mjs — the hush's witness table, regenerable (the fourteenth
 * shift's lesson made executable). Boots the real engine in a vm with the
 * same fake-DOM model test.mjs uses, then scans the calendar for each of the
 * eight cities and reports the frame that witnesses the edition's promise:
 *
 *   · the snow at full voice — snowI ≥ 0.90 at t and t + 0.40 (the
 *     capture-delay window survives the plateau with room to spare)
 *   · the drift deep in — acc ≥ 0.85 at both (roofs, railings, and lamp
 *     frost all wearing their full share)
 *   · the crossing mid-span — the train active with p ∈ [0.45, 0.55] at
 *     both (the head-bloom-through-the-hush has an audience)
 *   · deep night — alt ≤ −0.25 (the hush is a nocturne)
 *   · clean of the other weathers — rainI < 0.10, fogI < 0.10 (the hush
 *     sings alone)
 *
 * Run: node witness_scan.mjs   — prints one row per city, then the capture
 * URLs. Every number it prints is a condition on pure engine functions, so
 * the README's witness table can be re-scanned, not trusted.
 */
import { readFileSync } from "node:fs";
import vm from "node:vm";

// The manifest, in order — same source of truth as test.mjs (index.html's
// script tags).
const MANIFEST = ["math.js", "style.js", "palettes.js", "time.js", "weather.js",
  "fog.js", "snow.js", "city-build.js", "sound.js", "render/city.js", "render/bridge.js",
  "render/sky.js", "render/water.js", "render/weather-fx.js", "render/fog.js",
  "render/snow.js", "render/scene.js", "audio.js", "app.js"];

// The fake DOM: minimal canvas and element stand-ins, nothing drawn.
function makeCtx() {
  const noop = () => {};
  return new Proxy({
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createPattern: () => ({}),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
  }, {
    get(t, k) { return k in t ? t[k] : noop; },
    set() { return true; },
  });
}
function makeCanvas() {
  return { width: 0, height: 0, _ctx: null,
    getContext() { return (this._ctx ??= makeCtx()); },
    addEventListener() {} };
}
const elements = {
  city: makeCanvas(),
  "scene-name": { textContent: "" },
  "scene-count": { textContent: "" },
  hint: { classList: { add() {} } },
};
const sandbox = {
  console, Math, Float64Array, Uint8ClampedArray, URLSearchParams,
  document: { getElementById: (id) => elements[id], createElement: () => makeCanvas() },
  window: { innerWidth: 1280, innerHeight: 800, addEventListener() {} },
  location: { search: "", hash: "" },
  performance: { now: () => 0 },
  requestAnimationFrame: () => {}, // no frames: the scan drives the clocks directly
  setTimeout: () => 0, clearTimeout: () => {},
};
sandbox.globalThis = sandbox;
for (const name of MANIFEST) {
  vm.runInNewContext(readFileSync(new URL(`./${name}`, import.meta.url), "utf8"), sandbox, { filename: name });
}
const H = sandbox.__harbor;

// The promise, as conditions on the pure functions — the same expressions
// the README's table promises.
function witnesses(scene, t) {
  for (const tt of [t, t + 0.40]) {
    const env = H.computeEnv(scene, tt);
    if (env.snowI < 0.90) return false;
    if (env.acc < 0.85) return false;
    if (!env.tr.active || env.tr.p < 0.45 || env.tr.p > 0.55) return false;
    if (env.alt > -0.25) return false;
    if (env.rainI >= 0.10 || env.fogI >= 0.10) return false;
  }
  return true;
}

const STEP = 0.05;
const LIMIT = 120_000;
console.log("scene           t (s)    hour   dir  trainP  snowI(min)  acc(min)   capture");
for (let i = 0; i < H.PALETTES.length; i++) {
  const s = H.buildScene(i, 1280, 800);
  let best = null;
  let count = 0;
  for (let t = 0; t < LIMIT; t += STEP) {
    if (!witnesses(s, t)) continue;
    count++;
    // keep the frame with the deepest calm: highest minimum acc, then the
    // train closest to midspan
    const env = H.computeEnv(s, t);
    if (!best || env.acc > best.acc || (env.acc === best.acc && Math.abs(env.tr.p - 0.5) < Math.abs(best.p - 0.5))) {
      best = { t, acc: env.acc, p: env.tr.p, dir: env.tr.dir, snowI: env.snowI };
    }
  }
  const name = H.PALETTES[i].name.padEnd(14);
  if (!best) {
    console.log(`${name}  NO WITNESS FOUND in [0, ${LIMIT})`);
    continue;
  }
  const hour = ((best.t / 10) % 24).toFixed(2);
  console.log(
    `${name}  ${best.t.toFixed(2).padStart(8)}  ${hour.padStart(5)}  ${best.dir > 0 ? "→" : "←"}  ` +
    `${best.p.toFixed(3)}     ${best.snowI.toFixed(3)}        ${best.acc.toFixed(3)}    ` +
    `?t=${best.t.toFixed(2)}&debug=1   (${count} solutions)`);
}