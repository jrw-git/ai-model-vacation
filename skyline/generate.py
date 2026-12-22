"""Skyline — a generative series of procedural nocturnal cityscapes.

Companion to the "Drift" dusk-landscape series: where Drift was nature at
dusk, this is the city after dark. Layered rectangular silhouettes with lit
windows, a glowing moon, light-pollution haze, harbor reflections, film grain.
Pure Pillow + stdlib.

Usage: python generate.py <output_dir> [count]
"""
import random
import sys
import os

from PIL import Image, ImageDraw, ImageFilter

W, H = 1280, 800
HORIZON = int(H * 0.68)

# Each palette: top/mid/horizon sky stops, moon color, star count, and a
# weighted list of window-light colors.
PALETTES = [
    {"name": "midnight_blue",  "top": (6, 10, 26),   "mid": (18, 32, 66),   "hor": (70, 96, 140),
     "moon": (225, 232, 245), "stars": 200,
     "windows": [((255, 210, 130), 6), ((255, 180, 90), 2), ((170, 210, 255), 1)]},
    {"name": "sodium_amber",   "top": (16, 12, 20),  "mid": (60, 36, 30),   "hor": (200, 120, 60),
     "moon": (255, 230, 190), "stars": 60,
     "windows": [((255, 176, 84), 6), ((255, 214, 140), 3), ((255, 140, 70), 1)]},
    {"name": "neon_teal",      "top": (6, 14, 24),   "mid": (14, 48, 60),   "hor": (60, 160, 160),
     "moon": (210, 240, 240), "stars": 120,
     "windows": [((120, 240, 230), 4), ((255, 110, 180), 3), ((255, 214, 140), 3)]},
    {"name": "violet_smog",    "top": (16, 10, 30),  "mid": (56, 32, 80),   "hor": (150, 90, 150),
     "moon": (235, 220, 245), "stars": 90,
     "windows": [((255, 150, 200), 3), ((200, 150, 255), 3), ((255, 214, 140), 4)]},
    {"name": "emerald_night",  "top": (6, 16, 20),   "mid": (20, 52, 48),   "hor": (90, 150, 120),
     "moon": (225, 240, 220), "stars": 150,
     "windows": [((255, 214, 140), 5), ((160, 255, 190), 2), ((255, 180, 90), 2)]},
    {"name": "crimson_city",   "top": (18, 8, 16),   "mid": (70, 24, 40),   "hor": (190, 80, 70),
     "moon": (255, 215, 180), "stars": 50,
     "windows": [((255, 120, 90), 3), ((255, 196, 110), 4), ((255, 230, 180), 2)]},
    {"name": "slate_fog",      "top": (24, 28, 36),  "mid": (60, 66, 78),   "hor": (130, 138, 150),
     "moon": (230, 232, 238), "stars": 30,
     "windows": [((235, 238, 245), 4), ((255, 214, 150), 3), ((170, 200, 235), 2)]},
    {"name": "deep_nocturne",  "top": (2, 4, 14),    "mid": (10, 16, 40),   "hor": (50, 56, 100),
     "moon": (200, 210, 235), "stars": 380,
     "windows": [((255, 210, 130), 4), ((255, 180, 90), 2), ((190, 215, 255), 2)]},
]


def lerp(a, b, t):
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
    band = int(HORIZON * 0.8)
    for _ in range(CURRENT["stars"]):
        x = rng.randrange(W)
        y = rng.randrange(band)
        fade = 1.0 - y / band
        a = int(40 + 150 * fade * rng.random())
        s = 1 if rng.random() < 0.85 else 2
        d.ellipse([x, y, x + s, y + s], fill=(255, 255, 240, a))


