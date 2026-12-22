"""Drift, relit — the first series, with the light it always deserved.

The fifth shift's offering. Same palettes, same seed ritual (1000 + i*137,
the original Drift lineage), same midpoint-displacement ridgelines — the
mountain geometry is identical to the first series, down to the grain.
The only change is the light: each mountain layer is shaded per column from
its local slope, so sun-facing slopes catch the palette's light and lee
slopes fall into shadow. The light in the picture comes from the sun in
the picture. The water below reflects all of it for free.

Pure Pillow + stdlib, same as always.

Usage: python generate.py <output_dir> [count]
"""
import random
import sys
import os

from PIL import Image, ImageDraw, ImageFilter

W, H = 1280, 800
HORIZON = int(H * 0.66)

# Drift's palette table, unchanged — plus two new fields per mood:
# `lit` (the color of a slope turned toward the sun) and `shade`
# (the color of one turned away). Hand-picked against each sun color.
PALETTES = [
    {"name": "amber_dusk",   "top": (24, 22, 54),   "mid": (112, 52, 94),   "hor": (240, 138, 74),  "sun": (255, 208, 120), "stars": 90,  "lit": (206, 142, 92),  "shade": (34, 28, 40)},
    {"name": "rose_tide",    "top": (46, 28, 72),   "mid": (168, 72, 110),  "hor": (250, 170, 130), "sun": (255, 232, 185), "stars": 40,  "lit": (222, 150, 128), "shade": (46, 30, 52)},
    {"name": "teal_night",   "top": (6, 18, 38),    "mid": (18, 58, 84),    "hor": (96, 148, 148),  "sun": (225, 235, 235), "stars": 260, "lit": (140, 164, 170), "shade": (20, 32, 44)},
    {"name": "violet_drift", "top": (18, 14, 48),   "mid": (86, 54, 120),   "hor": (212, 122, 150), "sun": (255, 214, 170), "stars": 140, "lit": (196, 132, 138), "shade": (36, 28, 52)},
    {"name": "emerald_fog",  "top": (10, 30, 34),   "mid": (40, 92, 86),    "hor": (178, 206, 176), "sun": (240, 244, 210), "stars": 30,  "lit": (176, 196, 160), "shade": (30, 48, 46)},
    {"name": "crimson_haze", "top": (30, 12, 30),   "mid": (142, 40, 60),   "hor": (250, 152, 90),  "sun": (255, 226, 150), "stars": 60,  "lit": (214, 120, 88),  "shade": (44, 22, 36)},
    {"name": "slate_dawn",   "top": (52, 60, 84),   "mid": (132, 130, 152), "hor": (238, 192, 152), "sun": (255, 240, 200), "stars": 20,  "lit": (226, 190, 158), "shade": (56, 60, 80)},
    {"name": "deep_field",   "top": (2, 6, 20),     "mid": (20, 30, 70),    "hor": (96, 84, 146),   "sun": (210, 216, 240), "stars": 420, "lit": (128, 130, 168), "shade": (16, 20, 40)},
]


