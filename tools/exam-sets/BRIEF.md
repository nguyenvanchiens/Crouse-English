# Writing the exam practice of Crouse English

Crouse English is a free course for Vietnamese adults who study alone (explanations in Vietnamese). Fresh trial exams
showed that its learners know enough words and grammar but fail tasks nobody ever showed them: a text with sentences
taken out, five speakers to match, true / false / not in the text, a three-minute talk, a discussion that must end in a
decision. Each set here shows ONE kind of task as the big European exams ask it (Cambridge, telc, Goethe, IELTS), says how
to do it step by step, then lets the learner do it, sees that it is marked, and why.

The learner believes whatever the page says. A wrong key, a second right option, a wrong translation or a false rule does
real harm. British spelling. Never copy a real exam's text or items: everything is written anew by you.

## What you make
For each of your sets ONE file `tools/exam-sets/.work/made/<slug>.json` (UTF-8, valid JSON, nothing else in it). The
exact shape is in `src/content/exam-sets/types.ts` (`ExamSet` without `slug` and `level`) and `src/content/types.ts`
(`Exercise`, `LectureBlock`):

{
  "vi": "Nghe rồi ghi thông tin còn thiếu",         // short name of the task, plain Vietnamese
  "lead": "…",                                      // 1–2 Vietnamese sentences: what one will be able to do
  "how": { "title": "Cách làm bài …", "blocks": [ … ] },
  "parts": [ … ]                                    // 1 to 5, as the set's kind needs
}

### how
How somebody who has never seen this kind of task does it, in Vietnamese, in 4–8 blocks: what the exam gives and asks; the
steps in order (what to read or underline first, what to listen for, what to do with what is left over); one SMALL worked
example of your own that shows the thinking (not from the parts below); the trap the exam sets and how it is noticed (the
same word in a wrong option; "all" where the text says "most"; a number said and then corrected). Where the list names a
point of language, it is taught here too, with a table or examples. Kinds of block:
{"kind":"text","body":"… **đậm** …"}, {"kind":"table","headers":["…","…"],"rows":[["…","…"]]} (at most 3 columns),
{"kind":"example","en":"…","vi":"…","note":"…"}, {"kind":"tip","body":"…"},
{"kind":"mistake","wrong":"…","right":"…","why":"…"}, {"kind":"summary","points":["…","…","…"]} (always the last).
Honest: "nhiều kỳ thi", "thường", no promise, no invented teacher or statistics.

### parts
Every part has `title` (Vietnamese) and `task` (what to do, in English, worded as an exam words it).

**listen**: {"kind":"listen","title","task","lines":[{"who":"Speaker 1","voice":"bf_emma","en":"…","vi":"…"}],"items":[…]}
A synthetic voice says the lines; the learner hears them without seeing them. Each line is 1–4 sentences (at most 70
words); a longer speech is several lines of the same `who` and voice. `who` as the exam says it: "Speaker 1", "Woman",
"Announcement". Voices: bf_emma, bf_isabella (British women), bm_george, bm_fable (British men), af_heart, af_bella
(American women), am_michael, am_fenrir (American men): different people, clearly different voices, a man and a woman
where two talk. It must sound like people speaking: contractions, "well", a thing said and put right, but no "um" and no
sound effects in the text. No abbreviations but Mr, Mrs, Dr; numbers and times as they are SAID ("half past six",
"oh seven double three four"), an address or a name spelt out with hyphens between capitals ("B-R-O-W-N"). Lengths: the
list says; A2 announcements 40–70 words, a B1 talk 220–280, B2 380–430, C1 520–580; matched speakers 60–75 words each at
B2, 85–110 at C1.

**read**: {"kind":"read","title","task","texts":[{"title":"…","paras":["…","…"]}],"gloss":{…},"items":[…]}
A gap in a text is written "(1) ______" (with the number of its question). `gloss`: what a tap on a word shows: every
word above the level that the machine check names, and phrases whose meaning is not the sum of their words. The key
stands in the text exactly so, in small letters unless a name; a name gets "". NEVER gloss a word whose meaning is what a
question asks. Sentences removed from a text: `items` are multiple-choice with prompt "Gap 1", all with the SAME options
(each option the whole sentence, first word with a capital, the letters are added by the page), "inOrder": true, answers
in mixed order; each sentence must fit its gap alone because of words that point back or on (this, they, such, another,
however, the two of them), and the extra sentence must fail at every gap for a reason you can name.

