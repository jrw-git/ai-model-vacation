// time.js — every clock in the engine: the day (DAY_LEN, cyclePos, sleepAt,
// skyAt), the bridge cable (bridgeCableY), the train (TRAIN_LEN, TRAIN_ACTIVE,
// trainAt, trainCenterFrac, deckLightDim), and the shared light scalar
// nightFactor. Loads after math.js and destructures its dependencies at load
// time (§7.1), so the manifest order is the dependency graph.

(() => {
  "use strict";

  const { lerp, clamp, smooth, mod1, mix } = Harbor.math;

  Harbor.time = (() => {
    // ---------------------------------------------------------------- the day
    // One full day lasts DAY_LEN seconds. Phase 0 is midnight, 0.25 sunrise-ish,
    // 0.5 noon, 0.75 sunset-ish. The sun's altitude is a cosine; its x sweeps
    // left-to-right while it is up; the moon runs the opposite half-cycle.
    const DAY_LEN = 240;

    function cyclePos(s, t) {
      const phase = mod1(t / DAY_LEN);
      const alt = -Math.cos(phase * Math.PI * 2);

      const fx = (phase - 0.20) / 0.60;
      const sun = {
        x: s.W * (0.04 + 0.92 * fx),
        y: s.horizon * 0.95 - alt * s.horizon * 0.80,
        on: phase > 0.20 && phase < 0.80 && alt > -0.14,
      };

      const mphase = (phase + 0.5) % 1;
      const malt = -Math.cos(mphase * Math.PI * 2);
      const mfx = (mphase - 0.20) / 0.60;
      const moon = {
        x: s.W * (0.04 + 0.92 * mfx),
        y: s.horizon * 0.95 - malt * s.horizon * 0.80,
        on: mphase > 0.20 && mphase < 0.80 && malt > -0.10,
      };

      return { phase, alt, sun, moon };
    }

    // The small hours. Sleep rises from phase 0.075 (~1.8am) to full at 0.125
    // (3am), holds, and falls away by 0.215 — just before sunrise. Windows go
    // out along this curve; dawn therefore finds the city already waking.
    function sleepAt(phase) {
      const rise = smooth(clamp((phase - 0.075) / 0.05, 0, 1));
      const fall = 1 - smooth(clamp((phase - 0.17) / 0.045, 0, 1));
      return rise * fall;
    }

    // The sky between night and day: two smoothstep blends — night→dusk as the
    // sun nears the horizon, dusk→day as it climbs.
    function skyAt(alt, p) {
      const t1 = smooth(clamp((alt + 0.28) / 0.30, 0, 1));
      const t2 = smooth(clamp((alt - 0.06) / 0.40, 0, 1));
      return p.night.map((c, i) => mix(mix(c, p.dusk[i], t1), p.day[i], t2));
    }

    // ---------------------------------------------------------------- the bridge
    // The catenary of the main cable at span parameter u (0 at the left tower,
    // 1 at the right): a parabola through the two tower tops with its lowest
    // point at midspan. Pure in (bridge, u) — the same discipline the storm's
    // lightning held to, because a cable you cannot
    // regenerate is a cable you cannot witness.
    function bridgeCableY(b, u) {
      const mid = (b.topA + b.topB) / 2;
      return lerp(b.topA, b.topB, u) + (b.cableMid - mid) * 4 * u * (1 - u);
    }

    // ---------------------------------------------------------------- the train
    // One track, one train, a ninety-second headway. The schedule is pure in t:
    // cycle n = floor(t/90 + offset), and within a cycle the train is on the
    // span for the first 62% of it while the span holds its breath for the rest.
    // Direction alternates with the cycle number — left-to-right, then
    // right-to-left, forever. Same t, same train: the bridge's discipline,
    // applied to a timetable.
    const TRAIN_LEN = 90;      // seconds per cycle
    const TRAIN_ACTIVE = 0.62; // fraction of a cycle the train is on the span

    function trainAt(t, offset) {
      const u = t / TRAIN_LEN + offset;
      const n = Math.floor(u);
      const ph = u - n;
      const active = ph < TRAIN_ACTIVE;
      const dir = ((n % 2) + 2) % 2 === 0 ? 1 : -1;
      return { active, n, ph, dir, p: active ? ph / TRAIN_ACTIVE : -1 };
    }

    // Where the train's centre sits, as a fraction of W, at path parameter p.
    // Pure fractions of the frame — the resolution lesson, once more.
    function trainCenterFrac(tr, lenFrac) {
      const m = lenFrac + 0.05; // offscreen margins on both sides
      return tr.dir === 1 ? lerp(-m, 1 + m, tr.p) : lerp(1 + m, -m, tr.p);
    }

    // The deck lights' politeness: lights under the train dim as it passes, the
    // way deck lights yield to what runs over them. Pure in its inputs, so the
    // test can prove the deck makes way without a single pixel.
    function deckLightDim(x, trCx, trHalf) {
      if (trCx === null || trCx === undefined) return 1;
      const infl = clamp(1 - Math.abs(x - trCx) / (trHalf + 34), 0, 1);
      return 1 - 0.68 * smooth(infl);
    }

    // The night factor every light on the frame shares: lights run day and night,
    // but the night reads them. One expression, three consumers — the ferries,
    // the bridge, and the train must never disagree about how dark it is.
    function nightFactor(dayI) { return 0.30 + 0.70 * (1 - dayI); }

    return { DAY_LEN, cyclePos, sleepAt, skyAt, nightFactor, bridgeCableY,
             TRAIN_LEN, TRAIN_ACTIVE, trainAt, trainCenterFrac, deckLightDim };
  })();
})();
