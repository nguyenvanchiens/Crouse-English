"""The short things said one by one in the A1, A2 and B1 lessons, by synthetic voices (voice.py): all of a lesson in one file.

    npx vite-node --config vitest.config.ts tools/listening/short.ts     the texts, from the lessons
    python tools/listening/short.py                                      the sound of every lesson
    python tools/listening/short.py --say 1/3                            only the slow part, for one in three: three of these
                                                                         at the same time, then once without

Where each is in its file goes to src/content/audio/said.json, by the id of its exercise or its card.
"""
import json, sys
from sound import WORK, save, signature
from voice import one_after_another, spec

PAUSE = 0.7
"""between two of them, in seconds: enough for the player to stop in"""
rows = json.loads((WORK / "short.json").read_text(encoding="utf-8"))


def said(row):
    """`short` in voices.json: who says what is to be replied to, who the message, who answers the learner (one by one when they are two)."""
    name, items = row["lesson"], row["items"]
    reply, message, answer = spec["short"][name]
    answers = [answer] * 2 if isinstance(answer, str) else answer
    voices = [answers[int(id[4:])] if id.startswith("ask-") else message if "-m" in id else reply for id, _ in items]
    return one_after_another(f"cau-ngan-{name}", ["short", name], [(v, text) for v, (_, text) in zip(voices, items)], PAUSE, spec["faster"].get(row["course"], 1))


if sys.argv[1:2] == ["--say"]:
    part, of = map(int, sys.argv[2].split("/"))
    for row in rows[part - 1 :: of]:
        said(row)
    sys.exit()

done = {}
for row in rows:
    name, items = row["lesson"], row["items"]
    x = said(row)
    done[name] = {
        "src": x["src"],
        "bytes": x["bytes"],
        "cuts": {id: at for (id, _), at in zip(items, x["lines"])},
        "said": signature([t for _, t in items]),
    }
    print(f"{name:32} {x['seconds']:5.1f}s {x['bytes'] // 1024:4} KB  {len(items)} things")

save("said.json", done)
