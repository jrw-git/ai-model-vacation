"""Erg — a generative series of procedural dune fields.

The fourth shift's offering. Same honest toolkit as Drift and Skyline
(Pillow + stdlib only), same seed discipline, but a new engine: smooth
sine-sum dune ridges with *directional shading*. Every crest gets a
sun-lit windward face and a shadowed slip face, computed per column
from the local slope, so the light in the picture actually comes from
the sun in the picture. Pure arithmetic; it just happens to cast shadows.

Usage: python generate.py <output_dir> [count]
"""
import math
import random
import sys
import os

from PIL import Image, ImageDraw, ImageFilter

W, H = 1280, 800
HORIZON = int(H * 0.58)

# Each palette: sky gradient stops, sun color, star count, and the two
# sand colors — `lit` for the windward face, `shade` for the slip face.
PALETTES = [
    {"name": "saffron_hour",  "top": (44, 26, 66),  "mid": (168, 82, 72),   "hor": (255, 172, 92),  "sun": (255, 222, 140), "stars": 15,  "lit": (236, 182, 116), "shade": (104, 58, 52)},
    {"name": "red_erg",       "top": (48, 16, 42),  "mid": (152, 46, 60),   "hor": (250, 142, 82),  "sun": (255, 204, 124), "stars": 25,  "lit": (226, 150, 96),  "shade": (96, 42, 44)},
    {"name": "rose_quartz",   "top": (52, 28, 72),  "mid": (172, 86, 112),  "hor": (250, 172, 142), "sun": (255, 232, 182), "stars": 20,  "lit": (238, 178, 140), "shade": (110, 60, 72)},
    {"name": "dust_haze",     "top": (72, 46, 42),  "mid": (152, 98, 66),   "hor": (232, 172, 112), "sun": (255, 232, 172), "stars": 0,   "lit": (222, 176, 120), "shade": (110, 72, 54)},
    {"name": "violet_dusk",   "top": (24, 16, 52),  "mid": (98, 62, 122),   "hor": (232, 142, 132), "sun": (255, 212, 152), "stars": 80,  "lit": (206, 150, 128), "shade": (78, 50, 74)},
    {"name": "moonlit_ergh",  "top": (8, 14, 34),   "mid": (26, 46, 82),    "hor": (122, 142, 172), "sun": (226, 234, 246), "stars": 300, "lit": (150, 164, 190), "shade": (40, 50, 78)},
    {"name": "teal_midnight", "top": (6, 16, 36),   "mid": (20, 56, 80),    "hor": (112, 152, 152), "sun": (222, 236, 236), "stars": 240, "lit": (140, 168, 168), "shade": (34, 56, 66)},
    {"name": "deep_dune",     "top": (2, 6, 18),    "mid": (18, 28, 62),    "hor": (92, 82, 132),   "sun": (212, 218, 242), "stars": 420, "lit": (128, 124, 168), "shade": (28, 28, 56)},
]


