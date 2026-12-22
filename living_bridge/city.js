/*
 * HARBOR, LIVING — the bridge edition.
 * Shift twelve of the lantern. Same city as the aurora edition — same eight
 * palettes, same seed lineage, same day cycle, same sleeping people, same
 * crossing ferries, same northern lights — with one new piece of foreground
 * architecture: the harbor finally has a way across. A suspension bridge spans
 * the frame, its deck a lit line the ferries pass beneath, its towers wearing
 * aviation beacons, its main cable a catenary the city's skyline reads through.
 *
 * THE BRIDGE'S OWN CLOCK: the bridge is built from a seed stream of its own —
 * mulberry32(9200 + index·137) — and every one of its parameters is a pure
 * fraction of W and H, so the same bridge scales to any window and a witness
 * time on this edition witnesses the same bridge at 1280×800 and 1600×900.
 * The aurora edition's resolution lesson, applied to architecture.
 *
 * (The aurora edition's header follows, preserved — the sky it describes is
 * still up there.)
 *
 * THE CURTAINS: three bands of light hang in the upper atmosphere over each
 * city. Each has its own slow breath (brightening and fading over ~40-60 s),
 * its own drift, and a lower hem that waves on three incommensurate sines so
 * it ripples irregularly instead of pulsing like a flag. The chemistry is the
 * real chemistry — green at the heart (the 557.7 nm oxygen line every aurora
 * photograph is made of), teal beneath it, a violet-pink crown above — but the
 * motion is this engine's: every wave deterministic in t, so a curtain you can
 * come back to is a curtain you can witness.
 *
 * THE NIGHT'S GATE: the aurora is a night phenomenon. It arrives exactly when
 * the stars do and leaves at the same hour; at noon the sky is honestly empty.
 * Each palette carries an aurora weight — the sodium-hazed cities lose their
 * northern lights to their own streetlights, deep nocturne and emerald night
 * burn under them fully.
 *
 * THE HARBOR'S SHARE: the water carries the curtains back as long soft columns
 * of green with wobbling glints riding them, compressed to a fraction of their
 * sky height — the way light actually lies on moving water.
 *
 * THE AURORA'S OWN CLOCK: the curtains and their swell come from a seed stream
 * of their own, not the tail of the geometry RNG (the storm edition's lesson):
 * window size changes how many buildings — and therefore how many rng() calls
 * — come before the sky, and a witness time that only works at one resolution
 * is no witness time at all.
 *
 * Pure canvas, no dependencies. Same as always.
 */
"use strict";

// ---------------------------------------------------------------- palettes
// The Skyline table (shift two), re-cast for a city that lives through a
// whole day. Each palette carries three sky states — night, dusk, day — plus
// the city's own character: tower tones, a weighted window-colour table, the
// light-pollution haze, and the night's star count.
const PALETTES = [
  { name: "midnight_blue",
    night: [[4, 8, 22], [10, 20, 46], [22, 38, 74]],
    dusk:  [[28, 22, 60], [110, 56, 88], [236, 138, 80]],
    day:   [[86, 138, 198], [148, 188, 228], [216, 228, 234]],
    sun: [255, 246, 216], moon: [226, 232, 242],
    towerN: [9, 13, 26], towerL: [92, 106, 130],
    win: [[[255, 214, 140], 5], [[255, 188, 110], 3], [[205, 222, 255], 2]],
    haze: [255, 186, 110], stars: 220, aurora: 0.85 },
  { name: "sodium_amber",
    night: [[10, 6, 14], [26, 16, 26], [48, 30, 34]],
    dusk:  [[34, 20, 40], [120, 60, 60], [250, 160, 70]],
    day:   [[120, 130, 150], [180, 180, 180], [222, 212, 192]],
    sun: [255, 224, 150], moon: [235, 228, 210],
    towerN: [14, 10, 14], towerL: [122, 106, 92],
    win: [[[255, 178, 84], 7], [[255, 200, 120], 3], [[255, 150, 70], 2]],
    haze: [255, 170, 80], stars: 40, aurora: 0.2 },
  { name: "neon_teal",
    night: [[3, 10, 16], [8, 26, 34], [16, 48, 54]],
    dusk:  [[20, 16, 44], [90, 40, 80], [240, 120, 110]],
    day:   [[70, 130, 140], [140, 190, 190], [212, 230, 226]],
    sun: [255, 240, 205], moon: [215, 235, 235],
    towerN: [8, 14, 18], towerL: [84, 110, 112],
    win: [[[120, 240, 230], 4], [[255, 120, 180], 3], [[220, 240, 250], 2]],
    haze: [120, 220, 210], stars: 120, aurora: 0.55 },
  { name: "violet_smog",
    night: [[12, 8, 26], [30, 18, 52], [58, 36, 84]],
    dusk:  [[40, 20, 60], [130, 60, 110], [250, 150, 120]],
    day:   [[110, 110, 160], [172, 162, 200], [226, 216, 230]],
    sun: [255, 230, 180], moon: [228, 222, 240],
    towerN: [13, 10, 22], towerL: [104, 96, 124],
    win: [[[255, 170, 150], 4], [[255, 210, 130], 4], [[210, 170, 255], 2]],
    haze: [230, 150, 160], stars: 90, aurora: 0.4 },
  { name: "emerald_night",
    night: [[4, 12, 10], [10, 30, 26], [20, 52, 44]],
    dusk:  [[24, 26, 40], [90, 80, 70], [240, 190, 120]],
    day:   [[90, 140, 120], [152, 192, 172], [222, 236, 222]],
    sun: [250, 246, 210], moon: [222, 238, 228],
    towerN: [8, 16, 14], towerL: [88, 116, 100],
    win: [[[210, 255, 220], 4], [[255, 230, 160], 3], [[160, 220, 200], 2]],
    haze: [180, 230, 190], stars: 150, aurora: 1.0 },
  { name: "crimson_city",
    night: [[14, 4, 10], [36, 10, 24], [70, 20, 36]],
    dusk:  [[40, 10, 30], [150, 40, 50], [255, 140, 70]],
    day:   [[130, 100, 110], [192, 152, 152], [236, 206, 190]],
    sun: [255, 214, 140], moon: [240, 220, 214],
    towerN: [16, 8, 12], towerL: [120, 92, 92],
    win: [[[255, 190, 110], 5], [[255, 140, 90], 3], [[255, 220, 170], 2]],
    haze: [255, 140, 90], stars: 60, aurora: 0.35 },
  { name: "slate_fog",
    night: [[10, 12, 16], [24, 28, 34], [44, 50, 58]],
    dusk:  [[30, 30, 40], [90, 80, 90], [222, 172, 130]],
    day:   [[122, 132, 142], [172, 182, 192], [216, 221, 226]],
    sun: [250, 240, 215], moon: [225, 228, 232],
    towerN: [12, 14, 18], towerL: [102, 110, 120],
    win: [[[255, 214, 150], 3], [[220, 226, 235], 2]],
    haze: [200, 205, 210], stars: 30, aurora: 0.25 },
  { name: "deep_nocturne",
    night: [[2, 4, 12], [6, 12, 30], [14, 24, 52]],
    dusk:  [[20, 14, 40], [70, 40, 80], [200, 110, 90]],
    day:   [[70, 100, 150], [132, 162, 202], [206, 220, 232]],
    sun: [255, 244, 210], moon: [218, 226, 244],
    towerN: [7, 10, 20], towerL: [84, 92, 120],
    win: [[[255, 210, 140], 3], [[190, 210, 255], 3]],
    haze: [150, 160, 220], stars: 420, aurora: 1.0 },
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
const smooth = (u) => u * u * (3 - 2 * u);
const mix = (c1, c2, t) => [
  Math.round(lerp(c1[0], c2[0], t)),
  Math.round(lerp(c1[1], c2[1], t)),
  Math.round(lerp(c1[2], c2[2], t)),
];
const rgb = (c, a) =>
  a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---------------------------------------------------------------- the day
// One full day lasts DAY_LEN seconds. Phase 0 is midnight, 0.25 sunrise-ish,
// 0.5 noon, 0.75 sunset-ish. The sun's altitude is a cosine; its x sweeps
// left-to-right while it is up; the moon runs the opposite half-cycle.
const DAY_LEN = 240;

function cyclePos(s, t) {
  const phase = (((t / DAY_LEN) % 1) + 1) % 1;
  const alt = -Math.cos(phase * Math.PI * 2);

  const fx = (phase - 0.20) / 0.60;
  const sun = {
    x: s.W * (0.04 + 0.92 * fx),
    y: s.horizon * 0.95 - alt * s.horizon * 0.80,
    on: phase > 0.20 && phase < 0.80 && alt > -0.14,
  };

  const mphase = (phase + 0.5) % 1;
  const malt = -Math.cos(mphase * Math.PI * 2);
  const mfx = (mphase - 0.20) / 0.60;
  const moon = {
    x: s.W * (0.04 + 0.92 * mfx),
    y: s.horizon * 0.95 - malt * s.horizon * 0.80,
    on: mphase > 0.20 && mphase < 0.80 && malt > -0.10,
  };

  return { phase, alt, sun, moon };
}

// The small hours. Sleep rises from phase 0.075 (~1.8am) to full at 0.125
// (3am), holds, and falls away by 0.215 — just before sunrise. Windows go
// out along this curve; dawn therefore finds the city already waking.
function sleepAt(phase) {
  const rise = smooth(clamp((phase - 0.075) / 0.05, 0, 1));
  const fall = 1 - smooth(clamp((phase - 0.17) / 0.045, 0, 1));
  return rise * fall;
}

// The sky between night and day: two smoothstep blends — night→dusk as the
// sun nears the horizon, dusk→day as it climbs.
function skyAt(alt, p) {
  const t1 = smooth(clamp((alt + 0.28) / 0.30, 0, 1));
  const t2 = smooth(clamp((alt - 0.06) / 0.40, 0, 1));
  return p.night.map((c, i) => mix(mix(c, p.dusk[i], t1), p.day[i], t2));
}

// ---------------------------------------------------------------- the aurora
// The clear-night visitor. Three functions carry the whole phenomenon, and all
// three are pure in (t, scene data) — the same discipline the storm edition
// held its lightning to, because a sky effect you cannot regenerate is a sky
// effect you cannot witness.

// The envelope: the aurora is a night phenomenon, arriving exactly when the
// stars do, multiplied by a slow substorm swell breathing over ~90 seconds.
// Bounded [0,1]; zero at noon by construction, not by hope.
function auroraEnvelope(t, alt, seed) {
  const night = smooth(clamp((0.02 - alt) * 3, 0, 1));
  const swell = 0.65 + 0.35 * Math.sin(t * 0.07 + seed * 6.28318);
  return night * swell;
}

// How brightly one curtain burns right now: a slow breath per curtain, so the
// three never pulse in unison and the sky always has one curtain resting.
function curtainActivity(c, t) {
  return 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * c.breathe + c.breathePhase));
}

