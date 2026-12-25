"""
Makes the site's pictures out of what the image generator gave back (prompts.py: what each was asked for, paint.py: how).

    python tools/pictures/cut.py <folder of the raw pictures> scenes mascots icons words      what to make, any of them
    python tools/pictures/cut.py <folder> holes mascot-listen level-b1                  numbers the white closed in by a figure

The raw pictures are big and not kept with the site: they are in raw/ here on the machine they were drawn on, out of git.
kept.json names the good try of each; HOLES says which of the white
inside a figure is background to be cut away too. Writes:

    public/du-lieu/tranh/<lesson>.<hash>.webp    the scene of a lesson's conversation, and src/content/pictures/scenes.json
    public/du-lieu/tranh/icons-<course>.<hash>.webp    the icons of a course's lessons in one picture, and icons.json there
    public/du-lieu/tranh/tu-<lesson>.<hash>.webp    the pictures of a lesson's new words in one, and words.json there
    src/assets/mascot/<pose>.webp                the calf without its background
"""
import hashlib, io, json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

from prompts import ICONS, LATER, sheets, word_sheets
from words import AGAIN, COURSE, LEFT_OUT, MADE, WORDS, file_of

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "public/du-lieu/tranh")
TABLES = os.path.join(ROOT, "src/content/pictures")
KEPT = json.load(open(os.path.join(HERE, "kept.json"), encoding="utf8"))

SCENE = (800, 450)
# the height of the four poses the site had before
FIGURE = 442
# the paper is a little grey in places; the lines are dark navy
PAPER = 225
# what is left of the paper's colour along a line, at full size
FRINGE = 3
# smaller specks of white than this are shine, not holes
SPECK = 150

# an icon is a sticker: a square of CELL with MARGIN empty on every side, so that no neighbour shows, and a white edge
# around the figure, so that it stands out on any colour and the white inside it needs no cutting
CELL, MARGIN, EDGE = 128, 3, 4
# that of a word is shown bigger: 96 pixels wide on the card that teaches it, twice as many on a phone's screen
WORD_CELL = 192
SHEET = 1600
# parts of one icon are this near to each other on a sheet, at full size; what is smaller than CRUMB is dirt
NEAR, CRUMB = 14, 40
# open to the paper through a gap, though its inside is white
GAP = {"tieng-anh-a2/hom-qua-ban-lam-gi": 60}
# a red cross on white is a protected sign: a first aid kit has a green one
GREEN_CROSS = "tieng-anh-a2/suc-khoe-va-loi-khuyen"
RED, GREEN = np.array([233, 64, 62]), np.array([36, 160, 88])
# sheets cut at the same time
SIDE_BY_SIDE = 5
# what the lessons of all courses share: the parts of a lesson, the reviews, the final test
SHARED = {"chung": ("phan", "khac")}

# by picture, the numbers `holes` gives
HOLES = {
    "mascot-listen": (0, 1, 2),
    "mascot-cards": (2, 3),
    "mascot-flag": (0, 1, 2, 3),
    "mascot-cap": (0, 3, 4),
    "mascot-puzzled": (0, 3),
    "level-b1": (0,),
}


def raw(folder, name):
    im = Image.open(os.path.join(folder, KEPT[name])).convert("RGB")
    # NEAR, CRUMB and SPECK are for sheets of this size; some come smaller
    if name.startswith("words-") and im.width < SHEET:
        im = im.resize((SHEET, SHEET), Image.LANCZOS)
    return im


def regions(im):
    """The white parts of a picture, numbered, those that touch its border, and how big each is."""
    white = np.asarray(im).min(axis=2) >= PAPER
    parts, n = ndimage.label(white)
    border = set(np.unique(np.concatenate([parts[0], parts[-1], parts[:, 0], parts[:, -1]]))) - {0}
    return parts, border, ndimage.sum_labels(white, parts, range(n + 1))


def closed_in(im):
    """The numbers of the white parts inside a figure, the biggest first."""
    parts, border, size = regions(im)
    return parts, sorted((i for i in range(1, len(size)) if i not in border and size[i] >= SPECK), key=lambda i: -size[i])


def cut_out(im, holes=()):
    """The figure alone: the paper around it, and in the holes named, becomes nothing."""
    parts, border, _ = regions(im)
    _, inside = closed_in(im)
    paper = np.isin(parts, list(border | {inside[h] for h in holes}))
    paper = ndimage.binary_dilation(paper, iterations=FRINGE)
    alpha = Image.fromarray(np.where(paper, 0, 255).astype("uint8"))
    figure = im.convert("RGBA")
    figure.putalpha(alpha)
    return figure.crop(alpha.getbbox())


def shrink(figure, size):
    """Smaller, without the colour of the paper seeping back in at the edges."""
    a = np.asarray(figure).astype("float64")
    a[..., :3] *= a[..., 3:] / 255
    bands = [Image.fromarray(a[..., b].astype("float32")).resize(size, Image.LANCZOS) for b in range(4)]
    b = np.stack([np.asarray(x) for x in bands], axis=2).clip(0, 255)
    b[..., :3] = np.where(b[..., 3:] > 0, b[..., :3] * 255 / np.maximum(b[..., 3:], 1), 0)
    return Image.fromarray(b.clip(0, 255).round().astype("uint8"), "RGBA")


