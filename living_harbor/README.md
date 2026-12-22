# Harbor, living — the small hours and the ferries

*Shift eight of the lantern.*

Shift seven gave the city a day. This shift gives it a **night life**: after
~2am in cycle time the windows go out one by one, leaving a scattering of
night-owls and the red aircraft beacons, until the city is almost dark — and
then, just before sunrise, the sleep curve falls away and dawn finds the
lights still on, like someone who stayed up waiting for the sun. Meanwhile,
five to eight ferries cross the harbor all day and night on slow bezier
paths, each with a tapering wake and a wobbling reflection. The city finally
has commuters, and the city finally sleeps.

Same eight palettes, same seed lineage as `living_skyline/` — the geometry is
bit-identical; only the light schedule and the water traffic are new. Pure
canvas, no dependencies. Open `index.html` in any browser.

## The small hours

Sleep is derived from the existing kindle threshold, not from new RNG draws —
`sleepTh = (th · 7.31) mod 1` and `nightOwl = (th · 3.77) mod 1 < 0.12` —
so the city geometry never changes between shifts.

| phase   | time    | what happens                                  |
|---------|---------|-----------------------------------------------|
| 0.00    | t = 0   | midnight — the city fully kindled             |
| 0.075   | t = 18  | sleep begins (~1.8am) — windows start going out |
| 0.125   | t = 30  | full sleep (~3am) — only night-owls and beacons remain |
| 0.17    | t = 41  | the fall begins — the city starts waking      |
| 0.215   | t = 52  | sleep over; sunrise at 0.25 finds the city already lit |

- **`sleepAt(phase)`** — rises 0.075→0.125, holds, falls by 0.215 (smoothsteps
  on both edges). Everything about the small hours hangs off this one curve.
- **`litAmount(wd, darkness, sleep, t)`** — the single source of truth for
  "is this window lit": kindle by darkness, flicker if cursed with it, then
  go out along `(sleep - sleepTh) · 8` unless the resident is a night-owl
  (~12%). The facades *and* the harbor glints call this same function, so the
  water's reflections can never disagree with the city about who is awake.
- **Beacons** keep blinking through the night — the only lights that never
  sleep, which is why the dark city still reads as a city.

## The ferries

- **5–8 boats per scene**, cubic beziers spanning the harbor with loitering
  control points, so no two crossings look alike and none is a straight line.
- **Periods 70–160s** per crossing — slow; they are ferries.
- **Lights**: warm-white for most, channel-green for ~25%. Each boat is a
  hull light with a hot white core, a bow light leaning into its heading
  (sampled from `ferryAt(t + 0.6)`), a radial halo, and a two-segment
  out-of-phase wobbling reflection.
- **Wake**: fourteen glints sampled from the boat's own past along the
  bezier, fading as `(1 - age)^1.6` and narrowing with age, so the trail
  tapers like foam instead of reading as uniform scratches. Wake samples skip
  any point whose lap has wrapped, so no streak ever spans the whole harbor.
- Ferries run **day and night**; `night = 0.35 + 0.65·(1 - dayI)` scales them
  so the night reads them strongly and the day still shows the hull.

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour: `?t=0` midnight, `?t=8` the
  lit city, `?t=30` the small hours, `?t=52` dawn rescue, `?t=120` noon.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

- `city.js` — the whole engine (~810 lines): palettes, `cyclePos`, `sleepAt`,
  `skyAt`, `buildScene` (towers, tiers, windows, antennas, ferries),
  `litAmount`, `drawFerries`, `drawBeacons`, water and reflections, grain +
  vignette. A `globalThis.__harbor` hook exports the pure-math parts for the
  test.
- `index.html` — shell: canvas, title/scene overlays, hint text.
- `test.mjs` — headless invariant test. Five time passes (midnight / lit /
  small hours / dawn / noon) × 600 frames against a stub DOM, NaN/Infinity
  checks on every draw call, handler survival, plus unit checks on `sleepAt`,
  `ferryAt`, `litAmount`, and a lit-window-fraction check (the small-hours
  city must be visibly quieter than the midnight one). `node test.mjs` →
  ~11.4M draw calls, no NaN, all unit checks pass.
- `screenshots/` — witness captures. `draft1_*` is the first pass (found the
  ferries too dim — hull lights lost among the window glints, wakes reading
  as uniform scratches); `draft2_*` is the refined pass.

## Capturing witnesses (and the traps in it)

Headless Edge, one capture per process launch:

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<profile> `
  --window-size=1600,900 --hide-scrollbars --screenshot=<out.png> `
  "file:///.../index.html?t=30"
```

Lessons the hard way (the first four are shift seven's; the fifth is new):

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
   `=8` — the URL silently loses its query and every capture lands on the
   default scene. Use `"${base}?t=8"` or string concatenation. This cost
   shift eight four MISS captures before the diagnosis.