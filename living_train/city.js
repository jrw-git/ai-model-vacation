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
    haze: [255, 186, 110], stars: 220 },
  { name: "sodium_amber",
    night: [[10, 6, 14], [26, 16, 26], [48, 30, 34]],
    dusk:  [[34, 20, 40], [120, 60, 60], [250, 160, 70]],
    day:   [[120, 130, 150], [180, 180, 180], [222, 212, 192]],
    sun: [255, 224, 150], moon: [235, 228, 210],
    towerN: [14, 10, 14], towerL: [122, 106, 92],
    win: [[[255, 178, 84], 7], [[255, 200, 120], 3], [[255, 150, 70], 2]],
    haze: [255, 170, 80], stars: 40 },
  { name: "neon_teal",
    night: [[3, 10, 16], [8, 26, 34], [16, 48, 54]],
    dusk:  [[20, 16, 44], [90, 40, 80], [240, 120, 110]],
    day:   [[70, 130, 140], [140, 190, 190], [212, 230, 226]],
    sun: [255, 240, 205], moon: [215, 235, 235],
    towerN: [8, 14, 18], towerL: [84, 110, 112],
    win: [[[120, 240, 230], 4], [[255, 120, 180], 3], [[220, 240, 250], 2]],
    haze: [120, 220, 210], stars: 120 },
  { name: "violet_smog",
    night: [[12, 8, 26], [30, 18, 52], [58, 36, 84]],
    dusk:  [[40, 20, 60], [130, 60, 110], [250, 150, 120]],
    day:   [[110, 110, 160], [172, 162, 200], [226, 216, 230]],
    sun: [255, 230, 180], moon: [228, 222, 240],
    towerN: [13, 10, 22], towerL: [104, 96, 124],
    win: [[[255, 170, 150], 4], [[255, 210, 130], 4], [[210, 170, 255], 2]],
    haze: [230, 150, 160], stars: 90 },
  { name: "emerald_night",
    night: [[4, 12, 10], [10, 30, 26], [20, 52, 44]],
    dusk:  [[24, 26, 40], [90, 80, 70], [240, 190, 120]],
    day:   [[90, 140, 120], [152, 192, 172], [222, 236, 222]],
    sun: [250, 246, 210], moon: [222, 238, 228],
    towerN: [8, 16, 14], towerL: [88, 116, 100],
    win: [[[210, 255, 220], 4], [[255, 230, 160], 3], [[160, 220, 200], 2]],
    haze: [180, 230, 190], stars: 150 },
  { name: "crimson_city",
    night: [[14, 4, 10], [36, 10, 24], [70, 20, 36]],
    dusk:  [[40, 10, 30], [150, 40, 50], [255, 140, 70]],
    day:   [[130, 100, 110], [192, 152, 152], [236, 206, 190]],
    sun: [255, 214, 140], moon: [240, 220, 214],
    towerN: [16, 8, 12], towerL: [120, 92, 92],
    win: [[[255, 190, 110], 5], [[255, 140, 90], 3], [[255, 220, 170], 2]],
    haze: [255, 140, 90], stars: 60 },
  { name: "slate_fog",
    night: [[10, 12, 16], [24, 28, 34], [44, 50, 58]],
    dusk:  [[30, 30, 40], [90, 80, 90], [222, 172, 130]],
    day:   [[122, 132, 142], [172, 182, 192], [216, 221, 226]],
    sun: [250, 240, 215], moon: [225, 228, 232],
    towerN: [12, 14, 18], towerL: [102, 110, 120],
    win: [[[255, 214, 150], 3], [[220, 226, 235], 2]],
    haze: [200, 205, 210], stars: 30 },
  { name: "deep_nocturne",
    night: [[2, 4, 12], [6, 12, 30], [14, 24, 52]],
    dusk:  [[20, 14, 40], [70, 40, 80], [200, 110, 90]],
    day:   [[70, 100, 150], [132, 162, 202], [206, 220, 232]],
    sun: [255, 244, 210], moon: [218, 226, 244],
    towerN: [7, 10, 20], towerL: [84, 92, 120],
    win: [[[255, 210, 140], 3], [[190, 210, 255], 3]],
    haze: [150, 160, 220], stars: 420 },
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
// Fractional part, wrapped into [0,1) for negative inputs too. Every clock
// in the engine — the day, the storm, the ferries' laps — normalizes with
// this one expression, so no clock can disagree about where a lap begins.
const mod1 = (x) => ((x % 1) + 1) % 1;
const mix = (c1, c2, t) => [
  Math.round(lerp(c1[0], c2[0], t)),
  Math.round(lerp(c1[1], c2[1], t)),
  Math.round(lerp(c1[2], c2[2], t)),
];
const rgb = (c, a) =>
  a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---------------------------------------------------------------- style LUTs
