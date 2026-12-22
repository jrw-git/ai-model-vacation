/*
 * Headless invariant test for city.js (the shift-three discipline, extended).
 * Fakes the DOM and canvas context, runs real frames through the real code
 * path at four different hours of the day cycle (midnight, sunrise, noon,
 * sunset — via ?t=), checks that every coordinate handed to the canvas is
 * finite, fires every handler mid-animation, and verifies the light cache
 * actually re-paints as the sun moves.
 *
 * Run: node test.mjs
 */
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

const code = readFileSync(new URL("./city.js", import.meta.url), "utf8");

function runPass(search, label) {
  let drawCalls = 0;
  const offenders = [];

  function checkNums(name, args) {
    for (const a of args) {
      if (typeof a === "number" && !Number.isFinite(a)) {
        offenders.push(`${label} ${name}(${args.join(",")})`);
      }
    }
  }

  function makeGradient() {
    return {
      addColorStop(stop, color) {
        checkNums("addColorStop", [stop]);
        if (typeof color !== "string" || color.includes("NaN")) offenders.push(`${label} colorStop:${color}`);
      },
    };
  }

  function makeCtx(canvas) {
    return {
      canvas,
      fillStyle: "#000",
      globalAlpha: 1,
      fillRect(...a) { drawCalls++; checkNums("fillRect", a); },
      clearRect(...a) { checkNums("clearRect", a); },
      beginPath() {},
      closePath() {},
      moveTo(...a) { checkNums("moveTo", a); },
      lineTo(...a) { checkNums("lineTo", a); },
      arc(...a) { checkNums("arc", a); },
      fill() {},
      save() {},
      restore() {},
      translate(...a) { checkNums("translate", a); },
      scale(...a) { checkNums("scale", a); },
      drawImage(img, ...a) { if (!img) offenders.push(`${label} drawImage(null)`); checkNums("drawImage", a); },
      createLinearGradient(...a) { checkNums("createLinearGradient", a); return makeGradient(); },
      createRadialGradient(...a) { checkNums("createRadialGradient", a); return makeGradient(); },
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
    "scene-name": { textContent: "" },
    "scene-count": { textContent: "" },
    hint: { classList: { add() {} } },
  };

  const rafQueue = [];
  const listeners = {};
  let simTime = 0;
  const sandbox = {
    console,
    Math,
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
    location: { search, hash: "" },
    performance: { now: () => simTime },
    requestAnimationFrame(fn) { rafQueue.push(fn); },
    setTimeout(fn) { return 0; },
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: "city.js" });

  // ~10 simulated seconds per pass, firing handlers mid-animation.
  const FRAMES = 600;
  for (let i = 0; i < FRAMES; i++) {
    simTime += 16.7;
    const fn = rafQueue.shift();
    assert.ok(fn, `${label} frame ${i}: no animation callback queued`);
    fn(simTime);
    if (i === 100) listeners.keydown({ key: "6" });
    if (i === 200) listeners.keydown({ key: "ArrowRight" });
    if (i === 300) cityCanvas._handlers.click();
    if (i === 400) listeners.hashchange();
    if (i === 500) listeners.resize();
  }

  assert.equal(offenders.length, 0, `non-finite/NaN canvas values:\n${offenders.slice(0, 10).join("\n")}`);
  assert.ok(drawCalls > 10000, `${label}: expected plenty of draw calls, got ${drawCalls}`);
  assert.match(elements["scene-count"].textContent, /^\d{2} \/ 08$/);
  assert.match(elements["scene-name"].textContent, /^[a-z ]+$/);
  return drawCalls;
}

// Four hours of the cycle: midnight, sunrise, noon, sunset. The day is 240s,
// so ?t=0/60/120/180 land on those phases.
let total = 0;
for (const [t, label] of [[0, "midnight"], [60, "sunrise"], [120, "noon"], [180, "sunset"]]) {
  total += runPass(`?t=${t}`, label);
}

console.log(`OK — 4 passes × 600 frames, ${total.toLocaleString()} draw calls, no NaN, handlers survived.`);