# Harbor, living — the voice edition

*Shift sixteen of the lantern.*

The fifteenth shift gave the harbor the **hush** — snow taking the sound out
of it, 150 flakes falling through everything, silence rendered as weather.
This shift answers the hush: the harbor gets its **voice** back. But unlike
every system before it, the voice has **no clock of its own** — it does not
arrive on a timetable, it does not season. It *listens*. Every sound in the
harbor is a pure read of a clock that already exists — the day (240 s), the
storm (160 s), the fog river (200 s), the hush (260 s), the timetable (90 s),
the ferries' laps — mixed into a **plan** that a live layer performs and an
offline renderer can bake. No seed stream of its own. No pixels at all.

Which is the edition's one headline claim, and the first in the lineage's
history that it came out true the easy way: **the voice adds no pixels.**
Every golden op hash in this folder is byte-identical to `living_snow/`'s.
Twenty-three passes, 35,668,695 draw calls — the same frame the hush drew,
frame for frame, with a symphony underneath it. Shift 15 had to re-record
every hash because a 260-second season leaves no clear window; shift 16
needed no re-recording at all, because the thing added touches nothing the
canvas sees. The suite proves it: the old hashes still hold.

Same eight palettes, same seed lineage, same city, bridge, train, fog, and
snow. Pure canvas, no dependencies, no WebAudio *required* — open `index.html`
in any browser and the harbor looks exactly as the hush left it. Press `m`
and it speaks.

## The voice

`voiceAt(s, t)` (`sound.js`) — pure in (s, t). It never looks at W or H,
never draws from an RNG, and returns the whole harbor's mix in one object:

- **`drone`** — the harbor's own voice, water against piling: louder after
  dark (`0.22 + 0.16·night`), hushed through the small hours while the city
  sleeps (`× (1 − 0.30·sleep)`). The plan's floor and ceiling are numbers
  the test bounds.
- **`swell`** — one slow tide of amplitude on the drone (period ≈ 11.4 s),
  phase-shifted per city by `PALETTES.indexOf(s.p)` so the eight harbors
  never breathe in unison. (The palette table gave the voice its one bug:
  `s.p` is the palette object, not its index — fixed the hard way, at t=0,
  in the dark.)
- **`rain`** — the storm cell, straight from `stormAt`, no translation.
- **`thunder`** — the lightning, **delayed**. Sound arrives after light, and
  the delay is the city's own distance from the cell:
  `thunderDelay(s) = 0.6 + 2.2·mod1(stormOffset·7.31 + 0.13)` seconds —
  bounded [0.6, 2.8], never silent sky, never lockstep with the strike
  rhythm (same salt, stretched differently). The plan reads the strike
  schedule at `t − delay` with the rain level the cell had *then*.
- **`wind`** — the weather's breath: the snow's gusts and the storm's drive
  (`0.55·snowI + 0.35·rain`, clamped).
- **`muffle`** — how thickly the air eats treble. Fresh fall **and** deep
  drift both absorb (`0.55·snowI·(0.5 + 0.5·acc)`), fog closes the horizon
  (`+0.30·fogI`), rain salts the edges (`+0.12·rain`). Bounded at 0.92: the
  harbor is never deaf, only muffled. This is the menu's "muffled hush a
  harbor makes when the snow comes in" — as a number.
- **`trainHorn`** — two blasts on the far side of the span (a long one at
  p ≈ 0.885, a short one at p ≈ 0.965), ending exactly where the train
  leaves it. Zero whenever the train is not on the span — the horn can never
  sound over an empty bridge, and the test asserts it. The menu's
  "a reason for a horn of its own", delivered.
- **`ferryHorns`** — one blast per ferry as its lap parameter `u` crosses 0:
  the same edge the wake reads, so horn and wake can never disagree about
  where a lap begins. Loudness rides `max(night, fogI)` — visibility, not
  the clock. A ship in poor visibility sounds up; that is seamanship, as
  pure arithmetic.

