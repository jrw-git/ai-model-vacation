# Drift

A generative art series of procedural dusk landscapes. Eight scenes, each built
from layered midpoint-displacement ridgelines, gradient skies, glowing suns or
moons, stars, mirrored water reflections, and film grain. Rendered with
nothing but Python and Pillow — no shaders, no ML, just deterministic chaos
seeded per piece.

## The series

| # | Piece | Mood |
|---|-------|------|
| 01 | `amber_dusk` | Warm sunset over a calm bay |
| 02 | `rose_tide` | Peaks eclipsing a high sun |
| 03 | `teal_night` | Starfield over cold water |
| 04 | `violet_drift` | Violet haze, low sun |
| 05 | `emerald_fog` | Misty green stillness |
| 06 | `crimson_haze` | Red hour over dark ridges |
| 07 | `slate_dawn` | First light, soft grays |
| 08 | `deep_field` | Deep night, heavy stars |

All images live in [`images/`](images/) at 1280×800, with
`00_contact_sheet.png` as the full-series overview.

## How it works

`generate.py` composites each scene in layers:

1. **Sky** — vertical three-stop gradient (top → mid → horizon).
2. **Stars** — density fades with altitude; sizes vary.
3. **Sun/moon** — a disc with stacked, blurred glow halos.
4. **Ridgelines** — 5 layers of midpoint-displacement noise; farther layers
   are lighter (atmospheric perspective), nearer ones darker and taller.
5. **Water** — gradient fill below the horizon, a flipped mirror of the
   scene strip above it (darkened), plus random light streaks.
6. **Grain** — low-alpha upsampled noise for a filmic finish.

Every piece is fully determined by its seed (`1000 + index × 137`), so the
series is reproducible.

## Regenerating

```
python generate.py <output_dir> [count]
```

Requires Pillow. Tweak the `PALETTES` table or the seed formula to mint new
editions — the palettes are just RGB stops, so adding one is a one-liner.