// render/water.js — the water renderer. For now, drawFerries only: the
// inline water sections of drawScene (water gradient, mirror reflections,
// window glints, columns, shimmer, rain glints) arrive here in Step 4c.
// Verbatim move from city.js (REFACTORING_MULTIFILE_PLAN Step 3c);
// signature unchanged until Step 4b. Loads after render/city.js and
// destructures its dependencies at load time (§7.1), so the manifest order
// is the dependency graph.

(() => {
  "use strict";

  const { mod1, bezier3 } = Harbor.math;
  const { rgbaQ, drawHalo } = Harbor.style;
  const { nightFactor } = Harbor.time;
  const { ferryAt } = Harbor.build;

  Harbor.render.water = (() => {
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

    return { drawFerries };
  })();
})();
