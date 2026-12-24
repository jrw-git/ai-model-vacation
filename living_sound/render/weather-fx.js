// render/weather-fx.js — the weather FX renderer: drawWeatherFx (rain veil,
// rain buckets, lightning flash + bolt), moved verbatim from drawScene's
// inline sections (REFACTORING_MULTIFILE_PLAN Step 4c). s.rainBuckets stays
// scene state mutated by the renderer, never by computeEnv. Loads after
// render/water.js and destructures its dependencies at load time (§7.1), so
// the manifest order is the dependency graph.

(() => {
  "use strict";

  const { mulberry32, rgb } = Harbor.math;
  const { rgbaQ, RAIN_AB } = Harbor.style;
  const { stormSeed } = Harbor.weather;

  Harbor.render.weatherFx = (() => {
// The rain veil, the rain itself, and the lightning — drawScene's inline
// weather sections, moved verbatim in Step 4c.
function drawWeatherFx(ctx, s, env) {
  const { horizon, W, H } = s;
  const { t, rainI, flash, storm } = env;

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
}

    return { drawWeatherFx };
  })();
})();