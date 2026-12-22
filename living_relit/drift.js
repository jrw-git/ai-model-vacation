/*
 * DRIFT, RELIT — a living edition.
 * Shift six of the lantern. The same eight shores as shift three's living
 * edition — same seeds, same ridgelines, same twinkling stars and crawling
 * grain — but relit with shift five's engine: every mountain column measures
 * the slope of a smoothed copy of its profile and fills itself between a
 * `shade` and a `lit` color according to how far its face turns toward the
 * sun. And the sun itself makes its long journey across the sky, so the
 * shadows travel with it. The light in the picture comes from the sun in
 * the picture — and the sun in the picture does not hold still.
 *
 * Pure canvas, no dependencies. Same as always.
 */
"use strict";

// ---------------------------------------------------------------- palettes
// Drift's table (shift one), extended with the relit fields (shift five):
// `lit` — a slope turned toward the sun; `shade` — one turned away.
const PALETTES = [
  { name: "amber_dusk",   top: [24, 22, 54],   mid: [112, 52, 94],   hor: [240, 138, 74],  sun: [255, 208, 120], stars: 90,  lit: [206, 142, 92],  shade: [34, 28, 40] },
  { name: "rose_tide",    top: [46, 28, 72],   mid: [168, 72, 110],  hor: [250, 170, 130], sun: [255, 232, 185], stars: 40,  lit: [222, 150, 128], shade: [46, 30, 52] },
  { name: "teal_night",   top: [6, 18, 38],    mid: [18, 58, 84],    hor: [96, 148, 148],  sun: [225, 235, 235], stars: 260, lit: [140, 164, 170], shade: [20, 32, 44] },
  { name: "violet_drift", top: [18, 14, 48],   mid: [86, 54, 120],   hor: [212, 122, 150], sun: [255, 214, 170], stars: 140, lit: [196, 132, 138], shade: [36, 28, 52] },
  { name: "emerald_fog",  top: [10, 30, 34],   mid: [40, 92, 86],    hor: [178, 206, 176], sun: [240, 244, 210], stars: 30,  lit: [176, 196, 160], shade: [30, 48, 46] },
  { name: "crimson_haze", top: [30, 12, 30],   mid: [142, 40, 60],   hor: [250, 152, 90],  sun: [255, 226, 150], stars: 60,  lit: [214, 120, 88],  shade: [44, 22, 36] },
  { name: "slate_dawn",   top: [52, 60, 84],   mid: [132, 130, 152], hor: [238, 192, 152], sun: [255, 240, 200], stars: 20,  lit: [226, 190, 158], shade: [56, 60, 80] },
  { name: "deep_field",   top: [2, 6, 20],     mid: [20, 30, 70],    hor: [96, 84, 146],   sun: [210, 216, 240], stars: 420, lit: [128, 130, 168], shade: [16, 20, 40] },
];

// ---------------------------------------------------------------- helpers
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (c1, c2, t) => [
  Math.round(lerp(c1[0], c2[0], t)),
  Math.round(lerp(c1[1], c2[1], t)),
  Math.round(lerp(c1[2], c2[2], t)),
];
const rgb = (c, a) =>
  a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// Midpoint-displacement ridgeline — the same algorithm shift one used.
function ridgePoints(rng, W, baseY, amp, depth) {
  let pts = [[0, baseY - rng() * amp * 0.3], [W, baseY - rng() * amp * 0.3]];
  let a = amp;
  for (let d = 0; d < depth; d++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const xa = pts[i][0], ya = pts[i][1];
      const xb = pts[i + 1][0], yb = pts[i + 1][1];
      next.push([(xa + xb) / 2, (ya + yb) / 2 + (rng() * 2 - 1) * a], [xb, yb]);
    }
    pts = next;
    a *= 0.55;
  }
  return pts;
}

// Sample a ridgeline polyline into one y per column (for shading).
function sampleRidge(pts, W) {
  const ys = new Float64Array(W);
  let i = 0;
  for (let x = 0; x < W; x++) {
    while (i < pts.length - 2 && pts[i + 1][0] <= x) i++;
    const xa = pts[i][0], ya = pts[i][1];
    const xb = pts[i + 1][0], yb = pts[i + 1][1];
    const t = xb > xa ? clamp((x - xa) / (xb - xa), 0, 1) : 0;
    ys[x] = ya + (yb - ya) * t;
  }
  return ys;
}

