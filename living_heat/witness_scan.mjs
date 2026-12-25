/*
 * witness_scan.mjs — the quiver's witness table, regenerable (the fourteenth
 * shift's lesson made executable, seventeenth shift's weather). Boots the real
 * engine in a vm with the same fake-DOM model test.mjs uses, then scans the
 * calendar for each of the eight cities and reports the frame that witnesses
 * the edition's promise:
 *
 *   · the shimmer at full voice — quiver ≥ 0.70 at t and t + 0.40 (the
 *     capture-delay window survives the plateau with room to spare)
 *   · the sun standing high — alt ≥ 0.45 at both (heat rises when the sun
 *     stands highest; the sun gate is open, not ajar)
 *   · clean of the other weathers — rainI < 0.05, fogI < 0.05, snowI < 0.05
 *     at both (the air gate stands fully open: no rain, no fog, no hush —
 *     the quiver and the snow are opposite weathers, and this is the frame
 *     where they have agreed to never share one)
 *
 * The quiver is a noonday weather, so unlike the hush's scan (a nocturne that
 * could wait out the night) this one cannot pick just any hour: the day is
 * 240 s and the shimmer 310, and the two must meet under a high sun in dry
 * air. The scan walks 120,000 seconds — some 387 shimmer cycles against 500
 * days — and keeps, per city, the moment whose [t, t + 0.40] window holds the
 * highest minimum quiver, the deepest calm the eight cities can offer.
 *
 * Run: node witness_scan.mjs   — prints one row per city, then the capture
 * URLs. Every number it prints is a condition on pure engine functions, so
 * the README's witness table can be re-scanned, not trusted.
 */
import { readFileSync } from "node:fs";
import vm from "node:vm";

// The manifest, in order — same source of truth as test.mjs (index.html's
// script tags). Shift seventeen inserts heat.js after snow.js and
// render/heat.js after render/snow.js.
const MANIFEST = ["math.js", "style.js", "palettes.js", "time.js", "weather.js",
  "fog.js", "snow.js", "heat.js", "city-build.js", "sound.js", "render/city.js", "render/bridge.js",
  "render/sky.js", "render/water.js", "render/weather-fx.js", "render/fog.js",
  "render/snow.js", "render/heat.js", "render/scene.js", "audio.js", "app.js"];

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
// the README's table promises. Both instants must hold: t is the URL's hour,
// t + 0.40 is where the capture actually lands.
function witnesses(scene, t) {
  for (const tt of [t, t + 0.40]) {
    const env = H.computeEnv(scene, tt);
    if (env.quiver < 0.70) return false;
    if (env.alt < 0.45) return false;
    if (env.rainI >= 0.05 || env.fogI >= 0.05 || env.snowI >= 0.05) return false;
  }
  return true;
}

const STEP = 0.05;
const LIMIT = 120_000;
console.log("scene           t (s)    hour   quiver(min)  alt(min)   capture");
for (let i = 0; i < H.PALETTES.length; i++) {
  const s = H.buildScene(i, 1280, 800);
  let best = null;
  let count = 0;
  for (let t = 0; t < LIMIT; t += STEP) {
    if (!witnesses(s, t)) continue;
    count++;
    // keep the frame with the deepest shimmer: highest minimum quiver across
    // [t, t + 0.40], then the highest minimum sun
    const env = H.computeEnv(s, t);
    const env2 = H.computeEnv(s, t + 0.40);
    const qMin = Math.min(env.quiver, env2.quiver);
    const aMin = Math.min(env.alt, env2.alt);
    if (!best || qMin > best.qMin || (qMin === best.qMin && aMin > best.aMin)) {
      best = { t, qMin, aMin };
    }
  }
  const name = H.PALETTES[i].name.padEnd(14);
  if (!best) {
    console.log(`${name}  NO WITNESS FOUND in [0, ${LIMIT})`);
    continue;
  }
  const hour = ((best.t / 10) % 24).toFixed(2);
  console.log(
    `${name}  ${best.t.toFixed(2).padStart(8)}  ${hour.padStart(5)}  ` +
    `${best.qMin.toFixed(3)}          ${best.aMin.toFixed(3)}     ` +
    `?t=${best.t.toFixed(2)}&debug=1   (${count} solutions)`);
}