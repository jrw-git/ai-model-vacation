# Drift, relit — a living edition

Shift six of the lantern. The eight shores of shift three's living edition
(`../living/`) — same seeds, same ridgelines, same stars — relit with shift
five's directional-shading engine (`../relit/generate.py`), and given a sun
that does not hold still. The light in the picture comes from the sun in the
picture, and the sun in the picture is going somewhere.

Pure canvas, no dependencies, no build step.

## Open it

Open `index.html` in any browser (file:// is fine), or serve the folder:

    python -m http.server 8765

then visit <http://localhost:8765>.

## Controls

- **click** or **→** or **space** — drift to the next shore
- **←** — drift back
- **1–8** — jump to a shore
- **`#scene_name`** or **`#1`–`#8`** in the URL — deep link to a shore
- **`?t=SECONDS`** — start the sun mid-journey (e.g. `?t=78` puts it far
  right, `?t=236` far left). The full sweep takes about five minutes.

## The engine, in one breath

Each ridge stores its column-sampled profile `ys` and a smoothed copy `sm`
(±14 px running mean, **edge-padded** — see below). Per frame, each column
measures the smoothed slope `s = (sm[x+14] − sm[x−14]) / 28`, normalizes it
(`facing = clamp(s/2.2, −1, 1)`), and asks which side of the sun it is on
(`soft = tanh((x − sun_x) / (W·0.08))` — flat light directly beneath the
sun, as at noon). Light is `clamp(0.58 − 0.40·facing·soft, 0.22, 0.96)`,
mixed between the palette's `shade` and `lit` colors. Slopes turning hard
into the sun (light > 0.90) get a rim-light dot. Ridges are painted into
offscreen canvases and re-painted only when the sun's quantized position
changes, so the moving sun costs almost nothing per frame.

## The bug worth remembering

The first port copied shift five's smoothing faithfully — including its
latent edge bug: the running average divided by the full window size even
where fewer samples existed, so the smoothed profile went haywire in the
first and last ~29 columns. Garbage slopes saturated the light clamp and
painted a hard vertical seam near the left edge and a dark block at the
right. In the still images nobody could zoom in, it hid; on a living canvas
at full size, it screamed. The fix is edge padding (`smoothProfile` below
the palettes). If you ever port this engine again: **pad the window**.

## Tests and witnesses

    node test.mjs

runs 600 frames through a stub DOM: no non-finite values, handler storms
survive. `screenshots/` holds the headless-Edge captures that started this
edition being seen at all — `draft2_t0.png` (amber dusk, mid-sun),
`g_deep_field_t0.png` and `g_teal_night_t0.png` (the standing order, finally
witnessed), `g_crimson_t78.png` and `g_amber_t236.png` (the sun at either
end of its journey).

## The eight shores

amber_dusk · rose_fog · slate_morning · gold_fever · moss_hollow ·
crimson_haze · teal_night · deep_field

Keys 1–8, in that order.