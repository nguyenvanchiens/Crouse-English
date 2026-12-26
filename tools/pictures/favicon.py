"""The icon of the browser's tab, of a bookmark and of a search result: "Cr" on orange, as the logo, with letters large
enough for 16 pixels.

  python tools/pictures/favicon.py <Baloo2.ttf> src/app/favicon.ico

The font: ofl/baloo2/Baloo2[wght].ttf of https://github.com/google/fonts (see tools/fonts/make.py)."""
import io
import struct
import sys

from PIL import Image, ImageDraw, ImageFont

ORANGE, INK = (255, 138, 61, 255), (22, 33, 62, 255)
BIG = 960  # drawn large, then made small: 960 is a whole number of times each size


def icon(size, font_path):
    im = Image.new("RGBA", (BIG, BIG), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    edge = 0 if size < 32 else BIG * 0.055  # at 16 pixels an edge would take the letters' room
    d.rounded_rectangle((0, 0, BIG - 1, BIG - 1), BIG * 0.24, fill=INK if edge else ORANGE)
    if edge:
        d.rounded_rectangle((edge, edge, BIG - 1 - edge, BIG - 1 - edge), BIG * 0.24 - edge, fill=ORANGE)
    wide = BIG * (0.80 if size < 32 else 0.68)
    font = ImageFont.truetype(font_path, 700)
    font.set_variation_by_axes([800])
    left, top, right, bottom = d.textbbox((0, 0), "Cr", font=font)
    font = ImageFont.truetype(font_path, int(700 * wide / (right - left)))
    font.set_variation_by_axes([800])
    left, top, right, bottom = d.textbbox((0, 0), "Cr", font=font)
    d.text(((BIG - left - right) / 2, (BIG - top - bottom) / 2), "Cr", font=font, fill=INK)
    return im.resize((size, size), Image.LANCZOS)


def ico(pictures):
    """An .ico of PNG pictures: a head, one line for each, then the pictures."""
    files = []
    for im in pictures:
        b = io.BytesIO()
        im.save(b, "PNG", optimize=True)
        files.append((im.width, b.getvalue()))
    out, at = struct.pack("<HHH", 0, 1, len(files)), 6 + 16 * len(files)
    for w, data in files:
        out += struct.pack("<BBBBHHII", w, w, 0, 0, 1, 32, len(data), at)
        at += len(data)
    return out + b"".join(data for _, data in files)


if __name__ == "__main__":
    font_path, to = sys.argv[1:]
    data = ico([icon(s, font_path) for s in (16, 32, 48, 96)])
    with open(to, "wb") as f:
        f.write(data)
    print(to, len(data), "bytes")
