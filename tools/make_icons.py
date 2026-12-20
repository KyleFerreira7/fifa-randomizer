"""Draw the app icon (a "VS" in football pattern with a green outline, on black) as PNG files.

These are the icons your phone shows on the home screen. The script writes the
design as an SVG file (img/icons/icon.svg, the "master"), then uses two tools
built into macOS to turn it into PNGs: qlmanage (Quick Look) draws it, sips
resizes it. Nothing to install.

Run it from the project folder after changing the colours or shapes:
    python3 tools/make_icons.py

Output: img/icons/icon.svg, icon-180.png (iPhone), icon-192.png and icon-512.png.
The letters stay inside the middle 80%, so phones that crop icons never cut them off.

History: the first icon (2026-12-19) was a football inside a blue ring. Replaced
2026-12-20 by this VS design when the app's accent changed from blue to green.
The first VS had a green ring around it; later that day the ring became a green
outline around the letters instead, and the letters grew to fill the space.
"""

import math
import shutil
import subprocess
import tempfile
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "img" / "icons"

BACKGROUND = "#000000"  # --bg in css/style.css
OUTLINE = "#14f27a"     # --green, the outline around the letters
WHITE = "#ffffff"       # the football's white panels
PATCH = "#111111"       # the black panels and the seams between panels
SIZES = [180, 192, 512]

# Everything is measured on a 100 x 100 square.
OUTLINE_W = 5           # stroke width; half of it shows outside the letters
HEX = 4.6               # size of one football panel (centre to corner)

# The letters. Quick Look draws them with the Mac's own fonts.
LETTERS = ('x="47.5" y="68" text-anchor="middle" font-family="Avenir Next, Helvetica Neue, Arial" '
           'font-weight="800" font-style="italic" font-size="56" letter-spacing="-1"')


def hexagon(cx, cy, r):
    """The 6 corners of a pointy-topped hexagon, as SVG "x,y" pairs."""
    return " ".join(f"{cx + r * math.cos(math.radians(60 * k - 90)):.2f},"
                    f"{cy + r * math.sin(math.radians(60 * k - 90)):.2f}" for k in range(6))


def football_pattern():
    """
    A flat football pattern: a honeycomb of panels where every third panel is black
    (each white panel touches three black ones, like on a real ball), with dark seams.
    """
    panels = []
    width = math.sqrt(3) * HEX
    for row in range(-2, 34):
        for col in range(-2, 34):
            q = col - row // 2                      # honeycomb coordinates
            x = width * (col + 0.5 * (row % 2))
            y = 1.5 * HEX * row
            black = (q - row) % 3 == 0
            panels.append(f'<polygon points="{hexagon(x, y, HEX - 0.35)}" fill="{PATCH if black else WHITE}"/>')
    return "".join(panels)


def svg():
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">'
            f'<rect width="100" height="100" fill="{BACKGROUND}"/>'
            # The green outline goes first: a thick stroke whose inner half the pattern covers.
            f'<text {LETTERS} fill="{OUTLINE}" stroke="{OUTLINE}" stroke-width="{OUTLINE_W}" stroke-linejoin="round">VS</text>'
            f'<clipPath id="vs"><text {LETTERS}>VS</text></clipPath>'
            # Seam colour first, then the panels on top, all cut to the shape of the letters.
            f'<g clip-path="url(#vs)"><rect width="100" height="100" fill="{PATCH}"/>{football_pattern()}</g>'
            f'</svg>')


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
