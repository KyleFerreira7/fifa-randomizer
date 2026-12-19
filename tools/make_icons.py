"""Draw the app icon (a green shield with a navy star, on navy) as PNG files.

These are the icons your phone shows on the home screen. Uses only Python's
built-in modules (no installs): it works out the colour of every pixel and
writes the PNG file format by hand. Same approach as the Rep gym app.

Run it from the project folder after changing the colours or shapes:
    python3 tools/make_icons.py

Output: img/icons/icon-180.png (iPhone), icon-192.png and icon-512.png (others).
Everything stays inside the middle 80% so phones that crop icons never cut it off.
"""

import math
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "img" / "icons"

BACKGROUND = (11, 18, 32)   # navy, --bg in css/style.css (#0b1220)
SHIELD = (61, 220, 132)     # pitch green, --accent (#3ddc84)
STAR = (11, 18, 32)         # navy star cut into the shield
SIZES = [180, 192, 512]
SAMPLES = 4                 # 4 x 4 samples per pixel = smooth edges


def bezier(p0, p1, p2, steps=24):
    """Points along a curve from p0 to p2, bent towards p1."""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
            for t in (i / steps for i in range(1, steps + 1))]


# The shield outline as a list of points (0 to 1 across the icon).
SHIELD_POINTS = (
    [(0.50, 0.13), (0.81, 0.22), (0.81, 0.47)]
    + bezier((0.81, 0.47), (0.79, 0.76), (0.50, 0.88))
    + bezier((0.50, 0.88), (0.21, 0.76), (0.19, 0.47))
    + [(0.19, 0.22)]
)

# A five-pointed star in the middle of the shield.
STAR_POINTS = []
for i in range(10):
    angle = -math.pi / 2 + i * math.pi / 5
    radius = 0.19 if i % 2 == 0 else 0.078
    STAR_POINTS.append((0.50 + radius * math.cos(angle), 0.485 + radius * math.sin(angle)))


def inside(x, y, points):
    """Is (x, y) inside the shape? (Count how many edges a line to the right crosses.)"""
    crossings = 0
    for (x1, y1), (x2, y2) in zip(points, points[1:] + points[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            crossings += 1
    return crossings % 2 == 1


def colour_at(x, y):
    if inside(x, y, STAR_POINTS):
        return STAR
    if inside(x, y, SHIELD_POINTS):
        return SHIELD
    return BACKGROUND


def draw(size):
    rows = []
    for py in range(size):
        row = bytearray([0])  # each PNG row starts with a "filter type" byte
        for px in range(size):
            total = [0, 0, 0]
            for sx in range(SAMPLES):
                for sy in range(SAMPLES):
                    c = colour_at((px + (sx + 0.5) / SAMPLES) / size, (py + (sy + 0.5) / SAMPLES) / size)
                    total = [a + b for a, b in zip(total, c)]
            row += bytes(round(t / SAMPLES ** 2) for t in total)
        rows.append(bytes(row))
    return b"".join(rows)


def write_png(path, size, pixels):
    def chunk(kind, data):
        return (struct.pack(">I", len(data)) + kind + data
                + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF))

    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8-bit RGB
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
                     + chunk(b"IDAT", zlib.compress(pixels, 9)) + chunk(b"IEND", b""))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for size in SIZES:
        path = OUT / f"icon-{size}.png"
        write_png(path, size, draw(size))
        print(f"  img/icons/{path.name} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
