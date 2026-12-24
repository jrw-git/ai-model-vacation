// render/fog.js — drawFogBank: the swallow. The fog river, painted. Loads
// after render/weather-fx.js and before render/scene.js, and destructures its
// dependencies at load time (§7.1), so the manifest order is the dependency
// graph.
//
// The bank is drawn AFTER the bridge and the train — that ordering is the
// whole edition: the fog swallows the crossing. Everything the thirteenth
// shift built (the deck lights, the beacons, the head and tail, the smear)
// still draws exactly as it did; the river simply arrives over the top of it,
// the way weather does. The one light laid back over the milk is the train's
// head, when the run is on the span and the river is thick: fog does not
// erase a headlight, it turns it into the only light in the harbor.

(() => {
  "use strict";

  const { mix, rgb } = Harbor.math;
  const { nightFactor } = Harbor.time;
  const { drawHalo } = Harbor.style;

  Harbor.render.fog = (() => {
    // The band geometry lives on the scene (s.fogBank.bands, built from the
    // 9800 + index·149 seed stream) as pure fractions of H; the drift is a
    // pure function of t — the static haze bands' own language (a slow sine
    // sway, no wrap), spoken slower and wider, because a river moves.
    function drawFogBank(ctx, s, env) {
      const { W, H, horizon } = s;
      const { t, dayI, fogI, fogCol } = env;
      if (fogI < 0.02) return; // no fog, no fog — the early return keeps the
      // clear-sky op stream identical to the thirteenth edition's

      // --- the bands: high wisp over the skyline, the swallowing band across
      // the skyline base and the deck, and the low settle over the water.
      // Each is a vertical gradient — clear at its edges, densest at its core
      // — sliding sideways on its own slow sine. One-shot gradients may carry
      // rgba() per the style convention; these are per-frame but one per band.
      for (const b of s.fogBank.bands) {
        const drift = Math.sin(t * b.speed + b.phase) * W * b.drift;
        const y = b.y * H;
        const h = b.h * H;
        const a = b.a * fogI;
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, rgb(fogCol, 0));
        g.addColorStop(0.5, rgb(fogCol, a));
        g.addColorStop(1, rgb(fogCol, 0));
        ctx.fillStyle = g;
        ctx.fillRect(drift - W * 0.08, y, W * 1.16, h);
      }

      // --- the wash: one soft gradient from below the skyline down to the
      // frame's bottom edge, unifying the bands with the water and the far
      // shore into one river instead of three stripes
      const wy = horizon * 0.55;
      const wash = ctx.createLinearGradient(0, wy, 0, H);
      wash.addColorStop(0, rgb(fogCol, 0));
      wash.addColorStop(1, rgb(fogCol, 0.15 * fogI));
      ctx.fillStyle = wash;
      ctx.fillRect(0, wy, W, H - wy);

      // --- the head through the milk: when the river is thick and a train is
      // on the span after dark, its headlight blooms over the fog — core and
      // company, the eighth shift's lesson, now with the weather as the
      // company's audience. The geometry mirrors drawTrain's (bodyTop =
      // deckY − 5 − bodyH; midY = bodyTop + bodyH/2; headX = cx + dir·len/2)
      // — deliberately recomputed, not shared: drawTrain owns its body, and
      // the wobble-seam ruling (render/scene.js) says a two-line mirror beats
      // a ten-parameter helper.
      const night = nightFactor(dayI);
      if (env.tr.active && fogI > 0.25 && night > 0.4) {
        const b = s.bridge;
        const len = s.train.lenFrac * W;
        const bodyH = s.train.bodyFrac * H;
        const midY = b.deckY - 5 - bodyH * 0.5;
        const headX = env.trCx + env.tr.dir * len * 0.5;
        drawHalo(ctx, headX, midY, Math.max(40, W * 0.05), [255, 250, 230], 0.19 * fogI * night);
      }
    }

    return { drawFogBank };
  })();
})();