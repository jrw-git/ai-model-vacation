// render/water.js — the water renderer: drawWater (water gradient, mirror
// reflections, window glints, ferries, columns, shimmer, rain glints) and
// drawFerries. The inline water sections of drawScene moved here verbatim in
// Step 4c (REFACTORING_MULTIFILE_PLAN); drawFerries was a verbatim move from
// city.js in Step 3c, signature unified to take env in Step 4b (§7.4).
// Loads after render/city.js and destructures its dependencies at load time
// (§7.1), so the manifest order is the dependency graph.

(() => {
  "use strict";

  const { mod1, bezier3, mix, rgb } = Harbor.math;
  const { rgbaQ, drawHalo } = Harbor.style;
  const { ferryAt } = Harbor.build;
  const { litAmount } = Harbor.render.city;

  Harbor.render.water = (() => {
// The ferries. Each boat is a hull light with a bright core, a bow light
// leaning into its heading, a halo, a wake of glints that shrink and fade with
// age (sampled from its own past along the bezier), and a two-segment
// wobbling reflection beneath. The wake samples in path-time and skips any
// point whose lap has wrapped, so no streak ever spans the whole harbor.
function drawFerries(ctx, s, env) {
  const { t, night } = env; // they run day and night; the night reads them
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

// The water, the mirrored city, the window glints, the ferries, the
// traveler's column, the shimmer, the rain glints — drawScene's inline water
// sections, moved verbatim in Step 4c. The column closure moves with its
// consumer (§7.4).
function drawWater(ctx, s, env) {
  const { p, horizon, W, H } = s;
  const { t, cp, top, hor, darkness, sleep, rainI, vis } = env;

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
  drawFerries(ctx, s, env);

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
}

    return { drawFerries, drawWater };
  })();
})();
