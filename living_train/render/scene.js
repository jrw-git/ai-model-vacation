// render/scene.js — drawScene, the frame orchestrator, moved verbatim from
// city.js (REFACTORING_MULTIFILE_PLAN Step 3c) with its closures drawFog and
// column intact, plus computeEnv (Step 4a, §7.3): every per-frame scalar
// drawScene derives inline, computed once as a flat pure env. drawScene does
// not consume env yet (Step 4b wires it in), and the inline sections (sky /
// water / weather-fx) extract in Step 4c. Loads after render/city.js,
// render/bridge.js, render/water.js and destructures its dependencies at load
// time (§7.1), so the manifest order is the dependency graph.

(() => {
  "use strict";

  const { mulberry32, clamp, mix, rgb } = Harbor.math;
  const { rgbaQ, drawHalo, RAIN_AB } = Harbor.style;
  const { cyclePos, skyAt, sleepAt, nightFactor, trainAt, trainCenterFrac } = Harbor.time;
  const { stormAt, lightningAt, stormSeed } = Harbor.weather;
  const { renderLayer, drawLitWindows, drawBeacons, litAmount } = Harbor.render.city;
  const { drawFerries } = Harbor.render.water;
  const { drawBridge, drawTrain } = Harbor.render.bridge;

  Harbor.render.scene = (() => {
// ---------------------------------------------------------------- env
// computeEnv (REFACTORING_MULTIFILE_PLAN Step 4a, §7.3): every per-frame
// scalar drawScene derives inline, computed once as a flat object. Pure in
// (s, t): it reads the scene and never writes — all scene mutation (layer
// canvases, the lightKey cache, rain buckets) stays in the renderers, and
// the unit tests lock that. The expressions below are drawScene's locals,
// moved verbatim; drawScene does not consume env yet (Step 4b), so this is
// dead code except for the tests — a zero-op change by construction.
function computeEnv(s, t) {
  const { p, horizon, W } = s;
  const cp = cyclePos(s, t);
  const alt = cp.alt;
  let [top, mid, hor] = skyAt(alt, p);

  const dayI = clamp(alt * 2.2, 0, 1);              // 0 night → 1 full day
  const warm = clamp(1 - Math.abs(alt) * 3.5, 0, 1); // golden-hour strength
  const night = nightFactor(dayI);                  // the shared light scalar

  const storm = stormAt(t, s.stormOffset);
  const rainI = storm.rainI;
  const flash = lightningAt(t, rainI, stormSeed(s));
  const stormCol = mix([12, 15, 24], [96, 104, 118], dayI);
  if (rainI > 0.01) {
    top = mix(top, stormCol, 0.55 * rainI);
    mid = mix(mid, stormCol, 0.50 * rainI);
    hor = mix(hor, stormCol, 0.45 * rainI);
  }

  const darkness = clamp((0.10 - alt) * 2.8 + 0.30 * rainI, 0, 1);
  const sleep = sleepAt(cp.phase);                     // small-hours dimming
  const starA = clamp((0.02 - alt) * 3, 0, 1) * (1 - 0.92 * rainI);
  const sunX = cp.sun.on ? cp.sun.x : W * 0.5;
  const vis = 1 - 0.85 * rainI; // how much of the sun and moon the clouds allow

  // the legacy light-cache expression, moved verbatim from drawScene
  const lightKey = Math.round(sunX / 10) * 64 + Math.round(cp.alt * 24);

  // the traveler's column: computed once and shared by the deck (whose lights
  // make way for it) and the draw (which carries it across)
  const tr = trainAt(t, s.train.offset);
  const trCx = tr.active ? trainCenterFrac(tr, s.train.lenFrac) * W : null;

  // renderLayer's existing env contract — the same shape drawScene builds
  // inline today (hor is the storm-mixed horizon)
  const layerEnv = { p, W, horizon, hor, sunX, alt, dayI, warm };

  return { t, cp, alt, top, mid, hor, dayI, warm, night, storm, rainI,
           flash, stormCol, darkness, sleep, starA, sunX, vis, lightKey,
           tr, trCx, layerEnv };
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

    return { drawScene, computeEnv };
  })();
})();
