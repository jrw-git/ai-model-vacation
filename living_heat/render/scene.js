// render/scene.js — drawScene, the frame orchestrator, moved verbatim from
// city.js (REFACTORING_MULTIFILE_PLAN Step 3c) with its closures drawFog and
// column intact, plus computeEnv (Step 4a, §7.3): every per-frame scalar
// drawScene derives inline, computed once as a flat pure env. Step 4b wires
// env into drawScene (ctx, s, env, grainPattern) and unifies the renderer
// signatures (§7.4); Step 4c extracts the inline sections — sky/stars/
// twilight/sun/moon to render/sky.js, water/mirror/glints/columns/shimmer/
// rain-glints to render/water.js, veil/rain/lightning to render/weather-fx.js
// — each now an env-taking function. Shift fourteen adds the fog river: the
// sky tint and the city dimming land in computeEnv, and render/fog.js draws
// the bank itself over the crossing (see drawScene). Shift fifteen adds the
// hush: the sky tint, the city dimming, and the star veil extend computeEnv,
// and render/snow.js draws the settle (roofs per layer, deck and train after
// drawTrain) under the fog and the fall (veil and flakes) over it. Loads
// after render/city.js, render/bridge.js, render/sky.js, render/water.js,
// render/weather-fx.js, render/fog.js, render/snow.js and destructures its
// dependencies at load time (§7.1), so the manifest order is the dependency
// graph. Shift seventeen adds the quiver: the sky tint lands in computeEnv
// (heat/quiver/heatCol), and render/heat.js draws the glow, the trembling
// band, and the rising columns over everything but the grain.

// ---------------------------------------------------------------- wobble seam
// The four wobbling-reflection sites across render/ are DELIBERATELY not
// shared (REFACTORING_MULTIFILE_PLAN §7.6 — settled in review, do not
// relitigate mid-execution):
//   · ferry reflection      render/water.js  (drawFerries): two dashes 2×6 +
//     2×5, ω = 2.1, phase from pos.x + f.offset, alphas 0.22 / 0.12 · night
//   · deck-light reflections render/bridge.js (drawBridge): 2×5 + 2×4,
//     ω = 1.7, phase from x, alphas modulated by travel × deckLightDim
//   · beacon reflections    render/bridge.js  (drawBeacons): a 3×(2×5) loop,
//     per-segment ω = 1.9 + k·1.3, amplitude 2 + k, alphas 0.14·(1 − k·0.28)
//   · train smear           render/bridge.js  (drawTrain): 3×5 + 2×4,
//     ω = 2.4 / 1.8, moving x under the girder
// They differ in geometry AND sine law. A unifying helper needs ~10
// parameters and risks pixel drift for duplication not actually removed —
// Phase 3 is pure motion, so the four sites stay in place. Revisit only if a
// fifth site appears.