// Canvas parses a style string on every assignment, and a night city hands it
// thousands per frame — one freshly-built `rgba(...)` string per lit window,
// per star, per drop. Every hot loop quantizes anyway, so each colour gets a
// lazily-built table of pre-formatted rgba strings — one per 1/512 of
// opacity — and the loops hand the canvas a string it already owns. The
// quantization is under half a percent of opacity: the eye cannot see it, the
// op stream can (deliberately, once).
const ALPHA_STEPS = 512;
const colorLUTs = new Map();
function alphaLUT(c) {
  const key = c[0] * 65536 + c[1] * 256 + c[2];
  let lut = colorLUTs.get(key);
  if (!lut) {
    lut = new Array(ALPHA_STEPS + 1);
    for (let i = 0; i <= ALPHA_STEPS; i++) {
      lut[i] = `rgba(${c[0]},${c[1]},${c[2]},${(i / ALPHA_STEPS).toFixed(3)})`;
    }
    colorLUTs.set(key, lut);
  }
  return lut;
}
function rgbaQ(c, a) {
  const q = a <= 0 ? 0 : a >= 1 ? ALPHA_STEPS : Math.round(a * ALPHA_STEPS);
  return alphaLUT(c)[q];
}

// Batched-fill alpha buckets: facade windows and rain drops are gathered into
// (colour, alpha-bucket) lists so one style assignment covers a whole bucket
// instead of every item in it.
const WIN_AB = 64;  // facade window alpha buckets
const RAIN_AB = 24; // rain alpha buckets, per line-width

// ---------------------------------------------------------------- the day
// One full day lasts DAY_LEN seconds. Phase 0 is midnight, 0.25 sunrise-ish,
// 0.5 noon, 0.75 sunset-ish. The sun's altitude is a cosine; its x sweeps
// left-to-right while it is up; the moon runs the opposite half-cycle.
const DAY_LEN = 240;

