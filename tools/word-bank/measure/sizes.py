import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from way import *
order = ["A1","A2","B1","B2","C1","C2"]
by = {o: [w for w, l in CEFR.items() if l == o] for o in order}
def size(m, often):
    top = sorted(RANK, key=RANK.get)[:5000]
    k = [sum(1 for w in top[i:i+1000] if m.knows(w, often)) for i in range(0, 5000, 1000)]
    return k
if __name__ == "__main__":
    for bank in (False, True):
        print("\n== the main way" + (" and every topic of the word bank" if bank else " alone"))
        for lv in LEVELS:
            m = stage(lv, bank); strict = stage(lv, bank, derive=False)
            entries = {e.lower() for c in PATH[: LEVELS.index(lv)+1] for l in c["lessons"] for e in l["own"]+l["extras"]} | ({w["w"].lower() for c in PATH[: LEVELS.index(lv)+1] for t in c["bank"] for w in t["words"]} if bank else set())
            a, b, s = size(m, False), size(m, True), size(strict, False)
            print(f"{lv}: entries {len(entries)}, distinct words in them {len(strict.words - GRAMMAR)} | of the 5000 most frequent words: taught {sum(s)}, with plain derivatives {sum(a)}, with those met 8 times {sum(b)}  by thousand {b} | " + " ".join(f"{o} {100*sum(1 for w in by[o] if m.knows(w))//len(by[o])}%" for o in order))
