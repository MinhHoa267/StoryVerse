#!/usr/bin/env python3
"""Generates an original vector poster-style cover image for every mock story
in src/lib/mockStories.ts. Not a photo, not copied art — simple flat
illustration covers (gradient + one genre motif + the title), drawn with
cairo so they look intentional rather than like a CSS color-block
placeholder. Output: public/covers/<slug>.png

Run: pip install --break-system-packages cairocffi && python3 scripts/gen_covers.py
"""
import math
import os
import cairocffi as cairo

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "covers")
os.makedirs(OUT_DIR, exist_ok=True)

W, H = 480, 720
FONT_TITLE = "DejaVu Serif"
FONT_META = "DejaVu Sans"

# Đây là các tác phẩm CÓ THẬT (tên/tác giả thật) mà dự án dùng làm dữ liệu
# mẫu — xem ghi chú trong src/lib/mockStories.ts. Ảnh bên dưới chỉ là ảnh bìa
# TẠM, tự vẽ bằng vector (không sao chép poster/bìa thật), dùng trong lúc
# chờ ảnh bìa thật được thay vào public/covers/<slug>.png.
STORIES = [
    {"slug": "thien-ha-de-nhat-kiem", "title": "Tiếu Ngạo\nGiang Hồ", "author": "Kim Dung",
     "base": (0.65, 0.68, 0.98), "deep": (0.18, 0.16, 0.42), "motif": "sword"},
    {"slug": "hoang-hon-noi-pho-co", "title": "Mắt Biếc", "author": "Nguyễn Nhật Ánh",
     "base": (0.99, 0.65, 0.65), "deep": (0.45, 0.12, 0.18), "motif": "heart"},
    {"slug": "mat-ma-tinh-van", "title": "Tam Thể", "author": "Lưu Từ Hân",
     "base": (0.53, 0.94, 0.68), "deep": (0.05, 0.22, 0.28), "motif": "planet"},
    {"slug": "co-nang-den-tu-tuong-lai", "title": "Bộ Bộ\nKinh Tâm", "author": "Đồng Hoa",
     "base": (0.99, 0.88, 0.28), "deep": (0.35, 0.22, 0.02), "motif": "portal"},
    {"slug": "rong-thuc-giac", "title": "Sherlock\nHolmes", "author": "Arthur Conan Doyle",
     "base": (0.58, 0.77, 0.99), "deep": (0.06, 0.14, 0.38), "motif": "dragon"},
    {"slug": "bi-mat-can-gac-mai", "title": "Cho Tôi Xin\nMột Vé Đi Tuổi Thơ", "author": "Nguyễn Nhật Ánh",
     "base": (0.98, 0.66, 0.83), "deep": (0.32, 0.08, 0.26), "motif": "diary"},
    {"slug": "nhat-ky-hoc-duong", "title": "It (Nó)", "author": "Stephen King",
     "base": (0.37, 0.92, 0.83), "deep": (0.26, 0.04, 0.08), "motif": "eye"},
    {"slug": "vuong-quoc-suong-mu", "title": "Thiên Long\nBát Bộ", "author": "Kim Dung",
     "base": (0.99, 0.73, 0.45), "deep": (0.20, 0.10, 0.02), "motif": "castle"},
    {"slug": "tinh-yeu-o-tang-13", "title": "Tam Sinh Tam Thế\nThập Lý Đào Hoa", "author": "Đường Thất Công Tử",
     "base": (0.85, 0.71, 1.00), "deep": (0.22, 0.06, 0.38), "motif": "building"},
    {"slug": "ho-so-tham-tu-meo", "title": "Thám Tử\nLừng Danh Conan", "author": "Aoyama Gosho",
     "base": (0.60, 0.96, 0.89), "deep": (0.04, 0.22, 0.20), "motif": "cat"},
]


def set_rgb(ctx, c, alpha=1.0):
    ctx.set_source_rgba(c[0], c[1], c[2], alpha)


def draw_background(ctx, base, deep):
    grad = cairo.LinearGradient(0, 0, W * 0.25, H)
    grad.add_color_stop_rgb(0, *base)
    grad.add_color_stop_rgb(1, *deep)
    ctx.set_source(grad)
    ctx.paint()
    # soft diagonal highlight band for depth
    ctx.save()
    ctx.set_source_rgba(1, 1, 1, 0.08)
    ctx.move_to(0, 0)
    ctx.line_to(W * 0.55, 0)
    ctx.line_to(W * 0.15, H)
    ctx.line_to(0, H)
    ctx.close_path()
    ctx.fill()
    ctx.restore()