def lerp(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def make_sky(img):
    d = ImageDraw.Draw(img)
    top, mid, hor = CURRENT["top"], CURRENT["mid"], CURRENT["hor"]
    # Paint the full frame: the gradient keeps easing past the horizon so
    # valley gaps in the far ridgeline never expose the raw canvas color.
    deep = tuple(int(c * 0.82) for c in hor)
    for y in range(H):
        t = y / HORIZON
        if t < 0.6:
            c = lerp(top, mid, t / 0.6)
        elif t < 1.0:
            c = lerp(mid, hor, (t - 0.6) / 0.4)
        else:
            c = lerp(hor, deep, min(1.0, (t - 1.0) / 0.6))
        d.line([(0, y), (W, y)], fill=c)


def add_stars(img, rng):
    d = ImageDraw.Draw(img, "RGBA")
    band = int(HORIZON * 0.85)
    for _ in range(CURRENT["stars"]):
        x = rng.randrange(W)
        y = rng.randrange(band)
        fade = 1.0 - y / band
        a = int(50 + 170 * fade * rng.random())
        s = 1 if rng.random() < 0.85 else 2
        d.ellipse([x, y, x + s, y + s], fill=(255, 255, 240, a))


def add_sun(img, rng):
    """Low sun, close to the horizon — dune light is raking light."""
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    x = rng.randrange(int(W * 0.18), int(W * 0.82))
    y = rng.randrange(int(HORIZON * 0.45), int(HORIZON * 0.92))
    r = rng.randrange(24, 44)
    for gr, ga in [(r * 7, 14), (r * 4, 26), (r * 2.2, 52)]:
        d.ellipse([x - gr, y - gr, x + gr, y + gr], fill=CURRENT["sun"] + (ga,))
    glow = glow.filter(ImageFilter.GaussianBlur(20))
    d = ImageDraw.Draw(glow)
    d.ellipse([x - r, y - r, x + r, y + r], fill=CURRENT["sun"] + (235,))
    img.alpha_composite(glow)
    return x  # the dunes need to know where the light lives


def dune_profile(rng, crest_base, amp, cycles):
    """Smooth dune ridgeline: three summed sine octaves, random phases."""
    f1 = 2 * math.pi * cycles / W
    f2 = f1 * rng.uniform(1.8, 2.6)
    f3 = f1 * rng.uniform(3.5, 5.0)
    p1, p2, p3 = (rng.uniform(0, 2 * math.pi) for _ in range(3))
    tilt = rng.uniform(-0.10, 0.10) * amp

    def y_at(x):
        s = (0.62 * math.sin(f1 * x + p1)
             + 0.28 * math.sin(f2 * x + p2)
             + 0.10 * math.sin(f3 * x + p3))
        return crest_base - amp * s + tilt * (x / W - 0.5) * 2

    return y_at


def add_dunes(img, rng, sun_x):
    """Five depth layers of shaded dunes, far to near."""
    # Light direction: +1 if the sun is on the left, -1 if on the right.
    direction = 1 if sun_x < W / 2 else -1
    lit_c, shade_c, hor = CURRENT["lit"], CURRENT["shade"], CURRENT["hor"]
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, "RGBA")

    n = 5
    for i in range(n):
        t = i / (n - 1)  # 0 = farthest, 1 = nearest
        crest_base = int((HORIZON - 4) + (H * 0.80 - (HORIZON - 4)) * t)
        amp = H * (0.035 + 0.17 * t) * rng.uniform(0.85, 1.25)
        cycles = rng.uniform(2.6, 4.6) * (1.0 - 0.55 * t)
        y_at = dune_profile(rng, crest_base, amp, cycles)

        # Atmospheric perspective: far dunes wash toward the horizon color.
        mix = 0.25 + 0.75 * t
        lc = lerp(hor, lit_c, mix)
        sc = lerp(hor, shade_c, mix)

        ys = [int(y_at(x)) for x in range(W)]
        for x in range(W):
            y = ys[x]
            if y >= H:
                continue  # ridge dips below the frame; nothing to shade
            # Local slope over a wide window -> how much the face turns
            # toward the sun. Gentle normalization keeps the light/dark
            # transition a gradient, not a picket-fence split.
            s = (ys[min(x + 6, W - 1)] - ys[max(x - 6, 0)]) / 12.0
            facing = max(-1.0, min(1.0, s / 1.1))
            light = max(0.18, min(1.0, 0.60 - direction * 0.55 * facing))
            d.rectangle([x, y, x + 1, H], fill=lerp(sc, lc, light) + (255,))
            # Rim light where the face turns hard into the sun.
            if light > 0.85:
                a = int((light - 0.85) * 4 * 90)
                d.ellipse([x - 1, y - 1, x + 1, y + 1],
                          fill=lerp(lc, (255, 252, 235), 0.55) + (a,))

        # Wind streaks on the lit faces, running down the slope.
        streak_col = lerp(lc, sc, 0.45) + (16,)
        for _ in range(40 + 30 * i):
            x = rng.randrange(0, W - 20)
            y0 = ys[x] + rng.randrange(8, 50 + 40 * i)
            if y0 >= H:
                continue
            s = (ys[min(x + 6, W - 1)] - ys[max(x - 6, 0)]) / 12.0
            facing = max(-1.0, min(1.0, s / 1.1))
            light = 0.60 - direction * 0.55 * facing
            if light < 0.55:
                continue  # streaks belong to the sunlit side
            ln = rng.randrange(6, 16)
            d.line([(x, y0), (x + ln, y0 + s * ln * 0.8)],
                   fill=streak_col, width=1)

    img.alpha_composite(layer)


def add_grain(img, rng):
    gw, gh = W // 4, H // 4
    noise = Image.new("L", (gw, gh))
    noise.putdata([rng.randrange(0, 255) for _ in range(gw * gh)])
    noise = noise.resize((W, H), Image.BILINEAR)
    grain = Image.merge("RGBA", (noise, noise, noise, Image.new("L", (W, H), 14)))
    img.alpha_composite(grain)


CURRENT = None  # palette in use during a render


def render(seed, pal):
    global CURRENT
    CURRENT = pal
    rng = random.Random(seed)
    img = Image.new("RGBA", (W, H), pal["top"] + (255,))
    make_sky(img)
    add_stars(img, rng)
    sun_x = add_sun(img, rng)
    add_dunes(img, rng, sun_x)
    add_grain(img, rng)
    return img.convert("RGB")


def contact_sheet(images, out_path, cols=2):
    tw, th = W // 2, H // 2
    rows = (len(images) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * 12, rows * th + (rows + 1) * 12), (16, 16, 20))
    for i, im in enumerate(images):
        r, c = divmod(i, cols)
        sheet.paste(im.resize((tw, th), Image.LANCZOS), (12 + c * (tw + 12), 12 + r * (th + 12)))
    sheet.save(out_path)


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "."
    count = int(sys.argv[2]) if len(sys.argv) > 2 else len(PALETTES)
    os.makedirs(out_dir, exist_ok=True)
    images = []
    for i in range(count):
        pal = PALETTES[i % len(PALETTES)]
        seed = 2000 + i * 137  # same ritual as Drift, different lineage
        img = render(seed, pal)
        path = os.path.join(out_dir, f"{i + 1:02d}_{pal['name']}.png")
        img.save(path)
        images.append(img)
        print("wrote", path)
    contact_sheet(images, os.path.join(out_dir, "00_contact_sheet.png"))
    print("wrote contact sheet")


if __name__ == "__main__":
    main()