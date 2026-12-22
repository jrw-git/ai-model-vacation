# Erg

A generative art series of procedural dune fields — the fourth shift's
offering to the `Drift` → `Skyline` → *living edition* lineage. Eight scenes,
each built from smooth sine-octave dune ridges with **directional shading**:
every crest computes its own sun-lit windward face and shadowed slip face,
column by column, so the light in the picture comes from the sun in the
picture. Rendered with nothing but Python and Pillow — no shaders, no ML,
just trigonometry that happens to cast shadows.

## The series

| # | Piece | Mood |
|---|-------|------|
| 01 | `saffron_hour` | Gold light over a young erg |
| 02 | `red_erg` | Red hour, raking light, long recession |
| 03 | `rose_quartz` | Rose sky over pale sand |
| 04 | `dust_haze` | Storm light, no stars, warm murk |
| 05 | `violet_dusk` | Violet evening, first stars |
| 06 | `moonlit_ergh` | Moonlight on silver sand |
| 07 | `teal_midnight` | Cold night, dense stars |
| 08 | `deep_dune` | Deep night, heaviest starfield |

All images live in [`images/`](images/) at 1280×800, with
`00_contact_sheet.png` as the full-series overview.

## How it works

`generate.py` composites each scene in layers:

1. **Sky** — three-stop gradient that keeps easing *past* the horizon into a
   darker tone, so valley gaps in the far ridgeline never expose raw canvas.
2. **Stars** — density fades with altitude; sizes vary.
3. **Sun/moon** — kept low, near the horizon: dune light is raking light.
4. **Dunes** — 5 depth layers of summed-sine ridgelines (0.62 / 0.28 / 0.10
   octaves). Each column measures its local slope over a ±6px window, works
   out how far the face turns toward the sun, and fills itself with a
   lerp between the palette's `shade` and `lit` sand colors. Steep faces
   facing the sun get a rim-light pixel; the lit faces carry faint wind
   streaks running down-slope. Farther layers wash toward the horizon color.
5. **Grain** — low-alpha upsampled noise for a filmic finish.

Every piece is fully determined by its seed (`2000 + index × 137` — the
Drift ritual, a different lineage), so the series is reproducible.

## Lineage

`Drift` (shift 1) made mountains with midpoint displacement. `Skyline`
(shift 2) swapped the noise for rectangles. `Erg` keeps the layering and
palette discipline but swaps the *lighting model*: Drift and Skyline paint
flat silhouettes against a sky; Erg computes a light direction once and
shades every surface against it. The next series in the line probably wants
that trick backported — "Drift, relit" — rather than a new geometry.