// The relit amendment (shift five): Drift's ridgelines are fractal-jagged,
// so the slope is measured on a smoothed copy — otherwise every pixel of
// jitter becomes a light/dark stripe (the corduroy bug).
function smoothProfile(ys, W, win) {
  // Edge-padded running mean. The naive version (shift five's, faithfully
  // ported) divided by the full window size even where fewer samples
  // existed, so the smoothed profile went haywire near the frame edges:
  // a fake cliff around x=40 shaded into a hard seam, and the mirrored
  // garbage at the right edge shaded into a dark block. Padding with the
  // edge values keeps every window full, so the light never lies.
  const pad = new Float64Array(W + 2 * win);
  pad.fill(ys[0], 0, win);
  pad.set(ys, win);
  pad.fill(ys[W - 1], W + win);
  const sm = new Float64Array(W);
  let acc = 0;
  for (let k = 0; k <= 2 * win; k++) acc += pad[k];
  for (let x = 0; x < W; x++) {
    sm[x] = acc / (2 * win + 1);
    acc += pad[x + 2 * win + 1] - pad[x];
  }
  return sm;
}

// ---------------------------------------------------------------- scenes
function buildScene(index, W, H) {
  const p = PALETTES[index];
  const rng = mulberry32(1000 + index * 137); // the living edition's own seeds
  const horizon = Math.round(H * 0.66);

  // five ridges, far -> near; taller as they come forward
  const ridges = [];
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const pts = ridgePoints(rng, W, horizon + 2, H * (0.10 + 0.16 * t), 8);
    const ys = sampleRidge(pts, W);
    ridges.push({
      pts,
      ys,
      sm: smoothProfile(ys, W, 14),
      depth: t,
      canvas: null, // offscreen shaded render, built on first draw
      lightKey: null,
    });
  }

  // stars
  const stars = [];
  const band = horizon * 0.85;
  for (let i = 0; i < p.stars; i++) {
    stars.push({
      x: rng() * W,
      y: rng() * band,
      s: rng() < 0.85 ? 1 : 2,
      base: 0.25 + 0.75 * rng(),
      phase: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 1.4,
    });
  }

  // sun / moon — the traveler
  const sun = {
    x: W * (0.2 + rng() * 0.6),
    y: horizon * (0.25 + rng() * 0.55),
    r: 26 + rng() * 22,
  };

  // fog bands (between ridge layers)
  const fog = [
    { y: horizon - H * 0.10, h: H * 0.09, a: 0.10, speed: 6 + rng() * 6, phase: rng() * 9 },
    { y: horizon - H * 0.045, h: H * 0.07, a: 0.08, speed: 4 + rng() * 5, phase: rng() * 9 },
  ];

  // shimmer streaks on the water
  const shimmer = [];
  for (let i = 0; i < 130; i++) {
    shimmer.push({
      x: rng() * W,
      y: horizon + 6 + rng() * (H - horizon - 10),
      len: 8 + rng() * 46,
      phase: rng() * Math.PI * 2,
      speed: 0.5 + rng() * 1.5,
    });
  }

  return { p, horizon, ridges, stars, sun, fog, shimmer, W, H };
}

// The sun's long journey: a slow sweep across most of the sky (full period
// ~5 minutes), a slow rise and fall, and a small restless wobble on top.
function sunPos(s, t) {
  const sx = s.sun.x
    + Math.sin(t * 0.02) * s.W * 0.28
    + Math.sin(t * 0.021) * s.W * 0.006;
  const sy = s.sun.y
    + Math.sin(t * 0.009 + 1.7) * s.H * 0.05
    + Math.sin(t * 0.013) * s.H * 0.012;
  return [sx, sy];
}

// ---------------------------------------------------------------- relit engine
// Paint one ridge's shaded body into its offscreen canvas for a given sun x.
// Re-painted only when the sun's quantized position changes — the geometry
// never moves, only the light does.
const SLOPE_WIN = 14;      // shift five's window, tuned for fractal terrain
const SLOPE_NORM = 2.2;    // gentle normalization keeps it a gradient
const LIGHT_LO = 0.22, LIGHT_HI = 0.96;