def add_moon(img, rng):
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    x = rng.randrange(int(W * 0.15), int(W * 0.85))
    y = rng.randrange(int(HORIZON * 0.18), int(HORIZON * 0.6))
    r = rng.randrange(22, 40)
    for gr, ga in [(r * 6, 14), (r * 3.5, 26), (r * 2, 50)]:
        d.ellipse([x - gr, y - gr, x + gr, y + gr], fill=CURRENT["moon"] + (ga,))
    glow = glow.filter(ImageFilter.GaussianBlur(16))
    d = ImageDraw.Draw(glow)
    d.ellipse([x - r, y - r, x + r, y + r], fill=CURRENT["moon"] + (235,))
    # A couple of soft craters for character.
    for _ in range(3):
        cx = x + rng.randrange(-r // 2, r // 2)
        cy = y + rng.randrange(-r // 2, r // 2)
        cr = rng.randrange(2, max(3, r // 4))
        d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=lerp(CURRENT["moon"], (120, 125, 140), 0.35) + (120,))
    img.alpha_composite(glow)


def pick_window_color(rng):
    table = CURRENT["windows"]
    total = sum(wt for _, wt in table)
    r = rng.random() * total
    acc = 0
    for c, wt in table:
        acc += wt
        if r <= acc:
            return c
    return table[0][0]


def draw_windows(d, rng, bx0, by0, bw, by1, t, building_mood):
    """Grid of lit windows inside a building rect."""
    cw = max(6, int(7 + 6 * t))
    ch = max(8, int(9 + 7 * t))
    ww = max(2, cw // 3)
    wh = max(3, ch // 3)
    p = (0.14 + 0.26 * t) * building_mood  # per-building lighting varies
    for wy in range(int(by0) + 6, int(by1) - 6, ch):
        for wx in range(bx0 + 4, bx0 + bw - ww - 3, cw):
            if rng.random() < p:
                c = pick_window_color(rng)
                a = rng.randrange(110, 235)
                d.rectangle([wx, wy, wx + ww, wy + wh], fill=c + (a,))


def add_city(img, rng):
    dark = (7, 9, 15)
    layers = 4
    for i in range(layers):
        t = i / (layers - 1)  # 0 = farthest, 1 = nearest
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        col = lerp(CURRENT["hor"], dark, 0.05 + 0.9 * t)
        base_h = H * (0.05 + 0.30 * t ** 1.2)
        min_w = int(14 + 30 * t)
        max_w = int(28 + 120 * t)
        gap_max = int(3 + 26 * t)
        x = -rng.randrange(10, 60)
        while x < W:
            bw = rng.randrange(min_w, max_w)
            bh = base_h * rng.uniform(0.35, 1.0)
            if rng.random() < 0.10:  # occasional tall tower
                bh *= rng.uniform(1.25, 1.6)
            main_top = HORIZON - bh
            d.rectangle([x, main_top, x + bw, HORIZON], fill=col + (255,))
            top = main_top
            building_mood = rng.uniform(0.25, 1.4)  # some towers stay dark
            if rng.random() < 0.3 and bh > base_h * 0.5:  # setback tier
                sw = int(bw * rng.uniform(0.5, 0.75))
                sh = bh * rng.uniform(0.15, 0.35)
                sx = x + (bw - sw) // 2
                d.rectangle([sx, top - sh, sx + sw, top + 1], fill=col + (255,))
                top -= sh
            if rng.random() < 0.25:  # antenna with a red beacon
                ax = x + bw // 2
                ah = rng.randrange(12, 42)
                d.rectangle([ax - 1, top - ah, ax + 1, top + 1], fill=col + (255,))
                d.ellipse([ax - 2, top - ah - 4, ax + 2, top - ah],
                          fill=(255, 70, 60, rng.randrange(140, 220)))
            if t > 0.2:
                draw_windows(d, rng, x, main_top, bw, HORIZON, t, building_mood)
            x += bw + rng.randrange(2, gap_max + 1)
        img.alpha_composite(layer)


def add_light_pollution(img):
    """Warm haze pooling at street level, blurring the far skyline."""
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    hor = CURRENT["hor"]
    band = 140
    for dy in range(band):
        y = HORIZON - band + dy
        a = int(58 * (dy / band) ** 1.8)
        d.line([(0, y), (W, y)], fill=hor + (a,))
    glow = glow.filter(ImageFilter.GaussianBlur(7))
    img.alpha_composite(glow)


def add_water(img, rng):
    d = ImageDraw.Draw(img, "RGBA")
    water_top = lerp(CURRENT["hor"], (8, 10, 18), 0.5)
    for y in range(HORIZON, H):
        t = (y - HORIZON) / (H - HORIZON)
        d.line([(0, y), (W, y)], fill=lerp(water_top, (4, 5, 10), t))
    depth = H - HORIZON
    refl = img.crop((0, HORIZON - depth, W, HORIZON)).transpose(Image.FLIP_TOP_BOTTOM)
    refl = Image.alpha_composite(refl, Image.new("RGBA", refl.size, (4, 6, 14, 120)))
    img.alpha_composite(refl, (0, HORIZON))
    # Vertical shimmer under bright windows + horizontal streaks.
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(60):
        y = rng.randrange(HORIZON + 4, H - 2)
        x = rng.randrange(0, W - 70)
        ln = rng.randrange(12, 70)
        c = pick_window_color(rng) if rng.random() < 0.35 else (255, 255, 255)
        d.line([(x, y), (x + ln, y)], fill=c + (rng.randrange(6, 20),))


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
    add_moon(img, rng)
    add_city(img, rng)
    add_light_pollution(img)
    add_water(img, rng)
    add_grain(img, rng)
    return img.convert("RGB")


def contact_sheet(images, out_path, cols=2):
    tw, th = W // 2, H // 2
    rows = (len(images) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * 12, rows * th + (rows + 1) * 12), (14, 14, 18))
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
        seed = 2000 + i * 211  # different family from Drift's 1000 + i*137
        img = render(seed, pal)
        path = os.path.join(out_dir, f"{i + 1:02d}_{pal['name']}.png")
        img.save(path)
        images.append(img)
        print("wrote", path)
    contact_sheet(images, os.path.join(out_dir, "00_contact_sheet.png"))
    print("wrote contact sheet")


if __name__ == "__main__":
    main()