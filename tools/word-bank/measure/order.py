"""The topics of every level from the most frequent words to the rarest: python -X utf8 order.py <file written by ../export.ts>. It served to settle src/content/wordbanks/order.ts."""
import json, os, sys, statistics as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lex
def rank(w):
    r=[lex.RANK[c] for c in ([w]+list(lex._candidates(w))+[lex.FORM.get(w,w)]+[lex.MANY.get(w,w)]) if c in lex.RANK]
    return min(r) if r else 20000
for c in json.load(open(sys.argv[1],encoding='utf8')):
    print('\n#',c['slug'])
    rows=[]
    for t in c['topics']:
        r=sorted(rank(w.lower()) for w in t['words']); rows.append((sum(x<=5000 for x in r)/len(r),st.median(r),t))
    for f,m,t in sorted(rows,key=lambda x:x[1]): print(f'{t["id"]:34} {len(t["words"]):3} median {int(m):6} in5000 {f:.0%} {"late" if t["late"] else ""} {t["title"]}')
