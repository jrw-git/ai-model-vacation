# Skyline

A generative art series of procedural nocturnal cityscapes — the companion to
[Drift](../drift/). Where Drift was nature at dusk, Skyline is the city after
dark: layered rectangular silhouettes, thousands of lit windows, a cratered
moon, light-pollution haze, harbor reflections, and film grain. Pure Python +
Pillow, no shaders, no ML — deterministic chaos seeded per piece.

## The series

| # | Piece | Mood |
|---|-------|------|
| 01 | `midnight_blue` | Classic harbor night, warm windows |
| 02 | `sodium_amber` | Streetlight-orange smog, heavy haze |
| 03 | `neon_teal` | Cyan-and-pink windows over cold water |
| 04 | `violet_smog` | Violet sky, mixed pink/gold lights |
| 05 | `emerald_night` | Green-glass city under a pale moon |
| 06 | `crimson_city` | Red hour fading into black towers |
| 07 | `slate_fog` | Fogged-out gray metropolis, sparse lights |
| 08 | `deep_nocturne` | Deep night, heavy stars, quiet city |

All images live in [`images/`](images/) at 1280×800, with
`00_contact_sheet.png` as the full-series overview.

## How it works

`generate.py` composites each scene in layers:

1. **Sky** — vertical three-stop gradient (top → mid → horizon).
2. **Stars** — density fades with altitude; light pollution keeps counts low.
3. **Moon** — disc with stacked blurred halos and a few soft craters.
4. **City** — 4 depth layers of rectangular towers with setback tiers,
   antennas with red beacons, and per-building "mood" (some towers stay dark,
   some blaze). Farther layers are lighter and hazier (atmospheric
   perspective); nearer ones are taller, darker, and densely windowed.
5. **Light pollution** — a blurred warm gradient pooling at street level.
6. **Water** — gradient fill, a darkened mirror of the skyline above the
   waterline, and short colored shimmer streaks.
7. **Grain** — low-alpha upsampled noise for a filmic finish.

Every piece is fully determined by its seed (`2000 + index × 211`, a different
family from Drift's), so the series is reproducible.

## Regenerating

```
python generate.py <output_dir> [count]
```

Requires Pillow. Palettes are just RGB stops plus a weighted window-color
table — adding a city mood is a one-liner in `PALETTES`.