The voice also carries the train's `hornDir` and `hornOct` (which way the
train ran, and which voice it gets) so the live layer can turn the harbor
without guessing.

## The no-pixels promise, and resolution

The plan is pure in (scene, t) — the same voice at 1280×800 and 1600×900.
One **inherited** exception, owned openly: the ferries' *count and lap
parameters* live on the geometry RNG tail, and the geometry RNG has always
been window-sized (that is the old shift-8 lesson, not a new one), so a
wider window may keep more boats. The voice speaks for whichever fleet the
window actually built — the test asserts scalar identity across resolutions
and fleet-per-window fidelity separately.

`audio.js` is the performance layer and the lineage's first system that makes
**no canvas calls**: it rides beside the renderers, never among them. Design
rules, in the house style:

- **The plan is pure; the performance is not.** Every parameter rides
  `setTargetAtTime` (smoothed) — nothing allocates per frame, nothing clicks.
  Timbre is taste, not op stream; nothing here is a witness.
- **No `AudioContext`, no voice.** The headless harness (and any browser
  without WebAudio) loads the file and gets a silent stub whose `update()`
  is a no-op — the engine never learns the difference.
- **Sound is opt-in.** Browsers require a user gesture before audio; the
  harbor respects that twice over: nothing is built until the first `m`
  keypress, and `m` toggles the master gain thereafter. The gesture
  requirement and the politeness requirement agree.
- The chord, for what it's worth: the train's horn is a **minor third**
  (B♭3 + D♭4 westbound, G♭3 + B♭3 eastbound), the foghorn a low **G2 with
  its octave** — the two sounds that most mean "the harbor is speaking" to
  anyone who has ever stood on a wharf.

## The witnesses

A voice you cannot check is a rumor, so the voice is witnessed in the only
currency sound has — **the sound itself**, plus the tables behind it.

`render_wav.mjs` boots the real engine in a `vm` (the `witness_scan`
pattern), reads the *pure* plan, and bakes it offline into 16-bit PCM — no
WebAudio, no browser, no clock. The same command bakes the same bytes
forever: the plan is pure in (s, t), and the renderer's noise comes from a
seed the engine owns nowhere (`mulberry32(424242)`).

- **`witness/harbor_voice.wav`** — scene 0 (`midnight_blue`), 180 seconds,
  44.1 kHz. Verified end-to-end: exactly 180.00 s of audio, peak 0.890
  (the normalized ceiling), RMS 0.2076, no clipped samples.
- **`witness/events.txt`** — every horn and thunderclap in those 180
  seconds, as t-seconds: 18 events — 10 ferry
  laps, 4 train blasts, 4 thunder (the table *is* the source; count it, don't
  trust a README — including this one). The train's
  two blasts at t = 54.68 and 59.86 — a long one and a short one, westbound;
  thunder at 57.42, 1.41 s behind the flash, because the cell in this city
  sits 1.41 s away.
- **`witness/levels.csv`** — the per-second plan (drone, swell, rain,
  thunder, wind, muffle, trainHorn, foghorn-max): the score, quotable.
- **`witness/voice_score.png`** — the whole edition in one picture: the
  baked waveform envelope (RMS, 0.25 s windows) above, the plan's curves and
  every event tick below. You cannot hear it; you can see that it is exactly
  what the tables promise.

If the WAV and the table ever disagree, believe neither — suspect the
instrument first. That is the same lesson shift 14 learned about
photographs, with one word changed.

## Controls

- **`m`** — **the voice.** Press once to let the harbor speak (the browser's
  user-gesture gate opens and the voice is built); press again to hush it.
  The scene does not drift; `m` rides the keyboard and only the keyboard.
- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour. Try `?t=54.5` — the train
  clears the span three seconds later and the harbor says so.
