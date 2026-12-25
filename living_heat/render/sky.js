// render/sky.js — the sky renderer: drawSky (sky gradient, stars, twilight
// glow, sun, moon), moved verbatim from drawScene's inline sections
// (REFACTORING_MULTIFILE_PLAN Step 4c). Loads after render/city.js and
// destructures its dependencies at load time (§7.1), so the manifest order
// is the dependency graph.

(() => {
  "use strict";

  const { mix, rgb } = Harbor.math;
  const { rgbaQ, drawHalo } = Harbor.style;

  Harbor.render.sky = (() => {
// The sky, the stars, the twilight glow, the sun, the moon — drawScene's
// inline sky sections, moved verbatim in Step 4c.
function drawSky(ctx, s, env) {
  const { p, horizon, W } = s;
  const { t, cp, top, mid, hor, starA, vis } = env;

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
}

    return { drawSky };
  })();
})();