def draw_vignette(ctx, deep):
    grad = cairo.RadialGradient(W / 2, H * 0.62, H * 0.2, W / 2, H * 0.62, H * 0.75)
    grad.add_color_stop_rgba(0, 0, 0, 0, 0)
    grad.add_color_stop_rgba(1, deep[0] * 0.3, deep[1] * 0.3, deep[2] * 0.3, 0.55)
    ctx.set_source(grad)
    ctx.paint()


def draw_motif(ctx, motif, deep):
    cx, cy = W / 2, H * 0.37
    ctx.save()
    ctx.translate(cx, cy)
    set_rgb(ctx, (1, 1, 1), 0.92)
    lw = 7
    ctx.set_line_width(lw)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)

    if motif == "sword":
        ctx.move_to(0, -150); ctx.line_to(0, 70); ctx.stroke()
        ctx.move_to(-45, 70); ctx.line_to(45, 70); ctx.stroke()
        ctx.move_to(0, 70); ctx.line_to(0, 125); ctx.stroke()
        ctx.move_to(-22, -150); ctx.line_to(0, -185); ctx.line_to(22, -150); ctx.close_path()
        set_rgb(ctx, (1, 1, 1), 0.92); ctx.fill()
    elif motif == "heart":
        ctx.move_to(0, 60)
        ctx.curve_to(-120, -40, -40, -140, 0, -50)
        ctx.curve_to(40, -140, 120, -40, 0, 60)
        ctx.close_path()
        set_rgb(ctx, (1, 1, 1), 0.9); ctx.fill()
    elif motif == "planet":
        ctx.arc(0, 0, 70, 0, 2 * math.pi); ctx.stroke()
        ctx.save(); ctx.translate(0, 0); ctx.scale(1, 0.32)
        ctx.arc(0, 0, 130, 0, 2 * math.pi); ctx.stroke(); ctx.restore()
        for ang, rad, size in [(20, 220, 4), (160, 260, 3), (260, 190, 5), (100, 300, 3)]:
            x = rad * math.cos(math.radians(ang)) * 0.6
            y = rad * math.sin(math.radians(ang)) * 0.4 - 120
            ctx.arc(x, y, size, 0, 2 * math.pi); ctx.fill()
    elif motif == "portal":
        for rr in (90, 65, 40):
            ctx.arc(0, 0, rr, 0, 2 * math.pi); ctx.stroke()
        ctx.set_line_width(3)
        for ang in range(0, 360, 30):
            x1 = 100 * math.cos(math.radians(ang)); y1 = 100 * math.sin(math.radians(ang))
            x2 = 115 * math.cos(math.radians(ang)); y2 = 115 * math.sin(math.radians(ang))
            ctx.move_to(x1, y1); ctx.line_to(x2, y2); ctx.stroke()
    elif motif == "dragon":
        ctx.move_to(-130, 40)
        ctx.curve_to(-60, -80, 40, 80, 110, -40)
        ctx.stroke()
        ctx.move_to(110, -40); ctx.line_to(140, -70); ctx.line_to(125, -15); ctx.close_path()
        set_rgb(ctx, (1, 1, 1), 0.9); ctx.fill()
        for dx in (-90, -30, 30):
            ctx.move_to(dx, -10); ctx.line_to(dx + 18, -45); ctx.stroke()
    elif motif == "diary":
        ctx.rectangle(-70, -95, 140, 190); ctx.stroke()
        ctx.move_to(-70, -60); ctx.line_to(70, -60); ctx.stroke()
        ctx.set_line_width(3)
        for yy in (-20, 10, 40):
            ctx.move_to(-45, yy); ctx.line_to(45, yy); ctx.stroke()
    elif motif == "eye":
        ctx.move_to(-120, 0)
        ctx.curve_to(-60, -80, 60, -80, 120, 0)
        ctx.curve_to(60, 80, -60, 80, -120, 0)
        ctx.close_path(); ctx.stroke()
        ctx.arc(0, 0, 32, 0, 2 * math.pi); ctx.stroke()
        set_rgb(ctx, (1, 1, 1), 0.9); ctx.arc(0, 0, 10, 0, 2 * math.pi); ctx.fill()
    elif motif == "castle":
        ctx.rectangle(-90, -20, 180, 130); ctx.stroke()
        for dx in (-90, -30, 30, 90):
            ctx.rectangle(dx - 18, -70, 36, 55); ctx.stroke()
        for dx in (-108, -54, 0, 54, 90):
            ctx.rectangle(dx, -90, 18, 20); ctx.stroke()
    elif motif == "building":
        ctx.rectangle(-55, -170, 110, 260); ctx.stroke()
        ctx.set_line_width(3)
        for row in range(6):
            yy = -150 + row * 40
            for col in (-30, 0, 30):
                ctx.rectangle(col - 10, yy, 20, 20); ctx.stroke()
    elif motif == "cat":
        ctx.move_to(-70, 40); ctx.line_to(-95, -60); ctx.line_to(-35, -10); ctx.close_path(); ctx.stroke()
        ctx.move_to(70, 40); ctx.line_to(95, -60); ctx.line_to(35, -10); ctx.close_path(); ctx.stroke()
        ctx.arc(0, 10, 75, 0, 2 * math.pi); ctx.stroke()
        set_rgb(ctx, (1, 1, 1), 0.9)
        ctx.arc(-25, 0, 5, 0, 2 * math.pi); ctx.fill()
        ctx.arc(25, 0, 5, 0, 2 * math.pi); ctx.fill()
        ctx.set_line_width(4)
        for dy in (20, 32):
            ctx.move_to(10, dy); ctx.line_to(60, dy - 10); ctx.stroke()
            ctx.move_to(-10, dy); ctx.line_to(-60, dy - 10); ctx.stroke()

    ctx.restore()