// The curtain's lower hem at path parameter u (0..1 across its width): three
// sines at incommensurate frequencies, so the hem ripples irregularly. The
// result stays inside [top + 0.56·len, top + len] — the hem never rises into
// its own crown nor falls past its band.
function curtainEdge(c, u, t) {
  const w =
    0.55 * Math.sin(u * c.waveK * 6.28318 + t * c.waveSpeed + c.phase) +
    0.30 * Math.sin(u * c.waveK2 * 6.28318 - t * c.waveSpeed * 0.7 + c.phase * 2.1) +
    0.15 * Math.sin(u * c.waveK3 * 6.28318 + t * c.waveSpeed * 1.9);
  return c.top + c.len * (0.78 + 0.22 * w);
}

// ---------------------------------------------------------------- the bridge
// The catenary of the main cable at span parameter u (0 at the left tower,
// 1 at the right): a parabola through the two tower tops with its lowest
// point at midspan. Pure in (bridge, u) — the same discipline the aurora's
// hem and the storm's lightning held to, because a cable you cannot
// regenerate is a cable you cannot witness.
function bridgeCableY(b, u) {
  const mid = (b.topA + b.topB) / 2;
  return lerp(b.topA, b.topB, u) + (b.cableMid - mid) * 4 * u * (1 - u);
}

