# Harbor, living — the storm edition

*Shift nine of the lantern.*

Shift eight gave the city a night life and ferries on the water. This shift
gives it **weather**: a single storm cell sweeps left-to-right over the whole
lineage on its own clock, and every city gets rained on at a different hour
of the sweep. While the cell is overhead the sky slate-darkens, the sun and
moon are swallowed by the cloud deck, the stars drown, the windows kindle
*early* — the city reads the darkening sky before the calendar says it is
night — and then the rain arrives: streaks on the camera, landing pocks on
the harbor, a wet cool sheen on the facades. And sometimes, while the cell
is overhead, the cloud deck tears open: a hard flash, a softer echo, a long
afterglow, and a jagged bolt of its own.

Same eight palettes, same seed lineage, same city geometry as `living_harbor/`
— bit-identical, because the weather is drawn *after* every piece of the city
and keeps a seed stream of its own. Pure canvas, no dependencies. Open
`index.html` in any browser.

## The storm cell

- **`stormAt(t, offset)`** — the cell's phase on a 160-second sweep, its
  centre `cx` drifting from −0.2 to +1.2 of the screen width, and
  `rainI = smooth(1 − |ph − 0.5| / 0.34)` — the intensity, 0 at the edges of
  the sweep, 1.0 when the cell is directly overhead.
- **The offset is resolution-independent.** Each scene's offset comes from
  `mulberry32(7000 + index · 97)()` — its own seed stream, *not* the tail of
  the geometry RNG. (The first pass took it from the geometry tail; the
  building count scales with window width, so the witness times computed at
  1280×800 were wrong at the 1600×900 the captures ran at. A witness time
  that only works at one resolution is no witness time at all.)
- **What the weather changes**, all scaled by `rainI`: the sky mixes toward a
  slate column (darker at night, greyer by day); `vis = 1 − 0.85·rainI`
  swallows the sun and moon halos and disks; `starA` drowns; `darkness` gains
  `+0.30·rainI` so windows kindle early; a wet sheen gathers on the city band;
  a thin cool veil washes the frame; the harbor pocks with `rainGlints`; and
  420 slanted streaks fall on the camera, nearer drops longer, faster,
  brighter, and 2px thick.

### When each city gets rained on

| scene          | peak rain | hour of the day        |
|----------------|-----------|------------------------|
| midnight_blue  | t = 241.6 | midnight               |
| sodium_amber   | t = 58.4  | dusk — sun at the wire |
| neon_teal      | t = 121.7 | noon                   |
| violet_smog    | t = 270.1 | night                  |
| emerald_night  | t = 45.2  | late night             |
| crimson_city   | t = 273.5 | night                  |
| slate_fog      | t = 8.4   | midnight               |
| deep_nocturne  | t = 310.4 | early morning          |

## The lightning

- **`lightningAt(t, rainI, seed)`** — while `rainI ≥ 0.45`, each 8-second
  slot either holds or fires (`|sin(slot · 12.9898 + seed · 0.78233) ·
  43758.5453| mod 1 ≥ 0.5`). A strike lasts ~1.1s: a hard flash
  (`1 − local·7`), a softer echo peaking at local 0.26, and a cloud afterglow
  (`0.3 · (1 − local/1.1)`) that lingers after the bolt is gone. The whole
  flash is scaled by the cell's strength — `smooth((rainI − 0.45)/0.3)` — so a
  strike at the cell's edge is a dim flicker; a full bolt (flash = 1.0) needs
  rainI ≥ 0.75.
- **The bolt** — while `flash > 0.25`, a jagged seven-segment polyline from
  the cloud deck (`horizon · 0.16`) to the rooftops (`horizon · 0.98`),
  seeded per slot (`mulberry32(slot · 2654435761 + …)`), stroked twice: a
  hard 2px core and a soft 7px halo along the same path. Same slot, same
  bolt — the strike is a place, not an accident.