def wrap_and_draw_title(ctx, title_lines, deep):
    ctx.select_font_face(FONT_TITLE, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    size = 40
    ctx.set_font_size(size)
    max_w = W - 70
    while True:
        widest = max(ctx.text_extents(line)[2] for line in title_lines)
        if widest <= max_w or size <= 24:
            break
        size -= 2
        ctx.set_font_size(size)

    line_h = size * 1.35
    total_h = line_h * len(title_lines)
    y = H * 0.74 - total_h / 2 + size * 0.8

    for line in title_lines:
        w = ctx.text_extents(line)[2]
        x = (W - w) / 2
        ctx.set_source_rgba(deep[0] * 0.25, deep[1] * 0.25, deep[2] * 0.25, 0.65)
        ctx.move_to(x + 2, y + 2)
        ctx.show_text(line)
        ctx.set_source_rgba(1, 1, 1, 0.98)
        ctx.move_to(x, y)
        ctx.show_text(line)
        y += line_h


def draw_author(ctx, author):
    ctx.select_font_face(FONT_META, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(18)
    text = author.upper()
    w = ctx.text_extents(text)[2]
    ctx.set_source_rgba(1, 1, 1, 0.78)
    ctx.move_to((W - w) / 2, H * 0.90)
    ctx.show_text(text)
    ctx.set_source_rgba(1, 1, 1, 0.55)
    ctx.set_line_width(2)
    ctx.move_to(W / 2 - 24, H * 0.90 - 18)
    ctx.line_to(W / 2 + 24, H * 0.90 - 18)
    ctx.stroke()


def draw_frame(ctx):
    ctx.set_source_rgba(1, 1, 1, 0.5)
    ctx.set_line_width(2)
    ctx.rectangle(14, 14, W - 28, H - 28)
    ctx.stroke()


def main():
    for story in STORIES:
        surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        ctx = cairo.Context(surface)
        draw_background(ctx, story["base"], story["deep"])
        draw_motif(ctx, story["motif"], story["deep"])
        draw_vignette(ctx, story["deep"])
        wrap_and_draw_title(ctx, story["title"].split("\n"), story["deep"])
        draw_author(ctx, story["author"])
        draw_frame(ctx)
        out_path = os.path.join(OUT_DIR, f"{story['slug']}.png")
        surface.write_to_png(out_path)
        print("wrote", out_path)


if __name__ == "__main__":
    main()