// ---------------------------------------------------------------- scenes
function buildScene(index, W, H) {
  const p = PALETTES[index];
  const rng = mulberry32(3000 + index * 211); // Skyline's lineage, a new family
  const horizon = Math.round(H * 0.70);

  const layers = [];
  for (let li = 0; li < 4; li++) {
    layers.push(buildLayer(rng, W, horizon, li / 3, p));
  }

  const stars = [];
  const band = horizon * 0.88;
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

  const shimmer = [];
  for (let i = 0; i < 120; i++) {
    shimmer.push({
      x: rng() * W,
      y: horizon + 6 + rng() * (H - horizon - 10),
      len: 8 + rng() * 40,
      phase: rng() * Math.PI * 2,
      speed: 0.5 + rng() * 1.5,
    });
  }

  const fog = [
    { y: horizon * 0.55, h: H * 0.10, a: 0.06, speed: 5 + rng() * 5, phase: rng() * 9 },
    { y: horizon * 0.80, h: H * 0.08, a: 0.08, speed: 4 + rng() * 4, phase: rng() * 9 },
  ];

  // The ferries. Each crosses the harbor on a slow cubic bezier from one
  // bank to the other, at its own depth, speed, phase, and direction. The
  // control points sit near 1/3 and 2/3 of the width with their own random
  // depths, so no two crossings look alike and none is a straight line —
  // boats loiter, bend, and aim for gaps in the skyline.
  const waterH = H - horizon;
  const ferries = [];
  const nF = 5 + Math.floor(rng() * 4); // five to eight boats on the water
  for (let i = 0; i < nF; i++) {
    const yAt = () => horizon + (0.12 + rng() * 0.72) * waterH;
    const fromLeft = rng() < 0.5;
    const xL = -0.05 * W, xR = 1.05 * W;
    ferries.push({
      p0: { x: fromLeft ? xL : xR, y: yAt() },
      p1: { x: W * (0.30 + rng() * 0.10), y: yAt() },
      p2: { x: W * (0.60 + rng() * 0.10), y: yAt() },
      p3: { x: fromLeft ? xR : xL, y: yAt() },
      period: 70 + rng() * 90, // seconds per crossing — slow; they are ferries
      offset: rng(),
      green: rng() < 0.25, // most run warm white; a few run channel green
    });
  }

  const sunR = 22 + rng() * 12;
  const moonR = 18 + rng() * 10;

  // The aurora. Three curtains hang over the northern sky, built from a seed
  // stream of their own — not the tail of the geometry RNG — so the city's
  // geometry and the sky's clock never contaminate each other (the storm
  // edition's resolution lesson, kept). The palette's aurora weight decides
  // how strongly the city reads them: a sodium-hazed city loses its northern
  // lights to its own streetlights.
  const auroraRng = mulberry32(8100 + index * 131);
  const curtains = [];
  const nC = 3;
  for (let i = 0; i < nC; i++) {
    const top = horizon * (0.03 + auroraRng() * 0.10);
    curtains.push({
      cx: 0.14 + 0.72 * ((i + 0.5) / nC) + (auroraRng() - 0.5) * 0.16,
      halfW: 0.09 + auroraRng() * 0.10,
      top,
      len: horizon * (0.42 + auroraRng() * 0.34),
      breathe: 0.10 + auroraRng() * 0.14,
      breathePhase: auroraRng() * Math.PI * 2,
      waveK: 2 + Math.floor(auroraRng() * 3),
      waveK2: 5 + Math.floor(auroraRng() * 4),
      waveK3: 11 + Math.floor(auroraRng() * 6),
      waveSpeed: 0.12 + auroraRng() * 0.22,
      phase: auroraRng() * Math.PI * 2,
      drift: 0.010 + auroraRng() * 0.014,
      driftPhase: auroraRng() * Math.PI * 2,
      tint: auroraRng(), // 0 pure green .. 1 teal-hearted
    });
  }
  const auroraOffset = auroraRng();

  // The bridge. Foreground architecture: a suspension span crossing the whole
  // frame, deck lights running along the girder, an aviation beacon sweeping
  // on each tower top. Built from a seed stream of its own (the aurora's
  // lesson, applied to architecture) and every parameter a pure fraction of
  // W and H — the same bridge at any resolution, so any witness time is a
  // witness of the same bridge. The deck sits mid-harbor; the ferries cross
  // beneath it.
  const bridgeRng = mulberry32(9200 + index * 137);
  const waterHB = H - horizon;
  const deckY = horizon + (0.40 + bridgeRng() * 0.08) * waterHB;
  const xA = W * (0.20 + bridgeRng() * 0.06);
  const xB = W * (0.70 + bridgeRng() * 0.08);
  const topA = horizon * (0.28 + bridgeRng() * 0.10);
  const topB = horizon * (0.28 + bridgeRng() * 0.10);
  const cableMid = deckY - horizon * (0.10 + bridgeRng() * 0.05);
  const bridge = {
    deckY, xA, xB, topA, topB, cableMid,
    tw: Math.max(9, W * 0.016),                 // tower column width
    lightEvery: 26,                              // deck-light spacing, px
    lightPhase: bridgeRng() * Math.PI * 2,
    beaconPhA: bridgeRng() * Math.PI * 2,
    beaconPhB: bridgeRng() * Math.PI * 2,
    suspEvery: Math.max(14, W * 0.013),         // suspender spacing, px
  };

  return {
    p, horizon, layers, stars, shimmer, fog, ferries, W, H,
    sunR, moonR, curtains, auroraOffset, auroraWeight: p.aurora, bridge,
  };
}

// Position of a ferry along its bezier at time t. Returns the point plus the
// raw path parameter, which the wake uses to detect a lap boundary.
function ferryAt(f, t) {
  const raw = t / f.period + f.offset;
  let u = raw % 1;
  if (u < 0) u += 1;
  const mt = 1 - u;
  const b = (a, c, d, e) =>
    mt * mt * mt * a + 3 * mt * mt * u * c + 3 * mt * u * u * d + u * u * u * e;
  return { x: b(f.p0.x, f.p1.x, f.p2.x, f.p3.x), y: b(f.p0.y, f.p1.y, f.p2.y, f.p3.y), u, raw };
}

// One depth layer of the city: rectangular towers with setback tiers, side
// faces, antennas with beacons, and a grid of windows per tower. Windows
// carry a threshold — the darkness level at which they kindle — and a colour
// drawn from the palette's weighted table.
function buildLayer(rng, W, horizon, depth, p) {
  const towers = [];
  const windows = [];
  const beacons = [];

  // cumulative window-colour weights
  const winCum = [];
  let acc = 0;
  for (const [, wgt] of p.win) { acc += wgt; winCum.push(acc); }
  const winTotal = acc;

  const baseH = horizon * (0.26 + 0.36 * depth);
  const pWin = 0.30 + 0.22 * depth; // nearer towers are densely windowed
  let x = -W * 0.03;

  while (x < W * 1.03) {
    const w = W * (0.030 + rng() * 0.050) * (0.85 + 0.45 * depth);
    const h = Math.min(baseH * (0.45 + rng() * 1.20), horizon * 0.86);
    const side = rng() < 0.5 ? -1 : 1; // which face of the tower we see
    const cx = x + w / 2;

    // setback tiers, stacked bottom-up, each narrower
    const nT = 1 + Math.floor(rng() * 3);
    const fr = [];
    let sum = 0;
    for (let k = 0; k < nT; k++) { const f = 0.6 + rng() * 0.8; fr.push(f); sum += f; }
    const tiers = [];
    let yTop = horizon;
    for (let k = 0; k < nT; k++) {
      const th = (h * fr[k]) / sum;
      yTop -= th;
      const shrink = 1 - k * (0.10 + rng() * 0.14);
      const tw = w * shrink;
      tiers.push({ x: cx - tw / 2, w: tw, y: yTop, h: th });
    }

    // antenna + beacon on the tallest towers
    let antenna = null;
    if (h > baseH * 0.95 && rng() < 0.55) {
      const ah = 10 + rng() * 22;
      antenna = { x: cx, y0: yTop, y1: yTop - ah };
      beacons.push({ x: cx, y: yTop - ah, ph: rng() * Math.PI * 2 });
    }

    // window grid on the front face of every tier
    for (const tr of tiers) {
      const sideW = tr.w * 0.13;
      const fx0 = tr.x + (side === 1 ? 2 : sideW + 2);
      const fx1 = tr.x + tr.w - (side === 1 ? sideW + 2 : 2);
      for (let wy = tr.y + 5; wy < tr.y + tr.h - 7; wy += 12) {
        for (let wx = fx0; wx < fx1 - 5; wx += 9) {
          if (rng() >= pWin) continue;
          const r = rng() * winTotal;
          let ci = 0;
          for (let k = 0; k < winCum.length; k++) { if (r <= winCum[k]) { ci = k; break; } }
          const wth = rng();
          windows.push({
            x: wx, y: wy, w: 5, h: 6,
            c: p.win[ci][0],
            th: wth, // kindles as darkness passes this threshold
            flick: rng() < 0.18,
            ph: rng() * Math.PI * 2,
            sp: 0.5 + rng() * 2,
            // Sleep schedule, derived from the kindle threshold by irrational
            // mixing rather than fresh rng draws — this keeps the city's
            // geometry bit-identical to shift seven's. Same windows, same
            // towers; now they have residents. ~12% are night-owls who never
            // sleep; the rest go out as the sleep curve passes their
            // personal threshold.
            sleepTh: (wth * 7.31) % 1,
            nightOwl: (wth * 3.77) % 1 < 0.12,
          });
        }
      }
    }

    towers.push({ cx, x, w, side, tiers, antenna });
    x += w + 2 + rng() * (12 - 7 * depth);
  }

  return { depth, towers, windows, beacons, canvas: null, lightKey: null };
}

