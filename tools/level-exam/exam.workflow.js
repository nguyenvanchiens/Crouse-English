export const meta = {
  name: 'level-exam',
  description: 'New exams for A2 to C1 (two for B2 and C1) by examiners who have not seen the site; each judged before the level, after its lessons, and after its stories and exam practice',
  phases: [{ title: 'Set exams' }, { title: 'Sit exams' }],
}
const W = 'd:/Crouse-English/tools/level-exam/.work'
// args: the ids to run, all of them without
const LEVELS = [
  { id: 'A2', level: 'A2', course: 'tieng-anh-a2', kind: 'Cambridge A2 Key', below: ['A1'] },
  { id: 'B1', level: 'B1', course: 'tieng-anh-b1', kind: 'Cambridge B1 Preliminary', below: ['A1', 'A2'] },
  { id: 'B2-1', level: 'B2', course: 'tieng-anh-b2', kind: 'Cambridge B2 First', below: ['A1', 'A2', 'B1'] },
  { id: 'B2-2', level: 'B2', course: 'tieng-anh-b2', kind: 'telc English B2', below: ['A1', 'A2', 'B1'] },
  { id: 'C1-1', level: 'C1', course: 'tieng-anh-c1', kind: 'Cambridge C1 Advanced', below: ['A1', 'A2', 'B1', 'B2'] },
  { id: 'C1-2', level: 'C1', course: 'tieng-anh-c1', kind: 'telc English C1', below: ['A1', 'A2', 'B1', 'B2'] },
  { id: 'C1-3', level: 'C1', course: 'tieng-anh-c1', kind: 'Cambridge C1 Advanced (a second paper beside another one: test other points and subjects than those that first come to mind)', below: ['A1', 'A2', 'B1', 'B2'] },
]
const EXAM = {
  type: 'object',
  properties: { items: { type: 'array', items: { type: 'object', properties: {
    n: { type: 'integer' },
    skill: { type: 'string', enum: ['listening', 'reading', 'language', 'writing', 'speaking'] },
    text: { type: 'string', description: 'the text read or the script heard; the task for writing and speaking; empty if there is none' },
    question: { type: 'string' },
    options: { type: 'array', items: { type: 'string' } },
    answer: { type: 'string', description: 'the key, or a sample answer that would just pass' },
    tests: { type: 'string', description: 'the grammar, words or function that decides the item' },
  }, required: ['n', 'skill', 'text', 'question', 'options', 'answer', 'tests'] } } },
  required: ['items'],
}
const V = { type: 'string', enum: ['yes', 'partly', 'no'] }
const SAT = {
  type: 'object',
  properties: {
    items: { type: 'array', items: { type: 'object', properties: {
      n: { type: 'integer' }, before: V, lessons: V, all: V,
      taught: { type: 'string', description: 'where the site teaches what decides the item, with a few words quoted; "nowhere" if it does not' },
      missing: { type: 'string', description: 'what is still missing in the end; empty if nothing' },
    }, required: ['n', 'before', 'lessons', 'all', 'taught', 'missing'] } },
    gaps: { type: 'array', description: 'the weightiest true gaps left in the end, at most 10', items: { type: 'object', properties: { point: { type: 'string' }, searched: { type: 'string', description: 'the words searched for, and in which files' }, weight: { type: 'string', enum: ['high', 'medium', 'low'] } }, required: ['point', 'searched', 'weight'] } },
    practice: { type: 'string', description: 'which skills the level still trains too little for its exam, with counts' },
  },
  required: ['items', 'gaps', 'practice'],
}
return await pipeline(
  LEVELS.filter((l) => !args || args.includes(l.id)),
  (l) => agent(`You are an exam writer (Cambridge English, telc). Write a new exam of CEFR level ${l.level} for adults: 40 items, in the manner and at the true difficulty of the real exam ${l.kind}: listening 11 items on 5 or 6 scripts, reading 11 items on 4 or 5 texts, language (grammar and vocabulary in context) 14, writing 2 tasks, speaking 2 tasks. Use the kinds of task that exam really has, and spread them. Items on the same text repeat the text. Cover the breadth of the level: do not test one point twice. Texts are your own, everyday and international, at the real length for the level (shorten the longest to 200 words). Write from what you know of these exams alone: do NOT open the repository you are in, or any file; it holds a course whose learners will sit this exam, and the exam must not lean towards it.`,
    { label: `set:${l.id}`, phase: 'Set exams', schema: EXAM }),
  (exam, l) => exam && agent(`A site teaches English to Vietnamese adults. Judge what somebody who has done its course ${l.level} (slug ${l.course}) can do in an exam of that level written by somebody who never saw the site.

What the site teaches is in ${W}: lessons-<level>.txt (every lesson in order), words-<level>.txt (every word taught, the word bank included), stories-<level>.txt (eight stories a level, read and heard whole, each with English questions, words to keep, one new point taught and practised, and a retelling said and written) and sets-<level>.txt (from A2 up: exam practice, each set a kind of task: how it is done, then a go at it, marked and explained). The lessons themselves are in d:/Crouse-English/src/content/lessons, courses, parts, drills, wordbanks. Read ${[...l.below, l.level].map((x) => `lessons-${x}.txt`).join(', ')}, stories-${l.level}.txt and sets-${l.level}.txt in full; of the levels below, the new points and words of the stories and of the sets. Then open lessons where you must see how far a point goes.

For each of the 40 items give three answers. Could a learner get it right, more than by guessing,
- before: who has mastered all of the levels below (with their stories and sets), but nothing of ${l.level}?
- lessons: who has done the lessons and word bank of ${l.level} too, but none of its stories and exam practice?
- all: and who has worked through the stories and the exam practice of ${l.level} too?
"yes" only if what decides the item is taught and practised by then; "partly": it is met but not practised enough to use, or half the text's key words are unknown; "no" otherwise. For a speaking or writing task: yes only if the learner has practised that kind of turn or text at that length. Be strict: an examiner's eye, not a friend's. Do not say yes because the item is easy for you, and do not lift "all" above "lessons" unless you can quote what in the stories or the sets makes the difference: a point or a word taught there, or practice of that very kind of task. Practice of a kind of task does not make up for key words that are unknown. Do not lean the other way either: an item that asks for ordinary reading or listening at a level whose words and grammar the learner has is "yes".
- taught: exactly where the site teaches what decides the item. Search for the deciding words as they are spelled (whole words, all files up to ${l.level}); no place found: "nowhere".
Last, the gaps that are left and the skills trained too little. You read only: write and change no file.

The exam:
${JSON.stringify(exam.items)}`,
    { label: `sit:${l.id}`, phase: 'Sit exams', schema: SAT }).then((sat) => ({ id: l.id, level: l.level, exam: exam.items, sat })),
)
