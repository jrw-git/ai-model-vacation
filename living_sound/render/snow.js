// render/snow.js — the hush, painted. Two halves, because snow lands in two
// places: the SETTLE (drawSnowRoofs per layer, drawSnowSettle for the deck
// and the train) is part of the scene — rooftops, railings, and lamp caps wear
// the drift, drawn under the fog so the river can still swallow it; the FALL
// (drawSnowFall) is on the lens — flakes and veil in front of everything but
// the grain. Loads after render/fog.js and before render/scene.js, and
// destructures its dependencies at load time (§7.1), so the manifest order is
// the dependency graph.
//
// The settle is an overlay, NOT baked into the layers' cached canvases: the
// drift's own curve (acc) is not part of lightKey, and a cache keyed on the
// sun would keep snow in the skyline at high noon. The early returns on acc /
// snowI keep the clear-sky op streams byte-identical to the fourteenth
// edition's — the hush leaves the harbor exactly as it found it, then takes it
// over slowly.

(() => {
  "use strict";

  const { mix, rgb } = Harbor.math;
  const { rgbaQ, drawHalo, SNOW_AB } = Harbor.style;
  const { nightFactor } = Harbor.time;
  const { warm0 } = Harbor.render.bridge;

  const SNOW_WHITE = [224, 231, 243]; // the settle's cold
  const FLAKE_WHITE = [230, 236, 246]; // the fall's

  Harbor.render.snow = (() => {
    // ------------------------------------------------------------- the roofs
    // Called once per layer inside the layer loop (far -> near), right after
    // drawBeacons, so a near tower occludes the far city's caps — snow obeys
    // the skyline's own depth. Caps sit on the topmost tier (tiers are pushed
    // bottom-up, so the last is the roof); every lower tier wears the exposed
    // shoulder it still shows, left and right, where the setback left a ledge.
    function drawSnowRoofs(ctx, L, env) {
      const { acc, dayI, hor } = env;
      if (acc <= 0.02) return; // no drift, no snow — the stream stays clear
      const a = acc * (0.34 + 0.20 * dayI);
      // the palette's cold, pulled a breath toward the horizon so the caps sit
      // in the city's air and not pasted over it
      ctx.fillStyle = rgbaQ(mix(SNOW_WHITE, hor, 0.18), a);
      for (const tw of L.towers) {
        const tiers = tw.tiers;
        const top = tiers[tiers.length - 1];
        ctx.fillRect(top.x, top.y - 2, top.w, 3); // the cap
        for (let k = 0; k < tiers.length - 1; k++) {
          const lo = tiers[k];
          const hi = tiers[k + 1];
          const sh = hi.x - lo.x; // the exposed ledge, one side; tiers are centred
          ctx.fillRect(lo.x, lo.y - 1, sh + 1, 2);
          ctx.fillRect(hi.x + hi.w, lo.y - 1, sh + 1, 2);
        }
      }
    }

    // ------------------------------------------------------------ the crossing
    // The deck and the train's share of the drift. Called once after
    // drawTrain (the roofs were already done per-layer), before the fog bank:
    // the river still swallows the lit deck, and the train's head is the one
    // light laid back over the weather — the eighth shift's lesson, spoken
    // now for snow's weather.
    function drawSnowSettle(ctx, s, env) {
      const { acc, snowI, dayI, tr, trCx } = env;
      if (acc <= 0.02) return;
      const { W, H } = s;
      const b = s.bridge;
      const deckY = b.deckY;

      // the railing takes a thin line of snow, the girder below it a lighter
      // dust (the train's bottom row clears at deckY − 6; these strips do not
      // touch it)
      ctx.fillStyle = rgbaQ(SNOW_WHITE, 0.40 * acc);
      ctx.fillRect(0, deckY - 5, W, 1);
      ctx.fillStyle = rgbaQ(SNOW_WHITE, 0.30 * acc);
      ctx.fillRect(0, deckY - 3, W, 1);

      // the deck lights' frost: a dash under each lamp and, after dark with
      // snow falling, a scatter halo blooming in the flakes — the lights'
      // company, grown by the weather
      const night = nightFactor(dayI);
      const warm = warm0(s.p);
      const frostA = 0.50 * acc;
      const halo = snowI > 0.05 && night > 0.05;
      const haloA = 0.12 * snowI * night;
      const haloR = 9 + 9 * snowI;
      ctx.fillStyle = rgbaQ(SNOW_WHITE, frostA);
      for (let x = 8; x < W - 4; x += b.lightEvery) {
        ctx.fillRect(x - 2, deckY - 4, 5, 1);
        if (halo) drawHalo(ctx, x, deckY - 2, haloR, warm, haloA);
      }

      // the train: a slab of snow on its roof, and when the run is on the span
      // after dark in falling snow, its head blooms through the fall —
      // deliberately recomputed from the same fractions drawTrain uses, not
      // shared (the wobble-seam ruling: a two-line mirror beats a helper).
      if (tr.active) {
        const len = s.train.lenFrac * W;
        const bodyH = s.train.bodyFrac * H;
        const bodyTop = deckY - 5 - bodyH;
        if (acc > 0.15) {
          ctx.fillStyle = rgbaQ(SNOW_WHITE, 0.40 * acc);
          ctx.fillRect(trCx - len * 0.5, bodyTop - 2, len, 2);
        }
        if (snowI > 0.25 && night > 0.4) {
          const midY = bodyTop + bodyH * 0.5;
          const headX = trCx + tr.dir * len * 0.5;
          drawHalo(ctx, headX, midY, Math.max(30, W * 0.035), [255, 250, 230], 0.13 * snowI * night);
        }
      }
    }

    // --------------------------------------------------------------- the fall
    // The lens half: a veil of snow-light and the field itself. Called after
    // drawFogBank, before the grain — flakes fall in front of the river, the
    // way they fall in front of everything. Positions are pure in (t, offset):
    // y wraps on its own fraction, x sways on a sine, no history anywhere.
    // The flakes gather into SNOW_AB alpha buckets on the scene (the rain
    // buckets' pattern, lazily attached and cleared per frame) so one style
    // assignment covers each bucket.
    function drawSnowFall(ctx, s, env) {
      const { t, snowI } = env;
      if (snowI <= 0.02) return;
      const { W, H } = s;

      // the veil: a soft cold wash, denser toward the street where the fall
      // thickens against the light pollution — weaker than the rain's veil,
      // because the hush is not a front
      const veil = ctx.createLinearGradient(0, 0, 0, H);
      veil.addColorStop(0, rgb(FLAKE_WHITE, 0.035 * snowI));
      veil.addColorStop(1, rgb(FLAKE_WHITE, 0.085 * snowI));
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, W, H);

      let buckets = s.snowBuckets;
      if (!buckets) {
        buckets = s.snowBuckets = Array.from({ length: SNOW_AB }, () => []);
      } else {
        for (const b of buckets) b.length = 0;
      }
      for (const f of s.snowField.flakes) {
        const y = ((f.y + t * f.fallF) % 1) * (H + 24) - 12;
        const x = f.x * W + Math.sin(t * f.swayS + f.phase) * f.swayA * W;
        const a = (0.20 + 0.50 * f.depth) * snowI;
        const bi = Math.min(SNOW_AB - 1, Math.floor((a / 0.70) * SNOW_AB));
        buckets[bi].push(x, y, f.sz);
      }
      for (let bi = 0; bi < SNOW_AB; bi++) {
        const list = buckets[bi];
        if (list.length === 0) continue;
        ctx.fillStyle = rgbaQ(FLAKE_WHITE, ((bi + 0.5) / SNOW_AB) * 0.70);
        for (let i = 0; i < list.length; i += 3) {
          ctx.fillRect(list[i], list[i + 1], list[i + 2], list[i + 2]);
        }
      }
    }

    return { drawSnowRoofs, drawSnowSettle, drawSnowFall };
  })();
})();