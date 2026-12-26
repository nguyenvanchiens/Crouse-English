import sys, os, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from way import *
EX = os.path.join(HERE, ".data", "exam")
JUNK = re.compile(r"©|telc gGmbH|Mock Examination|^\s*(\d+\s+)?\d+ (minutes|Minutes)|^\s*(Information|Reading Comprehension|Listening Comprehension|Language Elements|Reading|Listening|Oral Expression|Writing)\s*$|^\s*\d+\s*$|approx\. \d+", re.M)
def clean(name):
    t = open(os.path.join(EX, name + ".txt"), encoding="utf-8").read().replace("­", "").replace("\f", "\n")
    t = re.sub("[\u200b-\u200f\ufeff\u2060]", "", t)
    lines = [l for l in t.split("\n") if not JUNK.search(l)]
    return "\n".join(lines)
if __name__ == "__main__":
    for lv in LEVELS:
        print(f"\n== the telc {lv} mock exam")
        for part in ("test", "script"):
            text = clean(f"{lv.lower()}-{part}")
            row = []
            for who, m in (("after this level, main way", stage(lv)), ("after this level, all words", stage(lv, True)), ("after C1, main way", stage("C1")), ("after C1, all words", stage("C1", True))):
                c, n, miss = m.cover(text)
                row.append(f"{who} {100*c:.1f}%")
            print(f"{part:7} {n} words | " + " | ".join(row))
            print("        still unknown after C1 with all words:", " ".join(f"{w}" for w, k in miss.most_common(60)))