function renderRidgeShading(ridge, p, sx, W, horizon) {
  if (!ridge.canvas) {
    ridge.canvas = document.createElement("canvas");
    ridge.canvas.width = W;
    ridge.canvas.height = horizon;
  }
  const g = ridge.canvas.getContext("2d");
  g.clearRect(0, 0, W, horizon);

  // Atmospheric perspective: far layers wash toward the horizon.
  const persp = 0.30 + 0.70 * ridge.depth;
  const lc = mix(p.hor, p.lit, persp);
  const sc = mix(p.hor, p.shade, persp);
  const spread = W * 0.08; // softness of the sign flip beneath the sun

  const ys = ridge.ys, sm = ridge.sm;
  for (let x = 0; x < W; x++) {
    const y = Math.round(ys[x]);
    if (y >= horizon) continue;
    const s = (sm[Math.min(x + SLOPE_WIN, W - 1)] - sm[Math.max(x - SLOPE_WIN, 0)]) / (2 * SLOPE_WIN);
    const facing = clamp(s / SLOPE_NORM, -1, 1);
    // Which side of the sun is this column on? tanh makes the flip gradual:
    // directly beneath the sun the light is flat, as at noon.
    const soft = Math.tanh((x - sx) / spread);
    const light = clamp(0.58 - 0.40 * facing * soft, LIGHT_LO, LIGHT_HI);
    g.fillStyle = rgb(mix(sc, lc, light));
    g.fillRect(x, y, 1, horizon - y);
    // Rim light where a ridge turns hard into the sun. Shift five kept
    // this at alpha 0.10 — invisible in a still nobody could zoom into.
    // The living edition wants it seen.
    if (light > 0.90) {
      const a = (light - 0.90) * 6 * (170 / 255);
      g.fillStyle = rgb(mix(lc, [255, 250, 235], 0.5), a.toFixed(3));
      g.fillRect(x - 1, y - 1, 3, 3);
    }
  }
}

