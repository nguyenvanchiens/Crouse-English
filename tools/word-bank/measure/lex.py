"""Words: from a form as it stands in a text to its dictionary word, and how frequent that is. Lists: NGSL 1.2 and its 31K list (Browne, Culligan, Phillips), CEFR-J 1.5 (Tono), Octanove C1/C2."""
import csv, html, json, os, re, zipfile
HERE = os.path.dirname(os.path.abspath(__file__))
LISTS = os.path.join(HERE, ".data", "lists")

def _sheet():
    cache = os.path.join(LISTS, "freq.json")
    if os.path.exists(cache):
        return json.load(open(cache, encoding="utf-8"))
    z = zipfile.ZipFile(os.path.join(LISTS, "NGSLwithSFI-31K.xlsx"))
    ss = z.read("xl/sharedStrings.xml").decode("utf-8")
    strings = [html.unescape("".join(re.findall(r"<t[^>]*>([^<]*)</t>", x))) for x in re.findall(r"<si>(.*?)</si>", ss, flags=re.S)]
    sh = z.read("xl/worksheets/sheet1.xml").decode("utf-8")
    out = []
    for r in re.findall(r"<row [^>]*>(.*?)</row>", sh, flags=re.S)[1:]:
        c = {}
        for ref, attr, body in re.findall(r'<c r="([A-Z]+)\d+"([^>]*?)(?:/>|>(.*?)</c>)', r, flags=re.S):
            v = re.search(r"<v>([^<]*)</v>", body or "")
            if v and ref in "ABE":
                c[ref] = strings[int(v.group(1))] if 't="s"' in attr else v.group(1)
        if "A" in c and "E" in c:
            out.append([c["A"], float(c["E"]), c.get("B", "")])
    json.dump(out, open(cache, "w", encoding="utf-8"))
    return out

freq = {}
for w, u, l in _sheet():
    k = w.lower()
    if k not in freq or freq[k] < u:
        freq[k] = u
RANK = {w: i + 1 for i, (w, u) in enumerate(sorted(freq.items(), key=lambda x: -x[1]))}

FORM = {}
for line in open(os.path.join(LISTS, "NGSL_12_lemmatized_for_research.csv"), encoding="utf-8", errors="replace"):
    if line.startswith("#"):
        continue
    parts = [p.strip().lower() for p in line.strip().split(",") if p.strip()]
    if not parts:
        continue
    for p in parts:
        FORM.setdefault(p, parts[0])
# forms that the list gives to another word, or not at all
FORM.update({"left": "leave", "found": "find", "an": "a", "n't": "not", "children": "child", "people": "person", "men": "man", "women": "woman", "mice": "mouse", "feet": "foot", "teeth": "tooth", "geese": "goose", "lives": "life", "wives": "wife", "knives": "knife", "leaves": "leave", "ate": "eat", "eaten": "eat"})
IRREG = """arise arose arisen;awake awoke awoken;bear bore borne;bend bent bent;bet bet bet;bind bound bound;bite bit bitten;bleed bled bled;blow blew blown;breed bred bred;broadcast broadcast broadcast;burst burst burst;cast cast cast;cling clung clung;creep crept crept;deal dealt dealt;dig dug dug;dive dove dived;draw drew drawn;dream dreamt dreamt;dwell dwelt dwelt;feed fed fed;flee fled fled;fling flung flung;forbid forbade forbidden;foresee foresaw foreseen;forgive forgave forgiven;freeze froze frozen;grind ground ground;hang hung hung;hide hid hidden;kneel knelt knelt;lay laid laid;lead led led;leap leapt leapt;lean leant leant;mislead misled misled;mistake mistook mistaken;overcome overcame overcome;overhear overheard overheard;oversleep overslept overslept;overtake overtook overtaken;prove proved proven;rid rid rid;ring rang rung;rise rose risen;saw sawed sawn;seek sought sought;sew sewed sewn;shake shook shaken;shed shed shed;shine shone shone;shoot shot shot;shrink shrank shrunk;sing sang sung;sink sank sunk;slide slid slid;sow sowed sown;speed sped sped;spill spilt spilt;spin spun spun;split split split;spoil spoilt spoilt;spread spread spread;spring sprang sprung;steal stole stolen;stick stuck stuck;sting stung stung;stink stank stunk;stride strode stridden;strike struck struck;strive strove striven;swear swore sworn;sweep swept swept;swell swelled swollen;swim swam swum;swing swung swung;tear tore torn;tread trod trodden;undergo underwent undergone;undertake undertook undertaken;uphold upheld upheld;wake woke woken;weave wove woven;weep wept wept;wind wound wound;withdraw withdrew withdrawn;withstand withstood withstood;wring wrung wrung"""
for row in IRREG.split(";"):
    a, b, c = row.split()
    for f in (b, c):
        FORM.setdefault(f, a)