def named(name, im, **how):
    """Writes a picture under a name that changes with what it holds; gives its address on the site."""
    data = io.BytesIO()
    im.save(data, "WEBP", method=6, **how)
    file = f"{name}.{hashlib.sha256(data.getvalue()).hexdigest()[:10]}.webp"
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.startswith(name + ".") and old != file:
            os.remove(os.path.join(OUT, old))
    with open(os.path.join(OUT, file), "wb") as f:
        f.write(data.getvalue())
    return f"/du-lieu/tranh/{file}"


def table(file, rows):
    with open(os.path.join(TABLES, file), "w", encoding="utf8", newline="\n") as f:
        json.dump(rows, f, ensure_ascii=False, indent=2)
        f.write("\n")


def fair(im):
    """Anna's red hair made as fair as it is in the other lesson she is in."""
    a = np.asarray(im).astype("float64")
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hair = (r > 120) & (r - b > 95) & (g < 0.52 * r) & (g > 0.12 * r)
    height, width = hair.shape
    hair[:, : int(0.58 * width)] = hair[:, int(0.82 * width) :] = hair[int(0.74 * height) :] = False
    parts, n = ndimage.label(hair)
    size = ndimage.sum_labels(hair, parts, range(n + 1))
    # the locks, not the mouth nor the eyebrows, which are further left
    middle = ndimage.center_of_mass(hair, parts, range(1, n + 1))
    hair = np.isin(parts, [i for i, (_, x) in enumerate(middle, 1) if size[i] > 3000 or (size[i] > 40 and x > 0.69 * width)])
    hair = ndimage.binary_closing(hair, iterations=2)
    # the lines around it are a mixture of hair and navy at their edges
    edge = ndimage.binary_dilation(hair, iterations=4) & ~hair & (r - b > 12) & (r < 200)
    shade = ((r - 140) / 70).clip(0, 1)[..., None]
    light = (1 - shade) * np.array([238, 176, 62]) + shade * np.array([255, 208, 92])
    much = (r / 205).clip(0, 1)[..., None]
    a = np.where(hair[..., None], light, a)
    a = np.where(edge[..., None], much * np.array([255, 208, 92]) + (1 - much) * np.array([14, 34, 72]), a)
    return Image.fromarray(a.clip(0, 255).astype("uint8"))


def scenes(folder):
    names = [n for n in KEPT if n.startswith("scene-")]
    picture = lambda n: fair(raw(folder, n)) if n == "scene-so-thich" else raw(folder, n)
    table("scenes.json", {n[6:]: named(n[6:], picture(n).resize(SCENE, Image.LANCZOS), quality=80) for n in names})
    print(len(names), "scenes")


def mascots(folder):
    for n in [n for n in KEPT if n.startswith(("mascot-", "level-"))]:
        figure = cut_out(raw(folder, n), HOLES.get(n, ()))
        small = shrink(figure, (round(figure.width * FIGURE / figure.height), FIGURE))
        small.save(os.path.join(ROOT, "src/assets/mascot", f"{n.removeprefix('mascot-')}.webp"), "WEBP", quality=88, method=6)
        print(n, small.size)


def figures(im, side=3):
    """The figures of a sheet of side by side squares, in reading order: what of each is not paper."""
    parts, border, _ = regions(im)
    figure = ~np.isin(parts, list(border))
    groups, n = ndimage.label(ndimage.distance_transform_edt(~figure) <= NEAR / 2)
    size = ndimage.sum_labels(figure, groups, range(n + 1))
    height, width = figure.shape
    cells = [[] for _ in range(side * side)]
    for i, (y, x) in enumerate(ndimage.center_of_mass(figure, groups, range(1, n + 1)), 1):
        if size[i] >= CRUMB:
            cells[int(side * y / height) * side + int(side * x / width)].append(i)
    assert all(cells), "a square of the sheet is empty"
    return [figure & np.isin(groups, c) for c in cells]


def mended(key, im, figure):
    """An icon after the changes that were not worth another try of the whole sheet."""
    if key in GAP:
        r = GAP[key]
        near = ndimage.binary_fill_holes(ndimage.distance_transform_edt(~figure) <= r)
        figure = figure | (ndimage.distance_transform_edt(near) > r)
    if key == GREEN_CROSS:
        a = np.asarray(im).astype("float64")
        red = ((a[..., 0] - a[..., 1:].mean(axis=2)) / (RED[0] - RED[1:].mean())).clip(0, 1) * figure
        im = Image.fromarray((a + red[..., None] * (GREEN - RED)).clip(0, 255).astype("uint8"))
    return im, figure