// ---------------------------------------------------------------- relit engine
// Paint one layer's tower bodies into its offscreen canvas for a given light
// state. Re-painted only when the quantized light key changes — the geometry
// never moves, only the light does. Shift five's lesson, applied to
// rectangles: a tower's front face and its thin side face each measure how
// far they turn toward the sun, and fill between shade and lit.
function renderLayer(layer, env) {
  const { p, W, horizon } = env;
  if (!layer.canvas) {
    layer.canvas = document.createElement("canvas");
    layer.canvas.width = W;
    layer.canvas.height = horizon;
  }
  const g = layer.canvas.getContext("2d");
  g.clearRect(0, 0, W, horizon);

  // Atmospheric perspective: far layers wash toward the horizon sky.
  const persp = 0.50 * (1 - layer.depth);
  const hor = env.hor;

  for (const tw of layer.towers) {
    // Which way does the sun sit relative to this tower? tanh makes the
    // transition gradual, exactly as beneath the traveling mountain sun.
    const s = Math.tanh((env.sunX - tw.cx) / (W * 0.22));
    const frontL = clamp(0.55 + 0.42 * s * env.dayI, 0.22, 1);
    const sideL = clamp(0.50 + 0.50 * tw.side * s * env.dayI, 0.12, 1);

    let front = mix(front0(p), p.towerL, env.dayI * frontL);
    let side = mix(front0(p), p.towerL, env.dayI * sideL);
    front = mix(front, hor, persp);
    side = mix(side, hor, persp);

    // Golden-hour rim: when the sun is low, the face turned toward it catches
    // its colour. This is the "raking light" the fourth shift's menu wanted.
    const toward = Math.max(0, tw.side * s) * env.warm;
    if (toward > 0.02) {
      side = mix(side, p.sun, 0.26 * toward);
      front = mix(front, p.sun, 0.09 * toward);
    }

    const roof = mix(front, [255, 252, 240], 0.10 + 0.30 * Math.max(0, env.alt));

    for (const tr of tw.tiers) {
      const sw = tr.w * 0.16;
      const fx = tw.side === 1 ? tr.x : tr.x + sw;
      const fw = tr.w - sw;
      g.fillStyle = rgb(front);
      g.fillRect(fx, tr.y, fw, tr.h);
      g.fillStyle = rgb(side);
      g.fillRect(tw.side === 1 ? tr.x + tr.w - sw : tr.x, tr.y, sw, tr.h);
      g.fillStyle = rgb(roof);
      g.fillRect(tr.x, tr.y, tr.w, 2);
    }

    if (tw.antenna) {
      g.fillStyle = rgb(mix(side, [0, 0, 0], 0.25));
      g.fillRect(tw.antenna.x - 1, tw.antenna.y1, 2, tw.antenna.y0 - tw.antenna.y1);
    }
  }

  // Unlit glass. At night every window is a dark rectangle on the facade;
  // by day the glass reflects the sky instead — draft 1 painted the same dark
  // rectangle at all hours and the noon city read as leopard print.
  const glass = mix([6, 8, 14], hor, 0.60 * env.dayI);
  g.fillStyle = rgb(glass, (0.38 - 0.18 * env.dayI).toFixed(3));
  for (const wd of layer.windows) {
    g.fillRect(wd.x, wd.y, wd.w, wd.h);
  }
}

// The palette's "shade" tower tone — kept as a function so renderLayer reads
// cleanly even if a palette ever wants a per-layer tint.
function front0(p) { return p.towerN; }

