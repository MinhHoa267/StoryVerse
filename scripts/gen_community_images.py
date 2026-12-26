#!/usr/bin/env python3
"""Generates 1000 small ORIGINAL vector illustrations (not photos, not scraped
from the internet) to use as the one picture attached to each seeded
community post (see scripts/seed_community.ts). Same reasoning as
scripts/gen_covers.py: we do not embed real/unclear-provenance photos found
on the web into the project, so every post image here is drawn procedurally
by this script instead, with a reading/StoryVerse theme (book, lamp, moon,
coffee, etc.) and a different color palette + layout per post so the 1000
images don't look repetitive.

Output: public/community/post-0001.jpg .. post-1000.jpg (landscape, small
file size — these are feed thumbnails, not posters). Rendered with cairo
then re-encoded as JPEG (via Pillow) since these are flat/opaque
illustrations with no transparency to lose — about 8x smaller than PNG.

Run: pip install --break-system-packages cairocffi pillow && python3 scripts/gen_community_images.py
"""
import io
import math
import os
import random

import cairocffi as cairo
from PIL import Image

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "community")
os.makedirs(OUT_DIR, exist_ok=True)

W, H = 480, 300
COUNT = 1000

MOTIFS = ["book", "lamp", "moon", "coffee", "leaf", "cloud", "mountain", "candle", "scroll", "star"]


def set_rgb(ctx, c, alpha=1.0):
    ctx.set_source_rgba(c[0], c[1], c[2], alpha)


def rand_palette(rng):
    # Pick a random hue and derive a light "base" + a deep "shadow" tone from
    # it (HSL-ish by hand, cheap and good enough for flat gradients).
    hue = rng.random()
    def hsl(h, s, l):
        h = h % 1.0
        c = (1 - abs(2 * l - 1)) * s
        x = c * (1 - abs((h * 6) % 2 - 1))
        m = l - c / 2
        if h < 1/6: r, g, b = c, x, 0
        elif h < 2/6: r, g, b = x, c, 0
        elif h < 3/6: r, g, b = 0, c, x
        elif h < 4/6: r, g, b = 0, x, c
        elif h < 5/6: r, g, b = x, 0, c
        else: r, g, b = c, 0, x
        return (r + m, g + m, b + m)
    base = hsl(hue, 0.55, rng.uniform(0.62, 0.78))
    deep = hsl(hue, 0.55, rng.uniform(0.14, 0.26))
    accent = hsl((hue + 0.5) % 1.0, 0.65, 0.78)
    return base, deep, accent


def draw_background(ctx, base, deep, rng):
    grad = cairo.LinearGradient(0, 0, W * rng.uniform(0.2, 0.5), H)
    grad.add_color_stop_rgb(0, *base)
    grad.add_color_stop_rgb(1, *deep)
    ctx.set_source(grad)
    ctx.paint()
    # soft diagonal highlight band
    ctx.save()
    ctx.set_source_rgba(1, 1, 1, 0.07)
    ctx.move_to(0, 0)
    ctx.line_to(W * 0.6, 0)
    ctx.line_to(W * 0.2, H)
    ctx.line_to(0, H)
    ctx.close_path()
    ctx.fill()
    ctx.restore()


def draw_particles(ctx, accent, rng, n=18):
    for _ in range(n):
        x = rng.uniform(0, W)
        y = rng.uniform(0, H)
        r = rng.uniform(1.0, 3.2)
        set_rgb(ctx, accent, rng.uniform(0.15, 0.45))
        ctx.arc(x, y, r, 0, 2 * math.pi)
        ctx.fill()


