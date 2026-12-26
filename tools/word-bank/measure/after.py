"""How much of a real exam and how many of the 5000 most frequent words are known, by lives lived on the site (tools/learner-sim/whole.ts, env OUT: the folder)."""
import glob
from exam import *
from sizes import size
def mind(words, upto):
    m = Mind()
    for c in PATH[: LEVELS.index(upto) + 1]:
        for l in c["lessons"]: m.meet(example_text(l))
    m.learn(words); return m
def line(m, lv):
    return " ".join(f"{p} {100*m.cover(clean(f'{lv.lower()}-{p}'))[0]:.1f}%" for p in ("test", "script")) + f" | of 5000: {sum(size(m, False))}, with those met often {sum(size(m, True))}"
for folder in sys.argv[1:]:
    print("==", folder)
    for p in sorted(glob.glob(folder + "/*.json")):
        l = json.load(open(p, encoding="utf-8")); print(l["way"])
        for s, lv in zip(l["stages"], LEVELS): print("  at the test of", lv, "| its exam:", line(mind(s["known"], lv), lv))
        if l["end"]["done"]: print("  at the very end      | C1 exam:", line(mind(l["end"]["all"], "C1"), "C1"))