def sticker(im, figure, cell=CELL):
    """One icon with its white edge, in the middle of its square."""
    margin, thick = round(MARGIN * cell / CELL), round(EDGE * cell / CELL)
    ys, xs = np.where(figure)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    inner = cell - 2 * (margin + thick)
    edge = thick * max(y1 - y0, x1 - x0) / inner
    pad = int(np.ceil(edge)) + 2
    mine = np.pad(figure[y0:y1, x0:x1], pad)
    paint = np.full((*mine.shape, 4), 255, "uint8")
    paint[pad:-pad, pad:-pad, :3] = np.where(figure[y0:y1, x0:x1, None], np.asarray(im)[y0:y1, x0:x1], 255)
    paint[..., 3] = ((edge + 0.5 - ndimage.distance_transform_edt(~mine)).clip(0, 1) * 255).astype("uint8")
    scale = (cell - 2 * margin) / (max(y1 - y0, x1 - x0) + 2 * edge)
    small = shrink(Image.fromarray(paint, "RGBA"), (round(mine.shape[1] * scale), round(mine.shape[0] * scale)))
    square = Image.new("RGBA", (cell, cell))
    square.paste(small, ((cell - small.width) // 2, (cell - small.height) // 2))
    return square


def cut(folder, name, of, side=3, cell=CELL):
    """The stickers of one sheet, by what they show; a square without a name is left out."""
    im = raw(folder, name)
    return {key: sticker(*mended(key, im, figure), cell) for key, figure in zip(of, figures(im, side)) if key}


def drawn_by_computer(folder, key):
    im = Image.open(os.path.join(folder, f"{file_of(key)}.png")).convert("RGB")
    parts, border, _ = regions(im)
    return {key: sticker(im, ~np.isin(parts, list(border)), WORD_CELL)}


def together(jobs):
    """What all the jobs give, each a function and what it takes; a later one replaces the same key of an earlier."""
    with ProcessPoolExecutor(SIDE_BY_SIDE) as pool:
        return {k: v for done in [pool.submit(*job) for job in jobs] for k, v in done.result().items()}


def icons(folder):
    drawn = together([(cut, folder, name, of) for name, (_, of) in sheets().items()])
    rows = {}
    pages = {c: (c,) for c in ICONS if c not in sum(SHARED.values(), ())} | SHARED
    for page, groups in pages.items():
        keys = [(g, slug) for g in groups for slug, _ in ICONS[g]] + [(g, slug) for g, slug in (k.split("/") for k, _ in LATER) if g in groups]
        cols = int(np.ceil(np.sqrt(len(keys))))
        lines = -(-len(keys) // cols)
        sheet = Image.new("RGBA", (cols * CELL, lines * CELL))
        for i, (g, slug) in enumerate(keys):
            sheet.paste(drawn[f"{g}/{slug}"], (i % cols * CELL, i // cols * CELL))
        rows[page] = {"src": named(f"icons-{page}", sheet, quality=84), "cols": cols, "rows": lines, "of": [slug for _, slug in keys]}
        print(page, len(keys), "icons,", os.path.getsize(os.path.join(ROOT, "public", rows[page]["src"][1:])) // 1024, "KB")
    table("icons.json", rows)


def words(folder):
    """The pictures of the words of A1, lesson by lesson: those of the sheets kept, and those of made.mjs."""
    drawn = together(
        [(cut, folder, name, of, 3, WORD_CELL) for name, (_, of) in word_sheets().items() if name in KEPT]
        + [(cut, folder, "words-again", [key for key, _ in AGAIN], 2, WORD_CELL)]
        + [(drawn_by_computer, folder, f"{lesson}/{word}") for lesson, all_ in MADE.items() for word, _ in all_]
    )
    rows = {}
    for lesson in dict.fromkeys([*WORDS, *MADE]):
        of = [w for w, _ in WORDS.get(lesson, []) + MADE.get(lesson, []) if f"{lesson}/{w}" in drawn and f"{lesson}/{w}" not in LEFT_OUT]
        if not of:
            continue
        cols = int(np.ceil(np.sqrt(len(of))))
        lines = -(-len(of) // cols)
        sheet = Image.new("RGBA", (cols * WORD_CELL, lines * WORD_CELL))
        for i, w in enumerate(of):
            sheet.paste(drawn[f"{lesson}/{w}"], (i % cols * WORD_CELL, i // cols * WORD_CELL))
        rows[lesson] = {"src": named(f"tu-{lesson}", sheet, quality=82), "cols": cols, "rows": lines, "of": of}
        print(lesson, len(of), "words,", os.path.getsize(os.path.join(ROOT, "public", rows[lesson]["src"][1:])) // 1024, "KB")
    table("words.json", {COURSE: rows})


def holes(folder, names):
    font = ImageFont.load_default(44)
    for n in names:
        im = raw(folder, n)
        parts, inside = closed_in(im)
        draw = ImageDraw.Draw(im)
        for i, p in enumerate(inside):
            y, x = ndimage.center_of_mass(parts == p)
            draw.text((x, y), str(i), fill="red", font=font, anchor="mm", stroke_width=3, stroke_fill="yellow")
        im.resize((im.width // 2, im.height // 2)).save(f"holes-{n}.png")
        print(n, len(inside))


if __name__ == "__main__":
    folder, *what = sys.argv[1:]
    if what[0] == "holes":
        holes(folder, what[1:])
    else:
        for w in what:
            {"scenes": scenes, "mascots": mascots, "icons": icons, "words": words}[w](folder)
