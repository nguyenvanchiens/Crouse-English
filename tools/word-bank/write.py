"""Writes the late topics of the word banks from checked drafts.

    python -X utf8 tools/word-bank/write.py <folder>

The folder holds topics.json ([{"level":"B1","id":"…","title":"…"}], in learning order) and <level>-<id>.jsonl, a
word a line: {"w","ipa","syl":"de|pend","st":1,"vi","ex","exVi","tip"?}. Writes src/content/wordbanks/more-<level>.ts
and src/content/meanings/more-<level>.ts whole. Every topic is `late`: the farm game's words stay as they are.
"""
import json, os, sys

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "src", "content")
q = lambda s: json.dumps(s, ensure_ascii=False)
topics = json.load(open(os.path.join(src, "topics.json"), encoding="utf-8"))
total = 0
for level in ["A1", "A2", "B1", "B2", "C1"]:
    lv = level.lower()
    bank = ['import { word } from "../builders";', 'import type { WordTopic } from "../types";', "",
            f"/** The very common words of {level} that no lesson and no other topic teaches. Written by tools/word-bank/write.py. */",
            "const topics: WordTopic[] = ["]
    mean = [f"// What the example sentences of wordbanks/more-{lv}.ts mean in Vietnamese. Written by tools/word-bank/write.py.", "",
            "export const EXAMPLES: Record<string, string> = {"]
    for t in (t for t in topics if t["level"] == level):
        bank += ["  {", f"    id: {q(t['id'])},", f"    title: {q(t['title'])},", "    late: true,", "    words: ["]
        for line in open(os.path.join(src, f"{level}-{t['id']}.jsonl"), encoding="utf-8"):
            if not line.strip(): continue
            e = json.loads(line); total += 1
            tip = f", {q(e['tip'])}" if e.get("tip") else ""
            bank.append(f"      word({q(e['w'])}, {q(e['ipa'])}, {q(e['vi'])}, {q(e['ex'])}, {q(e['syl'])}, {e['st']}{tip}),")
            mean.append(f"  {q(e['ex'])}: {q(e['exVi'])},")
        bank += ["    ],", "  },"]
    bank += ["];", "", "export default topics;", ""]
    mean += ["};", ""]
    for folder, lines in (("wordbanks", bank), ("meanings", mean)):
        with open(os.path.join(root, folder, f"more-{lv}.ts"), "w", encoding="utf-8", newline="\n") as f:
            f.write("\n".join(lines))
print(len(topics), "topics,", total, "words")