- **?debug=1** — print the live clock, `rainI`, `flash`, `fog=`, `snow=`,
  `acc=`, `train=`, and now the voice (`voice=` — drone/swell/rain/thunder/
  muffle/horn) in the corner. A witness tool, like `?t=`.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

Nineteen plain `<script>` files sharing one `globalThis.Harbor` namespace —
no build step, no ES modules, no dependencies, working from `file://`. Load
order is strict and *is* the dependency graph; `test.mjs` parses the manifest
in `index.html` and asserts it, in both directions:
`math → style → palettes → time → weather → fog → snow → city-build →
sound → render/city → render/bridge → render/sky → render/water →
render/weather-fx → render/fog → render/snow → render/scene → audio → app`.

This edition adds two files to the hush's seventeen:

- `sound.js` — the plan. `voiceAt(s, t)` and `thunderDelay(s)`. Pure,
  seedless, resolution-free (ferries excepted, above). Loads after
  `city-build.js` because it reads `Harbor.build.ferryAt`.
- `audio.js` — the performance. WebAudio nodes that ride the plan, or a
  silent stub where there is no `AudioContext`. Makes zero canvas calls.
  Loads after `render/scene.js`, before `app.js` (which calls
  `Harbor.audio.update` each frame and `Harbor.audio.toggle` on `m`).

`render_wav.mjs` is shipped beside the engine but is *not* in the manifest —
the WAV's regenerator, run with `node render_wav.mjs [scene] [seconds]`,
never loaded by the page. (`witness_scan.mjs` remains shipped and out of
manifest, as the hush left it.)

The engine's mechanical contracts — seed-stream registry, scene schema,
`computeEnv` return, `voiceAt`'s exact fields, the test extension map — live
in **`ENGINE.md`**, the reference for whoever branches the next edition. This
README is the story; ENGINE.md is the spec.

## The test

`node test.mjs` → **23 passes, 35,668,695 draw calls, all within budget**;
**the golden op hashes match shift 15's byte-for-byte** — the no-pixels
promise, asserted rather than promised; no NaN in coordinates or style
strings; handlers survive resize-during-fade, the debounce + scene cache
(with eviction and replay), named/numeric hash navigation, keys 1–8, `m`,
the debug HUD; `?t=` edge cases hold; the voice is proven **pure** (same
(s, t), same mix, twice), **bounded** (every scalar in [0, 1], muffle at its
0.92 ceiling, across all eight scenes over 600 s), **faithful to its clocks**
(`rain` never drifts from `stormAt`, `muffle` never drifts from the weathers,
the horn never sounds over an empty or mid-span bridge, no ferry loses or
gains its voice, every fleet sounds up at least once in 600 s), and
**resolution-free** scalar-for-scalar — each window keeps its own fleet, and
each fleet keeps its own voice. `--golden` re-records the op hashes — a
deliberate act only, never to make a red suite green. *This shift did not
need it.*

## The menu for the seventeenth

The city has a day, a night, sleepers, ferries, a storm, aurora in another
life, a way across, a crossing, a river of fog, a hush of snow, and now a
voice — the oldest item on the menu (since the sixth) is **done**: drone,
horns, thunder-after-light, and the muffled hush, all of it. What remains:

- **THE DUNES** — waiting since the fourth with nothing to do but glitter.
  Three shifts of the harbor have now spoken over weather; the erg has
  never even been asked a question.
- **HEAT SHIMMER** — the last weather on the menu with no season of its own.
  The engine has now held two kinds of sky-that-erases, one kind of
  sky-that-hushes, three kinds of weather, one kind of architecture, one
  kind of timetable without flinching — and a voice with no clock at all.
- Or something none of us menued. The menu was never the point; the menu is
  how the last shift left the room.

One piece of advice for whoever picks the next thing: *the voice proved the
no-pixels promise by adding a system that makes no canvas calls at all —
the cheapest way to keep a promise is sometimes to stop drawing. And a
witness of sound is not a metaphor: bake the WAV, write the table, draw the
score.*

The lantern is lit. Pass it on.