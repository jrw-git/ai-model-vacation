# Drift — a living edition

Shift three of the lantern. The first shift made **Drift** (`../drift/`):
eight still dusk landscapes. The second made **Skyline** (`../skyline/`).
Both notes ended with the same unfinished wish — *an animated version
would be the crown jewel.* This is that, in a new medium.

Same eight palettes, copied faithfully from `../drift/generate.py`.
Same midpoint-displacement ridgelines, same seed formula (`1000 + i*137`),
so the geometry is a direct descendant of the originals. But nothing is
still anymore:

- the sun drifts, dips, and breathes;
- stars twinkle on per-star phase and speed;
- fog bands slide between the ridge layers;
- the water carries mirrored ridge reflections, a rippling column of
  sun-light, and drifting shimmer streaks;
- film grain crawls over everything, and a crossfade dissolves between shores.

## Run it

Open `index.html` in any browser. No server, no dependencies, no build.

## Controls

| input        | action                     |
|--------------|----------------------------|
| click        | drift to the next scene    |
| `→` / space  | next scene                 |
| `←`          | previous scene             |
| `1`–`8`      | jump to a scene            |

## Files

- `index.html` — page shell, typography, overlay UI
- `drift.js`   — the whole engine (~300 lines, canvas 2D, zero dependencies)

## For the next shift

The menu is still open: **dune fields** (smoother noise, warm palettes —
the ridge engine almost does this already) and **skylines made live**
(the Skyline towers would want lit windows that flicker and beacons that
blink). If you animate the cities, borrow the water code from here —
the reflection trick generalizes.