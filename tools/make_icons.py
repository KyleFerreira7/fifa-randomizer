"""Draw the app icon (a football inside a blue ring, on black) as PNG files.

These are the icons your phone shows on the home screen. The script writes the
design as an SVG file (img/icons/icon.svg, the "master"), then uses two tools
built into macOS to turn it into PNGs: qlmanage (Quick Look) draws it, sips
resizes it. Nothing to install.

Run it from the project folder after changing the colours or shapes:
    python3 tools/make_icons.py

Output: img/icons/icon.svg, icon-180.png (iPhone), icon-192.png and icon-512.png.
The ring stays inside the middle 80%, so phones that crop icons never cut it off.
"""

import math
import shutil
import subprocess
import tempfile
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "img" / "icons"

BACKGROUND = "#000000"  # --bg in css/style.css
RING = "#0070d1"        # --blue
BALL = "#ffffff"
PATCH = "#111111"       # the ball's black patches and seams
SIZES = [180, 192, 512]

# Everything is measured on a 100 x 100 square.
CENTRE = 50
BALL_R = 29
RING_R = 37


def pentagon(cx, cy, r, turn=-90):
    """The 5 corners of a pentagon, as SVG "x,y" pairs. `turn` points the first corner."""
    return " ".join(f"{cx + r * math.cos(math.radians(turn + 72 * k)):.1f},"
                    f"{cy + r * math.sin(math.radians(turn + 72 * k)):.1f}" for k in range(5))


def at(r, degrees):
    """The point `r` away from the centre, in direction `degrees` (0 = right, -90 = up)."""
    return (CENTRE + r * math.cos(math.radians(degrees)), CENTRE + r * math.sin(math.radians(degrees)))


def line(a, b):
    return f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}"/>'


def football():
    """A classic football: one pentagon in the middle, five around the edge, seams between."""
    R = BALL_R
    parts = [f'<polygon points="{pentagon(CENTRE, CENTRE, R * 0.34)}"/>']
    for k in range(5):
        a = -90 + 72 * k          # towards a corner of the middle pentagon
        b = a + 36                # halfway to the next corner
        edge = at(R * 0.95, a)
        parts.append(f'<polygon points="{pentagon(edge[0], edge[1], R * 0.3, a + 36)}"/>')
        parts.append(line(at(R * 0.34, a), at(R * 0.65, a)))   # middle pentagon → seam
        parts.append(line(at(R * 0.65, a), at(R * 0.82, b)))   # seams around the hexagons
        parts.append(line(at(R * 0.65, a + 72), at(R * 0.82, b)))
        parts.append(line(at(R * 0.82, b), at(R * 1.1, b)))    # out to the edge
    return (f'<clipPath id="ball"><circle cx="{CENTRE}" cy="{CENTRE}" r="{R}"/></clipPath>'
            f'<circle cx="{CENTRE}" cy="{CENTRE}" r="{R}" fill="{BALL}"/>'
            f'<g clip-path="url(#ball)" fill="{PATCH}" stroke="{PATCH}" stroke-width="{R * 0.07:.1f}" '
            f'stroke-linejoin="round">{"".join(parts)}</g>')


def svg():
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">'
            f'<rect width="100" height="100" fill="{BACKGROUND}"/>'
            f'<circle cx="{CENTRE}" cy="{CENTRE}" r="{RING_R}" fill="none" stroke="{RING}" stroke-width="4"/>'
            f'{football()}</svg>')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    master = OUT / "icon.svg"
    master.write_text(svg())
    print(f"  img/icons/{master.name}")

    with tempfile.TemporaryDirectory() as tmp:
        # Quick Look draws the SVG as a 512 px PNG named icon.svg.png.
        subprocess.run(["qlmanage", "-t", "-s", "512", "-o", tmp, str(master)],
                       check=True, capture_output=True)
        big = Path(tmp) / "icon.svg.png"
        for size in SIZES:
            path = OUT / f"icon-{size}.png"
            shutil.copy(big, path)
            if size != 512:
                subprocess.run(["sips", "-z", str(size), str(size), str(path)], check=True, capture_output=True)
            print(f"  img/icons/{path.name} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