**drill**: {"kind":"drill","title","task","words":[{"en":"…","vi":"…","ex":"…"}],"items":[…]}
`words` (optional) are learnt first: useful, not rare, meaning in at most 8 Vietnamese words, `ex` a natural sentence.
Before you choose words look into `tools/level-exam/.work/words-<level>.txt` and the levels below: take none that is
taught there with the same meaning, nor any that another set teaches (search `tools/exam-sets/.work/made/`). 10–16
exercises; with more than 24 words, make two drill parts of them, each with its own words and exercises.
A second sentence with a given word is a fill-blank: {"kind":"fill-blank","id":"…","prompt":"I didn't expect it to rain. → I ___ rain. (BARGAINED FOR, 2–3 từ)","answers":["…","…"],"explain":"…","meaning":{"en":"the whole second sentence","vi":"…"}}.
List EVERY answer the instruction allows, contracted and full (hadn't / had not).
A word made from another: "She spoke with great ___. (CONFIDENT)". A gap with four options: multiple-choice whose prompt
is the sentence with "___". One word in a gap: give "(một từ)". A running text with gaps is a `read` part instead, with
items "Gap 1" (multiple-choice with the options, or fill-blank whose prompt is the piece of the sentence round the gap
with "___").

**talk**: {"kind":"talk","title","task","pictures":[{"lesson":"…","shows":"…"},{…}],"hints":["…"],"talk":1,"model":["…"],"checklist":["…"],"follow":[{"q":"…","model":"…"}]}
A long turn alone. `talk`: minutes. `task`: everything one needs to begin, in English (for a talk with a choice of two
subjects make two talk parts). `hints`: 3–6 English beginnings of sentences, in the order of a good talk. `model`: a good
answer at the level in paragraphs, natural speech, not an essay; long enough for the minutes (words a minute: B2 100–145,
C1 110–160). `checklist`: 3–5 Vietnamese criteria that one can check on oneself after speaking, and which the model
meets. `follow`: the examiner's questions that come after, 1 at B2 pictures, else 2, each with a model answer of 40–90
words. `pictures` only where the set is about pictures: one to three drawings of the lessons, chosen as below; `shows` says in one
English sentence what is in it, for those who cannot see it.
Pictures: the files are named in `src/content/pictures/scenes.json` (lesson → file under `public`). LOOK at a drawing with
the Read tool before you use it, and say only what is really in it (if Read does not open webp, turn it into a png under
tools/exam-sets/.work/).

**discuss**: {"kind":"discuss","title","task","options":["…"],"voice":"bm_george","turns":[{"partner":"…","vi":"…","you":"…","model":"…"}],"checklist":["…"]}
A talk with a partner. `options`: the ideas on the exam's sheet, in English. 7–9 turns: `partner` is what they say
(natural, 10–40 words, ends so that one must answer; now and then they object, ask why, change the subject to the next
idea), `vi` its meaning, `you` in Vietnamese what to answer with (what to do, not the English words: "Nói bạn nghĩ gì về ý
này, một lý do, rồi hỏi lại"), `model` an answer that would do (15–45 words). The partner cannot know what the learner
really answered: their next line must make sense after any reasonable answer ("Mm, I hadn't looked at it like that. What
about …?"). The last two or three turns settle on something: the partner's line must work whichever idea the learner
prefers ("So which one would you put first?"). If the list asks for the examiner's questions afterwards, they are a second
part of kind "talk" with `talk`: 1, one question as its task and the others in `follow`.

**write**: {"kind":"write","title","task","pictures":[…],"given":[{"title":"…","lines":["…"]}],"prompt":"…","hints":["…"],"model":"…","checklist":["…"],"minWords":140}
A text to write. `task`: the exam's own instruction, in English. `given`: what the exam gives to write from, in English (an
advertisement, notes, quoted opinions; a line each). `prompt`: in Vietnamese, what to write in one or two sentences.
`hints`: 4–7 lines: the plan paragraph by paragraph and useful beginnings of sentences. `model`: a very good answer at the
level, of the length the exam asks, paragraphs divided by "\n\n", meeting every point of the checklist. `checklist`: 4–5
Vietnamese criteria one can check on one's own text. `minWords`: the exam's lower limit.

### items
Ids: "<slug>-<number of the part from 1>-<number of the item from 1>". Kinds: multiple-choice, fill-blank, reorder, correct.
Every item has `explain`: 1–2 Vietnamese sentences that quote the few English words that prove the answer, and say why
the most tempting wrong option is wrong.
- Matching (speakers, people, texts, writers): one item per person or per statement, all with the SAME options in the same
  order and "inOrder": true; more options than needed where the exam has it so.
- True / False / Not in the text: options exactly ["True","False","Not in the text"].
- Notes to complete: fill-blank, the note as the prompt with one "___" and "(một từ)", "(một hoặc hai từ)", "(một số)"
  or the like; answers: every way to write it (digits and words, with and without an article, British and American).
  The word stands in the recording; the note around it is in other words.
- Options are about equally long; the right answers are spread over the positions; a wrong option is about something
  really said and clearly wrong. Never "all of the above".

## Hard rules
- No emoji, no " · ". Vietnamese sentences start with a capital letter and only the first word of a heading is
  capitalised. No "người bản xứ luôn", no exam promise.
- Speak to the learner as "bạn". Subjects for adults, all over the world and Vietnam too; nothing about real living
  people, no invented facts about real companies or research (an invented place or firm is plainly invented).
- The words of the level: what the learner has met is in `tools/level-exam/.work/lessons-<level>.txt`,
  `words-<level>.txt`; the set comes after lesson number `after` of its level (tools/exam-sets/list.json).
- Write only your own files under tools/exam-sets/.work/. Change nothing else in the repository. No git commands.

## Check yourself
    npx vite-node --config vitest.config.ts tools/exam-sets/check.ts <slug> [<slug> …]
finds what a machine can find. Correct until it prints "OK" for every set of yours; a reported "may be a mistake" that is
none may stay if you say so in your notes. Then do each set as the strictest candidate: answer every question from the
text or the recording alone, try each wrong option for real, and try a second right answer for every gap.
