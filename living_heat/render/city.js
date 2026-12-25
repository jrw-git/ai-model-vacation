// render/city.js — the city renderers: renderLayer (the per-frame relit
// engine that paints a layer's offscreen canvas), front0, litAmount,
// drawLitWindows, drawBeacons. Verbatim moves from city.js (REFACTORING_
// MULTIFILE_PLAN Step 3b); signatures unified to take env in Step 4b (§7.4).
// Loads after
// city-build.js and destructures its dependencies at load time (§7.1), so
// the manifest order is the dependency graph.

(() => {
  "use strict";

  const { clamp, smooth, mix, rgb } = Harbor.math;
  const { ALPHA_STEPS, alphaLUT, rgbaQ, WIN_AB } = Harbor.style;

  Harbor.render = {};
  Harbor.render.city = (() => {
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
    function drawLitWindows(ctx, L, env) {
      const { darkness, sleep, t } = env;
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

    // Aircraft-warning beacons on the antenna tips, blinking; brighter after dark.
    function drawBeacons(ctx, L, env) {
      const { t, dayI } = env;
      for (const b of L.beacons) {
        const on = Math.sin(t * 1.9 + b.ph) > 0.55;
        const a = (on ? 0.85 : 0.10) * (0.55 + 0.45 * (1 - dayI));
        ctx.fillStyle = rgbaQ([255, 64, 52], a);
        ctx.fillRect(b.x - 1, b.y - 1, 3, 3);
      }
    }
    return { renderLayer, front0, litAmount, drawLitWindows, drawBeacons };
  })();
})();