NOUNS = {"analyses": "analysis", "crises": "crisis", "phenomena": "phenomenon", "criteria": "criterion", "hypotheses": "hypothesis", "bacteria": "bacterium", "oxen": "ox", "lice": "louse", "wolves": "wolf", "shelves": "shelf", "halves": "half", "thieves": "thief", "loaves": "loaf", "scarves": "scarf", "calves": "calf", "selves": "self", "better": "good", "best": "good", "worse": "bad", "worst": "bad", "further": "far", "furthest": "far", "elder": "old", "eldest": "old"}
for k, v in NOUNS.items():
    FORM[k] = v
CONTRACT = {"i'm": ["i", "be"], "can't": ["can", "not"], "won't": ["will", "not"], "shan't": ["shall", "not"], "let's": ["let", "we"], "ain't": ["be", "not"], "cannot": ["can", "not"], "gonna": ["go", "to"], "wanna": ["want", "to"], "gotta": ["get", "to"], "o'clock": ["o'clock"]}
BRIT = [("isation", "ization"), ("ise", "ize"), ("ised", "ized"), ("ising", "izing"), ("our", "or"), ("oured", "ored"), ("ouring", "oring"), ("ourite", "orite"), ("ourable", "orable"), ("ourful", "orful"), ("tre", "ter"), ("tres", "ters"), ("lled", "led"), ("lling", "ling"), ("ller", "ler"), ("ogue", "og"), ("ence", "ense"), ("yse", "yze"), ("ysed", "yzed"), ("gramme", "gram"), ("grammes", "grams"), ("grey", "gray")]
MANY = {"travelling": "travel", "travelled": "travel", "traveller": "traveler", "travellers": "traveler", "programme": "program", "programmes": "program", "colour": "color", "colours": "color", "favourite": "favorite", "neighbour": "neighbor", "neighbours": "neighbor", "neighbourhood": "neighborhood", "theatre": "theater", "centre": "center", "centres": "center", "mum": "mom", "mums": "mom", "metre": "meter", "metres": "meter", "kilometre": "kilometer", "kilometres": "kilometer", "litre": "liter", "litres": "liter", "cheque": "check", "tyre": "tire", "tyres": "tire", "pyjamas": "pajamas", "aeroplane": "airplane", "jewellery": "jewelry", "practise": "practice", "practised": "practice", "practising": "practice", "licence": "license", "defence": "defense", "grey": "gray", "ageing": "age", "aging": "age", "e-mail": "email", "e-mails": "email", "emails": "email", "tv": "television", "tvs": "television", "ok": "okay", "phone": "phone", "photo": "photo"}

def _candidates(w):
    yield w
    if w.endswith("ies") and len(w) > 4: yield w[:-3] + "y"
    if w.endswith("es") and len(w) > 3: yield w[:-2]; yield w[:-1]
    if w.endswith("s") and not w.endswith("ss") and len(w) > 3: yield w[:-1]
    if w.endswith("ied") and len(w) > 4: yield w[:-3] + "y"
    if w.endswith("ed") and len(w) > 4:
        yield w[:-1]; yield w[:-2]
        if len(w) > 5 and w[-3] == w[-4]: yield w[:-3]
    if w.endswith("ing") and len(w) > 5:
        yield w[:-3]; yield w[:-3] + "e"
        if len(w) > 6 and w[-4] == w[-5]: yield w[:-4]
        if w.endswith("ying"): yield w[:-4] + "ie"
    if w.endswith("ier") or w.endswith("iest"): yield re.sub(r"i(er|est)$", "y", w)
    for e in ("er", "est"):
        if w.endswith(e) and len(w) > len(e) + 2:
            b = w[: -len(e)]
            yield b; yield b + "e"
            if len(b) > 3 and b[-1] == b[-2]: yield b[:-1]