// ---------------------------------------------------------------- renderer
function drawScene(ctx, s, t, grainPattern) {
  const { p, horizon, W, H } = s;
  const cp = cyclePos(s, t);
  let [top, mid, hor] = skyAt(cp.alt, p);

  const dayI = clamp(cp.alt * 2.2, 0, 1);            // 0 night → 1 full day
  const warm = clamp(1 - Math.abs(cp.alt) * 3.5, 0, 1); // golden-hour strength
  // The aurora: a night phenomenon, gated by the sun's altitude and breathing
  // on its own ~90-second substorm swell. The palette's weight decides how
  // much of it this city reads through its own air — a sodium-hazed city
  // loses its northern lights to its own streetlights.
  const aEnv = auroraEnvelope(t, cp.alt, s.auroraOffset) * s.auroraWeight;
  const darkness = clamp((0.10 - cp.alt) * 2.8, 0, 1);
  const sleep = sleepAt(cp.phase);                     // small-hours dimming
  const starA = clamp((0.02 - cp.alt) * 3, 0, 1);
  const sunX = cp.sun.on ? cp.sun.x : W * 0.5;
  const vis = 1; // clear night: nothing swallows the sun or moon

  // --- sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, rgb(top));
  sky.addColorStop(0.6, rgb(mid));
  sky.addColorStop(1, rgb(hor));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 1);

  // --- stars, twinkling, fading in behind the sunset
  if (starA > 0.01) {
    for (const st of s.stars) {
      const tw = 0.55 + 0.45 * Math.sin(t * st.speed + st.phase);
      const fade = 1 - st.y / (horizon * 0.88);
      const a = Math.min(1, st.base * tw * (0.3 + 0.7 * fade) * starA * 1.35);
      if (a <= 0.02) continue;
      ctx.fillStyle = `rgba(255,255,240,${a.toFixed(3)})`;
      ctx.fillRect(st.x, st.y, st.s, st.s);
    }
  }

  // --- the curtains: the northern lights, hung over the upper atmosphere.
  // Additive light over the sky, behind the city, in front of the stars.
  if (aEnv > 0.02) drawAurora(ctx, s, t, aEnv);

  // --- twilight glow pooling where the sun lives
  if (cp.alt > -0.30 && cp.alt < 0.35 && cp.sun.on) {
    const gr = W * 0.55;
    const gy = horizon * 0.99;
    const g = ctx.createRadialGradient(cp.sun.x, gy, 0, cp.sun.x, gy, gr);
    const ga = 0.30 * vis * (1 - Math.abs(cp.alt) / 0.35);
    g.addColorStop(0, rgb(p.sun, ga.toFixed(3)));
    g.addColorStop(1, rgb(p.sun, 0));
    ctx.fillStyle = g;
    ctx.fillRect(cp.sun.x - gr, gy - gr, gr * 2, gr * 2);
  }

  // --- the sun, traveling and breathing
  if (cp.sun.on) {
    const breathe = 1 + 0.05 * Math.sin(t * 0.7);
    for (const [mult, alpha] of [[6, 0.06 * vis], [3.5, 0.11 * vis], [2, 0.22 * vis]]) {
      const gr = s.sunR * mult * breathe;
      const g = ctx.createRadialGradient(cp.sun.x, cp.sun.y, 0, cp.sun.x, cp.sun.y, gr);
      g.addColorStop(0, rgb(p.sun, alpha));
      g.addColorStop(1, rgb(p.sun, 0));
      ctx.fillStyle = g;
      ctx.fillRect(cp.sun.x - gr, cp.sun.y - gr, gr * 2, gr * 2);
    }
    ctx.fillStyle = rgb(p.sun, 0.95 * vis);
    ctx.beginPath();
    ctx.arc(cp.sun.x, cp.sun.y, s.sunR * breathe, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- the moon, keeping the night shift
  if (cp.moon.on) {
    for (const [mult, alpha] of [[5, 0.06 * vis], [2.6, 0.12 * vis]]) {
      const gr = s.moonR * mult;
      const g = ctx.createRadialGradient(cp.moon.x, cp.moon.y, 0, cp.moon.x, cp.moon.y, gr);
      g.addColorStop(0, rgb(p.moon, alpha));
      g.addColorStop(1, rgb(p.moon, 0));
      ctx.fillStyle = g;
      ctx.fillRect(cp.moon.x - gr, cp.moon.y - gr, gr * 2, gr * 2);
    }
    ctx.fillStyle = rgb(p.moon, 0.95 * vis);
    ctx.beginPath();
    ctx.arc(cp.moon.x, cp.moon.y, s.moonR, 0, Math.PI * 2);
    ctx.fill();
    // two soft craters, because shift two's moon had them and the family
    // should keep them
    ctx.fillStyle = rgb(mix(p.moon, [90, 100, 120], 0.5), 0.30 * vis);
    ctx.beginPath();
    ctx.arc(cp.moon.x - s.moonR * 0.3, cp.moon.y - s.moonR * 0.15, s.moonR * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cp.moon.x + s.moonR * 0.25, cp.moon.y + s.moonR * 0.3, s.moonR * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- city layers, far -> near, relit; fog drifting between them
  const lightKey = Math.round(sunX / 10) * 64 + Math.round(cp.alt * 24);
  const env = { p, W, horizon, hor, sunX, alt: cp.alt, dayI, warm };

  const drawFog = (f) => {
    const drift = Math.sin(t * 0.05 * (10 / f.speed) + f.phase) * W * 0.04;
    const g = ctx.createLinearGradient(0, f.y, 0, f.y + f.h);
    const c = mix(hor, [255, 255, 255], 0.25);
    g.addColorStop(0, rgb(c, 0));
    g.addColorStop(0.5, rgb(c, f.a));
    g.addColorStop(1, rgb(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(drift - W * 0.05, f.y, W * 1.1, f.h);
  };

  for (let i = 0; i < s.layers.length; i++) {
    if (i === 2) drawFog(s.fog[0]);
    const L = s.layers[i];
    if (L.lightKey !== lightKey) {
      renderLayer(L, env);
      L.lightKey = lightKey;
    }
    ctx.drawImage(L.canvas, 0, 0);
    drawLitWindows(ctx, L, darkness, sleep, t);
    drawBeacons(ctx, L, t, dayI);
    if (i === 1) drawFog(s.fog[1]);
  }

  // --- light pollution pooling at street level, stronger after dark
  const lp = ctx.createLinearGradient(0, horizon - H * 0.16, 0, horizon);
  lp.addColorStop(0, rgb(p.haze, 0));
  lp.addColorStop(1, rgb(p.haze, (0.10 + 0.20 * (1 - dayI)).toFixed(3)));
  ctx.fillStyle = lp;
  ctx.fillRect(0, horizon - H * 0.16, W, H * 0.16);

  // --- water
  const water = ctx.createLinearGradient(0, horizon, 0, H);
  water.addColorStop(0, rgb(mix(hor, [8, 10, 14], 0.62)));
  water.addColorStop(1, rgb(mix(top, [0, 0, 0], 0.68)));
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, W, H - horizon);

  // mirrored city reflections, rippling — the relit skyline upside down and
  // broken by the water. Horizontal strips, each nudged sideways by a slow
  // sine, fading as it sinks. (Shift six's technique, now under the city.)
  ctx.save();
  ctx.translate(0, horizon * 2);
  ctx.scale(1, -1);
  const reflH = Math.min(horizon, H - horizon);
  const strip = 4;
  for (let i = s.layers.length - 1; i >= 1; i--) {
    const rc = s.layers[i].canvas;
    for (let dy = 0; dy < reflH; dy += strip) {
      const wob = Math.sin(t * 1.3 + dy * 0.11 + i) * (1.5 + dy * 0.03);
      ctx.globalAlpha = 0.26 * (1 - (dy / reflH) * 0.75);
      const sy0 = horizon - dy - strip;
      if (sy0 < 0) break;
      ctx.drawImage(rc, 0, sy0, W, strip, wob, sy0, W, strip);
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // window glints in the harbor — the lit windows deserve their reflections,
  // and the asleep ones do not. Same litAmount() the facades use, so the
  // harbor goes quiet with the city during the small hours. Compressed
  // vertically, wobbling, faint.
  if (darkness > 0.05) {
    for (const L of s.layers) {
      const ws = L.windows;
      for (let i = 0; i < ws.length; i += 3) {
        const wd = ws[i];
        const al = litAmount(wd, darkness, sleep, t);
        if (al <= 0.05) continue;
        const ry = horizon + (horizon - wd.y) * 0.42;
        if (ry > H - 4) continue;
        const wob = Math.sin(t * 1.6 + wd.y * 0.2 + i) * 3;
        ctx.fillStyle = rgb(wd.c, (0.16 * al).toFixed(3));
        ctx.fillRect(wd.x + wob, ry, wd.w, 3);
      }
    }
  }

  // --- the ferries: small lights crossing, trailing wakes and reflections
  drawFerries(ctx, s, t, dayI);

  // --- the traveler's column on the water (sun by day, moon by night)
  const column = (cx, col, strength) => {
    for (let y = horizon + 4; y < H; y += 5) {
      const depth = (y - horizon) / (H - horizon);
      const width = s.sunR * (0.8 + depth * 2.2);
      const jitter = Math.sin(t * 1.8 + y * 0.18) * (4 + depth * 14);
      const flick = 0.5 + 0.5 * Math.sin(t * 2.3 + y * 0.4 + cx);
      ctx.fillStyle = rgb(col, (strength * (1 - depth * 0.8) * (0.4 + 0.6 * flick)).toFixed(3));
      ctx.fillRect(cx - width / 2 + jitter, y, width, 3.5);
    }
  };
  if (cp.sun.on) column(cp.sun.x, p.sun, 0.12 * vis);
  if (cp.moon.on) column(cp.moon.x, p.moon, 0.09 * vis);

  // --- shimmer streaks
  for (const sh of s.shimmer) {
    const a = 0.05 + 0.10 * Math.max(0, Math.sin(t * sh.speed + sh.phase));
    ctx.fillStyle = `rgba(255,255,250,${a.toFixed(3)})`;
    const dx = Math.sin(t * 0.3 + sh.phase) * 6;
    ctx.fillRect(sh.x + dx, sh.y, sh.len, 1);
  }

  // --- the bridge: foreground architecture, drawn over everything on the
  // water so the ferries pass beneath it
  drawBridge(ctx, s, t, dayI, hor);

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

// The northern lights. Three curtains, additive over the sky: a violet-pink
// crown fading in at the top, the green heart of the 557.7 nm oxygen line
// through the middle, teal gathering at the wavy lower hem — with a bright
// stroke along the hem itself, because real curtains have a sharp lower
// border. The harbor gets its share below: long soft columns of green with
// wobbling glints, compressed to a fraction of their sky height.
function drawAurora(ctx, s, t, aEnv) {
  const { W, H, horizon } = s;
  const GREEN = [96, 255, 150];
  const TEAL = [70, 225, 205];
  const VIOLET = [185, 115, 255];

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (const c of s.curtains) {
    const a = aEnv * curtainActivity(c, t);
    if (a <= 0.03) continue;
    const drift = Math.sin(t * 0.06 + c.driftPhase) * c.drift * W;
    const cx = c.cx * W + drift;
    const x0 = cx - c.halfW * W;
    const x1 = cx + c.halfW * W;
    const top = c.top;
    const len = c.len;

    // The body: top edge straight, lower edge the wavy hem, filled with the
    // chemistry gradient. 'lighter' composite, so overlapping curtains add.
    const N = 48;
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x1, top);
    for (let k = N; k >= 0; k--) {
      const u = k / N;
      ctx.lineTo(x0 + (x1 - x0) * u, curtainEdge(c, u, t));
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, top, 0, top + len);
    g.addColorStop(0, rgb(VIOLET, (0.03 * a).toFixed(3)));
    g.addColorStop(0.28, rgb(VIOLET, (0.14 * a).toFixed(3)));
    g.addColorStop(0.55, rgb(GREEN, (0.24 * a).toFixed(3)));
    g.addColorStop(0.80, rgb(mix(GREEN, TEAL, 0.35 + 0.4 * c.tint), (0.38 * a).toFixed(3)));
    g.addColorStop(1, rgb(TEAL, (0.52 * a).toFixed(3)));
    ctx.fillStyle = g;
    ctx.fill();

    // The hem: a bright stroke along the wavy lower border — the sharp edge
    // every aurora photograph has, and the part that ripples most.
    ctx.beginPath();
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      const x = x0 + (x1 - x0) * u;
      const y = curtainEdge(c, u, t);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgb(mix(GREEN, TEAL, c.tint), (0.20 * a).toFixed(3));
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // The harbor's share: a compressed column of green under the curtain, so
    // the water carries the lights back the way it carries the moon.
    const colW = c.halfW * W * 1.6;
    const depth = len * 0.22;
    const yEnd = Math.min(H - 2, horizon + 6 + depth);
    for (let y = horizon + 4; y < yEnd; y += 5) {
      const d = (y - horizon) / depth;
      const flick = 0.5 + 0.5 * Math.sin(t * 1.7 + y * 0.35 + c.phase);
      const jit = Math.sin(t * 1.2 + y * 0.2 + c.driftPhase) * (3 + d * 8);
      const al = 0.11 * a * (1 - d * 0.75) * (0.45 + 0.55 * flick);
      if (al < 0.008) continue;
      ctx.fillStyle = rgb(mix(GREEN, TEAL, c.tint), al.toFixed(3));
      ctx.fillRect(cx - colW / 2 + jit, y, colW, 3);
    }
  }

  ctx.restore();
}

// How lit is this window right now? Kindle by darkness, flicker if cursed
// with it, and go out along the small-hours curve unless the resident is a
// night-owl. One function, two consumers — the facades and the harbor glints
// must never disagree about who is awake.
function litAmount(wd, darkness, sleep, t) {
  const a = (darkness - wd.th) * 5;
  if (a <= 0.03) return 0;
  let al = clamp(a, 0, 1) * 0.92;
  if (wd.flick) al *= 0.55 + 0.45 * Math.sin(t * wd.sp + wd.ph);
  if (!wd.nightOwl && sleep > 0) {
    const out = smooth(clamp((sleep - wd.sleepTh) * 8, 0, 1));
    al *= 1 - out;
  }
  return al;
}

// Lit windows: painted per-frame over the cached facades.
function drawLitWindows(ctx, L, darkness, sleep, t) {
  if (darkness <= 0.02) return;
  for (const wd of L.windows) {
    const al = litAmount(wd, darkness, sleep, t);
    if (al <= 0.03) continue;
    ctx.fillStyle = rgb(wd.c, al.toFixed(3));
    ctx.fillRect(wd.x, wd.y, wd.w, wd.h);
  }
}

// The ferries. Each boat is a hull light with a bright core, a bow light
// leaning into its heading, a halo, a wake of glints that shrink and fade with
// age (sampled from its own past along the bezier), and a two-segment
// wobbling reflection beneath. The wake samples in path-time and skips any
// point whose lap has wrapped, so no streak ever spans the whole harbor.
function drawFerries(ctx, s, t, dayI) {
  const night = 0.35 + 0.65 * (1 - dayI); // they run day and night; the night reads them
  for (const f of s.ferries) {
    const col = f.green ? [140, 255, 170] : [255, 236, 180];
    const pos = ferryAt(f, t);

    // heading: where the boat is a moment from now, so the bow light leans
    // into the turn instead of trailing it
    const nxt = ferryAt(f, t + 0.6);
    let hx = nxt.x - pos.x;
    if (Math.abs(hx) < 1e-4) hx = f.p3.x >= f.p0.x ? 1 : -1;
    const hsign = hx >= 0 ? 1 : -1;

    // wake: fourteen glints from the boat's recent past, shrinking and fading
    // with age so the trail tapers instead of reading as uniform scratches
    for (let k = 1; k <= 14; k++) {
      const raw = pos.raw - k * 0.0035;
      const u = ((raw % 1) + 1) % 1;
      if (u > pos.u) continue; // wrapped around; the lap boundary is not a streak
      const mt = 1 - u;
      const b = (a, c, d, e) =>
        mt * mt * mt * a + 3 * mt * mt * u * c + 3 * mt * u * u * d + u * u * u * e;
      const wx = b(f.p0.x, f.p1.x, f.p2.x, f.p3.x);
      const wy = b(f.p0.y, f.p1.y, f.p2.y, f.p3.y);
      const age = k / 15;
      const a = 0.22 * night * Math.pow(1 - age, 1.6);
      const w = age < 0.35 ? 3 : 2; // the near wake is broad foam, the far wake narrows
      ctx.fillStyle = rgb(col, a.toFixed(3));
      ctx.fillRect(wx - hsign * w * 0.5, wy + 1.5, w, 1);
    }

    // the boat itself: halo, hull light with a hot core, and a bow light
    const hg = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 14);
    hg.addColorStop(0, rgb(col, (0.30 * night).toFixed(3)));
    hg.addColorStop(1, rgb(col, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(pos.x - 14, pos.y - 14, 28, 28);
    ctx.fillStyle = rgb(col, (0.60 + 0.40 * night).toFixed(3));
    ctx.fillRect(pos.x - 2, pos.y - 1, 4, 2);
    ctx.fillStyle = rgb([255, 255, 240], (0.35 + 0.35 * night).toFixed(3));
    ctx.fillRect(pos.x - 1, pos.y - 1, 2, 1); // the hot core of the cabin light
    ctx.fillStyle = rgb(col, (0.30 * night).toFixed(3));
    ctx.fillRect(pos.x + hsign * 5, pos.y, 1, 1); // bow light, leaning ahead

    // reflection: two wobbling segments, the lower one out of phase, so the
    // glimmer breaks up the way light does on moving water
    const wob = Math.sin(t * 2.1 + pos.x * 0.13 + f.offset * 9) * 2;
    ctx.fillStyle = rgb(col, (0.22 * night).toFixed(3));
    ctx.fillRect(pos.x - 1 + wob, pos.y + 2, 2, 6);
    ctx.fillStyle = rgb(col, (0.12 * night).toFixed(3));
    ctx.fillRect(pos.x - 1 - wob, pos.y + 8, 2, 5);
  }
}

// The bridge's warm light: the city's own haze carried onto the deck and the
// tower braces, so every city lights its bridge in its own coin.
function warm0(p) { return mix([255, 220, 160], p.haze, 0.25); }

// The bridge. A suspension span across the whole frame: two towers with
// aviation beacons on their caps, a catenary main cable sagging to near-deck
// at midspan, side cables running down to the frame edges, suspenders hanging
// the deck from the cable, and a girder strung with warm deck lights. The
// ferries were drawn before this, so every boat crosses beneath the deck —
// the girder occludes them as they pass, and the suspenders are thin enough
// to read through. The harbor gets the bridge's share too: deck lights and
// beacons answer in wobbling reflections below the girder.
function drawBridge(ctx, s, t, dayI, hor) {
  const { W, p } = s;
  const b = s.bridge;
  const night = 0.30 + 0.70 * (1 - dayI); // lights run day and night; the night reads them

  // The silhouette tone: near-black at night, a dark warm gray by day, never
  // lighter than the water it stands in.
  const sil = mix([7, 9, 13], hor, 0.10 + 0.14 * dayI);
  const silDark = mix(sil, [0, 0, 0], 0.35);

  // --- piers: short blocks standing in the water under each tower
  const pierW = b.tw * 2.6;
  const pierH = (s.H - s.horizon) * 0.30;
  for (const tx of [b.xA, b.xB]) {
    ctx.fillStyle = rgb(silDark);
    ctx.fillRect(tx - pierW / 2, b.deckY + 6, pierW, pierH);
    // a faint waterline glow where the pier meets the harbor
    ctx.fillStyle = rgb(mix(p.haze, [255, 255, 255], 0.4), (0.16 * night).toFixed(3));
    ctx.fillRect(tx - pierW / 2 - 3, b.deckY + 6 + pierH - 2, pierW + 6, 2);
  }

  // --- side cables: from each tower cap down to the frame edges at deck level
  ctx.strokeStyle = rgb(silDark, 0.9);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, b.deckY - 1);
  ctx.lineTo(b.xA, b.topA);
  ctx.moveTo(b.xB, b.topB);
  ctx.lineTo(W + 4, b.deckY - 1);
  ctx.stroke();

  // --- the main cable: the catenary between the towers
  ctx.beginPath();
  const CN = 40;
  for (let k = 0; k <= CN; k++) {
    const u = k / CN;
    const x = lerp(b.xA, b.xB, u);
    const y = bridgeCableY(b, u);
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = rgb(silDark, 0.95);
  ctx.lineWidth = 2;
  ctx.stroke();

  // --- suspenders: thin verticals from cable down to the deck, every
  // suspEvery px, faint enough to read the city through
  ctx.strokeStyle = rgb(silDark, 0.55);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = b.xA + b.suspEvery; x < b.xB - b.suspEvery * 0.5; x += b.suspEvery) {
    const u = (x - b.xA) / (b.xB - b.xA);
    const cy = bridgeCableY(b, u);
    if (b.deckY - cy < 6) continue;
    ctx.moveTo(x, cy);
    ctx.lineTo(x, b.deckY - 3);
  }
  ctx.stroke();

  // --- the towers: columns from below the deck line up to their caps, with
  // two portal braces each, drawn over the cable so the cable reads as passing
  // behind the towers
  for (const [tx, top, ph] of [[b.xA, b.topA, b.beaconPhA], [b.xB, b.topB, b.beaconPhB]]) {
    ctx.fillStyle = rgb(sil);
    ctx.fillRect(tx - b.tw / 2, top, b.tw, b.deckY + 8 - top);
    // the rim: one faint vertical of sky-light on the column's edge, so the
    // silhouette separates from the dark city behind it — foreground things
    // need an edge at night, or they dissolve
    ctx.fillStyle = rgb(mix(sil, [255, 252, 240], 0.30), 0.55);
    ctx.fillRect(tx - b.tw / 2, top, 1, b.deckY + 8 - top);
    // portal braces: horizontal beams near the cap and at mid-tower
    const braceW = b.tw * 3.4;
    ctx.fillRect(tx - braceW / 2, top + (b.deckY - top) * 0.18, braceW, 3);
    ctx.fillRect(tx - braceW / 2, top + (b.deckY - top) * 0.52, braceW, 3);
    // cap line, a touch lighter, so the silhouette has a top edge
    ctx.fillStyle = rgb(mix(sil, [255, 252, 240], 0.14));
    ctx.fillRect(tx - b.tw / 2, top, b.tw, 2);

    // floodlight dots on the braces: the city's own warmth on the tower's
    // arms, so the silhouette has a night presence of its own — a tower with
    // no light on it is a pole, and a pole is not a bridge
    const flood = 0.70 * night;
    if (flood > 0.05) {
      for (const fy of [0.18, 0.52]) {
        const y = top + (b.deckY - top) * fy - 1;
        ctx.fillStyle = rgb(warm0(p), (0.18 * flood).toFixed(3));
        ctx.fillRect(tx - braceW / 2 - 2, y - 1, 6, 4);
        ctx.fillRect(tx + braceW / 2 - 4, y - 1, 6, 4);
        ctx.fillStyle = rgb(warm0(p), flood.toFixed(3));
        ctx.fillRect(tx - braceW / 2, y, 2, 2);
        ctx.fillRect(tx + braceW / 2 - 2, y, 2, 2);
      }
    }

    // the aviation beacon: a red sweep with a halo, brighter after dark —
    // the same language as the towers' antenna beacons, one scale up
    const on = Math.sin(t * 1.5 + ph) > 0.35;
    const ba = (on ? 0.9 : 0.12) * (0.5 + 0.5 * (1 - dayI));
    if (on) {
      const hg = ctx.createRadialGradient(tx, top - 3, 0, tx, top - 3, 16);
      hg.addColorStop(0, `rgba(255,70,55,${(0.5 * ba).toFixed(3)})`);
      hg.addColorStop(1, "rgba(255,70,55,0)");
      ctx.fillStyle = hg;
      ctx.fillRect(tx - 16, top - 19, 32, 32);
    }
    ctx.fillStyle = `rgba(255,64,52,${ba.toFixed(3)})`;
    ctx.fillRect(tx - 1.5, top - 4.5, 3, 3);

    // the beacon's share of the harbor: a red wobbling reflection
    if (on && night > 0.4) {
      for (let k = 0; k < 3; k++) {
        const ry = b.deckY + 10 + k * 9;
        if (ry > s.H - 4) break;
        const wob = Math.sin(t * 1.9 + k * 1.3 + ph) * (2 + k);
        ctx.fillStyle = `rgba(255,64,52,${(0.14 * night * (1 - k * 0.28)).toFixed(3)})`;
        ctx.fillRect(tx - 1 + wob, ry, 2, 5);
      }
    }
  }

  // --- the deck: girder, railing, and the running lights
  ctx.fillStyle = rgb(silDark);
  ctx.fillRect(0, b.deckY - 3, W, 7);
  ctx.fillStyle = rgb(mix(sil, [255, 252, 240], 0.10), 0.8);
  ctx.fillRect(0, b.deckY - 5, W, 1); // the railing line

  const warm = warm0(p); // the city's own warmth, on the deck and the braces
  for (let x = 8; x < W - 4; x += b.lightEvery) {
    // a slow breath travels along the deck — lights kindling in sequence,
    // like the city waking block by block
    const travel = 0.75 + 0.25 * Math.sin(t * 0.9 - x * 0.012 + b.lightPhase);
    const a = (0.40 + 0.55 * night) * travel;
    // the eighth shift's lesson, applied to architecture: a light is only a
    // light if it has a core, a halo, and company
    ctx.fillStyle = rgb(warm, (0.16 * a).toFixed(3));
    ctx.fillRect(x - 3, b.deckY - 3, 6, 4);
    ctx.fillStyle = rgb(warm, a.toFixed(3));
    ctx.fillRect(x - 1, b.deckY - 2, 2, 2);
    // and the harbor's share: a two-segment wobbling reflection, the ferries'
    // own language, spoken by fixed lights
    const wob = Math.sin(t * 1.7 + x * 0.11) * 2;
    ctx.fillStyle = rgb(warm, (0.14 * night * travel).toFixed(3));
    ctx.fillRect(x - 1 + wob, b.deckY + 5, 2, 5);
    ctx.fillStyle = rgb(warm, (0.08 * night * travel).toFixed(3));
    ctx.fillRect(x - 1 - wob, b.deckY + 12, 2, 4);
  }
}

// Aircraft-warning beacons on the antenna tips, blinking; brighter after dark.
function drawBeacons(ctx, L, t, dayI) {
  for (const b of L.beacons) {
    const on = Math.sin(t * 1.9 + b.ph) > 0.55;
    const a = (on ? 0.85 : 0.10) * (0.55 + 0.45 * (1 - dayI));
    ctx.fillStyle = rgb([255, 64, 52], a.toFixed(3));
    ctx.fillRect(b.x - 1, b.y - 1, 3, 3);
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
    img.data[i + 3] = 14;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------------------------------------------------------- app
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
      drawScene(ctx, scenes[prev], t, grainPattern);
      ctx.globalAlpha = 1 - fade;
      drawScene(ctx, scenes[current], t, grainPattern);
      ctx.globalAlpha = 1;
      fade -= dt / 1.4;
      if (fade <= 0) prev = -1;
    } else {
      drawScene(ctx, scenes[current], t, grainPattern);
    }
    if (DEBUG) {
      const sc = scenes[current];
      const cpos = cyclePos(sc, t);
      const env = auroraEnvelope(t, cpos.alt, sc.auroraOffset) * sc.auroraWeight;
      let burn = 0;
      for (const c of sc.curtains) burn = Math.max(burn, curtainActivity(c, t));
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "15px monospace";
      ctx.fillText(`t=${t.toFixed(3)}  aurora=${env.toFixed(3)}  burn=${burn.toFixed(3)}`, 12, 22);
    }
    requestAnimationFrame(frame);
  }

  resize();
  show(sceneFromLocation());
  prev = -1; // first scene appears without a fade from nothing
  requestAnimationFrame(frame);
})();

// Test hook: the pure-math parts of the engine, for the headless invariant
// test to poke at directly. Harmless in the browser.
if (typeof globalThis !== "undefined") {
  globalThis.__harbor = {
    PALETTES, cyclePos, sleepAt, skyAt, buildScene, ferryAt, litAmount, DAY_LEN,
    auroraEnvelope, curtainActivity, curtainEdge, bridgeCableY,
  };
}