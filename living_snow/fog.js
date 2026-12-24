// fog.js — the fog river's own clock: FOG_LEN, the cycle length, and fogAt,
// the bank state. The fourteenth shift's addition, in the storm's shape: a
// weather system that keeps a seed stream of its own (the offset comes from
// city-build.js's 9800 + index·149 stream, not the geometry RNG tail) and is
// pure in (t, offset) — the same fog at any hour. Loads after weather.js and
// destructures its dependencies at load time (§7.1 of the split's contract),
// so the manifest order is the dependency graph.

(() => {
  "use strict";

  const { clamp, smooth, mod1 } = Harbor.math;

  Harbor.fog = (() => {
    // ---------------------------------------------------------------- the fog river
    // One fog river sweeps the harbor on its own two-hundred-second clock,
    // independent of the day, the storm, and the timetable. 200 divides none
    // of them (the day is 240, the storm 160, the train 90), so the eight
    // cities meet the fog at different hours, in different weathers, at
    // different points of the crossing.
    //
    // The envelope is a plateau, not a spike: full strength through the middle
    // 36% of the cycle (|ph − 0.5| ≤ 0.18), easing in and out over the next
    // 0.16 on either side. Fog arrives, settles, and lifts — a witness time on
    // the plateau survives the capture-delay window with room to spare, where
    // a spike-shaped envelope would make every promise marginal.
    const FOG_LEN = 200; // seconds per river

    function fogAt(t, offset) {
      const ph = mod1(t / FOG_LEN + offset);
      const d = Math.abs(ph - 0.5);
      const env = smooth(clamp((0.34 - d) / 0.16, 0, 1));
      // The bank does not hold one density — it breathes as it settles: a slow
      // swell (period ≈ 9 s) multiplied into the envelope, so the river never
      // reads as a flat wash. Bounded: env ∈ [0,1], swell ∈ [0.86, 1].
      const swell = 0.86 + 0.14 * Math.sin(t * 0.7 + offset * 6.283185307179586);
      return { ph, fogI: clamp(env * swell, 0, 1) };
    }

    return { FOG_LEN, fogAt };
  })();
})();