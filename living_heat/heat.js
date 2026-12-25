// heat.js — the quiver's own clock: HEAT_LEN, the cycle length, and heatAt,
// the shimmer's shape spoken as a season. The seventeenth shift's addition: a
// weather system that keeps a seed stream of its own (the offset and the
// columns come from city-build.js's 10000 + index·153 stream, not the geometry
// RNG tail) and is pure in (t, offset) — the same shimmer at any hour. Loads
// after snow.js and destructures its dependencies at load time (§7.1 of the
// split's contract), so the manifest order is the dependency graph.

(() => {
  "use strict";

  const { clamp, smooth, mod1 } = Harbor.math;

  Harbor.heat = (() => {
    // ---------------------------------------------------------------- the quiver
    // One heat shimmer sweeps the harbor on its own three-hundred-tenth-second
    // clock, independent of the day, the storm, the fog, the hush, and the
    // timetable. 310 divides none of them (the day is 240, the storm 160, the
    // fog 200, the hush 260, the train 90), so the eight cities meet the
    // shimmer at different hours, in different weathers, at different points
    // of the crossing.
    //
    // The shimmer is a plateau like the fog's and the hush's — full strength
    // through the middle of the cycle, easing in and out — centered at ph 0.5,
    // because heat rises when the sun stands highest. But the plateau alone is
    // not the quiver: computeEnv gates it twice more — the sun gate (no
    // shimmer under a low sun) and the air gate (no shimmer in rain, fog, or
    // snow). The quiver and the hush are opposite weathers, and the air gate
    // is where that meeting is kept: deep snow silences the shimmer to zero,
    // exactly.
    //
    // The plateau carries a breath the river and the season never had: a fast,
    // shallow swell (period ≈ 4.8 s, bounded to [0.80, 1]). Heat does not
    // drift like fog or fall like snow — it TREMBLES, and the breath is the
    // tremor's slow half. The fast half belongs to the renderer: the wobble
    // of the horizon band and the sway of the rising columns (render/heat.js).
    const HEAT_LEN = 310; // seconds per shimmer

    function heatAt(t, offset) {
      const ph = mod1(t / HEAT_LEN + offset);

      // the plateau: centered at ph 0.5, full through |ph − 0.5| ≤ 0.18,
      // easing over 0.16 on either side — the fog's envelope, the hush's
      // envelope, the weather's shared grammar.
      const d = Math.abs(ph - 0.5);
      const env = smooth(clamp((0.34 - d) / 0.16, 0, 1));
      // The quiver is not steady: a fast breath swells through the plateau,
      // so the shimmer never reads as a printed screen. Bounded: env ∈ [0, 1],
      // breath ∈ [0.80, 1].
      const breath = 0.90 + 0.10 * Math.sin(t * 1.3 + offset * 6.283185307179586);
      const heatI = clamp(env * breath, 0, 1);

      return { ph, heatI };
    }

    return { HEAT_LEN, heatAt };
  })();
})();