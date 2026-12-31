# Writing the stories of Crouse English

Crouse English is a free course for Vietnamese adults who study alone: A1, A2, B1, B2, C1 (lectures and explanations in
Vietnamese). It teaches enough words, but its learners read, hear, say and write far too little, and 40-question trial
exams found points that no lesson teaches. So every level gets eight stories to read and hear. Each one also teaches one
missing point, practises it, and has the learner tell the story again in their own words.

The learner believes whatever the page says. A wrong key, a second right option, a wrong translation or a false rule does
real harm. British spelling in everything you write yourself (the texts of the Voice of America are American: never
change them, and where a spelling would look like a mistake to the learner, say so in `gloss`: "gray": "màu xám (kiểu
Anh viết grey)").

## What you make
For each of your stories ONE file `tools/stories/.work/made/<slug>.json` (UTF-8, valid JSON, nothing else in it):

{
  "title": "After Twenty Years",
  "vi": "Sau hai mươi năm",                       // the title in natural Vietnamese
  "lead": "…",                                    // 1–2 Vietnamese sentences that make one want to read; never give the end away
  "by": "O. Henry",                               // the author; leave out for a story of our own or a report
  "paras": ["…", "…"],                            // ONLY the Vietnamese of each paragraph, as many and in the same order as the English
  "gloss": { "watchful": "cảnh giác" },           // see below
  "asks": [ { "q": "…", "options": ["…","…","…"], "answer": 0, "explain": "…", "para": 3 } ],
  "words": [ { "en": "keep an eye on", "vi": "để mắt tới", "ex": "a sentence of the story, exactly as it stands" } ],
  "point": { "title": "…", "blocks": [ … ] },
  "drill": [ … ],
  "retell": { "prompt": "…", "hints": ["…"], "model": "…", "checklist": ["…"], "minWords": 70 }
}

For a story of our OWN (A1, A2) the file has "en": ["…"] too: the English paragraphs, written by you.

### paras
The English paragraphs are in `tools/stories/.work/texts/<slug>.json`. Translate as a good Vietnamese translator would for
an adult reader: natural, true to the meaning, the pronouns between two people chosen once and kept ("ông", "cô", "anh",
"hắn"…). Not word by word, not shortened. A title inside the text stays a title.

### gloss
What a tap on a word shows. The page already knows every word the courses teach up to the story's level;
`tools/stories/.work/unknown/<slug>.json` lists the ones it does not know: gloss every one of them that is not a name (a
name that looks like a word: give it an empty string ""). Besides, gloss each word or phrase of the text whose meaning
HERE is not its usual one, and each phrasal verb or idiom as a whole phrase ("put aside": "để dành"). The key must stand
in the text exactly so, but in small letters unless it is a name; a phrase must be unbroken in the text. Short meanings
(at most 8 words or so), for the meaning in this story.

### asks
A1: 5 questions; A2, B1: 6; B2, C1: 7. The question and its options are in ENGLISH, in words easier than the text's own,
as in an exam: the right option says it in OTHER words than the text (paraphrase); each wrong option is about something in
the text but clearly false. 3 options (B2, C1: 4), about equally long, exactly one right. In the order of the story. One
question on the main idea or the reason behind it, from A2 on at least one whose answer must be worked out (feelings,
intention, attitude), and at least one on what a word or a phrase means here. Do not give away the end in an early
question. `explain`: in Vietnamese, 1–2 sentences, quoting the few English words that prove it. `para`: the index (from 0)
of the paragraph that answers it. Spread the right answers over the positions.

### words
6–8 words or phrases worth keeping, useful in life or exams, not rare ones. `ex` stands in the text word for word.

