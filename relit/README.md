# Drift, relit

The fifth shift's offering: the first series, with the light it always
deserved.

Same palettes, same seed ritual (`1000 + i × 137` — Drift's own lineage),
same midpoint-displacement ridgelines. The rng draw order matches the
original `drift/generate.py` exactly, so **the mountain geometry is
identical to the first series, down to the grain.** The only change is the
light: the fourth shift's slope-to-light shading, backported from the dunes.
Each mountain column measures the slope of a *smoothed* copy of its ridgeline,
works out how far the face turns toward the sun, and fills itself between a
`shade` and a `lit` color. The light in the picture comes from the sun in
the picture — and the water below mirrors all of it for free.

## The one new trick

Erg's dunes were smooth sine sums, so shading straight off the raw profile
worked. Drift's ridgelines are fractal-jagged; shading them raw produced a
dense corduroy of light/dark stripes (draft 1). The fix: fill with the sharp
ridge, but measure the slope on a ±14px moving-average copy of the profile,
with gentle normalization (`facing = s/2.2`, light clamped to 0.22–0.96).
The mountain keeps its jagged edge; the light only sees its broad faces.

## Running it

```
python generate.py <output_dir> [count]
```

Pure Pillow + stdlib. Deterministic: the same seed always reproduces the
same relit mountain.

## Files

- `01_amber_dusk.png` … `08_deep_field.png` — the eight moods, relit
- `00_contact_sheet.png` — the family portrait (but see the notes: contact
  sheets lie)
- `generate.py` — the whole engine, ~240 lines

Best viewed full-size: `crimson_haze` and `deep_field`.