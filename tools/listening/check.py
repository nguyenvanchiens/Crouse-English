"""Are the sounds what the texts say, and the times right? Listens to every file the site serves.

    python tools/listening/check.py                    every conversation, every passage, every short thing
    python tools/listening/check.py --listen 1/4       only the slow part, for one file in four: four of these at the same
                                                       time, then once without, is much faster

For each file: it is there, named by what is in it, at the common loudness, and as long as written down; the words heard
are the words written (names apart); every line is heard inside its time. Exits with 1 when something is wrong.
"""
import hashlib, json, pathlib, sys
from sound import DATA, HERE, LUFS, OUT, RATE, WORK, loudness, read
from timing import listen, tokens
import difflib

NAMES = {"marsha": "marcia", "anna": "ana", "matteo": "mateo", "genie": "jeannie", "keyana": "kiana"}
"""names the recogniser writes in another way: not a difference"""
APART = 0.3
"""a word may be heard this far outside its line, in seconds"""


def files():
    said = {r["lesson"]: [t for _, t in r["lines"]] for r in json.loads((WORK / "dialogues.json").read_text(encoding="utf-8"))}
    cut = {c["lesson"]: [t for _, t in c["lines"]] for c in json.loads((HERE / "clips.json").read_text(encoding="utf-8"))["clips"]}
    for kind, texts in (("dialogues", said), ("clips", cut)):
        rows = json.loads((DATA / f"{kind}.json").read_text(encoding="utf-8"))
        for lesson, lines in texts.items():
            yield kind, lesson, rows.get(lesson), lines
    rows = json.loads((DATA / "said.json").read_text(encoding="utf-8"))
    for r in json.loads((WORK / "short.json").read_text(encoding="utf-8")):
        row = rows.get(r["lesson"])
        yield "said", r["lesson"], row and {**row, "lines": [row["cuts"][id] for id, _ in r["items"]]}, [t for _, t in r["items"]]


def plain(words):
    return [NAMES.get(w, w) for w in words]


def look(kind, lesson, row, lines):
    """What is wrong with one file, and how many of its words were heard as written."""
    if row is None:
        return ["no sound"], 0, 1
    wrong = []
    path = OUT / pathlib.Path(row["src"]).name
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest()[:8] not in path.name:
        wrong.append("its name is not made from what is in it")
    if len(data) != row["bytes"]:
        wrong.append(f"{len(data)} bytes, written down as {row['bytes']}")
    x = read(path)
    seconds = row.get("seconds", len(x) / RATE)
    if abs(len(x) / RATE - seconds) > 0.15:
        wrong.append(f"{len(x) / RATE:.2f} seconds, written down as {seconds}")
    if abs(loudness(x) - LUFS) > 1.5:
        wrong.append(f"loudness {loudness(x):.1f}")
    if len(row["lines"]) != len(lines):
        return [*wrong, f"{len(row['lines'])} times for {len(lines)} lines"], 0, 1
    for i, (a, b) in enumerate(row["lines"]):
        if not 0 <= a < b <= seconds + 0.05 or (i and a < row["lines"][i - 1][1] - APART):
            wrong.append(f"line {i + 1} from {a} to {b}")
    heard = [(t, a, b) for w, a, b, _ in listen(x) for t in tokens(w)]
    text = [(t, i) for i, line in enumerate(lines) for t in tokens(line)]
    match = difflib.SequenceMatcher(None, plain([t for t, _ in text]), plain([t for t, *_ in heard]), autojunk=False)
    same = 0
    for tag, i1, i2, j1, j2 in match.get_opcodes():
        if tag != "equal":
            wrong.append(f"line {text[min(i1, len(text) - 1)][1] + 1}: written '{' '.join(t for t, _ in text[i1:i2])}', heard '{' '.join(t for t, *_ in heard[j1:j2])}'")
            continue
        same += i2 - i1
        for k in range(i2 - i1):
            word, line = text[i1 + k]
            _, a, b = heard[j1 + k]
            start, end = row["lines"][line]
            if (a + b) / 2 < start - APART or (a + b) / 2 > end + APART:
                wrong.append(f"line {line + 1} is from {start} to {end}, its '{word}' is heard at {a:.2f}")
    return wrong, same, len(text)


every = list(files())
if sys.argv[1:2] == ["--listen"]:
    part, of = map(int, sys.argv[2].split("/"))
    for _, _, row, _ in every[part - 1 :: of]:
        if row:
            listen(read(OUT / pathlib.Path(row["src"]).name))
    sys.exit()

found = total = right = 0
for kind, lesson, row, lines in every:
    wrong, same, words = look(kind, lesson, row, lines)
    total, right, found = total + words, right + same, found + len(wrong)
    print(f"{kind:9} {lesson:32} {same}/{words} words", *[f"\n          {w}" for w in wrong])
used = {pathlib.Path(row["src"]).name for *_, row, _ in every if row}
left = sorted(p.name for p in OUT.glob("*.mp3") if p.name not in used)
print(f"{len(every)} files, {right}/{total} words heard as written, {found} things to look at, {len(left)} files not used", *left)
sys.exit(1 if found or left else 0)
