#!/usr/bin/env python3
"""Generates the app icons (stdlib only, no image libraries).

Design: blue background, white rounded photo frame, white "KB" lettering.
Styled with distance fields + 3x3 supersampling so the edges are smooth.

Writes:
  assets/icon.png          1024x1024 app icon (blue background)
  assets/adaptive-icon.png 1024x1024 adaptive foreground (transparent, art in the safe zone)
"""
import os
import struct
import zlib

BLUE = (21, 82, 160)  # #1552A0
WHITE = (255, 255, 255)
SIZE = 1024
SAMPLES = 3

# --- geometry in a 1024 x 1024 space -----------------------------------------
FRAME_CENTER_RECT = (219, 219, 805, 805)  # centreline of the frame stroke
FRAME_HALF_THICKNESS = 23.0
FRAME_RADIUS = 40.0

STROKE_RADIUS = 40.0  # half thickness of the letters

# "K": vertical stem plus two diagonals meeting at the middle
K_SEGMENTS = [
    ((317, 372), (317, 652)),
    ((325, 512), (482, 384)),
    ((325, 512), (482, 640)),
]

# "B": stem, three horizontal bars (top / middle / bottom) and the right-hand
# sides of the two bowls. Bars are 140px apart so the two counters stay open.
B_SEGMENTS = [
    ((590, 372), (590, 652)),   # stem
    ((590, 372), (700, 372)),   # top bar
    ((700, 372), (700, 512)),   # upper right side
    ((590, 512), (700, 512)),   # middle bar
    ((700, 512), (700, 652)),   # lower right side
    ((590, 652), (700, 652)),   # bottom bar
]


def segment_distance(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    length_sq = dx * dx + dy * dy
    if length_sq == 0:
        return ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
    t = ((px - ax) * dx + (py - ay) * dy) / length_sq
    t = max(0.0, min(1.0, t))
    cx, cy = ax + t * dx, ay + t * dy
    return ((px - cx) ** 2 + (py - cy) ** 2) ** 0.5


def rounded_rect_distance(px, py):
    """Signed distance to the frame's centreline rounded rect."""
    left, top, right, bottom = FRAME_CENTER_RECT
    cx, cy = (left + right) / 2.0, (top + bottom) / 2.0
    hx, hy = (right - left) / 2.0, (bottom - top) / 2.0
    qx = abs(px - cx) - (hx - FRAME_RADIUS)
    qy = abs(py - cy) - (hy - FRAME_RADIUS)
    outside = (max(qx, 0.0) ** 2 + max(qy, 0.0) ** 2) ** 0.5
    inside = min(max(qx, qy), 0.0)
    return outside + inside - FRAME_RADIUS


def art_alpha(x, y):
    """1.0 where the white art is, 0.0 elsewhere (sampled point, no AA)."""
    if abs(rounded_rect_distance(x, y)) <= FRAME_HALF_THICKNESS:
        return 1.0
    for a, b in K_SEGMENTS:
        if segment_distance(x, y, a[0], a[1], b[0], b[1]) <= STROKE_RADIUS:
            return 1.0
    for a, b in B_SEGMENTS:
        if segment_distance(x, y, a[0], a[1], b[0], b[1]) <= STROKE_RADIUS:
            return 1.0
    return 0.0


def coverage(x, y, transform):
    """Anti-aliased coverage of the art at canvas pixel (x, y)."""
    total = 0.0
    step = 1.0 / SAMPLES
    for sy in range(SAMPLES):
        for sx in range(SAMPLES):
            cx = x + (sx + 0.5) * step
            cy = y + (sy + 0.5) * step
            ax, ay = transform(cx, cy)
            if 0 <= ax < SIZE and 0 <= ay < SIZE:
                total += art_alpha(ax, ay)
    return total / (SAMPLES * SAMPLES)


def blend(base, cover):
    """White art over base colour, with alpha."""
    r = int(round(base[0] + (WHITE[0] - base[0]) * cover))
    g = int(round(base[1] + (WHITE[1] - base[1]) * cover))
    b = int(round(base[2] + (WHITE[2] - base[2]) * cover))
    return r, g, b


def write_png(path, width, height, pixel):
    raw = bytearray()
    for y in range(height):
        raw.append(0)  # filter type 0 (None)
        for x in range(width):
            raw += bytes(pixel(x, y))

    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )
    with open(path, "wb") as handle:
        handle.write(png)
    return len(png)


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    assets = os.path.join(root, "assets")
    os.makedirs(assets, exist_ok=True)

    # 1. Full icon: blue background
    def icon_pixel(x, y):
        cover = coverage(x, y, lambda cx, cy: (cx, cy))
        r, g, b = blend(BLUE, cover)
        return r, g, b, 255

    icon_path = os.path.join(assets, "icon.png")
    icon_bytes = write_png(icon_path, SIZE, SIZE, icon_pixel)

    # 2. Adaptive foreground: transparent background, art scaled into the centre
    #    so the launcher mask never clips the frame.
    scale = 0.64
    offset = (SIZE - SIZE * scale) / 2.0

    def to_art(cx, cy):
        return (cx - offset) / scale, (cy - offset) / scale

    def adaptive_pixel(x, y):
        cover = coverage(x, y, to_art)
        if cover <= 0.0:
            return 0, 0, 0, 0
        alpha = int(round(255 * cover))
        return WHITE[0], WHITE[1], WHITE[2], alpha

    adaptive_path = os.path.join(assets, "adaptive-icon.png")
    adaptive_bytes = write_png(adaptive_path, SIZE, SIZE, adaptive_pixel)

    print(f"wrote {icon_path} ({icon_bytes} bytes)")
    print(f"wrote {adaptive_path} ({adaptive_bytes} bytes)")


if __name__ == "__main__":
    main()