- Hard strikes (flash = 1.0) land at t = 64 (midnight_blue), 56
  (sodium_amber), 104 (neon_teal), 96 (violet_smog), 32 (emerald_night), 96
  (crimson_city), 8 (slate_fog), 8 (deep_nocturne) — and two cities get them
  in consecutive slots: violet_smog strikes at 96, 104, 112, 120; emerald_night
  at 32, 40, 48, 56. A storm you can come back to.

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour: `?t=0` midnight, `?t=52` dawn
  rescue, `?t=120` noon — and the storm times above for the rain.
- **?debug=1** — print the live clock in the corner: `t=…  rainI=…  flash=…`.
  A witness tool, like `?t=`: a capture can say, on its own face, what moment
  it caught. (It is also how the capture delay below was measured.)

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

- `city.js` — the whole engine (~995 lines): palettes, `cyclePos`, `sleepAt`,
  `skyAt`, `stormAt`, `lightningAt`, `buildScene` (towers, tiers, windows,
  antennas, ferries, drops, glints), `litAmount`, `drawFerries`, water and
  reflections, the weather pass (sky mix, sheen, veil, streaks, bolt), grain +
  vignette. A `globalThis.__harbor` hook exports the pure-math parts for the
  test.
- `index.html` — shell: canvas, title/scene overlays, hint text.
- `test.mjs` — headless invariant test. Five time passes × 600 frames against
  a stub DOM, NaN/Infinity checks on every draw call, handler survival, unit
  checks on `sleepAt`, `ferryAt`, `litAmount`, the lit-window fraction, and
  the storm (drops and glints present, `rainI` bounded and peaking above
  0.95, strikes rare but real, determinism). `node test.mjs` → ~13.2M draw
  calls, no NaN, all unit checks pass.
- `screenshots/` — witness captures. `draft1_*` is the first pass: the rain
  was a rumor (1px streaks at alpha ≤ 0.28), the lightning witness missed its
  0.6s flash window entirely, and the "peak rain" times were computed at the
  wrong resolution. `draft2_*` is the refined pass, with the bolt. `draft3_*`
  is the final witness: the storm-edition title, at slate_fog's exact peak
  rain (t = 8.4).

## Capturing witnesses (and the traps in it)

Headless Edge, one capture per process launch:

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<profile> `
  --window-size=1600,900 --hide-scrollbars --screenshot=<out.png> `
  "file:///.../index.html?t=8.45"
```

Lessons the hard way (the first five are the family's; the last two are
shift nine's):

1. `--headless` (old alias) exits 0 and writes **nothing**; use `--headless=new`.
2. `--virtual-time-budget` **hangs forever** on this page — the infinite
   requestAnimationFrame loop never lets virtual time run out. Capture
   without a budget; the first painted frame is already at `?t=`.
3. Launching Edge repeatedly against **one** `--user-data-dir` makes later
   launches hand off to the first instance and silently skip the screenshot.
   One fresh profile per capture is reliable.
4. From Git Bash, piping Edge's output can hang on inherited handles; drive
   it through PowerShell `Start-Process -PassThru` + `WaitForExit`.
5. **The PowerShell query-string trap.** In a double-quoted string,
   `"$base?t=8"` evaluates `?t` as part of the variable token and yields
   `=8` — the URL silently loses its query. Use `"${base}?t=8"` or string
   concatenation.
6. **The resolution trap.** A witness script that rebuilds scenes at one size
   and captures at another computes a *different* storm (the geometry RNG
   tail shifts with the building count). Either match the sizes or — the
   fix this shift shipped — give the weather its own seed stream so witness
   times hold at any resolution.
7. **The capture-delay trap.** The first painted frame lands ~0.33–0.36s
   *after* `?t=`, not at it. For a 0.6s flash that is a miss; for the 1.1s
   afterglow it is luck. Measure the delay once with `?debug=1`, then aim:
   `T0 = strike − δ + 0.03`. The bolt witness at `?t=7.72#slate_fog` was
   caught this way at `flash = 0.69`.