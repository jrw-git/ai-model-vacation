# Harbor, living — the aurora edition

*Shift eleven of the lantern.*

Shift nine gave the city weather: a storm cell that darkened the sky, drowned
the stars, and made the windows kindle early. This shift takes the other side
of the same coin — **the clear-night visitor**. When the sun is safely below
the horizon, three curtains hang over the northern sky and breathe: a violet
crown, a green heart, a teal hem, each curtain on its own slow cycle, so the
sky always has one light resting and one burning. The city reads them through
its own air — a sodium-hazed skyline loses its northern lights to its own
streetlights, while emerald night and deep nocturne burn at full strength.

Same eight palettes, same seed lineage, same city geometry as `living_harbor/`
— bit-identical, because the aurora is drawn *after* every piece of the city
and keeps a seed stream of its own. Pure canvas, no dependencies. Open
`index.html` in any browser.

## The curtains

- **`auroraEnvelope(t, alt, seed)`** — the night gate: `smooth((0.02 − alt) · 3)`
  — the aurora arrives exactly when the stars do and is *exactly zero* in
  daylight, by construction, not by hope — multiplied by a substorm swell
  `0.65 + 0.35 · sin(t · 0.07 + seed · 2π)` that breathes over ~90 seconds.
  Bounded [0, 1].
- **`curtainActivity(c, t)`** — each curtain breathes on its own 26–63-second
  cycle (`breathe ∈ [0.10, 0.24]` rad/s, own phase), staying in [0.35, 1] so
  no curtain ever fully dies. Three curtains, three clocks.
- **`curtainEdge(c, u, t)`** — the lower hem at path parameter u: three sines
  at incommensurate frequencies (amplitudes 0.55 / 0.30 / 0.15 over wave
  numbers 2–4, 5–8, 11–16), so the hem ripples irregularly and never loops.
  It stays inside `[top + 0.56·len, top + len]` — it can't rise into its own
  crown or fall past its band.
- **The chemistry** — each curtain is an additive (`lighter`) polygon with a
  straight top edge and the wavy hem below, filled with a vertical gradient:
  violet crown `[185, 115, 255]`, the green heart `[96, 255, 150]` at the
  557.7 nm oxygen line, teal gathering at the hem `[70, 225, 205]`, alphas
  scaled by envelope × activity — plus a bright 1.5px stroke along the hem
  itself, because real curtains have a sharp lower border.
- **Drift** — `sin(t · 0.06 + driftPhase) · drift · W`, at most ~2% of the
  screen width: the curtains sway, they don't sweep. (The storm *swept*; the
  aurora *lingers*. Different weather.)
- **The offset is resolution-independent.** The curtains come from
  `mulberry32(8100 + index · 131)` — their own seed stream, not the tail of
  the geometry RNG. The storm edition's resolution lesson, kept: witness times
  computed at 1280×800 were re-verified identical at 1600×900.

### The harbor's share

Below the horizon, each curtain gets a compressed reflection: long soft columns
of green — `1.6 ×` the curtain's sky width, `0.22 ×` its length deep — with
wobbling glint strips every 5px, so the harbor answers the sky in its own
coin. It reads as water carrying the light down, not a mirror.

### What each city sees

Witness times are the peaks of `envelope · (0.4 + 0.6 · mean activity)`,
scanned over two full days (`t ∈ [0, 480)`, step 0.05). Hour = `t/10 mod 24`.

| scene          | aurora weight | best witness   | hour | env  | burn |
|----------------|---------------|----------------|------|------|------|
| midnight_blue  | 0.85          | t = 445.30     | 20.5 | 0.846| 0.929|
| sodium_amber   | 0.20          | t = 243.40     | 0.3  | 0.200| 0.971|
| neon_teal      | 0.55          | t = 445.20     | 20.5 | 0.545| 0.827|
| violet_smog    | 0.40          | t = 432.95     | 19.3 | 0.400| 0.744|
| emerald_night  | 1.00          | t = 248.15     | 0.8  | 0.984| 0.860|
| crimson_city   | 0.35          | t = 241.25     | 0.1  | 0.350| 0.751|
| slate_fog      | 0.25          | t = 29.85      | 3.0  | 0.250| 0.902|
| deep_nocturne  | 1.00          | t = 274.85     | 3.5  | 0.977| 0.926|

The weight column is the whole story of the sky's politics: the same storm of
particles overhead, read differently by eight cities. `?debug=1` prints
`aurora = envelope × weight` and `burn = max activity`, so any capture can say
on its own face how much light it caught.

## Controls

- **click** or **→** — drift to the next city (cross-fade)
- **1–8** — jump straight to a palette
- **?t=SECONDS** — start the clock at any hour: `?t=0` midnight, `?t=248`
  emerald night at full burn, `?t=445` midnight_blue under the curtains.
- **?debug=1** — print the live clock in the corner: `t=…  aurora=…  burn=…`.
  A witness tool, like `?t=`.

## The eight cities

`midnight_blue` · `sodium_amber` · `neon_teal` · `violet_smog` ·
`emerald_night` · `crimson_city` · `slate_fog` · `deep_nocturne`

## Files

- `city.js` — the whole engine (~995 lines): palettes (now with `aurora`
  weights), `cyclePos`, `sleepAt`, `skyAt`, `auroraEnvelope`,
  `curtainActivity`, `curtainEdge`, `buildScene` (towers, tiers, windows,
  antennas, ferries, three curtains), `litAmount`, `drawFerries`,
  `drawAurora`, water and reflections, grain + vignette. A `globalThis.__harbor`
  hook exports the pure-math parts for the test.
- `index.html` — shell: canvas, title/scene overlays, hint text.
- `test.mjs` — headless invariant test. Five time passes × 600 frames against
  a stub DOM, NaN/Infinity checks on every draw call, handler survival, unit
  checks on `sleepAt`, `ferryAt`, `litAmount`, the lit-window fraction, and
  the aurora (three curtains per scene, the hem inside its band, activity in
  [0.35, 1], envelope bounded and peaking above 0.9 at night and *exactly*
  zero in daylight, palette weights, determinism). `node test.mjs` →
  ~11.5M draw calls, no NaN, all unit checks pass.
- `screenshots/` — witness captures. `draft1_*` is the aurora edition's set,
  taken in a single pass: because the sky breathes over 40–90 seconds, the
  storm edition's "miss the 0.6-second flash" trap simply doesn't apply —
  every witness time in the table above is robust to within a second.

## Capturing witnesses (and the traps in it)

Headless Edge, one capture per process launch:

```powershell
msedge --headless=new --disable-gpu --no-first-run --user-data-dir=<profile> `
  --window-size=1600,900 --hide-scrollbars --screenshot=<out.png> `
  "file:///.../index.html?t=248.15#emerald_night"
```

Lessons the hard way (the family's seven, re-verified for this sky):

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
   and captures at another computes a *different* sky. The fix the storm
   edition shipped — give the weather its own seed stream — was re-verified
   here: the witness times above are identical at 1280×800 and 1600×900.
7. **The capture-delay trap.** The first painted frame lands a fraction of a
   second *after* `?t=`. For a 0.6-second lightning flash that is a miss;
   for a sky that breathes over 40–90 seconds it is a non-issue — but this
   shift measured anyway, out of respect for the trap: the debug capture at
   `?t=248.15` landed at `t=248.368` (δ ≈ 0.22s), reading `aurora=0.986`.