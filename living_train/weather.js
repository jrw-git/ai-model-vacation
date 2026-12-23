// weather.js — the storm cell: its clock (STORM_LEN), the cell state
// (stormAt), the strike schedule's salt (stormSeed), and the deterministic
// lightning (lightningAt). Loads after math.js and destructures its
// dependencies at load time (§7.1), so the manifest order is the dependency
// graph.

(() => {
  "use strict";

  const { clamp, smooth, mod1 } = Harbor.math;

  Harbor.weather = (() => {
    // ---------------------------------------------------------------- the weather
    // A storm cell sweeps left-to-right on its own clock, independent of the day.
    // Each scene carries an offset, so the eight cities are rained on at different
    // hours of the sweep; the geometry never changes, only the sky.
    const STORM_LEN = 160; // seconds per sweep

    function stormAt(t, offset) {
      const ph = mod1(t / STORM_LEN + offset);
      const d = Math.abs(ph - 0.5);
      return {
        ph,
        cx: -0.2 + 1.4 * ph, // cell centre, in screen fractions
        rainI: smooth(clamp(1 - d / 0.34, 0, 1)),
      };
    }

    // The lightning's salt: the storm's offset stretched by 997, so the strike
    // schedule and the bolt's RNG agree on one number. One expression, three
    // consumers — the flash, the bolt, and the debug HUD.
    function stormSeed(s) { return s.stormOffset * 997; }

    // Lightning: a deterministic pseudo-random strike schedule. While the cell is
    // overhead, each 8-second slot either holds or fires (a hash of the slot), and
    // a strike is a double flicker — a hard flash, a softer echo — decaying in
    // well under a second. Same t, same strike, every time; a storm you can
    // regenerate is a storm you can come back to.
    function lightningAt(t, rainI, seed) {
      if (rainI < 0.45) return 0;
      const slot = Math.floor(t / 8);
      const r = Math.abs(Math.sin(slot * 12.9898 + seed * 0.78233) * 43758.5453) % 1;
      if (r < 0.5) return 0;
      const local = t - slot * 8;
      if (local > 1.1) return 0;
      const f1 = Math.max(0, 1 - local * 7);                       // the hard flash
      const f2 = 0.7 * Math.max(0, 1 - Math.abs(local - 0.26) * 9); // the echo
      const f3 = 0.30 * Math.max(0, 1 - local / 1.1);              // cloud afterglow
      return Math.min(1, f1 + f2 + f3) * smooth(clamp((rainI - 0.45) / 0.3, 0, 1));
    }

    return { STORM_LEN, stormAt, stormSeed, lightningAt };
  })();
})();