function cyclePos(s, t) {
  const phase = mod1(t / DAY_LEN);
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

// ---------------------------------------------------------------- the weather
// A storm cell sweeps left-to-right on its own clock, independent of the day.
// Each scene carries an offset, so the eight cities are rained on at different
// hours of the sweep; the geometry never changes, only the sky.
const STORM_LEN = 160; // seconds per sweep

function stormAt(t, offset) {
  const ph = mod1(t / STORM_LEN + offset);
  const d = Math.abs(ph - 0.5);
  return {
    ph,
    cx: -0.2 + 1.4 * ph, // cell centre, in screen fractions
    rainI: smooth(clamp(1 - d / 0.34, 0, 1)),
  };
}

// The lightning's salt: the storm's offset stretched by 997, so the strike
// schedule and the bolt's RNG agree on one number. One expression, three
// consumers — the flash, the bolt, and the debug HUD.
function stormSeed(s) { return s.stormOffset * 997; }

// Lightning: a deterministic pseudo-random strike schedule. While the cell is
// overhead, each 8-second slot either holds or fires (a hash of the slot), and
// a strike is a double flicker — a hard flash, a softer echo — decaying in
// well under a second. Same t, same strike, every time; a storm you can
// regenerate is a storm you can come back to.
function lightningAt(t, rainI, seed) {
  if (rainI < 0.45) return 0;
  const slot = Math.floor(t / 8);
  const r = Math.abs(Math.sin(slot * 12.9898 + seed * 0.78233) * 43758.5453) % 1;
  if (r < 0.5) return 0;
  const local = t - slot * 8;
  if (local > 1.1) return 0;
  const f1 = Math.max(0, 1 - local * 7);                       // the hard flash
  const f2 = 0.7 * Math.max(0, 1 - Math.abs(local - 0.26) * 9); // the echo
  const f3 = 0.30 * Math.max(0, 1 - local / 1.1);              // cloud afterglow
  return Math.min(1, f1 + f2 + f3) * smooth(clamp((rainI - 0.45) / 0.3, 0, 1));
}

// ---------------------------------------------------------------- the bridge
// The catenary of the main cable at span parameter u (0 at the left tower,
// 1 at the right): a parabola through the two tower tops with its lowest
// point at midspan. Pure in (bridge, u) — the same discipline the storm's
// lightning held to, because a cable you cannot
// regenerate is a cable you cannot witness.
function bridgeCableY(b, u) {
  const mid = (b.topA + b.topB) / 2;
  return lerp(b.topA, b.topB, u) + (b.cableMid - mid) * 4 * u * (1 - u);
}

// ---------------------------------------------------------------- the train
// One track, one train, a ninety-second headway. The schedule is pure in t:
// cycle n = floor(t/90 + offset), and within a cycle the train is on the
// span for the first 62% of it while the span holds its breath for the rest.
// Direction alternates with the cycle number — left-to-right, then
// right-to-left, forever. Same t, same train: the bridge's discipline,
// applied to a timetable.
const TRAIN_LEN = 90;      // seconds per cycle
const TRAIN_ACTIVE = 0.62; // fraction of a cycle the train is on the span

function trainAt(t, offset) {
  const u = t / TRAIN_LEN + offset;
  const n = Math.floor(u);
  const ph = u - n;
  const active = ph < TRAIN_ACTIVE;
  const dir = ((n % 2) + 2) % 2 === 0 ? 1 : -1;
  return { active, n, ph, dir, p: active ? ph / TRAIN_ACTIVE : -1 };
}

// Where the train's centre sits, as a fraction of W, at path parameter p.
// Pure fractions of the frame — the resolution lesson, once more.
function trainCenterFrac(tr, lenFrac) {
  const m = lenFrac + 0.05; // offscreen margins on both sides
  return tr.dir === 1 ? lerp(-m, 1 + m, tr.p) : lerp(1 + m, -m, tr.p);
}

// The deck lights' politeness: lights under the train dim as it passes, the
// way deck lights yield to what runs over them. Pure in its inputs, so the
// test can prove the deck makes way without a single pixel.
function deckLightDim(x, trCx, trHalf) {
  if (trCx === null || trCx === undefined) return 1;
  const infl = clamp(1 - Math.abs(x - trCx) / (trHalf + 34), 0, 1);
  return 1 - 0.68 * smooth(infl);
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

  // The weather. The drops and glints are drawn from the tail of the geometry
  // RNG, after every piece of the city, so the skyline stays bit-identical to
  // the harbor edition — only the sky gains a visitor.
  // The storm's clock, though, keeps a seed stream of its own, not the tail of
  // the geometry RNG: window size changes how many buildings — and therefore
  // how many rng() calls — come before the weather, and a witness time that
  // only works at one resolution is no witness time at all.
  const stormOffset = mulberry32(7000 + index * 97)();
  const drops = [];
  for (let i = 0; i < 420; i++) {
    const depth = 0.35 + rng() * 0.65; // 0 far, 1 close to the "camera"
    drops.push({
      x: rng() * W,
      y: rng() * H,
      len: (14 + rng() * 20) * depth,
      speed: (430 + rng() * 380) * depth,
      slant: 0.16 + rng() * 0.10, // the wind's lean
      depth,
    });
  }
  const rainGlints = [];
  for (let i = 0; i < 130; i++) {
    rainGlints.push({
      x: rng() * W,
      y: horizon + 4 + rng() * (H - horizon - 8),
      w: 2 + rng() * 5,
      phase: rng() * Math.PI * 2,
      speed: 3 + rng() * 5,
    });
  }

  // The bridge. Foreground architecture: a suspension span crossing the whole
  // frame, deck lights running along the girder, an aviation beacon sweeping
  // on each tower top. Built from a seed stream of its own (the storm's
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

  // The train. The bridge finally carries something: a single train on a
  // ninety-second headway, from a seed stream of its own (the bridge's
  // lesson, applied to a timetable), every parameter a pure fraction of W
  // and H — the same train at any window size.
  const trainRng = mulberry32(9400 + index * 139);
  const train = {
    offset: trainRng(),
    lenFrac: 0.14 + trainRng() * 0.06,     // train length, fraction of W
    bodyFrac: 0.016 + trainRng() * 0.004, // body height, fraction of H
  };

  return {
    p, horizon, layers, stars, shimmer, fog, ferries, W, H,
    sunR, moonR, stormOffset, drops, rainGlints, bridge, train,
  };
}

// The cubic bezier's Bernstein blend at parameter u. One evaluator, two
// consumers — the ferry's position and its wake must never disagree about
// the curve they both read.
const bezier3 = (a, c, d, e, u) => {
  const mt = 1 - u;
  return mt * mt * mt * a + 3 * mt * mt * u * c + 3 * mt * u * u * d + u * u * u * e;
};

// Position of a ferry along its bezier at time t. Returns the point plus the
// raw path parameter, which the wake uses to detect a lap boundary.
function ferryAt(f, t) {
  const raw = t / f.period + f.offset;
  const u = mod1(raw);
  return {
    x: bezier3(f.p0.x, f.p1.x, f.p2.x, f.p3.x, u),
    y: bezier3(f.p0.y, f.p1.y, f.p2.y, f.p3.y, u),
    u, raw,
  };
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

  // Windows grouped by colour, each group carrying pre-allocated alpha
  // buckets: drawLitWindows sets one style per bucket instead of one per
  // window. Map insertion order is deterministic, so the grouping is too.
  const byColor = new Map();
  for (const wd of windows) {
    let g = byColor.get(wd.c);
    if (!g) {
      g = { c: wd.c, ws: [], buckets: Array.from({ length: WIN_AB }, () => []) };
      byColor.set(wd.c, g);
    }
    g.ws.push(wd);
  }

  return { depth, towers, windows, beacons, groups: [...byColor.values()], canvas: null, lightKey: null };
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

// The night factor every light on the frame shares: lights run day and night,
// but the night reads them. One expression, three consumers — the ferries,
// the bridge, and the train must never disagree about how dark it is.
function nightFactor(dayI) { return 0.30 + 0.70 * (1 - dayI); }

// A light is only a light if it has a core and company — the eighth shift's
// lesson. The halo half of that company: a radial wash from the light's
// colour down to nothing, laid under the core. Same wash wherever a light
// bleeds into the air: the twilight pooling at the sun's feet, the ferry's
// lantern, the beacon's cap, the train's head.
function drawHalo(ctx, x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgb(col, a.toFixed(3)));
  g.addColorStop(1, rgb(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------------------------------------------------------------- renderer
function drawScene(ctx, s, t, grainPattern) {
  const { p, horizon, W, H } = s;
  const cp = cyclePos(s, t);
  let [top, mid, hor] = skyAt(cp.alt, p);

  const dayI = clamp(cp.alt * 2.2, 0, 1);            // 0 night → 1 full day
  const warm = clamp(1 - Math.abs(cp.alt) * 3.5, 0, 1); // golden-hour strength
  // The weather: while the cell is overhead the sky slate-darkens, the sun
  // and moon are swallowed, the stars drown, and the windows kindle EARLY —
  // the city reads the darkening sky before the calendar says it is night.
  const storm = stormAt(t, s.stormOffset);
  const rainI = storm.rainI;
  const flash = lightningAt(t, rainI, stormSeed(s));
  const stormCol = mix([12, 15, 24], [96, 104, 118], dayI);
  if (rainI > 0.01) {
    top = mix(top, stormCol, 0.55 * rainI);
    mid = mix(mid, stormCol, 0.50 * rainI);
    hor = mix(hor, stormCol, 0.45 * rainI);
  }
  const darkness = clamp((0.10 - cp.alt) * 2.8 + 0.30 * rainI, 0, 1);
  const sleep = sleepAt(cp.phase);                     // small-hours dimming
  const starA = clamp((0.02 - cp.alt) * 3, 0, 1) * (1 - 0.92 * rainI);
  const sunX = cp.sun.on ? cp.sun.x : W * 0.5;
  const vis = 1 - 0.85 * rainI; // how much of the sun and moon the clouds allow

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
      ctx.fillStyle = rgbaQ([255, 255, 240], a);
      ctx.fillRect(st.x, st.y, st.s, st.s);
    }
  }

  // --- twilight glow pooling where the sun lives
  if (cp.alt > -0.30 && cp.alt < 0.35 && cp.sun.on) {
    const gr = W * 0.55;
    const gy = horizon * 0.99;
    drawHalo(ctx, cp.sun.x, gy, gr, p.sun, 0.30 * vis * (1 - Math.abs(cp.alt) / 0.35));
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

  // --- wet-facade sheen: while it rains the whole city band gathers a low
  // cool gloss near the water, the way wet stone does
  if (rainI > 0.02) {
    const sheen = ctx.createLinearGradient(0, horizon * 0.25, 0, horizon);
    sheen.addColorStop(0, rgb(stormCol, 0));
    sheen.addColorStop(1, rgb(mix(stormCol, [205, 220, 240], 0.5), (0.16 * rainI).toFixed(3)));
    ctx.fillStyle = sheen;
    ctx.fillRect(0, horizon * 0.25, W, horizon * 0.75);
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
        ctx.fillStyle = rgbaQ(wd.c, 0.16 * al);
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
      ctx.fillStyle = rgbaQ(col, strength * (1 - depth * 0.8) * (0.4 + 0.6 * flick));
      ctx.fillRect(cx - width / 2 + jitter, y, width, 3.5);
    }
  };
  if (cp.sun.on) column(cp.sun.x, p.sun, 0.12 * vis);
  if (cp.moon.on) column(cp.moon.x, p.moon, 0.09 * vis);

  // --- shimmer streaks
  for (const sh of s.shimmer) {
    const a = 0.05 + 0.10 * Math.max(0, Math.sin(t * sh.speed + sh.phase));
    ctx.fillStyle = rgbaQ([255, 255, 250], a);
    const dx = Math.sin(t * 0.3 + sh.phase) * 6;
    ctx.fillRect(sh.x + dx, sh.y, sh.len, 1);
  }

  // --- rain glints: the harbor pocks and sparkles where drops land
  if (rainI > 0.05) {
    for (const g of s.rainGlints) {
      const fl = Math.max(0, Math.sin(t * g.speed + g.phase));
      const a = 0.18 * rainI * fl * fl;
      if (a < 0.012) continue;
      const wob = Math.sin(t * 2.2 + g.phase) * 2;
      ctx.fillStyle = rgbaQ([214, 226, 244], a);
      ctx.fillRect(g.x + wob, g.y, g.w, 1);
    }
  }

  // --- the rain veil: a thin cool wash over the whole frame, denser toward
  // the ground — the storm's air, so even a still frame reads as weather
  if (rainI > 0.02) {
    const veil = ctx.createLinearGradient(0, 0, 0, H);
    veil.addColorStop(0, rgb([150, 164, 188], (0.05 * rainI).toFixed(3)));
    veil.addColorStop(1, rgb([150, 164, 188], (0.10 * rainI).toFixed(3)));
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, W, H);
  }

  // --- the rain itself: streaks on the "camera", slanted by the wind,
  // nearer drops longer, faster, brighter, and thick enough to see.
  // Batched into one path per (line-width, alpha bucket): the storm's 420
  // drops cost a few dozen strokes instead of 420, each stroke wearing one
  // pre-built style instead of one freshly-built string.
  if (rainI > 0.02) {
    const buckets = s.rainBuckets ?? (s.rainBuckets = Array.from({ length: RAIN_AB * 2 }, () => []));
    for (const b of buckets) b.length = 0;
    for (const d of s.drops) {
      const a = (0.13 + 0.32 * d.depth) * rainI;
      const bi = Math.min(RAIN_AB - 1, Math.floor((a / 0.45) * RAIN_AB));
      buckets[(d.depth > 0.72 ? RAIN_AB : 0) + bi].push(d);
    }
    for (let bi = 0; bi < buckets.length; bi++) {
      const list = buckets[bi];
      if (list.length === 0) continue;
      ctx.strokeStyle = rgbaQ([198, 212, 234], (((bi % RAIN_AB) + 0.5) / RAIN_AB) * 0.45);
      ctx.lineWidth = bi < RAIN_AB ? 1 : 2;
      ctx.beginPath();
      for (const d of list) {
        const y = ((d.y + t * d.speed) % (H + 40)) - 20;
        const x = ((d.x + t * d.speed * d.slant) % (W + 60)) - 30;
        ctx.moveTo(x, y);
        ctx.lineTo(x - d.len * d.slant, y - d.len);
      }
      ctx.stroke();
    }
  }

  // --- lightning: a double flicker in the cloud deck when the cell is overhead
  if (flash > 0.01) {
    ctx.fillStyle = `rgba(222,230,252,${(0.14 * flash).toFixed(3)})`;
    ctx.fillRect(0, 0, W, horizon);
    const lx = storm.cx * W;
    const lg = ctx.createRadialGradient(lx, horizon * 0.22, 0, lx, horizon * 0.22, W * 0.32);
    lg.addColorStop(0, `rgba(240,244,255,${(0.32 * flash).toFixed(3)})`);
    lg.addColorStop(1, "rgba(240,244,255,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(lx - W * 0.32, 0, W * 0.64, horizon * 0.55);
    // The bolt itself: a jagged deterministic polyline from the cloud deck to
    // the rooftops, drawn while the flash is still hard. Same slot, same bolt —
    // the strike is a place, not an accident.
    if (flash > 0.25) {
      const slot = Math.floor(t / 8);
      const brng = mulberry32((slot * 2654435761 + Math.floor(stormSeed(s)) * 40503) >>> 0);
      const y0 = horizon * 0.16, y1 = horizon * 0.98;
      const n = 7;
      ctx.beginPath();
      ctx.moveTo(lx + (brng() - 0.5) * W * 0.02, y0);
      for (let k = 1; k <= n; k++) {
        const fy = y0 + (y1 - y0) * (k / n);
        const fx = lx + (brng() - 0.5) * W * 0.05 * (1 - (k / n) * 0.4);
        ctx.lineTo(fx, fy);
      }
      ctx.strokeStyle = `rgba(238,242,255,${(0.6 * flash).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = `rgba(210,220,250,${(0.2 * flash).toFixed(3)})`; // halo along the same path
      ctx.lineWidth = 7;
      ctx.stroke();
    }
  }

  // --- the train: the bridge's cargo. Computed once and shared by the deck
  // (whose lights make way for it) and the draw (which carries it across).
  const tr = trainAt(t, s.train.offset);
  const trCx = tr.active ? trainCenterFrac(tr, s.train.lenFrac) * W : null;
  drawBridge(ctx, s, t, dayI, hor, trCx);
  drawTrain(ctx, s, t, dayI, tr);

  // --- film grain (drifting tile) + vignette
  // The drift is a pure function of t — the lightning's slot-hash trick, one
  // more time — so two frames at the same t carry the same grain. The witness
  // contract extends to the film itself: same t, same frame, every time.
  const gSlot = Math.floor(t * 60);
  const gx = Math.abs(Math.sin(gSlot * 12.9898) * 43758.5453) % 1;
  const gy = Math.abs(Math.sin(gSlot * 78.233) * 43758.5453) % 1;
  ctx.save();
  ctx.translate(-Math.floor(gx * 160), -Math.floor(gy * 160));
  ctx.fillStyle = grainPattern;
  ctx.fillRect(0, 0, W + 160, H + 160);
  ctx.restore();

  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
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
  // Gather into per-colour, per-alpha-bucket lists — the style is then set
  // once per bucket instead of once per window. Windows within a layer never
  // overlap, so bucket order is pixel-identical to window order; the only
  // delta is the alpha quantization, under 1/128 of opacity.
  for (const g of L.groups) {
    for (let bi = 0; bi < WIN_AB; bi++) g.buckets[bi].length = 0;
    for (const wd of g.ws) {
      const al = litAmount(wd, darkness, sleep, t);
      if (al <= 0.03) continue;
      g.buckets[Math.min(WIN_AB - 1, Math.floor(al * WIN_AB))].push(wd);
    }
  }
  for (const g of L.groups) {
    const lut = alphaLUT(g.c);
    for (let bi = 0; bi < WIN_AB; bi++) {
      const list = g.buckets[bi];
      if (list.length === 0) continue;
      ctx.fillStyle = lut[Math.round(((bi + 0.5) / WIN_AB) * ALPHA_STEPS)];
      for (const wd of list) ctx.fillRect(wd.x, wd.y, wd.w, wd.h);
    }
  }
}

// The ferries. Each boat is a hull light with a bright core, a bow light
// leaning into its heading, a halo, a wake of glints that shrink and fade with
// age (sampled from its own past along the bezier), and a two-segment
// wobbling reflection beneath. The wake samples in path-time and skips any
// point whose lap has wrapped, so no streak ever spans the whole harbor.
function drawFerries(ctx, s, t, dayI) {
  const night = nightFactor(dayI); // they run day and night; the night reads them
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
      const u = mod1(raw);
      if (u > pos.u) continue; // wrapped around; the lap boundary is not a streak
      const wx = bezier3(f.p0.x, f.p1.x, f.p2.x, f.p3.x, u);
      const wy = bezier3(f.p0.y, f.p1.y, f.p2.y, f.p3.y, u);
      const age = k / 15;
      const a = 0.22 * night * Math.pow(1 - age, 1.6);
      const w = age < 0.35 ? 3 : 2; // the near wake is broad foam, the far wake narrows
      ctx.fillStyle = rgbaQ(col, a);
      ctx.fillRect(wx - hsign * w * 0.5, wy + 1.5, w, 1);
    }

    // the boat itself: halo, hull light with a hot core, and a bow light
    drawHalo(ctx, pos.x, pos.y, 14, col, 0.30 * night);
    ctx.fillStyle = rgbaQ(col, 0.60 + 0.40 * night);
    ctx.fillRect(pos.x - 2, pos.y - 1, 4, 2);
    ctx.fillStyle = rgbaQ([255, 255, 240], 0.35 + 0.35 * night);
    ctx.fillRect(pos.x - 1, pos.y - 1, 2, 1); // the hot core of the cabin light
    ctx.fillStyle = rgbaQ(col, 0.30 * night);
    ctx.fillRect(pos.x + hsign * 5, pos.y, 1, 1); // bow light, leaning ahead

    // reflection: two wobbling segments, the lower one out of phase, so the
    // glimmer breaks up the way light does on moving water
    const wob = Math.sin(t * 2.1 + pos.x * 0.13 + f.offset * 9) * 2;
    ctx.fillStyle = rgbaQ(col, 0.22 * night);
    ctx.fillRect(pos.x - 1 + wob, pos.y + 2, 2, 6);
    ctx.fillStyle = rgbaQ(col, 0.12 * night);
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
function drawBridge(ctx, s, t, dayI, hor, trCx) {
  const { W, p } = s;
  const b = s.bridge;
  const night = nightFactor(dayI); // lights run day and night; the night reads them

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
    ctx.fillStyle = rgbaQ(mix(p.haze, [255, 255, 255], 0.4), 0.16 * night);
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
        ctx.fillStyle = rgbaQ(warm0(p), 0.18 * flood);
        ctx.fillRect(tx - braceW / 2 - 2, y - 1, 6, 4);
        ctx.fillRect(tx + braceW / 2 - 4, y - 1, 6, 4);
        ctx.fillStyle = rgbaQ(warm0(p), flood);
        ctx.fillRect(tx - braceW / 2, y, 2, 2);
        ctx.fillRect(tx + braceW / 2 - 2, y, 2, 2);
      }
    }

    // the aviation beacon: a red sweep with a halo, brighter after dark —
    // the same language as the towers' antenna beacons, one scale up
    const on = Math.sin(t * 1.5 + ph) > 0.35;
    const ba = (on ? 0.9 : 0.12) * (0.5 + 0.5 * (1 - dayI));
    if (on) drawHalo(ctx, tx, top - 3, 16, [255, 70, 55], 0.5 * ba);
    ctx.fillStyle = rgbaQ([255, 64, 52], ba);
    ctx.fillRect(tx - 1.5, top - 4.5, 3, 3);

    // the beacon's share of the harbor: a red wobbling reflection
    if (on && night > 0.4) {
      for (let k = 0; k < 3; k++) {
        const ry = b.deckY + 10 + k * 9;
        if (ry > s.H - 4) break;
        const wob = Math.sin(t * 1.9 + k * 1.3 + ph) * (2 + k);
        ctx.fillStyle = rgbaQ([255, 64, 52], 0.14 * night * (1 - k * 0.28));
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
  const trHalf = s.train.lenFrac * W * 0.5;
  for (let x = 8; x < W - 4; x += b.lightEvery) {
    // a slow breath travels along the deck — lights kindling in sequence,
    // like the city waking block by block — and the lights under a passing
    // train dim to let it run
    const travel = 0.75 + 0.25 * Math.sin(t * 0.9 - x * 0.012 + b.lightPhase);
    const dim = deckLightDim(x, trCx, trHalf);
    const a = (0.40 + 0.55 * night) * travel * dim;
    // the eighth shift's lesson, applied to architecture: a light is only a
    // light if it has a core, a halo, and company
    ctx.fillStyle = rgbaQ(warm, 0.16 * a);
    ctx.fillRect(x - 3, b.deckY - 3, 6, 4);
    ctx.fillStyle = rgbaQ(warm, a);
    ctx.fillRect(x - 1, b.deckY - 2, 2, 2);
    // and the harbor's share: a two-segment wobbling reflection, the ferries'
    // own language, spoken by fixed lights — dimmed with the light above it
    const wob = Math.sin(t * 1.7 + x * 0.11) * 2;
    ctx.fillStyle = rgbaQ(warm, 0.14 * night * travel * dim);
    ctx.fillRect(x - 1 + wob, b.deckY + 5, 2, 5);
    ctx.fillStyle = rgbaQ(warm, 0.08 * night * travel * dim);
    ctx.fillRect(x - 1 - wob, b.deckY + 12, 2, 4);
  }
}

// The train. A dark body riding the girder, a ribbon of warm windows each
// with a faint breath of its own, a white head with a halo leaning into the
// run, a red tail behind. Drawn after the bridge, over the deck — the deck
// lights have already made way. At night the harbor wears its share: a
// moving smear of warm light under the girder, wobbling like every other
// reflection in this harbor.
function drawTrain(ctx, s, t, dayI, tr) {
  if (!tr.active) return;
  const { W, H, p } = s;
  const b = s.bridge;
  const night = nightFactor(dayI);
  const cx = trainCenterFrac(tr, s.train.lenFrac) * W;
  const len = s.train.lenFrac * W;
  const bodyH = s.train.bodyFrac * H;
  const bodyTop = b.deckY - 5 - bodyH; // it rides on the railing line
  const sil = mix([7, 9, 13], [42, 46, 54], dayI);
  const warm = warm0(p);
  const midY = bodyTop + bodyH * 0.5;
  const headX = cx + tr.dir * len * 0.5;
  const tailX = cx - tr.dir * len * 0.5;

  // the body: a dark slab with a lighter roof line, so the silhouette has a
  // top edge the way every foreground thing here does
  ctx.fillStyle = rgb(sil, 0.96);
  ctx.fillRect(cx - len / 2, bodyTop, len, bodyH);
  ctx.fillStyle = rgb(mix(sil, [255, 252, 240], 0.12), 0.8);
  ctx.fillRect(cx - len / 2, bodyTop, len, 1);

  // the ribbon of windows: evenly spaced, warm, each breathing faintly on
  // its own phase so the run reads as occupied rather than printed
  const winW = 4;
  const winH = Math.max(3, bodyH * 0.36);
  const every = Math.max(7, W * 0.0062);
  const winY = bodyTop + (bodyH - winH) * 0.55;
  const nWin = Math.floor((len - 12) / every);
  for (let k = 0; k <= nWin; k++) {
    const x = cx - len / 2 + 6 + k * every;
    if (x > cx + len / 2 - 9) break;
    const breath = 0.75 + 0.25 * Math.sin(t * 2.2 + k * 1.7);
    const a = (0.35 + 0.55 * night) * breath;
    ctx.fillStyle = rgbaQ(warm, a);
    ctx.fillRect(x, winY, winW, winH);
  }

  // the head: a white-hot light with a halo, leaning into the run — the
  // eighth shift's lesson again: a light is only a light with core and company
  drawHalo(ctx, headX, midY, 18, [255, 250, 230], 0.40 * night);
  ctx.fillStyle = rgbaQ([255, 252, 240], 0.50 + 0.50 * night);
  ctx.fillRect(headX - 1.5, midY - 1.5, 3, 3);

  // the tail: red, dimmer, behind the run — railways keep their colors
  ctx.fillStyle = rgbaQ([255, 64, 52], 0.35 + 0.40 * night);
  ctx.fillRect(tailX - 1, midY - 1, 2, 2);

  // the harbor's share: a moving smear under the girder — the train's own
  // reflection, broken by the water like everything else in this harbor
  if (night > 0.35) {
    const smearEvery = Math.max(10, W * 0.009);
    for (let x = cx - len / 2; x <= cx + len / 2; x += smearEvery) {
      const wob = Math.sin(t * 2.4 + x * 0.09) * 2.5;
      const a = 0.10 * night * (0.6 + 0.4 * Math.sin(t * 1.8 + x * 0.13));
      if (a <= 0.01) continue;
      ctx.fillStyle = rgbaQ(warm, a);
      ctx.fillRect(x + wob, b.deckY + 6, 3, 5);
      ctx.fillStyle = rgbaQ(warm, a * 0.55);
      ctx.fillRect(x - wob, b.deckY + 13, 2, 4);
    }
  }
}

// Aircraft-warning beacons on the antenna tips, blinking; brighter after dark.
function drawBeacons(ctx, L, t, dayI) {
  for (const b of L.beacons) {
    const on = Math.sin(t * 1.9 + b.ph) > 0.55;
    const a = (on ? 0.85 : 0.10) * (0.55 + 0.45 * (1 - dayI));
    ctx.fillStyle = rgbaQ([255, 64, 52], a);
    ctx.fillRect(b.x - 1, b.y - 1, 3, 3);
  }
}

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
      const st = stormAt(t, scenes[current].stormOffset);
      const fl = lightningAt(t, st.rainI, stormSeed(scenes[current]));
      const trDbg = trainAt(t, scenes[current].train.offset);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "15px monospace";
      ctx.fillText(`t=${t.toFixed(3)}  rainI=${st.rainI.toFixed(3)}  flash=${fl.toFixed(3)}  train=${trDbg.active ? trDbg.p.toFixed(2) : "off"}`, 12, 22);
    }
    requestAnimationFrame(frame);
  }

  resizeNow();
  show(sceneFromLocation());
  prev = -1; // first scene appears without a fade from nothing
  requestAnimationFrame(frame);
})();

// Test hook: the pure-math parts of the engine, for the headless invariant
// test to poke at directly. Harmless in the browser.
if (typeof globalThis !== "undefined") {
  globalThis.__harbor = {
    PALETTES, cyclePos, sleepAt, skyAt, buildScene, ferryAt, litAmount, DAY_LEN,
    stormAt, lightningAt, STORM_LEN, bridgeCableY,
    trainAt, trainCenterFrac, deckLightDim, TRAIN_LEN, TRAIN_ACTIVE,
    mod1, bezier3, stormSeed, stats: STATS,
  };
}