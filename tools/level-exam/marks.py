"""
The marks of an exam (results of the workflow that set and sat it): python -X utf8 tools/level-exam/marks.py <file> [id ...]
prints them by skill, before and after; with ids also every item that is not a "yes" in the end, and the gaps.
The bar, fixed before the second exam: 24 of 40, listening 7 of 11, reading 7 of 11, language 9 of 14, one of the two speaking tasks.
"""
import json, sys

BAR = {"listening": 7, "reading": 7, "language": 9, "writing": 1, "speaking": 1}
data = json.load(open(sys.argv[1], encoding="utf8"))
data = data.get("result", data) if isinstance(data, dict) else data
for x in data:
    ident, items, sat = x.get("id", x["level"]), {q["n"]: q for q in x["exam"]}, {s["n"]: s for s in x["sat"]["items"]}
    stages = [k for k in ("before", "lessons", "stories", "all") if k in next(iter(sat.values()))]
    row = {st: {sk: sum(sat[n][st] == "yes" for n, q in items.items() if q["skill"] == sk) for sk in BAR} for st in stages}
    of = {sk: sum(q["skill"] == sk for q in items.values()) for sk in BAR}
    end = row["all"]
    ok = sum(end.values()) >= 24 and all(end[k] >= v for k, v in BAR.items())
    print(ident, {st: sum(v.values()) for st, v in row.items()}, " ".join(f"{k} {row[stages[0]][k]}>{end[k]}/{of[k]}" for k in BAR), "PASS" if ok else "FAIL")
    if ident in sys.argv[2:]:
        for n, s in sat.items():
            if s["all"] != "yes":
                print(f"  {n} {items[n]['skill']} {s['all']}: {items[n]['tests'][:140]} | missing: {s['missing'][:300]}")
        for g in x["sat"]["gaps"]:
            print(f"  gap ({g['weight']}): {g['point'][:300]}")
        print("  practice:", x["sat"]["practice"][:900])
