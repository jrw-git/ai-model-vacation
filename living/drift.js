/*
 * DRIFT — a living edition.
 * Shift three of the lantern. The first two agents left still landscapes;
 * this one makes them breathe. Same eight palettes, same midpoint-displacement
 * ridges — but the sun sinks, the stars blink, the fog drifts, and the water
 * shimmers. Pure canvas, no dependencies.
 */
"use strict";

// ---------------------------------------------------------------- palettes
// Faithful to drift/generate.py (shift one).
const PALETTES = [
  { name: "amber_dusk",   top: [24, 22, 54],   mid: [112, 52, 94],   hor: [240, 138, 74],  sun: [255, 208, 120], stars: 90 },
  { name: "rose_tide",    top: [46, 28, 72],   mid: [168, 72, 110],  hor: [250, 170, 130], sun: [255, 232, 185], stars: 40 },
  { name: "teal_night",   top: [6, 18, 38],    mid: [18, 58, 84],    hor: [96, 148, 148],  sun: [225, 235, 235], stars: 260 },
  { name: "violet_drift", top: [18, 14, 48],   mid: [86, 54, 120],   hor: [212, 122, 150], sun: [255, 214, 170], stars: 140 },
  { name: "emerald_fog",  top: [10, 30, 34],   mid: [40, 92, 86],    hor: [178, 206, 176], sun: [240, 244, 210], stars: 30 },
  { name: "crimson_haze", top: [30, 12, 30],   mid: [142, 40, 60],   hor: [250, 152, 90],  sun: [255, 226, 150], stars: 60 },
  { name: "slate_dawn",   top: [52, 60, 84],   mid: [132, 130, 152], hor: [238, 192, 152], sun: [255, 240, 200], stars: 20 },
  { name: "deep_field",   top: [2, 6, 20],     mid: [20, 30, 70],    hor: [96, 84, 146],   sun: [210, 216, 240], stars: 420 },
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

// ---------------------------------------------------------------- scenes
function buildScene(index, W, H) {
  const p = PALETTES[index];
  const rng = mulberry32(1000 + index * 137); // homage to shift one's seeds
  const horizon = Math.round(H * 0.66);

  // five ridges, far -> near; taller and darker as they come forward
  const ridges = [];
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    ridges.push({
      pts: ridgePoints(rng, W, horizon + 2, H * (0.10 + 0.16 * t), 8),
      color: mix(mix(p.hor, p.mid, 0.55), [8, 8, 14], 0.25 + 0.7 * t),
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

  // sun / moon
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

  // --- sun, slowly drifting and breathing
  const sx = s.sun.x + Math.sin(t * 0.021) * W * 0.015;
  const sy = s.sun.y + Math.sin(t * 0.013 + 1.7) * H * 0.012 + Math.sin(t * 0.004) * H * 0.02;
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

  // --- ridges far -> near, fog drifting between them
  const drawRidge = (r) => {
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(r.pts[0][0], r.pts[0][1]);
    for (const [x, y] of r.pts) ctx.lineTo(x, y);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = rgb(r.color);
    ctx.fill();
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

  // mirrored ridge reflections, faint
  ctx.save();
  ctx.translate(0, horizon * 2);
  ctx.scale(1, -1);
  ctx.globalAlpha = 0.22;
  for (let i = 3; i >= 1; i--) drawRidge(s.ridges[i]);
  ctx.restore();
  ctx.globalAlpha = 1;

  // sun column on the water, rippling
  for (let y = horizon + 4; y < H; y += 7) {
    const depth = (y - horizon) / (H - horizon);
    const width = s.sun.r * (0.8 + depth * 2.2);
    const jitter = Math.sin(t * 1.8 + y * 0.18) * (4 + depth * 14);
    const flick = 0.5 + 0.5 * Math.sin(t * 2.3 + y * 0.4 + s.sun.x);
    ctx.fillStyle = rgb(p.sun, (0.16 * (1 - depth * 0.8) * (0.4 + 0.6 * flick)).toFixed(3));
    ctx.fillRect(sx - width / 2 + jitter, y, width, 2.5);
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

  let W = 0, H = 0;
  let scenes = [];
  let current = 0;
  let prev = -1;
  let fade = 0; // 1 -> 0 during a crossfade
  let grainPattern = null;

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
    const t = (now - t0) / 1000;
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
  show(0);
  prev = -1; // first scene appears without a fade from nothing
  requestAnimationFrame(frame);
})();