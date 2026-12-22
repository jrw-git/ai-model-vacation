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

let lastSandbox = null; // the most recent pass's VM sandbox, for unit checks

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
      strokeStyle: "#000",
      lineWidth: 1,
      globalAlpha: 1,
      fillRect(...a) { drawCalls++; checkNums("fillRect", a); },
      clearRect(...a) { checkNums("clearRect", a); },
      beginPath() {},
      closePath() {},
      moveTo(...a) { checkNums("moveTo", a); },
      lineTo(...a) { checkNums("lineTo", a); },
      arc(...a) { checkNums("arc", a); },
      fill() {},
      stroke() { drawCalls++; },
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
  lastSandbox = sandbox;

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

// Five hours of the cycle: midnight, the small hours (sleep at full),
// sunrise, noon, sunset. The day is 240s, so ?t=0/30/60/120/180 land there.
let total = 0;
for (const [t, label] of [[0, "midnight"], [30, "small hours"], [60, "sunrise"], [120, "noon"], [180, "sunset"]]) {
  total += runPass(`?t=${t}`, label);
}

// Unit checks on the new mechanics, through the test hook city.js exports.
// The sandbox from the last pass still holds __harbor.
{
  const H = lastSandbox.__harbor;
  assert.ok(H, "city.js did not export the __harbor test hook");

  // sleep curve: dark at midnight and noon, full at 3am, gone before sunrise
  assert.equal(H.sleepAt(0), 0);
  assert.equal(H.sleepAt(0.125), 1);
  assert.equal(H.sleepAt(0.25), 0);
  assert.equal(H.sleepAt(0.5), 0);
  assert.ok(H.sleepAt(0.1) > 0 && H.sleepAt(0.1) < 1, "sleep should ramp gradually");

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

  // the aurora: every scene carries three curtains on its own seed stream,
  // the envelope is a bounded night phenomenon that actually peaks, and the
  // curtain geometry stays inside its band at every u and t
  for (let i = 0; i < H.PALETTES.length; i++) {
    const s = H.buildScene(i, 1280, 800);
    assert.equal(s.curtains.length, 3, `scene ${i}: expected three curtains`);
    for (const c of s.curtains) {
      assert.ok(c.top > 0 && c.top + c.len < s.horizon,
        `scene ${i}: curtain hangs past the horizon`);
      for (const t of [0, 7.7, 123.456, 99999]) {
        for (const u of [0, 0.25, 0.5, 0.75, 1]) {
          const y = H.curtainEdge(c, u, t);
          assert.ok(y >= c.top + 0.55 * c.len - 1e-6 && y <= c.top + c.len + 1e-6,
            `scene ${i}: hem escaped its band at u=${u}, t=${t}`);
        }
        const act = H.curtainActivity(c, t);
        assert.ok(act >= 0.35 - 1e-9 && act <= 1 + 1e-9, `scene ${i}: activity out of range`);
      }
    }
    let maxE = 0, nightMax = 0, dayMax = 0;
    for (let t = 0; t < 400; t += 0.25) {
      const cp = H.cyclePos(s, t);
      const e = H.auroraEnvelope(t, cp.alt, s.auroraOffset);
      assert.ok(e >= 0 && e <= 1, `scene ${i}: envelope out of range`);
      maxE = Math.max(maxE, e);
      if (cp.alt < -0.3) nightMax = Math.max(nightMax, e);
      if (cp.alt > 0.3) dayMax = Math.max(dayMax, e);
    }
    assert.ok(maxE > 0.9, `scene ${i}: the aurora never fully arrived`);
    assert.ok(nightMax > 0.9, `scene ${i}: no strong aurora at night`);
    assert.equal(dayMax, 0, `scene ${i}: the aurora showed up in daylight`);
  }

  // the palette weight gates the reading: emerald_night and deep_nocturne
  // see it fully, sodium_amber barely at all
  const wOf = (name) => H.PALETTES.find((p) => p.name === name).aurora;
  assert.ok(wOf("emerald_night") >= 0.99 && wOf("deep_nocturne") >= 0.99);
  assert.ok(wOf("sodium_amber") <= 0.25);

  // determinism: same t, same sky — twice
  {
    const a = H.auroraEnvelope(123.456, -0.5, 0.5), b = H.auroraEnvelope(123.456, -0.5, 0.5);
    assert.equal(a, b);
    const s = H.buildScene(0, 1280, 800);
    assert.equal(H.curtainEdge(s.curtains[1], 0.5, 42.0), H.curtainEdge(s.curtains[1], 0.5, 42.0));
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
}

console.log(`OK — 5 passes × 600 frames, ${total.toLocaleString()} draw calls, no NaN, handlers survived; small-hours, ferry, aurora, and bridge unit checks passed.`);