def lerp(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def make_sky(img):
    d = ImageDraw.Draw(img)
    top, mid, hor = CURRENT["top"], CURRENT["mid"], CURRENT["hor"]
    for y in range(HORIZON + 1):
        t = y / HORIZON
        c = lerp(top, mid, t / 0.6) if t < 0.6 else lerp(mid, hor, (t - 0.6) / 0.4)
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
    """Same sun as Drift — but now it tells the mountains where it lives."""
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    x = rng.randrange(int(W * 0.2), int(W * 0.8))
    y = rng.randrange(int(HORIZON * 0.25), int(HORIZON * 0.82))
    r = rng.randrange(26, 48)
    for gr, ga in [(r * 6, 16), (r * 3.5, 28), (r * 2, 55)]:
        d.ellipse([x - gr, y - gr, x + gr, y + gr], fill=CURRENT["sun"] + (ga,))
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    d = ImageDraw.Draw(glow)
    d.ellipse([x - r, y - r, x + r, y + r], fill=CURRENT["sun"] + (235,))
    img.alpha_composite(glow)
    return x


def ridge_pts(rng, amp, depth=9):
    """Midpoint-displacement ridgeline — byte-for-byte Drift's version."""
    pts = [(0, HORIZON - rng.uniform(0, amp * 0.3)),
           (W, HORIZON - rng.uniform(0, amp * 0.3))]
    a = amp
    for _ in range(depth):
        new = [pts[0]]
        for i in range(len(pts) - 1):
            (xa, ya), (xb, yb) = pts[i], pts[i + 1]
            xm = (xa + xb) // 2
            ym = (ya + yb) / 2 + rng.uniform(-a, a)
            new += [(xm, ym), (xb, yb)]
        pts = new
        a *= 0.55
    return pts


def ridge_ys(rng, amp):
    """Sample a Drift ridgeline into one y per column, for shading."""
    pts = ridge_pts(rng, amp)
    ys = [0] * W
    for i in range(len(pts) - 1):
        (xa, ya), (xb, yb) = pts[i], pts[i + 1]
        for x in range(xa, min(xb, W - 1) + 1):
            t = (x - xa) / max(1, xb - xa)
            ys[x] = int(ya + (yb - ya) * t)
    return ys


def add_mountains(img, rng, sun_x):
    """Drift's five layers, relit: per-column slope-to-light shading.

    The rng draw order matches Drift exactly (same amp draws, same
    ridge_pts), so with the same seed the geometry is the first series'
    geometry. Only the fill changes.
    """
    direction = 1 if sun_x < W / 2 else -1
    lit_c, shade_c, hor = CURRENT["lit"], CURRENT["shade"], CURRENT["hor"]
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, "RGBA")

    n = 5
    for i in range(n):
        t = i / (n - 1)  # 0 = farthest, 1 = nearest
        amp = H * 0.07 * (i + 1) + rng.uniform(0, H * 0.05)
        ys = ridge_ys(rng, amp)

        # Drift's ridgelines are fractal-jagged; Erg's were smooth sines.
        # Shading straight off the raw profile turns every pixel of jitter
        # into a light/dark stripe (the corduroy bug). So: fill with the
        # sharp ridge, but measure the slope on a smoothed copy.
        win = 14
        sm = [0] * W
        acc = 0
        for x in range(W):
            acc += ys[x]
            if x >= 2 * win + 1:
                acc -= ys[x - 2 * win - 1]
            lo, hi = max(0, x - win), min(W - 1, x + win)
            sm[x] = acc / (hi - lo + 1)

        # Atmospheric perspective: far layers wash toward the horizon.
        mix = 0.30 + 0.70 * t
        lc = lerp(hor, lit_c, mix)
        sc = lerp(hor, shade_c, mix)

        for x in range(W):
            y = ys[x]
            if y >= HORIZON:
                continue
            # Slope of the smoothed profile: how far the whole face turns
            # toward the sun. Gentle normalization keeps it a gradient.
            s = (sm[min(x + win, W - 1)] - sm[max(x - win, 0)]) / (2.0 * win)
            facing = max(-1.0, min(1.0, s / 2.2))
            light = max(0.22, min(0.96, 0.58 - direction * 0.40 * facing))
            d.rectangle([x, y, x + 1, HORIZON], fill=lerp(sc, lc, light) + (255,))
            # Rim light where a ridge turns hard into the sun.
            if light > 0.90:
                a = int((light - 0.90) * 6 * 70)
                d.ellipse([x - 1, y - 1, x + 1, y + 1],
                          fill=lerp(lc, (255, 250, 235), 0.5) + (a,))

    img.alpha_composite(layer)


def add_water(img, rng):
    """Drift's water, unchanged — it now mirrors relit mountains."""
    d = ImageDraw.Draw(img, "RGBA")
    water_top = lerp(CURRENT["hor"], (8, 10, 18), 0.45)
    for y in range(HORIZON, H):
        t = (y - HORIZON) / (H - HORIZON)
        d.line([(0, y), (W, y)], fill=lerp(water_top, (5, 6, 12), t))
    depth = H - HORIZON
    refl = img.crop((0, HORIZON - depth, W, HORIZON)).transpose(Image.FLIP_TOP_BOTTOM)
    refl = Image.alpha_composite(refl, Image.new("RGBA", refl.size, (5, 8, 16, 110)))
    img.alpha_composite(refl, (0, HORIZON))
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(70):
        y = rng.randrange(HORIZON + 4, H - 2)
        x = rng.randrange(0, W - 120)
        ln = rng.randrange(30, 170)
        d.line([(x, y), (x + ln, y)], fill=(255, 255, 255, rng.randrange(8, 26)))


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
    add_mountains(img, rng, sun_x)
    add_water(img, rng)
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
        seed = 1000 + i * 137  # Drift's own seed: same mountains, new light
        img = render(seed, pal)
        path = os.path.join(out_dir, f"{i + 1:02d}_{pal['name']}.png")
        img.save(path)
        images.append(img)
        print("wrote", path)
    contact_sheet(images, os.path.join(out_dir, "00_contact_sheet.png"))
    print("wrote contact sheet")


if __name__ == "__main__":
    main()