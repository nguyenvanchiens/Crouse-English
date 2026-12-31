"""
Which phrases of the lists (made by people who have not seen the site: see write notes in BRIEF.md) no lesson, word list, story or set
teaches yet: python -X utf8 tools/exam-sets/untaught.py <lists.json> <out.json>
"Taught": it is an entry to learn (a word or phrase with its meaning) or the answer of an exercise; "met": it only stands in a text.
"""
import glob, json, re, sys, collections

lists = json.load(open(sys.argv[1], encoding="utf8"))
lists = lists.get("result", lists) if isinstance(lists, dict) else lists
SMALL = {"somebody", "something", "sb", "sth", "your", "one's", "ones", "their", "its", "doing", "do", "be", "a", "an", "the", "to", "of", "ing", "or", "and", "somebody's", "oneself", "yourself"}

entries, met = [], []
def walk(x, key=""):
    if isinstance(x, dict):
        for k, v in x.items():
            walk(v, k)
        if "answer" in x and isinstance(x.get("options"), list) and isinstance(x["answer"], int):
            entries.append(str(x["options"][x["answer"]]))
    elif isinstance(x, list):
        for v in x:
            walk(v, key)
    elif isinstance(x, str):
        (entries if key in ("en", "word", "answers", "ex") else met).append(x)
for f in glob.glob("src/content/stories/data/*.json"):
    s = json.load(open(f, encoding="utf8")); entries += [w["en"] for w in s["words"]]; walk(s.get("drill", []), ""); met.append(json.dumps(s["paras"], ensure_ascii=False))
for f in glob.glob("tools/exam-sets/.work/made/*.json"):
    s = json.load(open(f, encoding="utf8"))
    for p in s["parts"]:
        walk(p.get("words", [])); walk(p.get("items", [])); met.append(json.dumps(p, ensure_ascii=False))
    met.append(json.dumps(s["how"], ensure_ascii=False))
for f in glob.glob("src/content/**/*.ts", recursive=True):
    t = open(f, encoding="utf8").read(); met.append(t)
    # what a table, an option or an answer says by itself, and the whole entry of a word with its example and note
    entries += [x for x in re.findall(r'"((?:[^"\\]|\\.)*)"', t) if len(x.split()) <= 7] + re.findall(r'^\s*word\(.*$', t, re.M)
E_, M_ = "\n".join(entries).lower(), "\n".join(met).lower()

def rx(core):
    words = [w for w in re.findall(r"[a-z']+", core.lower()) if w not in SMALL]
    if not words:
        return None
    stem = lambda w: re.escape(w[:-1] if len(w) > 4 and w[-1] in "ey" else w) + r"\w{0,4}"
    return re.compile(r"\b" + r"\W+(?:[\w'’…]+\W+){0,3}?".join(stem(w) for w in words) + r"\b")

out = {}
for kind in lists[0]:
    votes, sample = collections.Counter(), {}
    for l in lists:
        seen = set()
        for rank, item in enumerate(l[kind]):
            core = re.split(r"\s*[(:]", item.split(">")[-1])[0].strip()
            k = " ".join(sorted(w for w in re.findall(r"[a-z']+", core.lower()) if w not in SMALL)) or core
            if k not in seen:
                seen.add(k); votes[k] += 1; sample.setdefault(k, (rank, item, core))
    rows = []
    for k, n in votes.items():
        rank, item, core = sample[k]; r = rx(core)
        rows.append({"item": item, "votes": n, "rank": rank, "taught": bool(r and r.search(E_)), "met": bool(r and r.search(M_))})
    rows.sort(key=lambda x: (-x["votes"], x["rank"]))
    out[kind] = rows
    print(kind, len(rows), "listed;", sum(x["taught"] for x in rows), "taught;", "by two or more:", sum(x["votes"] > 1 for x in rows), "of which not taught", sum(x["votes"] > 1 and not x["taught"] for x in rows))
json.dump(out, open(sys.argv[2], "w", encoding="utf8"), ensure_ascii=False, indent=0)
