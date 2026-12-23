/*
 * HARBOR, LIVING — the crossing edition.
 * Shift thirteen of the lantern. The bridge edition gave the harbor a way
 * across; this shift gives it something to carry. A lit train crosses the
 * span roughly every ninety seconds — alternating direction, a ribbon of
 * warm windows, a white head and a red tail — while the deck lights dim to
 * let it pass and the harbor wears a moving smear of its run. The train
 * keeps a seed stream of its own (mulberry32(9400 + index·139)) and every
 * parameter is a pure fraction of W and H: the bridge's discipline, applied
 * to a timetable. Same t, same train, at any window size.
 *
 * Everything else is the bridge edition: same eight palettes, same seed
 * lineage, same city as the aurora edition — same day cycle, same sleeping
 * people, same crossing ferries, same storm, same bridge. A suspension
 * bridge spans the frame, its deck a lit line the ferries pass beneath, its
 * towers wearing aviation beacons, its main cable a catenary the city's
 * skyline reads through — and now, every ninety seconds, a train over it.
 *
 * THE SWAPPED SKY: the northern lights are gone and the storm is back. The
 * storm edition's weather — the 160-second cell, the rain, the deterministic
 * lightning — was borrowed from that shift and now hangs over the bridge
 * instead. The bridge is drawn after the weather, so the ferries duck under
 * the girder and the rain falls on the far side of it.
 *
 * THE BRIDGE'S OWN CLOCK: the bridge is built from a seed stream of its own —
 * mulberry32(9200 + index·137) — and every one of its parameters is a pure
 * fraction of W and H, so the same bridge scales to any window and a witness
 * time on this edition witnesses the same bridge at 1280×800 and 1600×900.
 * The aurora edition's resolution lesson, applied to architecture.
 *
 * (The storm edition's header follows, adapted — the sky it describes is
 * still up there, curtains be damned.)
 *
 * THE STORM CELL: a single cell sweeps left-to-right on its own 160-second
 * clock, independent of the day, so each of the eight cities is rained on at
 * a different hour of the sweep. While the cell is overhead the sky slate-
 * darkens, the sun and moon are swallowed, the stars drown, and the windows
 * kindle EARLY — the city reads the darkening sky before the calendar says it
 * is night. The harbor pocks and sparkles where the drops land, the facades
 * gather a wet sheen, and the rain veil hangs over the whole frame.
 *
 * THE LIGHTNING: a deterministic pseudo-random strike schedule. While the cell
 * is overhead, each 8-second slot either holds or fires (a hash of the slot),
 * and a strike is a double flicker — a hard flash, a softer echo — decaying in
 * well under a second. The bolt is a jagged deterministic polyline from the
 * cloud deck to the rooftops. Same t, same strike, every time; a storm you can
 * regenerate is a storm you can come back to.
 *
 * THE STORM'S OWN CLOCK: the cell's offset comes from a seed stream of its
 * own, not the tail of the geometry RNG: window size changes how many
 * buildings — and therefore how many rng() calls — come before the sky, and a
 * witness time that only works at one resolution is no witness time at all.
 *
 * Pure canvas, no dependencies. Same as always.
 */

// app.js (REFACTORING_MULTIFILE_PLAN Step 3c): the edition header above,
// makeGrainTile, STATS, the main() IIFE, the debug HUD, and the __harbor
// export — identical key list per §7.5, values pulled from Harbor.*. Last
// file in the manifest; destructures its dependencies at load time (§7.1).

