// sound.js — the voice of the harbor: the sixteenth shift's addition, and the
// first system in the lineage with NO clock of its own. It listens. Every
// voice here is a pure read of a clock that already exists — the day, the
// storm, the fog river, the hush, the timetable, the ferries' laps — mixed
// into a plan the live layer (audio.js) can perform and the offline renderer
// (render_wav.mjs) can bake to a WAV. No seed stream of its own: it draws
// nothing from any RNG, so it is resolution-free by construction and its
// witness table regenerates from (scene, t) alone. Loads after city-build.js
// (it reads Harbor.build.ferryAt) and destructures its dependencies at load
// time (§7.1), so the manifest order is the dependency graph.

(() => {
  "use strict";

  const { clamp, smooth, mod1 } = Harbor.math;
  const { PALETTES } = Harbor.palettes;
  const { DAY_LEN, sleepAt, trainAt } = Harbor.time;
  const { stormAt, lightningAt, stormSeed } = Harbor.weather;
  const { fogAt } = Harbor.fog;
  const { snowAt } = Harbor.snow;
  const { ferryAt } = Harbor.build;

  Harbor.sound = (() => {
    // ---------------------------------------------------------------- the voice
    // The mix, in one breath:
    //   drone   — the harbor's own voice: water against piling, louder at
    //             night, hushed while the city sleeps
    //   swell   — a slow tide of amplitude on the drone (period ≈ 11.4 s)
    //   rain    — the storm cell, straight from stormAt
    //   thunder — the lightning, DELAYED: sound arrives after light, and the
    //             delay is the city's own distance from the cell
    //   wind    — the weather's breath: snow gusts and rain, a little haze
    //   muffle  — how thickly the air eats treble: snow first (fresh fall and
    //             deep drift both absorb), then fog, then rain — the muffled
    //             hush the menu asked the harbor for, as a NUMBER
    //   trainHorn — two blasts as the train clears the span (the menu's
    //             "a reason for a horn of its own")
    //   ferryHorns — one blast per ferry lap, louder at night and in fog
    //             (a ship in poor visibility sounds up — seamanship, as
    //             pure arithmetic)

    // The thunder's distance: each city sits a different way from its storm
    // cell. Pure in the storm offset — no fresh RNG draw, the same salt the
    // strike schedule already uses, stretched differently (×7.31, +0.13) so
    // the delay and the strike rhythm never fall into lockstep. Bounded
    // [0.6, 2.8] seconds: close rumbles and far ones, but never silent sky.
    function thunderDelay(s) {
      return 0.6 + 2.2 * mod1(s.stormOffset * 7.31 + 0.13);
    }

    // One smooth rectangular blast: full at the center c, tapering to nothing
    // at ±w. The train's two blasts are this twice; a horn you cannot
    // regenerate is not a horn.
    function bump(u, c, w) {
      return smooth(clamp(1 - Math.abs(u - c) / w, 0, 1));
    }

    // The train's horn: two blasts on the far side of the span — a long one
    // and a short one — ending exactly where the train leaves it (the second
    // blast's taper closes at p = 1.0). Zero when the train is off the span,
    // so the horn can never sound over an empty bridge. Pure in the timetable.
    function trainHornAt(tr) {
      if (!tr.active) return 0;
      return clamp(bump(tr.p, 0.885, 0.05) + bump(tr.p, 0.965, 0.035), 0, 1);
    }

    // The whole harbor mix at time t. Pure in (s, t): reads only the pure
    // clocks, touches no RNG, never looks at W or H — the same voice at
    // 1280×800 and 1600×900, the resolution lesson taken to its conclusion
    // (sound has no pixels to be resolution ABOUT). One inherited exception:
    // the ferries' count and lap parameters live on the geometry RNG tail,
    // so a wider window may keep more boats — the voice speaks for whichever
    // fleet the window actually built.
    function voiceAt(s, t) {
      // — the day, for night and sleep (computed from the phase directly,
      //   not via cyclePos: cyclePos reads s.W and s.horizon, and the voice
      //   must not care how wide the window is)
      const phase = mod1(t / DAY_LEN);
      const alt = -Math.cos(phase * Math.PI * 2);
      const dayI = clamp(alt * 2.2, 0, 1);
      const night = 0.30 + 0.70 * (1 - dayI);
      const sleep = sleepAt(phase);

      // — the weathers, straight from their own clocks
      const rain = stormAt(t, s.stormOffset).rainI;
      const fogI = fogAt(t, s.fogBank.offset).fogI;
      const snow = snowAt(t, s.snowField.offset);

      // — the harbor's voice: water against piling. Louder after dark,
      //   hushed through the small hours while the city sleeps.
      const drone = (0.22 + 0.16 * night) * (1 - 0.30 * sleep);
      // — the swell: one slow sine, phase-shifted per city so the eight
      //   harbors never breathe in unison. The city's number comes from the
      //   palette table itself (s.p is the palette, not its index — the
      //   voice learned that the hard way, at t=0, in the dark).
      const pi = Math.max(0, PALETTES.indexOf(s.p));
      const swell = 0.5 + 0.5 * Math.sin(t * 0.55 + pi * 0.7853981634);

      // — the wind: the weather's breath, mostly the snow's gusts and the
      //   storm's drive
      const wind = clamp(0.55 * snow.snowI + 0.35 * rain, 0, 1);

      // — the muffle: how thickly the air eats treble. Fresh fall AND deep
      //   drift both absorb (the (0.5 + 0.5·acc) term), fog closes the
      //   horizon, rain salts the edges. Bounded at 0.92: the harbor is
      //   never deaf, only muffled.
      const muffle = clamp(0.55 * snow.snowI * (0.5 + 0.5 * snow.acc)
                         + 0.30 * fogI + 0.12 * rain, 0, 0.92);

      // — the thunder: the strike schedule read at t − delay, with the
      //   rain level it would have seen at strike time (a strike needs a
      //   cell overhead; the cell may have moved since). Sound after light,
      //   by the city's own distance.
      const d = thunderDelay(s);
      const thunder = lightningAt(t - d, stormAt(t - d, s.stormOffset).rainI, stormSeed(s));

      // — the crossing: two blasts as the train clears the span
      const tr = trainAt(t, s.train.offset);
      const trainHorn = trainHornAt(tr);

      // — the ferries: one blast per lap, as u crosses 0. The lap boundary
      //   is the same edge the wake reads (ferryAt's raw), so the horn and
      //   the wake can never disagree about where a lap begins. Loudness
      //   rides the greater of night and fog — visibility, not the clock.
      const vis = Math.max(night, fogI);
      const ferryHorns = s.ferries.map((f) => {
        const fa = ferryAt(f, t);
        return smooth(clamp(1 - fa.u / 0.018, 0, 1)) * (0.35 + 0.65 * vis);
      });

      return {
        t, phase, alt, night,
        drone, swell, rain, thunder, wind, muffle,
        trainHorn, hornDir: tr.dir, hornOct: ((tr.n % 2) + 2) % 2,
        ferryHorns,
      };
    }

    return { voiceAt, thunderDelay };
  })();
})();