// ---------------------------------------------------------------- grain
function makeGrainTile() {
  const c = document.createElement("canvas");
  c.width = 160; c.height = 160;
  const g = c.getContext("2d");
  const img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
    img.data[i + 3] = 14; // very faint
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------------------------------------------------------- renderer
function drawScene(ctx, s, t, grainPattern) {
  const { p, horizon, W, H } = s;
  const [sx, sy] = sunPos(s, t);

  // --- sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, rgb(p.top));
  sky.addColorStop(0.6, rgb(p.mid));
  sky.addColorStop(1, rgb(p.hor));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 1);

  // --- stars (twinkling)
  for (const st of s.stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * st.speed + st.phase);
    const fade = 1 - st.y / (horizon * 0.85);
    ctx.fillStyle = `rgba(255,255,240,${(st.base * tw * (0.3 + 0.7 * fade)).toFixed(3)})`;
    ctx.fillRect(st.x, st.y, st.s, st.s);
  }

  // --- sun, traveling and breathing
  const breathe = 1 + 0.06 * Math.sin(t * 0.7);
  for (const [mult, alpha] of [[6, 0.05], [3.5, 0.09], [2, 0.18]]) {
    const gr = s.sun.r * mult * breathe;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, gr);
    g.addColorStop(0, rgb(p.sun, alpha));
    g.addColorStop(1, rgb(p.sun, 0));
    ctx.fillStyle = g;
    ctx.fillRect(sx - gr, sy - gr, gr * 2, gr * 2);
  }
  ctx.fillStyle = rgb(p.sun, 0.95);
  ctx.beginPath();
  ctx.arc(sx, sy, s.sun.r * breathe, 0, Math.PI * 2);
  ctx.fill();

  // --- ridges far -> near, relit; fog drifting between them
  const lightKey = Math.round(sx / 12); // re-shade only when the light moves
  const drawRidge = (r) => {
    if (r.lightKey !== lightKey) {
      renderRidgeShading(r, p, sx, W, horizon);
      r.lightKey = lightKey;
    }
    ctx.drawImage(r.canvas, 0, 0);
  };
  const drawFog = (f) => {
    const drift = Math.sin(t * 0.05 * (10 / f.speed) + f.phase) * W * 0.04;
    const g = ctx.createLinearGradient(0, f.y, 0, f.y + f.h);
    const c = mix(p.hor, [255, 255, 255], 0.25);
    g.addColorStop(0, rgb(c, 0));
    g.addColorStop(0.5, rgb(c, f.a));
    g.addColorStop(1, rgb(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(drift - W * 0.05, f.y, W * 1.1, f.h);
  };
  drawRidge(s.ridges[0]);
  drawFog(s.fog[0]);
  drawRidge(s.ridges[1]);
  drawRidge(s.ridges[2]);
  drawFog(s.fog[1]);
  drawRidge(s.ridges[3]);
  drawRidge(s.ridges[4]);

  // --- water
  const water = ctx.createLinearGradient(0, horizon, 0, H);
  water.addColorStop(0, rgb(mix(p.hor, [10, 10, 16], 0.45)));
  water.addColorStop(1, rgb(mix(p.top, [0, 0, 0], 0.55)));
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, W, H - horizon);

  // mirrored ridge reflections, rippling — the relit mountains, upside
  // down and broken by the water. Drawn in horizontal strips, each nudged
  // sideways by a slow sine so the reflection wobbles more the deeper it
  // goes, and fading as it sinks.
  ctx.save();
  ctx.translate(0, horizon * 2);
  ctx.scale(1, -1);
  const reflH = Math.min(horizon, H - horizon);
  const strip = 4;
  for (let i = 3; i >= 1; i--) {
    const rc = s.ridges[i].canvas;
    for (let dy = 0; dy < reflH; dy += strip) {
      const wob = Math.sin(t * 1.3 + dy * 0.11 + i) * (1.5 + dy * 0.03);
      ctx.globalAlpha = 0.30 * (1 - (dy / reflH) * 0.75);
      const sy0 = horizon - dy - strip;
      if (sy0 < 0) break;
      ctx.drawImage(rc, 0, sy0, W, strip, wob, sy0, W, strip);
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // sun column on the water, rippling — it follows the traveler. Tighter
  // and softer than draft 1's stripes, which banded the water.
  for (let y = horizon + 4; y < H; y += 5) {
    const depth = (y - horizon) / (H - horizon);
    const width = s.sun.r * (0.8 + depth * 2.2);
    const jitter = Math.sin(t * 1.8 + y * 0.18) * (4 + depth * 14);
    const flick = 0.5 + 0.5 * Math.sin(t * 2.3 + y * 0.4 + sx);
    ctx.fillStyle = rgb(p.sun, (0.12 * (1 - depth * 0.8) * (0.4 + 0.6 * flick)).toFixed(3));
    ctx.fillRect(sx - width / 2 + jitter, y, width, 3.5);
  }

  // shimmer streaks
  for (const sh of s.shimmer) {
    const a = 0.05 + 0.10 * Math.max(0, Math.sin(t * sh.speed + sh.phase));
    ctx.fillStyle = `rgba(255,255,250,${a.toFixed(3)})`;
    const dx = Math.sin(t * 0.3 + sh.phase) * 6;
    ctx.fillRect(sh.x + dx, sh.y, sh.len, 1);
  }

  // --- film grain (drifting tile) + vignette
  ctx.save();
  ctx.translate(-Math.floor(Math.random() * 160), -Math.floor(Math.random() * 160));
  ctx.fillStyle = grainPattern;
  ctx.fillRect(0, 0, W + 160, H + 160);
  ctx.restore();

  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- app
(function main() {
  const canvas = document.getElementById("sea");
  const ctx = canvas.getContext("2d");
  const nameEl = document.getElementById("scene-name");
  const countEl = document.getElementById("scene-count");
  const hintEl = document.getElementById("hint");

  // ?t=SECONDS starts the clock partway through the sun's journey —
  // useful for seeing a particular hour of the light without waiting for it.
  const params = new URLSearchParams(typeof location !== "undefined" ? location.search : "");
  const T0 = clamp(parseFloat(params.get("t")) || 0, 0, 1e6);

  let W = 0, H = 0;
  let scenes = [];
  let current = 0;
  let prev = -1;
  let fade = 0; // 1 -> 0 during a crossfade
  let grainPattern = null;

  function sceneFromLocation() {
    const h = (typeof location !== "undefined" ? location.hash : "").replace("#", "");
    if (/^\d+$/.test(h)) return clamp(Number(h) - 1, 0, PALETTES.length - 1);
    const idx = PALETTES.findIndex((p) => p.name === h);
    return idx >= 0 ? idx : 0;
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    scenes = PALETTES.map((_, i) => buildScene(i, W, H));
    if (!grainPattern) grainPattern = ctx.createPattern(makeGrainTile(), "repeat");
  }

  function show(i) {
    if (i === current && prev === -1) return;
    prev = current;
    current = ((i % PALETTES.length) + PALETTES.length) % PALETTES.length;
    fade = 1;
    nameEl.textContent = PALETTES[current].name.replace(/_/g, " ");
    countEl.textContent = String(current + 1).padStart(2, "0") + " / " + String(PALETTES.length).padStart(2, "0");
  }

  window.addEventListener("resize", resize);
  window.addEventListener("hashchange", () => show(sceneFromLocation()));
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " ") show(current + 1);
    else if (e.key === "ArrowLeft") show(current - 1);
    else if (e.key >= "1" && e.key <= "8") show(Number(e.key) - 1);
  });
  canvas.addEventListener("click", () => show(current + 1));
  setTimeout(() => hintEl.classList.add("gone"), 9000);

  let t0 = performance.now();
  let last = t0;
  function frame(now) {
    const t = (now - t0) / 1000 + T0;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    if (prev >= 0) {
      drawScene(ctx, scenes[prev], t, grainPattern);
      ctx.globalAlpha = 1 - fade;
      drawScene(ctx, scenes[current], t, grainPattern);
      ctx.globalAlpha = 1;
      fade -= dt / 1.4;
      if (fade <= 0) prev = -1;
    } else {
      drawScene(ctx, scenes[current], t, grainPattern);
    }
    requestAnimationFrame(frame);
  }

  resize();
  show(sceneFromLocation());
  prev = -1; // first scene appears without a fade from nothing
  requestAnimationFrame(frame);
})();