def lemma(form):
    """The dictionary word of a form; None when no list has it."""
    w = form.lower().replace("’", "'").strip("'-")
    if w in MANY: w = MANY[w]
    if w in FORM: return FORM[w]
    tries = list(_candidates(w))
    # an -ing or -ed form that is a word of its own ("building", "tired") counts as that word when it is common
    for i, c in enumerate(tries):
        if c in FORM and i > 0: 
            if w in RANK and RANK[w] < 9000 and (w.endswith("ing") or w.endswith("ed") or w.endswith("er")) : return w
            return FORM[c]
        if c in RANK:
            if i == 0 and (w.endswith("s") and not w.endswith("ss")):
                # a plural listed on its own
                for d in tries[1:]:
                    if d in RANK and RANK[d] < RANK[w]: return FORM.get(d, d)
            return c
    for a, b in BRIT:
        for c in tries:
            if c.endswith(a) and (c[: -len(a)] + b) in RANK: return FORM.get(c[: -len(a)] + b, c[: -len(a)] + b)
    return None

WORD = re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)*(?:-[A-Za-z]+(?:['’][A-Za-z]+)*)*")
def tokens(text):
    """Every running word of a text: its form, its dictionary words, whether it may be a name."""
    out = []
    for m in WORD.finditer(text.replace("’", "'")):
        t = m.group(0)
        low = t.lower()
        start = m.start() == 0 or re.search(r"[.!?:;\"“”\n•–]\s*$", text[max(0, m.start() - 4): m.start()]) is not None
        if low in CONTRACT:
            out.append((t, CONTRACT[low], False)); continue
        base, tail = low, []
        for e, x in (("n't", "not"), ("'ll", "will"), ("'ve", "have"), ("'re", "be"), ("'d", "will"), ("'m", "be"), ("'s", None)):
            if low.endswith(e):
                base = low[: -len(e)]; tail = [x] if x else []; break
        ls = [lemma(base)] if "-" not in base or lemma(base) else [lemma(p) for p in base.split("-") if p]
        name = t[0].isupper() and not start
        out.append((t, [x for x in ls + tail], name))
    return out

GRAMMAR = set("""a the i you he she it we they me him her us them my your his its our their mine yours hers ours theirs myself yourself himself herself itself ourselves themselves
this that these those who whom whose which what where when why how be have do will would can could may might shall should must not no yes and or but if so because than as of to in on at by for with from
up down out off over under into about after before between through during without within against among there here then now very too also just only more most much many some any all both each every other another
one two three four five six seven eight nine ten eleven twelve first second third hundred thousand am pm o'clock oh hey hi hello ok okay mr mrs ms dr let bye please thank sorry""".split())
AFFIX = [("ly", ""), ("ily", "y"), ("ly", "le"), ("ness", ""), ("iness", "y"), ("er", ""), ("er", "e"), ("or", ""), ("or", "e"), ("ful", ""), ("less", ""), ("able", ""), ("able", "e"), ("ment", ""), ("y", ""), ("y", "e"), ("al", ""), ("ion", ""), ("ion", "e"), ("ation", ""), ("ation", "e"), ("ish", ""), ("ship", ""), ("hood", "")]
PRE = ["un", "non", "re", "dis", "in", "im", "mis", "over", "under", "ex", "self"]
def derived(l):
    """The simpler words a longer one is plainly made of."""
    for a, b in AFFIX:
        if l.endswith(a) and len(l) - len(a) >= 3:
            yield l[: -len(a)] + b
            stem = l[: -len(a)]
            if len(stem) > 3 and stem[-1] == stem[-2]: yield stem[:-1]
    for p in PRE:
        if l.startswith(p) and len(l) - len(p) >= 3: yield l[len(p):].lstrip("-")

def cefr():
    """Word -> level, the lowest one listed; from CEFR-J (A1-B2) and Octanove (C1, C2)."""
    order = ["A1", "A2", "B1", "B2", "C1", "C2"]
    out = {}
    for f in ("cefrj-vocabulary-profile-1.5.csv", "octanove-vocabulary-profile-c1c2-1.0.csv"):
        for row in csv.DictReader(open(os.path.join(LISTS, f), encoding="utf-8")):
            for w in row["headword"].split("/"):
                w = w.strip().lower()
                if not re.fullmatch(r"[a-z][a-z'-]*", w): continue
                w = MANY.get(w, w)
                l = row["CEFR"].strip()
                if w not in out or order.index(l) < order.index(out[w]): out[w] = l
    return out
