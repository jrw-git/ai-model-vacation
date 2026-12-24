// snow.js — the hush's own clock: SNOW_LEN, the cycle length, and snowAt,
// the storm's shape spoken as a season. The fifteenth shift's addition: a
// weather system that keeps a seed stream of its own (the offset and the
// flakes come from city-build.js's 9900 + index·151 stream, not the geometry
// RNG tail) and is pure in (t, offset) — the same snow at any hour. Loads
// after fog.js and destructures its dependencies at load time (§7.1 of the
// split's contract), so the manifest order is the dependency graph.

(() => {
  "use strict";

  const { clamp, smooth, mod1 } = Harbor.math;

  Harbor.snow = (() => {
    // ---------------------------------------------------------------- the hush
    // One snow season sweeps the harbor on its own two-hundred-sixty-second
    // clock, independent of the day, the storm, the fog, and the timetable.
    // 260 divides none of them (the day is 240, the storm 160, the fog 200,
    // the train 90), so the eight cities meet the snow at different hours, in
    // different weathers, at different points of the crossing.
    //
    // The fall is a plateau like the fog's — full strength through the middle
    // of the cycle, easing in and out — but the season carries a second curve
    // the river never had: the DRIFT. Accumulation grows while the snow
    // falls, peaks just after the fall eases, and melts away before the cycle
    // ends, so the season wraps clean: no snow ever wraps mid-blizzard, and
    // acc(1⁻) = acc(0) = 0 exactly. Both curves are pure functions of the
    // phase — the drift is modeled as the season's own slow curve, not an
    // integral of history, because a witness you cannot recompute from (t,
    // offset) is not a witness (the fourteenth shift's lesson, held).
    const SNOW_LEN = 260; // seconds per season

    function snowAt(t, offset) {
      const ph = mod1(t / SNOW_LEN + offset);

      // the fall: plateau centered at ph 0.40, full through |ph − 0.40| ≤
      // 0.18, easing over 0.16 on either side — the fog's envelope, shifted
      // earlier in the cycle so the drift has room to melt before the wrap.
      const d = Math.abs(ph - 0.40);
      const env = smooth(clamp((0.34 - d) / 0.16, 0, 1));
      // The hush is not silent: a slow gust (period ≈ 14 s, bounded to
      // [0.90, 1]) breathes through the fall, so the flakes never read as a
      // printed screen. Bounded: env ∈ [0, 1], gust ∈ [0.90, 1].
      const gust = 0.95 + 0.05 * Math.sin(t * 0.45 + offset * 6.283185307179586);
      const snowI = clamp(env * gust, 0, 1);

      // the drift: grows from the first flake (ph 0.06) to full at the end of
      // the fall (ph 0.58), holds through the easing (0.62), then melts to
      // nothing by ph 0.98 — the last two percent of the cycle are clean, and
      // the season begins again with bare rooftops.
      const grow = smooth(clamp((ph - 0.06) / 0.52, 0, 1));
      const melt = 1 - smooth(clamp((ph - 0.62) / 0.36, 0, 1));
      const acc = clamp(grow * melt, 0, 1);

      return { ph, snowI, acc };
    }

    return { SNOW_LEN, snowAt };
  })();
})();