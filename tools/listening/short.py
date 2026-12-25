"""The short things said one by one in the A1 lessons, by synthetic voices (voice.py): all of a lesson in one file.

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


def said(name, items):
    """`short` in voices.json: who says what is to be replied to, who the message, who answers the learner."""
    reply, message, answer = spec["short"][name]
    voices = [answer if id.startswith("ask-") else message if "-m" in id else reply for id, _ in items]
    return one_after_another(f"cau-ngan-{name}", ["short", name], [(v, text) for v, (_, text) in zip(voices, items)], PAUSE)


if sys.argv[1:2] == ["--say"]:
    part, of = map(int, sys.argv[2].split("/"))
    for row in rows[part - 1 :: of]:
        said(row["lesson"], row["items"])
    sys.exit()

done = {}
for row in rows:
    name, items = row["lesson"], row["items"]
    x = said(name, items)
    done[name] = {
        "src": x["src"],
        "bytes": x["bytes"],
        "cuts": {id: at for (id, _), at in zip(items, x["lines"])},
        "said": signature([t for _, t in items]),
    }
    print(f"{name:32} {x['seconds']:5.1f}s {x['bytes'] // 1024:4} KB  {len(items)} things")

save("said.json", done)
