"""Draw the app icon (a green "VS" on black) as PNG files.

These are the icons your phone shows on the home screen. The script writes the
design as an SVG file (img/icons/icon.svg, the "master"), then uses two tools
built into macOS to turn it into PNGs: qlmanage (Quick Look) draws it, sips
resizes it. Nothing to install.

Run it from the project folder after changing the colours or shapes:
    python3 tools/make_icons.py

Output: img/icons/icon.svg, icon-180.png (iPhone), icon-192.png and icon-512.png.
The letters stay inside the middle 80%, so phones that crop icons never cut them off.

History: the first icon (2026-12-19) was a football inside a blue ring. On
2026-12-20 the app's accent changed from blue to green and the icon became a VS.
Tried that day and dropped: a football pattern inside the letters (first with a
green ring, then a green outline), then black letters on a football-pattern
background. Settled on this plain green VS.
"""

import shutil
import subprocess
import tempfile
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "img" / "icons"

BACKGROUND = "#000000"  # --bg in css/style.css
GREEN = "#14f27a"       # --green, the letters
SIZES = [180, 192, 512]

# Everything is measured on a 100 x 100 square.
# The letters. Quick Look draws them with the Mac's own fonts.
LETTERS = ('x="47.5" y="70" text-anchor="middle" font-family="Avenir Next, Helvetica Neue, Arial" '
           'font-weight="800" font-style="italic" font-size="58" letter-spacing="-1"')


def svg():
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">'
            f'<rect width="100" height="100" fill="{BACKGROUND}"/>'
            f'<text {LETTERS} fill="{GREEN}">VS</text>'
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