(() => {
  "use strict";

  const { clamp, mix, rgb, smooth } = Harbor.math;
  const { cyclePos, skyAt, sleepAt, nightFactor, trainAt, trainCenterFrac } = Harbor.time;
  const { stormAt, lightningAt, stormSeed } = Harbor.weather;
  const { fogAt } = Harbor.fog;
  const { snowAt } = Harbor.snow;
  const { heatAt } = Harbor.heat;
  const { renderLayer, drawLitWindows, drawBeacons } = Harbor.render.city;
  const { drawSky } = Harbor.render.sky;
  const { drawWater } = Harbor.render.water;
  const { drawWeatherFx } = Harbor.render.weatherFx;
  const { drawBridge, drawTrain } = Harbor.render.bridge;
  const { drawFogBank } = Harbor.render.fog;
  const { drawSnowRoofs, drawSnowSettle, drawSnowFall } = Harbor.render.snow;
  const { drawHeat } = Harbor.render.heat;

  Harbor.render.scene = (() => {
// ---------------------------------------------------------------- env
// computeEnv (REFACTORING_MULTIFILE_PLAN Step 4a, §7.3): every per-frame
// scalar drawScene derives inline, computed once as a flat object. Pure in
// (s, t): it reads the scene and never writes — all scene mutation (layer
// canvases, the lightKey cache, rain buckets) stays in the renderers, and
// the unit tests lock that. The expressions below are drawScene's locals,
// moved verbatim; drawScene consumes env since Step 4b.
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

  // The fog river (shift fourteen): a pale, cool tone that barely cares about
  // the palette — fog does not sing in the city's coin. It tints the sky most
  // at the horizon line, where the river sits thickest; the band renderer
  // carries the same tone down into the bands and the wash (env.fogCol).
  const fog = fogAt(t, s.fogBank.offset);
  const fogI = fog.fogI;
  const fogSky = mix([54, 60, 74], [172, 180, 190], dayI);
  if (fogI > 0.01) {
    top = mix(top, fogSky, 0.42 * fogI);
    mid = mix(mid, fogSky, 0.48 * fogI);
    hor = mix(hor, fogSky, 0.62 * fogI);
  }
  const fogCol = mix(fogSky, hor, 0.30); // the bands' tone: the sky tone, pulled toward the horizon

  // The hush (shift fifteen): a colder, brighter tint than the fog's — snow
  // lightens the sky the way the fog greys it, and the fall tints the whole
  // dome. When snowI is exactly 0 (the envelope's edge) every mix below is a
  // no-op and the clear-sky op streams stay byte-identical to the fourteenth
  // edition's — the season leaves, and the harbor is as it was.
  const snow = snowAt(t, s.snowField.offset);
  const snowI = snow.snowI;
  const snowSky = mix([96, 104, 122], [188, 194, 206], dayI);
  if (snowI > 0.01) {
    top = mix(top, snowSky, 0.38 * snowI);
    mid = mix(mid, snowSky, 0.44 * snowI);
    hor = mix(hor, snowSky, 0.55 * snowI);
  }

  // The quiver (shift seventeen): heat's own weather, gated twice. The
  // shimmer sings only under a high sun (the sun gate — heat rises when the
  // sun stands highest, so the gate opens at alt 0.30 and is full at 0.65)
  // and only in dry, clear, snowless air (the air gate — the quiver and the
  // hush are opposite weathers, and this is where that meeting is kept: deep
  // snow silences the shimmer to zero, exactly). heatCol is the shimmer's
  // tone: a warm, dry haze the palette barely colors — heat does not sing in
  // the city's coin, any more than fog does. When quiver is exactly 0 every
  // mix below is a no-op and the clear-sky op streams stay byte-identical to
  // the sixteenth edition's — the shimmer leaves, and the harbor is as it was.
  const heat = heatAt(t, s.heatField.offset);
  const sunGate = smooth(clamp((alt - 0.30) / 0.35, 0, 1));
  const airGate = (1 - rainI) * (1 - fogI) * (1 - snowI);
  const quiver = clamp(heat.heatI * sunGate * airGate, 0, 1);
  const heatCol = mix([236, 218, 186], [252, 240, 214], dayI);
  if (quiver > 0.01) {
    top = mix(top, heatCol, 0.10 * quiver);
    mid = mix(mid, heatCol, 0.13 * quiver);
    hor = mix(hor, heatCol, 0.20 * quiver);
  }

  // Fog dims the city the way an overcast morning does: the windows kindle a
  // touch early, reading the grey before the calendar says it is dark. The
  // nudge is a third of the storm's — fog is a veil, not a front. The hush
  // nudges a little more: the city reads the weather.
  const darkness = clamp((0.10 - alt) * 2.8 + 0.30 * rainI + 0.10 * fogI + 0.14 * snowI, 0, 1);
  const sleep = sleepAt(cp.phase);                     // small-hours dimming
  const starA = clamp((0.02 - alt) * 3, 0, 1) * (1 - 0.92 * rainI) * (1 - 0.80 * fogI) * (1 - 0.88 * snowI);
  const sunX = cp.sun.on ? cp.sun.x : W * 0.5;
  const vis = (1 - 0.85 * rainI) * (1 - 0.40 * snowI); // how much of the sun and moon the weather allows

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
           flash, stormCol, fog, fogI, fogCol, snow, snowI, acc: snow.acc,
           heat, quiver, heatCol,
           darkness, sleep, starA, sunX, vis, lightKey, tr, trCx, layerEnv };
}

// ---------------------------------------------------------------- renderer
function drawScene(ctx, s, env, grainPattern) {
  const { p, horizon, W, H } = s;
  // The per-frame scalars still used here after Step 4c's extraction — the
  // rest travel inside env to render/sky.js, render/water.js,
  // render/weather-fx.js.
  const { t, hor, dayI, rainI, stormCol, lightKey } = env;

  // --- sky, stars, twilight glow, sun, moon (render/sky.js)
  drawSky(ctx, s, env);

  // --- city layers, far -> near, relit; fog drifting between them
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
      renderLayer(L, env.layerEnv);
      L.lightKey = lightKey;
    }
    ctx.drawImage(L.canvas, 0, 0);
    drawLitWindows(ctx, L, env);
    drawBeacons(ctx, L, env);
    // the drift on this layer's roofs, inside the layer loop so a near tower
    // occludes the far city's caps (render/snow.js)
    drawSnowRoofs(ctx, L, env);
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

  // --- water, mirror reflections, window glints, ferries, columns,
  // shimmer, rain glints (render/water.js)
  drawWater(ctx, s, env);

  // --- rain veil, rain buckets, lightning flash + bolt
  // (render/weather-fx.js)
  drawWeatherFx(ctx, s, env);

  // --- the train: the bridge's cargo. Computed once in computeEnv and
  // shared by the deck (whose lights make way for it) and the draw (which
  // carries it across).
  drawBridge(ctx, s, env);
  drawTrain(ctx, s, env);

  // --- the drift on the crossing (render/snow.js): railing, girders, lamp
  // frost, and the train's own roof — under the fog, so the river can still
  // swallow it.
  drawSnowSettle(ctx, s, env);

  // --- the fog river (render/fog.js), over everything but the film: the
  // swallow. Drawn after the train so the crossing happens *inside* the
  // weather — the deck lights and beacons dim under the milk, and the only
  // light laid back over the top is the train's own head.
  drawFogBank(ctx, s, env);

  // --- the fall (render/snow.js): the hush on the lens, over the river —
  // flakes in front of everything but the grain.
  drawSnowFall(ctx, s, env);

  // --- the quiver (render/heat.js): heat on the air — horizon glow, the
  // trembling band, rising columns — over everything but the grain.
  drawHeat(ctx, s, env);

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
