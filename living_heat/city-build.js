// city-build.js — the pure geometry/motion scene build: buildScene,
// buildLayer, ferryAt. No painting lives here — every line is pure geometry
// or motion; the relit engine and renderers stay in city.js until Steps
// 3b–3c. Loads after math.js / palettes.js / time.js / weather.js and
// destructures its dependencies at load time (§7.1), so the manifest order
// is the dependency graph.

(() => {
  "use strict";

  const { mulberry32, mod1, bezier3 } = Harbor.math;
  const { PALETTES } = Harbor.palettes;
  const { WIN_AB } = Harbor.style;

  Harbor.build = (() => {
    // ---------------------------------------------------------------- scenes
    function buildScene(index, W, H) {
      const p = PALETTES[index];
      const rng = mulberry32(3000 + index * 211); // Skyline's lineage, a new family
      const horizon = Math.round(H * 0.70);

      const layers = [];
      for (let li = 0; li < 4; li++) {
        layers.push(buildLayer(rng, W, horizon, li / 3, p));
      }

      const stars = [];
      const band = horizon * 0.88;
      for (let i = 0; i < p.stars; i++) {
        stars.push({
          x: rng() * W,
          y: rng() * band,
          s: rng() < 0.85 ? 1 : 2,
          base: 0.25 + 0.75 * rng(),
          phase: rng() * Math.PI * 2,
          speed: 0.4 + rng() * 1.4,
        });
      }

      const shimmer = [];
      for (let i = 0; i < 120; i++) {
        shimmer.push({
          x: rng() * W,
          y: horizon + 6 + rng() * (H - horizon - 10),
          len: 8 + rng() * 40,
          phase: rng() * Math.PI * 2,
          speed: 0.5 + rng() * 1.5,
        });
      }

      const fog = [
        { y: horizon * 0.55, h: H * 0.10, a: 0.06, speed: 5 + rng() * 5, phase: rng() * 9 },
        { y: horizon * 0.80, h: H * 0.08, a: 0.08, speed: 4 + rng() * 4, phase: rng() * 9 },
      ];

      // The ferries. Each crosses the harbor on a slow cubic bezier from one
      // bank to the other, at its own depth, speed, phase, and direction. The
      // control points sit near 1/3 and 2/3 of the width with their own random
      // depths, so no two crossings look alike and none is a straight line —
      // boats loiter, bend, and aim for gaps in the skyline.
      const waterH = H - horizon;
      const ferries = [];
      const nF = 5 + Math.floor(rng() * 4); // five to eight boats on the water
      for (let i = 0; i < nF; i++) {
        const yAt = () => horizon + (0.12 + rng() * 0.72) * waterH;
        const fromLeft = rng() < 0.5;
        const xL = -0.05 * W, xR = 1.05 * W;
        ferries.push({
          p0: { x: fromLeft ? xL : xR, y: yAt() },
          p1: { x: W * (0.30 + rng() * 0.10), y: yAt() },
          p2: { x: W * (0.60 + rng() * 0.10), y: yAt() },
          p3: { x: fromLeft ? xR : xL, y: yAt() },
          period: 70 + rng() * 90, // seconds per crossing — slow; they are ferries
          offset: rng(),
          green: rng() < 0.25, // most run warm white; a few run channel green
        });
      }

      const sunR = 22 + rng() * 12;
      const moonR = 18 + rng() * 10;

      // The weather. The drops and glints are drawn from the tail of the geometry
      // RNG, after every piece of the city, so the skyline stays bit-identical to
      // the harbor edition — only the sky gains a visitor.
      // The storm's clock, though, keeps a seed stream of its own, not the tail of
      // the geometry RNG: window size changes how many buildings — and therefore
      // how many rng() calls — come before the weather, and a witness time that
      // only works at one resolution is no witness time at all.
      const stormOffset = mulberry32(7000 + index * 97)();
      const drops = [];
      for (let i = 0; i < 420; i++) {
        const depth = 0.35 + rng() * 0.65; // 0 far, 1 close to the "camera"
        drops.push({
          x: rng() * W,
          y: rng() * H,
          len: (14 + rng() * 20) * depth,
          speed: (430 + rng() * 380) * depth,
          slant: 0.16 + rng() * 0.10, // the wind's lean
          depth,
        });
      }
      const rainGlints = [];
      for (let i = 0; i < 130; i++) {
        rainGlints.push({
          x: rng() * W,
          y: horizon + 4 + rng() * (H - horizon - 8),
          w: 2 + rng() * 5,
          phase: rng() * Math.PI * 2,
          speed: 3 + rng() * 5,
        });
      }

      // The bridge. Foreground architecture: a suspension span crossing the whole
      // frame, deck lights running along the girder, an aviation beacon sweeping
      // on each tower top. Built from a seed stream of its own (the storm's
      // lesson, applied to architecture) and every parameter a pure fraction of
      // W and H — the same bridge at any resolution, so any witness time is a
      // witness of the same bridge. The deck sits mid-harbor; the ferries cross
      // beneath it.
      const bridgeRng = mulberry32(9200 + index * 137);
      const waterHB = H - horizon;
      const deckY = horizon + (0.40 + bridgeRng() * 0.08) * waterHB;
      const xA = W * (0.20 + bridgeRng() * 0.06);
      const xB = W * (0.70 + bridgeRng() * 0.08);
      const topA = horizon * (0.28 + bridgeRng() * 0.10);
      const topB = horizon * (0.28 + bridgeRng() * 0.10);
      const cableMid = deckY - horizon * (0.10 + bridgeRng() * 0.05);
      const bridge = {
        deckY, xA, xB, topA, topB, cableMid,
        tw: Math.max(9, W * 0.016),                 // tower column width
        lightEvery: 26,                              // deck-light spacing, px
        lightPhase: bridgeRng() * Math.PI * 2,
        beaconPhA: bridgeRng() * Math.PI * 2,
        beaconPhB: bridgeRng() * Math.PI * 2,
        suspEvery: Math.max(14, W * 0.013),         // suspender spacing, px
      };

      // The train. The bridge finally carries something: a single train on a
      // ninety-second headway, from a seed stream of its own (the bridge's
      // lesson, applied to a timetable), every parameter a pure fraction of W
      // and H — the same train at any window size.
      const trainRng = mulberry32(9400 + index * 139);
      const train = {
        offset: trainRng(),
        lenFrac: 0.14 + trainRng() * 0.06,     // train length, fraction of W
        bodyFrac: 0.016 + trainRng() * 0.004, // body height, fraction of H
      };

      // The fog river. The bank's clock lives in fog.js; this is the bank's
      // shape — a seed stream of its own (the train's lesson, applied to the
      // weather: 9800 + index·149, a family no other system touches) and every
      // parameter a pure fraction of H, so the same river swallows the same
      // deck at any window size. Three bands: a high wisp over the skyline,
      // the swallowing band across the skyline base and the deck line, and the
      // low settle over the water. The per-city offsets put the eight cities'
      // fogs at different hours of the two-hundred-second river.
      const fogRng = mulberry32(9800 + index * 149);
      const fogBank = {
        offset: fogRng(),
        bands: [
          { y: 0.40, h: 0.10, a: 0.15, drift: 0.060, speed: 0.043, phase: fogRng() * Math.PI * 2 },
          { y: 0.66, h: 0.22, a: 0.24, drift: 0.045, speed: 0.031, phase: fogRng() * Math.PI * 2 },
          { y: 0.86, h: 0.14, a: 0.18, drift: 0.052, speed: 0.037, phase: fogRng() * Math.PI * 2 },
        ],
      };

      // The snow field. The season's clock lives in snow.js; this is the
      // season's weather in the air — another seed stream of its own (9900 +
      // index·151, the next slot in the family: 3000/211 geometry, 7000/97
      // storm, 9200/137 bridge, 9400/139 train, 9600 grain, 9800/149 fog) and
      // every parameter a pure fraction or a constant, so the same flakes fall
      // at any window size. One hundred fifty flakes with their own fall
      // rate, sway, depth, and phase; the per-city offset puts the eight
      // cities' seasons at different hours of the two-hundred-sixty-second
      // clock. The flakes are static shape data — the falling is snow.js's
      // language, pure in (t, offset), spoken here as parameters only.
      const snowRng = mulberry32(9900 + index * 151);
      const snowField = {
        offset: snowRng(),
        flakes: Array.from({ length: 150 }, () => {
          const depth = 0.3 + snowRng() * 0.7;
          return {
            x: snowRng(),
            y: snowRng(),
            depth,
            sz: 1.0 + 1.6 * depth + snowRng() * 0.9,
            fallF: 0.05 + snowRng() * 0.06,
            swayA: 0.004 + snowRng() * 0.012,
            swayS: 0.3 + snowRng() * 0.9,
            phase: snowRng() * Math.PI * 2,
          };
        }),
      };

      // The quiver field. The shimmer's clock lives in heat.js; this is the
      // air's shape — another seed stream of its own (10000 + index·153, the
      // next slot in the family: 3000/211 geometry, 7000/97 storm, 9200/137
      // bridge, 9400/139 train, 9600 grain, 9800/149 fog, 9900/151 hush) and
      // every parameter a pure fraction or a constant, so the same shimmer
      // swims at any window size. Thirty-six columns, each with its own origin
      // depth below the horizon, rise rate, sway, phase, and width; the
      // per-city offset puts the eight cities' shimmers at different hours of
      // the three-hundred-tenth-second clock. The columns are static shape
      // data — the rising is render/heat.js's language, pure in (t, offset),
      // spoken here as parameters only.
      const heatRng = mulberry32(10000 + index * 153);
      const heatField = {
        offset: heatRng(),
        cols: Array.from({ length: 36 }, () => ({
          x: heatRng(),
          y0: 0.72 + heatRng() * 0.27,
          riseF: 0.030 + heatRng() * 0.030,
          swayA: 1.5 + heatRng() * 3,
          swayS: 1.2 + heatRng() * 1.6,
          phase: heatRng() * Math.PI * 2,
          sz: 2 + heatRng() * 2.5,
        })),
      };

      return {
        p, horizon, layers, stars, shimmer, fog, ferries, W, H,
        sunR, moonR, stormOffset, drops, rainGlints, bridge, train, fogBank, snowField, heatField,
      };
    }

    // Position of a ferry along its bezier at time t. Returns the point plus the
    // raw path parameter, which the wake uses to detect a lap boundary.
    function ferryAt(f, t) {
      const raw = t / f.period + f.offset;
      const u = mod1(raw);
      return {
        x: bezier3(f.p0.x, f.p1.x, f.p2.x, f.p3.x, u),
        y: bezier3(f.p0.y, f.p1.y, f.p2.y, f.p3.y, u),
        u, raw,
      };
    }

    // One depth layer of the city: rectangular towers with setback tiers, side
    // faces, antennas with beacons, and a grid of windows per tower. Windows
    // carry a threshold — the darkness level at which they kindle — and a colour
    // drawn from the palette's weighted table.
    function buildLayer(rng, W, horizon, depth, p) {
      const towers = [];
      const windows = [];
      const beacons = [];

      // cumulative window-colour weights
      const winCum = [];
      let acc = 0;
      for (const [, wgt] of p.win) { acc += wgt; winCum.push(acc); }
      const winTotal = acc;

      const baseH = horizon * (0.26 + 0.36 * depth);
      const pWin = 0.30 + 0.22 * depth; // nearer towers are densely windowed
      let x = -W * 0.03;

      while (x < W * 1.03) {
        const w = W * (0.030 + rng() * 0.050) * (0.85 + 0.45 * depth);
        const h = Math.min(baseH * (0.45 + rng() * 1.20), horizon * 0.86);
        const side = rng() < 0.5 ? -1 : 1; // which face of the tower we see
        const cx = x + w / 2;

        // setback tiers, stacked bottom-up, each narrower
        const nT = 1 + Math.floor(rng() * 3);
        const fr = [];
        let sum = 0;
        for (let k = 0; k < nT; k++) { const f = 0.6 + rng() * 0.8; fr.push(f); sum += f; }
        const tiers = [];
        let yTop = horizon;
        for (let k = 0; k < nT; k++) {
          const th = (h * fr[k]) / sum;
          yTop -= th;
          const shrink = 1 - k * (0.10 + rng() * 0.14);
          const tw = w * shrink;
          tiers.push({ x: cx - tw / 2, w: tw, y: yTop, h: th });
        }

        // antenna + beacon on the tallest towers
        let antenna = null;
        if (h > baseH * 0.95 && rng() < 0.55) {
          const ah = 10 + rng() * 22;
          antenna = { x: cx, y0: yTop, y1: yTop - ah };
          beacons.push({ x: cx, y: yTop - ah, ph: rng() * Math.PI * 2 });
        }

        // window grid on the front face of every tier
        for (const tr of tiers) {
          const sideW = tr.w * 0.13;
          const fx0 = tr.x + (side === 1 ? 2 : sideW + 2);
          const fx1 = tr.x + tr.w - (side === 1 ? sideW + 2 : 2);
          for (let wy = tr.y + 5; wy < tr.y + tr.h - 7; wy += 12) {
            for (let wx = fx0; wx < fx1 - 5; wx += 9) {
              if (rng() >= pWin) continue;
              const r = rng() * winTotal;
              let ci = 0;
              for (let k = 0; k < winCum.length; k++) { if (r <= winCum[k]) { ci = k; break; } }
              const wth = rng();
              windows.push({
                x: wx, y: wy, w: 5, h: 6,
                c: p.win[ci][0],
                th: wth, // kindles as darkness passes this threshold
                flick: rng() < 0.18,
                ph: rng() * Math.PI * 2,
                sp: 0.5 + rng() * 2,
                // Sleep schedule, derived from the kindle threshold by irrational
                // mixing rather than fresh rng draws — this keeps the city's
                // geometry bit-identical to shift seven's. Same windows, same
                // towers; now they have residents. ~12% are night-owls who never
                // sleep; the rest go out as the sleep curve passes their
                // personal threshold.
                sleepTh: (wth * 7.31) % 1,
                nightOwl: (wth * 3.77) % 1 < 0.12,
              });
            }
          }
        }

        towers.push({ cx, x, w, side, tiers, antenna });
        x += w + 2 + rng() * (12 - 7 * depth);
      }

      // Windows grouped by colour, each group carrying pre-allocated alpha
      // buckets: drawLitWindows sets one style per bucket instead of one per
      // window. Map insertion order is deterministic, so the grouping is too.
      const byColor = new Map();
      for (const wd of windows) {
        let g = byColor.get(wd.c);
        if (!g) {
          g = { c: wd.c, ws: [], buckets: Array.from({ length: WIN_AB }, () => []) };
          byColor.set(wd.c, g);
        }
        g.ws.push(wd);
      }

      return { depth, towers, windows, beacons, groups: [...byColor.values()], canvas: null, lightKey: null };
    }
    return { buildScene, buildLayer, ferryAt };
  })();
})();
