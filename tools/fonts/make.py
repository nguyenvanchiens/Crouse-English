"""
The site's two letterforms as five small files, one per weight, each with every letter the site needs.

Google serves the same fonts cut into "latin", "latin-ext" and "vietnamese" files, and takes đ, ơ, ư, ă from
"latin-ext": three files per weight, the last of them found late, so on a slow phone Vietnamese words were drawn
twice. Here a weight is one file.

    python -X utf8 tools/fonts/make.py <folder with the fonts' .ttf files> <built site: out>

The .ttf files come from https://github.com/google/fonts (ofl/baloo2, ofl/bevietnampro), under the SIL Open Font
License (see src/fonts/OFL-*.txt). Needs: pip install fonttools brotli. A letter the site uses and the fonts have,
but Google's three files left to the phone's own font (→, ′), is left to it here too: pages look as they did.
"""
import glob, html, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

SRC, SITE = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "src", "fonts")
FILES = [("Baloo2.ttf", "baloo-2"), *((f"BVP-{w}.ttf", f"be-vietnam-pro-{w}") for w in (400, 500, 600, 700))]


def span(text):
    out = set()
    for part in text.split(","):
        a, _, b = part.strip()[2:].partition("-")
        out |= set(range(int(a, 16), int(b or a, 16) + 1))
    return out


# what the three files together covered
GOOGLE = span(
    "U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD,"
    "U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF,"
    "U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-301,U+303-304,U+308-309,U+323,U+329,U+1EA0-1EF9,U+20AB"
)
# English and Vietnamese in full, the marks typed loose by some keyboards, dashes, quotes, money, units
ALWAYS = span(
    "U+20-7E,U+A0-FF,U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+1EA0-1EF9,U+300-301,U+303,U+309,U+323,"
    "U+131,U+152-153,U+2C6,U+2DA,U+2DC,U+2010-2015,U+2018-201E,U+2020-2022,U+2026,U+2030,U+2039-203A,U+2044,U+20AB-20AC,U+2122,U+2212,U+FFFD"
)


def used():
    """Every letter in the built pages and scripts."""
    escaped = re.compile(r"\\u([0-9a-fA-F]{4})")

    def one(path):
        text = html.unescape(open(path, encoding="utf-8").read())
        return {ord(c) for c in set(text)} | {int(h, 16) for h in set(escaped.findall(text))}

    files = glob.glob(SITE + "/**/*.html", recursive=True) + glob.glob(SITE + "/_next/static/chunks/*.js")
    if len(files) < 100:
        sys.exit(f"{SITE}: {len(files)} files, not a built site")
    with ThreadPoolExecutor(12) as pool:
        return set().union(*pool.map(one, files))


letters = GOOGLE & (ALWAYS | used())
for name, out in FILES:
    font = TTFont(os.path.join(SRC, name))
    options = subset.Options(layout_features=["*"], flavor="woff2", hinting=False, desubroutinize=False, notdef_outline=True, name_IDs=[0, 1, 2, 3, 4, 5, 6, 13, 14])
    cut = subset.Subsetter(options)
    cut.populate(unicodes=letters)
    cut.subset(font)
    if "fvar" in font:
        font = instantiateVariableFont(font, {"wght": (500, 800)})  # the weights the site uses
    font.flavor = "woff2"
    path = os.path.normpath(os.path.join(OUT, out + ".woff2"))
    font.save(path)
    print(f"{path}  {os.path.getsize(path)} bytes  {len(font.getBestCmap())} letters")
