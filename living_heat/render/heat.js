// render/heat.js — the quiver, painted. Heat is the one weather that is not
// drawn as stuff falling or settling but as air TREMBLING, and the trembling
// has three movements: the HOT HORIZON GLOW (a dry warm wash stacked on the
// waterline), the QUIVER BAND (ghost strips of the nearest skyline compressed
// toward the waterline and wobbled sideways — the water mirror's technique,
// turned upward instead of down), and the RISING COLUMNS (parcels of hot air
// swimming up from the deep water, swaying wider as they climb, fading before
// they wrap). Called after drawSnowFall, before the grain — the shimmer hangs
// in the air over everything but the film.
//
// The early return on quiver ≤ 0.015 keeps the clear-sky op streams
// byte-identical to the sixteenth edition's — the quiver leaves the harbor
// exactly as it found it, then takes the air slowly. Positions are pure in
// (t, offset): every parcel's progress is a wrapped fraction of the heat
// clock, no history anywhere.

(() => {
  "use strict";

  const { mix, mod1, rgb } = Harbor.math;
  const { rgbaQ } = Harbor.style;

  Harbor.render.heat = (() => {
    function drawHeat(ctx, s, env) {
      const { quiver, heatCol, t } = env;
      if (quiver <= 0.015) return; // no shimmer, no stream — the frame stays clear
      const { W, H, horizon } = s;

      // --- 1. the hot horizon glow: the air above the waterline gathers a dry
      // warm haze, thickest AT the horizon and gone a hand's width up. One
      // gradient, one fill — the cheapest movement in the edition.
      const glow = ctx.createLinearGradient(0, horizon - H * 0.10, 0, horizon);
      glow.addColorStop(0, rgb(heatCol, 0));
      glow.addColorStop(1, rgb(heatCol, (0.16 * quiver).toFixed(3)));
      ctx.fillStyle = glow;
      ctx.fillRect(0, horizon - H * 0.10, W, H * 0.10);

      // --- 2. the quiver band: the nearest skyline, ghosted. Horizontal
      // strips sampled from the near layer's canvas and drawn compressed
      // toward the waterline (the source rect climbs `expand`× faster than
      // the destination — the skyline squeezes the way heat squeezes the
      // far shore), each strip nudged sideways by a two-sine wobble, fading
      // as it sinks toward the deck line. The water mirror's idiom
      // (render/water.js), deliberately not shared: different geometry,
      // different destination law, different sine pair — the wobble-seam
      // ruling, held for a fifth site.
      const rc = s.layers[s.layers.length - 1].canvas;
      const bandH = H * 0.05;
      const strip = 2;
      const expand = 3.5;
      for (let dy = 0; dy < bandH; dy += strip) {
        const sy0 = horizon - dy * expand - strip;
        if (sy0 < 0) continue; // the geometry cannot reach here at real sizes; the mirror guards too
        const wob = (Math.sin(t * 3.1 + dy * 0.9) * (1.2 + dy * 0.10) +
                     Math.sin(t * 5.7 + dy * 0.41) * 0.9) * quiver;
        ctx.globalAlpha = 0.12 * quiver * (1 - (dy / bandH) * 0.6);
        ctx.drawImage(rc, 0, sy0, W, strip, wob, horizon - dy - strip, W, strip);
      }
      ctx.globalAlpha = 1;

      // --- 3. the rising columns: thirty-six columns of the field, five
      // staggered parcels each. A parcel's progress runs 0 → 1 as it climbs
      // from its origin depth (pure fraction of H, below the horizon line) to
      // a hand's width above it, swaying wider as it rises (heat columns
      // braid as they climb), twinkling on the column's own breath, and
      // fading to a ghost before it wraps back to the deep — the reset hides
      // inside the fade. The tone is the shimmer's own color pulled a third
      // toward white: hot air is colorless, and what little color it has is
      // the sun's.
      const colWarm = mix(heatCol, [255, 255, 250], 0.35);
      const topY = horizon - H * 0.02;
      for (const c of s.heatField.cols) {
        const startY = c.y0 * H;
        for (let j = 0; j < 5; j++) {
          const prog = mod1(t * c.riseF - c.y0 + j * 0.2 + c.phase * 0.0318);
          const y = startY + (topY - startY) * prog;
          const x = c.x * W + Math.sin(t * c.swayS + c.phase + prog * 5) * c.swayA * (0.4 + prog);
          const twinkle = 0.55 + 0.45 * Math.sin(t * c.swayS * 2.3 + c.phase * 1.7);
          const a = 0.07 * quiver * (1 - prog * 0.75) * twinkle;
          if (a < 0.008) continue; // the faintest parcels are skipped, not drawn at zero
          ctx.fillStyle = rgbaQ(colWarm, a);
          const w = 1 + c.sz * 0.4;
          const h = 3.5 - 1.5 * prog;
          ctx.fillRect(x - w / 2, y - h, w, h);
        }
      }
    }

    return { drawHeat };
  })();
})();