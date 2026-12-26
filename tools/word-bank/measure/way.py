"""What the way teaches, stage by stage, and how much of a text somebody at that stage knows."""
import json, os, re, sys
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lex import *
SITE = json.load(open(os.path.join(HERE, ".data", "site.json"), encoding="utf-8"))
PATH = [c for c in SITE if c["goal"] == "lo-trinh"]
LEVELS = [c["level"] for c in PATH]
CEFR = cefr()

def lem(text): return [l for _, ls, _ in tokens(text) for l in ls if l]
def taught(entries): return {l for e in entries for l in lem(re.sub(r"\(.*?\)", " ", e))}
def example_text(l):
    """Every English sentence a learner meets in a lesson, once each."""
    out = list(l["dialogue"]) + list(l["reading"]) + list(l["lecture"]) + list(l["examples"]) + list(l["speaking"]) + list(l["model"])
    for x in l["exercises"]:
        m = x.get("meaning")
        out.append(m["en"] if m else x.get("audioText") or " ".join(x.get("words", [])) or (x.get("answers") or [""])[0])
    p = l["parts"]
    if p:
        out += [r["audioText"] + " " + r["options"][r["answer"]] for r in p["talk"]["replies"]]
        out += [b[0] for b in p.get("build", []) or []]
        out += [c["en"][0] + " " + c["reply"] for c in p["own"]["ask"]]
        if p.get("hear"): out += [x["en"] for x in p["hear"]["lines"]] + [p["hear"]["message"]["audioText"]]
    if l["real"]: out += [x["en"] for x in l["real"]["scene"]["lines"]]
    return out

class Mind:
    """Words somebody knows: those taught, the small words of grammar, and those met often enough without being taught."""
    OFTEN = 8
    def __init__(self, derive=True):
        self.words = set(GRAMMAR); self.seen = Counter(); self.derive = derive
    def learn(self, entries): self.words |= taught(entries)
    def meet(self, texts):
        for t in texts:
            for l in set(lem(t)): self.seen[l] += 1
    def knows(self, l, often=True):
        if l in self.words or (often and self.seen[l] >= self.OFTEN): return True
        return self.derive and any(d in self.words for d in derived(l))
    def cover(self, text, often=True):
        n = k = 0; miss = Counter()
        for form, ls, name in tokens(text):
            n += 1
            if len(form) == 1 and form.lower() not in ("a", "i"): k += 1; continue
            if ls and all(l is not None and self.knows(l, often) for l in ls): k += 1
            elif name or (form[0].isupper() and all(l is None for l in ls)): k += 1
            else: miss[form.lower()] += 1
        return (k / n if n else 1.0), n, miss

def stage(upto, bank=False, derive=True):
    """Who has gone the whole way up to the end of this level (all its lessons); with `bank` they also added every topic."""
    m = Mind(derive)
    for c in PATH[: LEVELS.index(upto) + 1]:
        for l in c["lessons"]:
            m.learn(l["own"] + l["extras"]); m.meet(example_text(l))
        if bank: m.learn([w["w"] for t in c["bank"] for w in t["words"]])
    return m