def draw_motif(ctx, motif, accent, deep, rng):
    cx, cy = W * rng.uniform(0.42, 0.58), H * rng.uniform(0.48, 0.58)
    ctx.save()
    ctx.translate(cx, cy)
    scale = rng.uniform(0.85, 1.15)
    ctx.scale(scale, scale)
    set_rgb(ctx, accent, 0.95)

    if motif == "book":
        ctx.save()
        ctx.rotate(rng.uniform(-0.08, 0.08))
        ctx.move_to(-70, 30)
        ctx.curve_to(-30, 10, 30, 10, 70, 30)
        ctx.line_to(70, 40)
        ctx.curve_to(30, 20, -30, 20, -70, 40)
        ctx.close_path()
        ctx.fill()
        set_rgb(ctx, deep, 0.5)
        ctx.move_to(0, 12)
        ctx.line_to(0, 38)
        ctx.set_line_width(2)
        ctx.stroke()
        ctx.restore()
    elif motif == "lamp":
        ctx.move_to(-28, -40)
        ctx.line_to(28, -40)
        ctx.line_to(18, 10)
        ctx.line_to(-18, 10)
        ctx.close_path()
        ctx.fill()
        ctx.rectangle(-4, 10, 8, 30)
        ctx.fill()
        ctx.rectangle(-22, 40, 44, 6)
        ctx.fill()
    elif motif == "moon":
        ctx.arc(0, 0, 42, 0, 2 * math.pi)
        ctx.fill()
        set_rgb(ctx, deep, 1.0)
        ctx.arc(16, -10, 36, 0, 2 * math.pi)
        ctx.fill()
    elif motif == "coffee":
        ctx.arc(0, 5, 32, 0.15 * math.pi, 1.85 * math.pi)
        ctx.close_path()
        ctx.fill()
        ctx.arc(30, -2, 14, -0.5 * math.pi, 0.5 * math.pi)
        ctx.set_line_width(7)
        ctx.stroke()
        for i, dx in enumerate((-10, 0, 10)):
            ctx.move_to(dx, -42 + (i % 2) * 4)
            ctx.curve_to(dx - 6, -55, dx + 6, -62, dx, -74)
            ctx.set_line_width(3)
            ctx.stroke()
    elif motif == "leaf":
        ctx.move_to(0, -46)
        ctx.curve_to(40, -20, 40, 30, 0, 46)
        ctx.curve_to(-40, 30, -40, -20, 0, -46)
        ctx.close_path()
        ctx.fill()
        set_rgb(ctx, deep, 0.5)
        ctx.move_to(0, -40)
        ctx.line_to(0, 40)
        ctx.set_line_width(2)
        ctx.stroke()
    elif motif == "cloud":
        for dx, dy, r in ((-24, 6, 20), (0, -8, 26), (26, 6, 18), (0, 18, 24)):
            ctx.arc(dx, dy, r, 0, 2 * math.pi)
            ctx.fill()
    elif motif == "mountain":
        ctx.move_to(-60, 30)
        ctx.line_to(-15, -35)
        ctx.line_to(10, -5)
        ctx.line_to(30, -40)
        ctx.line_to(65, 30)
        ctx.close_path()
        ctx.fill()
    elif motif == "candle":
        ctx.rectangle(-12, -10, 24, 50)
        ctx.fill()
        set_rgb(ctx, (1, 0.82, 0.35), 0.9)
        ctx.move_to(0, -40)
        ctx.curve_to(-10, -24, -10, -14, 0, -10)
        ctx.curve_to(10, -14, 10, -24, 0, -40)
        ctx.fill()
    elif motif == "scroll":
        ctx.rectangle(-40, -30, 80, 60)
        ctx.fill()
        set_rgb(ctx, deep, 0.6)
        for ly in (-14, -2, 10):
            ctx.move_to(-28, ly)
            ctx.line_to(28, ly)
            ctx.set_line_width(3)
            ctx.stroke()
    elif motif == "star":
        pts = []
        for i in range(10):
            ang = -math.pi / 2 + i * math.pi / 5
            rr = 44 if i % 2 == 0 else 18
            pts.append((rr * math.cos(ang), rr * math.sin(ang)))
        ctx.move_to(*pts[0])
        for p in pts[1:]:
            ctx.line_to(*p)
        ctx.close_path()
        ctx.fill()
    ctx.restore()


def draw_vignette(ctx, deep):
    grad = cairo.RadialGradient(W / 2, H * 0.55, H * 0.15, W / 2, H * 0.55, H * 0.85)
    grad.add_color_stop_rgba(0, 0, 0, 0, 0)
    grad.add_color_stop_rgba(1, deep[0] * 0.25, deep[1] * 0.25, deep[2] * 0.25, 0.4)
    ctx.set_source(grad)
    ctx.paint()


def render_one(i):
    rng = random.Random(i * 7919 + 17)
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surface)
    base, deep, accent = rand_palette(rng)
    draw_background(ctx, base, deep, rng)
    draw_particles(ctx, accent, rng, rng.randint(10, 24))
    motif = MOTIFS[i % len(MOTIFS)]
    draw_motif(ctx, motif, accent, deep, rng)
    draw_vignette(ctx, deep)
    buf = io.BytesIO()
    surface.write_to_png(buf)
    buf.seek(0)
    path = os.path.join(OUT_DIR, f"post-{i:04d}.jpg")
    Image.open(buf).convert("RGB").save(path, quality=82, optimize=True)


def main():
    for i in range(1, COUNT + 1):
        render_one(i)
        if i % 100 == 0:
            print(f"...{i}/{COUNT}")
    print(f"Done: {COUNT} images in {OUT_DIR}")


if __name__ == "__main__":
    main()
