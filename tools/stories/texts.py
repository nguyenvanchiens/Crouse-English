"""
The words of every story in list.json, cut into paragraphs that fit a phone, as .work/texts/<slug>.json.

    python -X utf8 -I tools/stories/texts.py

.work/raw/voa.json holds the pages of learningenglish.voanews.com (public domain), the .txt files are books of Project
Gutenberg. Nothing of a story is changed but its quotation marks, and a long paragraph is cut in two or more.
"""
import json, re, pathlib

HERE = pathlib.Path(__file__).resolve().parent
WORK = HERE / ".work"
LONG = 95


def straight(s):
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"').replace("\u200b", "").replace("\xa0", " ")
    s = re.sub(r"\s*--+\s*|\s+–\s+|\s*—\s*", " – ", s)
    s = re.sub(r"_([^_]+)_", r"\1", s)
    s = re.sub(r"\s+([.,!?;:])", r"\1", s)
    return re.sub(r"\s+", " ", s).strip()


def cut(p):
    """A long paragraph, cut at the ends of sentences into pieces of much the same length; never inside what somebody says."""
    n = len(p.split())
    if n <= LONG:
        return [p]
    pieces = -(-n // 75)
    sentences = re.findall(r".+?(?:(?<!Mr)(?<!Mrs)(?<!Dr)(?<!St)[.!?][\"']?(?=\s+[\"'A-Z]|$)|$)\s*", p)
    out, now, quote = [], "", False
    for s in sentences:
        now += s
        quote ^= s.count('"') % 2 == 1
        if len(now.split()) >= n / pieces - 8 and not quote and len(out) < pieces - 1:
            out.append(now.strip())
            now = ""
    if len(now.split()) < 12 and out:
        out[-1] += " " + now.strip()
    elif now.strip():
        out.append(now.strip())
    return out


def book(story):
    text = (WORK / "raw" / story["book"]).read_text(encoding="utf8").replace("\r\n", "\n")
    # the last time the title stands on a line of its own is where the story is
    start = [m.end() for m in re.finditer(rf"^{re.escape(story['title'])}$", text, re.M)][-1]
    end = [m.start() for m in re.finditer(rf"^{re.escape(story['until'])}$", text, re.M) if m.start() > start][0]
    return [" ".join(p.split()) for p in re.split(r"\n\s*\n", text[start:end]) if re.search(r"[A-Za-z]{2}", p)]


def main():
    pages = json.loads((WORK / "raw" / "voa.json").read_text(encoding="utf8"))
    # slips of the pages themselves: a quotation mark left out, "boast" for "boats"; each stands in its story once
    fixes = json.loads((HERE / "fixes.json").read_text(encoding="utf8"))
    for slug, story in json.loads((HERE / "list.json").read_text(encoding="utf8")).items():
        if "own" in story:
            continue
        if "voa" in story:
            page = next(v for k, v in pages.items() if k.endswith(f"/{story['voa']}.html"))
            text = page["text"] if isinstance(page["text"], list) else page["text"].split("\n")
            paras = text[story["from"] : story["to"] + 1]
            if "start" in story:
                paras[0] = paras[0][paras[0].index(story["start"]) :]
        else:
            paras = book(story)
        paras = [q for p in paras for q in cut(straight(p)) if q]
        for old, new in fixes.get(slug, []):
            assert sum(p.count(old) for p in paras) == 1, (slug, old)
            paras = [p.replace(old, new) for p in paras]
        (WORK / "texts" / f"{slug}.json").write_text(json.dumps(paras, ensure_ascii=False, indent=1), encoding="utf8")
        print(f"{slug:36} {len(paras):3} paragraphs {sum(len(p.split()) for p in paras):5} words, the longest {max(len(p.split()) for p in paras)}")


main()
