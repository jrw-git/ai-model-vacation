// math.js — the engine's pure math and color helpers, plus the one and only
// top-level statement in the manifest: the globalThis.Harbor bootstrap
// (REFACTORING_MULTIFILE_PLAN §7.1). Loads first; every other file
// destructures its dependencies from Harbor.* at load time, so a load-order
// mistake fails loudly here, at load, never at the first frame.

globalThis.Harbor = {};

Harbor.math = (() => {
  "use strict";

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

  // The cubic bezier's Bernstein blend at parameter u. One evaluator, two
  // consumers — the ferry's position and its wake must never disagree about
  // the curve they both read.
  const bezier3 = (a, c, d, e, u) => {
    const mt = 1 - u;
    return mt * mt * mt * a + 3 * mt * mt * u * c + 3 * mt * u * u * d + u * u * u * e;
  };

  return { mulberry32, lerp, clamp, smooth, mod1, mix, rgb, bezier3 };
})();