### point
The point given to you for this story, taught to somebody who has never met it, in Vietnamese, in 5–8 blocks. Kinds:
{"kind":"text","body":"… **đậm** …"}, {"kind":"table","headers":["…","…"],"rows":[["…","…"]]},
{"kind":"example","en":"…","vi":"…"}, {"kind":"tip","body":"…"},
{"kind":"mistake","wrong":"…","right":"…","why":"…"}, {"kind":"summary","points":["…","…","…"]} (last, 3–4 points).
Begin with a sentence of the story that has it if there is one (say it is from the story; else use examples about the
people of the story and do not claim it is from it). Say when it is used, how it is formed, what Vietnamese learners get
wrong and why. Rules must be true: "thường" where there are exceptions. At most 3 columns in a table. `title`: a plain
Vietnamese name with the English pattern, e.g. "As soon as, when, until: nói về tương lai mà không dùng will".

### drill
8 exercises on the point (not on the plot), from easy to hard, whole natural sentences, words the level knows. Ids
"t-<slug>-1" … "-8". Kinds, at least three of them used:
{"kind":"multiple-choice","id":"…","prompt":"…","options":["…","…","…"],"answer":0,"explain":"…"}
{"kind":"fill-blank","id":"…","prompt":"One ___ in it. (gợi ý)","answers":["every","accepted","answer"],"explain":"…"}
{"kind":"reorder","id":"…","prompt":"Sắp xếp thành câu đúng","words":["words","in","the","right","order."],"also":[["another","right","order."]],"explain":"…"}
{"kind":"correct","id":"…","wrong":"a sentence with ONE typical mistake","answers":["every natural corrected sentence"],"explain":"…"}
Checking ignores capitals and punctuation. List EVERY answer a good learner could rightly type; if a gap allows too many,
make it narrower with a hint in Vietnamese in brackets (e.g. "(leave)" or "(một từ)"). `explain` in Vietnamese says why,
not just what.

### retell
`prompt` (Vietnamese): what to say and then write, one clear task. Mostly telling the story again, in a way that needs the
point; for B2 and C1 now and then another kind of text the exams ask for (a review, an article, a letter to one of the
people, a proposal), as your list says. `hints`: 3–5 English questions or beginnings of sentences that carry the learner
through it. `model`: your own good answer at the level, natural, using the point at least twice. `checklist`: 3–4
Vietnamese criteria that the model itself meets. minWords: A1 25, A2 45, B1 70, B2 110, C1 150; the model is longer than
that (A1 35–60 words, A2 60–90, B1 90–130, B2 130–170, C1 170–220).

## Our own stories (A1, A2)
- Told for adults, warm, with a small surprise or a laugh, never childish. No moral at the end.
- A1: 170–260 words in 8–14 short paragraphs. A2: 330–460 words in 12–20. Much of it is people talking. Short
  sentences. Straight quotation marks (").
- Only words the learner knows by then: the lists are in `<audit>/words-tieng-anh-a1.txt` (A2 may use both), the lessons in
  order in `<audit>/syllabus.txt`; the story comes after lesson number `after` of its level (tools/stories/list.json;
  chapter reviews do not count), so the GRAMMAR of later lessons is not known yet, but for the story's own point.
  At most 12 (A1) or 20 (A2) different words from outside, all in `gloss`.
- Vietnamese names and places are welcome; the old Vietnamese tales are told freshly, in the shape every Vietnamese knows.
- A machine's voice reads it: no abbreviations but Mr and Mrs, numbers up to a hundred as words.

## Hard rules
- No emoji, no " · ", no "…" in place of thought-out text. Vietnamese sentences start with a capital letter and only the
  first word of a heading is capitalised. No claim like "người bản xứ luôn", no exam promise, no invented teacher.
- Speak to the learner as "bạn".
- Write only your own files under tools/stories/.work/made. Change nothing else in the repository. No git commands.

## Check yourself
    npx vite-node --config vitest.config.ts tools/stories/check.ts <slug> [<slug> …]
finds what a machine can find. Correct until it prints "OK" for every story of yours. Then read each file once more as the
strictest reader: try to answer every question from the text alone, and try a second right answer for every gap.
