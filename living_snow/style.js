// style.js — the style LUTs and the halo wash. Loads after math.js and
// destructures what it needs from Harbor.math at load time (§7.1), so the
// manifest order is the dependency graph.

(() => {
  "use strict";

  const { rgb } = Harbor.math;

  Harbor.style = (() => {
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
    const SNOW_AB = 16; // snowflake alpha buckets (the hush is a smaller crowd)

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

    return { ALPHA_STEPS, colorLUTs, alphaLUT, rgbaQ, WIN_AB, RAIN_AB, SNOW_AB, drawHalo };
  })();
})();