(() => {
  "use strict";

  const { mulberry32, clamp } = Harbor.math;
  const { PALETTES } = Harbor.palettes;
  const { buildScene } = Harbor.build;
  const { stormAt, lightningAt, stormSeed } = Harbor.weather;
  const { trainAt } = Harbor.time;
  const { drawScene, computeEnv } = Harbor.render.scene;

// ---------------------------------------------------------------- grain
function makeGrainTile() {
  const c = document.createElement("canvas");
  c.width = 160; c.height = 160;
  const g = c.getContext("2d");
  const img = g.createImageData(160, 160);
  const rng = mulberry32(9600); // the tile's own seed stream — the grain is
  // part of the frame now, so even the noise gets a witness
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rng() * 255;
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
    img.data[i + 3] = 14;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------------------------------------------------------- app
// Witness counters: how many times the scene table was (re)set, and how many
// scenes that took real geometry work. Harmless in the browser; the test
// harness reads them to prove the resize debounce and the scene cache.
const STATS = { resizes: 0, builds: 0 };

(function main() {
  const canvas = document.getElementById("city");
  const ctx = canvas.getContext("2d");
  const nameEl = document.getElementById("scene-name");
  const countEl = document.getElementById("scene-count");
  const hintEl = document.getElementById("hint");

  // ?t=SECONDS starts the clock at any hour of the cycle — useful for
  // witnessing a particular light without waiting four minutes for it.
  // t=0 midnight · t=60 sunrise · t=120 noon · t=180 sunset.
  const params = new URLSearchParams(typeof location !== "undefined" ? location.search : "");
  const T0 = clamp(parseFloat(params.get("t")) || 0, 0, 1e7);

  let W = 0, H = 0;
  let scenes = [];
  let current = 0;
  let prev = -1;
  let fade = 0;
  let grainPattern = null;

  function sceneFromLocation() {
    const h = (typeof location !== "undefined" ? location.hash : "").replace("#", "");
    if (/^\d+$/.test(h)) return clamp(Number(h) - 1, 0, PALETTES.length - 1);
    const idx = PALETTES.findIndex((p) => p.name === h);
    return idx >= 0 ? idx : 0;
  }

  // The scene table, cached by window size. A drag-resize passes through
  // dozens of sizes, and the debounce means only the settled one is ever
  // built — but a return to a size already seen (a fullscreen toggle, a
  // window dragged back) reuses the cached table instead of rebuilding it.
  // Recency-ordered, capped at three sizes so a long session cannot grow it.
  const sceneCache = new Map(); // "WxH" -> scenes
  let rebuildTimer = null;

  function rebuildScenes() {
    const key = W + "x" + H;
    let s = sceneCache.get(key);
    if (s) {
      sceneCache.delete(key); // refresh recency
    } else {
      s = PALETTES.map((_, i) => buildScene(i, W, H));
      STATS.builds += s.length;
      while (sceneCache.size >= 3) sceneCache.delete(sceneCache.keys().next().value);
    }
    sceneCache.set(key, s);
    scenes = s;
    STATS.resizes++;
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    if (!grainPattern) grainPattern = ctx.createPattern(makeGrainTile(), "repeat");
  }

  // The first resize must be synchronous: frames need a scene table before
  // the first rAF fires.
  function resizeNow() {
    resize();
    rebuildScenes();
  }

  // Drag-resize used to rebuild all eight scenes per event, hammering the
  // main thread once per pixel of drag. Now the canvas follows the window
  // immediately (cheap), and the expensive scene rebuild waits for ~150ms of
  // quiet — one rebuild per settled size, not one per event.
  function resizeSoon() {
    resize();
    if (rebuildTimer !== null) clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => { rebuildTimer = null; rebuildScenes(); }, 150);
  }

  function show(i) {
    if (i === current && prev === -1) return;
    prev = current;
    current = ((i % PALETTES.length) + PALETTES.length) % PALETTES.length;
    fade = 1;
    nameEl.textContent = PALETTES[current].name.replace(/_/g, " ");
    countEl.textContent = String(current + 1).padStart(2, "0") + " / " + String(PALETTES.length).padStart(2, "0");
  }

  window.addEventListener("resize", resizeSoon);
  window.addEventListener("hashchange", () => show(sceneFromLocation()));
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " ") show(current + 1);
    else if (e.key === "ArrowLeft") show(current - 1);
    else {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= PALETTES.length) show(n - 1);
    }
  });
  canvas.addEventListener("click", () => show(current + 1));
  setTimeout(() => hintEl.classList.add("gone"), 9000);

  // ?debug=1 prints the live clock and weather in the corner — a witness tool,
  // like ?t=: it lets a capture say, on its own face, what moment it caught.
  const DEBUG = params.get("debug") === "1";

  let t0 = performance.now();
  let last = t0;
  function frame(now) {
    const t = (now - t0) / 1000 + T0;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    if (prev >= 0) {
      // the fade draws two scenes ⇒ two computeEnv calls per fading frame
      drawScene(ctx, scenes[prev], computeEnv(scenes[prev], t), grainPattern);
      ctx.globalAlpha = 1 - fade;
      drawScene(ctx, scenes[current], computeEnv(scenes[current], t), grainPattern);
      ctx.globalAlpha = 1;
      fade -= dt / 1.4;
      if (fade <= 0) prev = -1;
    } else {
      drawScene(ctx, scenes[current], computeEnv(scenes[current], t), grainPattern);
    }
    if (DEBUG) {
      // Step 4d: the HUD consumes the same env drawScene computes instead of
      // re-deriving storm/lightning/train — computeEnv is pure and zero-op,
      // so the op stream cannot move; the fillText output is character-
      // identical (same expressions, same order), proven by the debug-hud
      // golden hash.
      const env = computeEnv(scenes[current], t);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "15px monospace";
      ctx.fillText(`t=${t.toFixed(3)}  rainI=${env.rainI.toFixed(3)}  flash=${env.flash.toFixed(3)}  train=${env.tr.active ? env.tr.p.toFixed(2) : "off"}`, 12, 22);
    }
    requestAnimationFrame(frame);
  }

  resizeNow();
  show(sceneFromLocation());
  prev = -1; // first scene appears without a fade from nothing
  requestAnimationFrame(frame);
})();

// Test hook: the pure-math parts of the engine, for the headless invariant
// test to poke at directly. Harmless in the browser. Identical key list to
// the pre-split city.js export (§7.5); values pulled from Harbor.*.
if (typeof globalThis !== "undefined") {
  globalThis.__harbor = {
    PALETTES: Harbor.palettes.PALETTES, cyclePos: Harbor.time.cyclePos,
    sleepAt: Harbor.time.sleepAt, skyAt: Harbor.time.skyAt,
    buildScene: Harbor.build.buildScene, ferryAt: Harbor.build.ferryAt,
    litAmount: Harbor.render.city.litAmount, DAY_LEN: Harbor.time.DAY_LEN,
    computeEnv: Harbor.render.scene.computeEnv,
    stormAt: Harbor.weather.stormAt, lightningAt: Harbor.weather.lightningAt,
    STORM_LEN: Harbor.weather.STORM_LEN, bridgeCableY: Harbor.time.bridgeCableY,
    trainAt: Harbor.time.trainAt, trainCenterFrac: Harbor.time.trainCenterFrac,
    deckLightDim: Harbor.time.deckLightDim, TRAIN_LEN: Harbor.time.TRAIN_LEN,
    TRAIN_ACTIVE: Harbor.time.TRAIN_ACTIVE, mod1: Harbor.math.mod1,
    bezier3: Harbor.math.bezier3, stormSeed: Harbor.weather.stormSeed,
    stats: STATS,
  };
}
})();
