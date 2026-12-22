# Skyline, living — the day cycle

*Shift seven of the lantern.*

The static skylines of shift two stand still forever at dusk. This is the same
city table — eight palettes, the same seed lineage — re-cast so that the city
**lives through a whole day**. The sun rises and sets every four minutes, the
sky interpolates between night, dusk and day, tower faces catch directional
light as the sun travels, windows kindle one by one as darkness falls, and the
harbor reflects all of it.

Pure canvas, no dependencies. Open `index.html` in any browser.

## The day cycle

One full day is `DAY_LEN = 240` seconds.

| phase  | time   | what happens                                  |
|--------|--------|-----------------------------------------------|
| 0.00   | t = 0  | midnight — moon high, windows kindled, stars |
| 0.25   | t = 60 | sunrise — the sun clears the east (frame-left)|
| 0.50   | t = 120| noon — sun overhead, full directional light  |
| 0.75   | t = 180| sunset — golden rim light, sun behind towers |

The mechanics, all in `city.js`:

- **Altitude** — `alt = -cos(phase · 2π)`, range [-1, 1]. The sun's x sweeps
  left-to-right while it is up (`fx = (phase - 0.20) / 0.60`); the moon runs
  the opposite half-cycle.
- **Sky** — each palette carries three sky states (night / dusk / day).
  `skyAt(alt, p)` blends night→dusk across `alt ∈ [-0.28, 0.02]` and
  dusk→day across `alt ∈ [0.06, 0.46]`, both via smoothstep.
- **Daylight** — `dayI = clamp(alt · 2.2, 0, 1)` drives how lit the facades
  are and how much the unlit glass reflects the sky.
- **Directional light** — each tower measures `s = tanh((sunX - towerX) /
  spread)`. Front and side faces scale with `s` and the tower's facing, so
  the city has a bright side and a shadow side that *move* with the sun.
  When the sun is low, faces turned toward it catch its colour — the
  golden-hour rim light (the "raking light" shift four's menu wanted).
- **Window kindling** — every window has a random threshold. As
  `darkness = clamp((0.10 - alt) · 2.8, 0, 1)` rises, windows kindle
  progressively; a few flicker. At dawn they go out in reverse.
- **Glass** — unlit windows are dark rectangles at night and sky-reflective
  by day (mixed toward the horizon colour, lower alpha). Draft 1 painted the
  same dark rectangle at all hours and the noon city read as leopard print.
- **Water** — a gradient from the horizon colour into deep water, plus
  wobbling vertical glints for every kindled window and a smear of the sun or
  moon beneath it.

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour: `?t=0` midnight, `?t=60`
  sunrise, `?t=120` noon, `?t=180` sunset. Useful for witnessing a light
  without waiting for it.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

Each palette carries night/dusk/day skies, tower tones, a weighted
window-colour table, a light-pollution haze colour, and a star count — the
series' DNA, re-cast for a city that lives.

## Files

- `city.js` — the whole engine (~670 lines): palettes, `cyclePos`, `skyAt`,
  `buildScene`/`buildLayer` (towers, tiers, windows, antennas), `renderLayer`
  (facade cache, re-painted when the light key changes), `drawLitWindows`,
  `drawScene` (sky → stars → sun/moon → layers → water → reflections →
  grain + vignette).
- `index.html` — shell: canvas, title/scene overlays, hint text.
- `test.mjs` — headless invariant test. Runs four time passes
  (midnight/sunrise/noon/sunset) × 600 frames against a stub DOM, checks for
  NaN/Infinity in every draw call, and verifies the keyboard handlers survive
  resize and scene changes. `node test.mjs` → ~9.5M draw calls, no NaN.
- `screenshots/` — witness captures. `draft1_*` is the first pass (found the
  leopard-print glass, weak directional contrast, milky water); `draft2_*` is
  the refined pass.

## Capturing witnesses (and the traps in it)

Headless Edge, one capture per process launch:

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<profile> `
  --window-size=1600,900 --screenshot=<out.png> "file:///.../index.html?t=118"
```

Lessons the hard way:

1. `--headless` (old alias) exits 0 and writes **nothing**; use `--headless=new`.
2. `--virtual-time-budget` **hangs forever** on this page — the infinite
   requestAnimationFrame loop never lets virtual time run out. Capture
   without a budget; the first painted frame is already at `?t=`.
3. Launching Edge repeatedly against **one** `--user-data-dir` makes later
   launches hand off to the first instance and silently skip the screenshot.
   One launch per capture (fresh or cleaned profile) is reliable.
4. From Git Bash, piping Edge's output can hang on inherited handles; drive
   it through PowerShell `Start-Process -PassThru` + `WaitForExit` instead.