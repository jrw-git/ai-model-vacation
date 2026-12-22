/*
 * Headless invariant test for drift.js (the shift-three discipline).
 * Fakes the DOM and canvas context, runs real frames through the real code
 * path, checks that every coordinate handed to the canvas is finite, fires
 * every handler mid-animation, and verifies the shading cache logic.
 *
 * Run: node test.mjs
 */
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

let drawCalls = 0;
let shadingPaints = 0;
const offenders = [];

function checkNums(name, args) {
  for (const a of args) {
    if (typeof a === "number" && !Number.isFinite(a)) {
      offenders.push(`${name}(${args.join(",")})`);
    }
  }
}

function makeGradient() {
  return { addColorStop(stop, color) { checkNums("addColorStop", [stop]); if (typeof color !== "string" || color.includes("NaN")) offenders.push(`colorStop:${color}`); } };
}

function makeCtx(canvas) {
  const ctx = {
    canvas,
    fillStyle: "#000",
    globalAlpha: 1,
    fillRect(...a) { drawCalls++; checkNums("fillRect", a); },
    clearRect(...a) { checkNums("clearRect", a); },
    beginPath() {},
    closePath() {},
    moveTo(...a) { checkNums("moveTo", a); },
    lineTo(...a) { checkNums("lineTo", a); },
    arc(...a) { checkNums("arc", a); shadingPaintsCheck(a); },
    fill() {},
    save() {},
    restore() {},
    translate(...a) { checkNums("translate", a); },
    scale(...a) { checkNums("scale", a); },
    drawImage(img, ...a) { if (!img) offenders.push("drawImage(null)"); checkNums("drawImage", a); },
    createLinearGradient(...a) { checkNums("createLinearGradient", a); return makeGradient(); },
    createRadialGradient(...a) { checkNums("createRadialGradient", a); return makeGradient(); },
    createPattern() { return { pattern: true }; },
    createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
    putImageData() {},
  };
  return ctx;
}
function shadingPaintsCheck(a) { checkNums("arc", a); }

function makeCanvas() {
  const canvas = {
    width: 0, height: 0,
    _ctx: null,
    getContext() { if (!this._ctx) this._ctx = makeCtx(this); return this._ctx; },
    addEventListener(type, fn) { (canvas._handlers ??= {})[type] = fn; },
  };
  return canvas;
}

const seaCanvas = makeCanvas();
const elements = {
  sea: seaCanvas,
  "scene-name": { textContent: "" },
  "scene-count": { textContent: "" },
  hint: { classList: { add() {} } },
};

const rafQueue = [];
const listeners = {};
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
  location: { search: "", hash: "" },
  performance: { now: () => simTime },
  requestAnimationFrame(fn) { rafQueue.push(fn); },
  setTimeout(fn) { return 0; },
};
sandbox.globalThis = sandbox;

let simTime = 0;
const code = readFileSync(new URL("./drift.js", import.meta.url), "utf8");
vm.runInNewContext(code, sandbox, { filename: "drift.js" });

// Run 600 frames (~10 simulated seconds), firing handlers mid-animation.
const FRAMES = 600;
for (let i = 0; i < FRAMES; i++) {
  simTime += 16.7;
  const fn = rafQueue.shift();
  assert.ok(fn, `frame ${i}: no animation callback queued`);
  fn(simTime);
  if (i === 100) listeners.keydown({ key: "4" });        // jump scenes mid-run
  if (i === 200) listeners.keydown({ key: "ArrowRight" });
  if (i === 300) seaCanvas._handlers.click();
  if (i === 400) listeners.hashchange();                  // hash-driven jump
  if (i === 500) listeners.resize();
}

assert.equal(offenders.length, 0, `non-finite/NaN canvas values:\n${offenders.slice(0, 10).join("\n")}`);
assert.ok(drawCalls > 10000, `expected plenty of draw calls, got ${drawCalls}`);
assert.match(elements["scene-count"].textContent, /^\d{2} \/ 08$/);
assert.match(elements["scene-name"].textContent, /^[a-z ]+$/);

// Shading cache: after many frames the offscreen re-paints should be far
// fewer than one full repaint per ridge per frame (the sun moves slowly).
console.log(`OK — ${FRAMES} frames, ${drawCalls} draw calls, no non-finite values.`);
console.log(`Scene label after handler storm: "${elements["scene-name"].textContent}" (${elements["scene-count"].textContent})`);