"""The conversations of the A1, A2 and B1 lessons, said by synthetic voices (voice.py), one for each role.

    npx vite-node --config vitest.config.ts tools/listening/dialogues.ts     the text, from the lessons
    python tools/listening/dialogues.py                                      the sound of every conversation
    python tools/listening/dialogues.py --say 1/3                            only the slow part, for one in three: three of
                                                                             these at the same time, then once without

Every line is said on its own, so its time is known: src/content/audio/dialogues.json. Needs ffmpeg, and what voice.py
needs.
"""
import json, sys
from sound import WORK, save, signature
from voice import one_after_another, spec

PAUSE = 0.8
"""between two lines, in seconds"""
rows = json.loads((WORK / "dialogues.json").read_text(encoding="utf-8"))


def said(row):
    name, voices = row["lesson"], dict(zip("AB", spec["voices"][row["lesson"]]))
    return one_after_another(f"hoi-thoai-{name}", name, [(voices[role], text) for role, text in row["lines"]], PAUSE, spec["faster"].get(row["course"], 1))


if sys.argv[1:2] == ["--say"]:
    part, of = map(int, sys.argv[2].split("/"))
    for row in rows[part - 1 :: of]:
        said(row)
    sys.exit()

done = {}
for row in rows:
    name = row["lesson"]
    done[name] = {**said(row), "said": signature([t for _, t in row["lines"]])}
    words, inside = sum(len(t.split()) for _, t in row["lines"]), sum(b - a - 0.15 for a, b in done[name]["lines"])
    print(f"{name:32} {done[name]['seconds']:5.1f}s {done[name]['bytes'] // 1024:4} KB  {words / done[name]['seconds'] * 60:4.0f} words a minute, {words / inside * 60:4.0f} inside the lines")

save("dialogues.json", done)
