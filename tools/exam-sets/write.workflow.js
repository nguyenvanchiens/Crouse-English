export const meta = {
  name: 'write-more-exam-practice',
  description: 'Write 8 sets of exam practice for C1: the phrases exams ask for most that nothing teaches yet, letter and proposal, three pictures; strict readers do every question and correct them',
  phases: [{ title: 'Write', detail: 'seven writers' }, { title: 'Read', detail: 'seven strict readers' }],
}
const JOBS = [
  ['C1', ['thi-c1-cum-dong-tu-hay-thi']],
  ['C1', ['thi-c1-thanh-ngu-hay-thi']],
  ['C1', ['thi-c1-thanh-ngu-hay-thi-2']],
  ['C1', ['thi-c1-cum-gioi-tu-2']],
  ['C1', ['thi-c1-ho-tu-2']],
  ['C1', ['thi-c1-ket-hop-tu-2']],
  ['C1', ['thi-c1-viet-thu-va-de-xuat', 'thi-c1-chon-hai-tranh']],
]
const S = { type: 'object', required: ['done', 'notes'], properties: { done: { type: 'array', items: { type: 'string' } }, notes: { type: 'string', description: 'what is still doubtful, in a few lines; empty if nothing' } } }
const common = `Repository: d:/Crouse-English. Read tools/exam-sets/BRIEF.md first, all of it, then src/content/exam-sets/types.ts and tools/exam-sets/list.json (what each set is about, its level, after which lesson it comes). Finished sets of the same level in tools/exam-sets/.work/made show the manner; do not repeat their subjects or words, and do not change them. Bash runs in Git Bash; write JSON files with the Write tool; keep helper files of your own under tools/exam-sets/.work/<a name of your own>/. Of tools/level-exam/.work open only the word lists the BRIEF names, never a .json file: those are exams the course is measured by. Other writers are at work on other sets at the same time (see the list): keep to your own "about", so that no word is taught twice; before you choose your words, search src/content (lessons, wordbanks, stories) and tools/exam-sets/.work/made for each of them.`
return pipeline(
  JOBS,
  ([level, set]) => agent(`${common}

You write these sets of level ${level}: ${set.join(', ')}. What each must hold is its "about" in the list; keep to it. Where it names phrases, they are examples of a kind: choose the set as a whole for how often such phrases decide questions in the exams of the level, and search what is taught already before you take one. Do not lay the exercises of a drill in the order of its word list. Do not run any script in tools/exam-sets but check.ts. Write each file completely, one after another, then run the check and correct until each says OK, then do each set once as the strictest candidate.`, { label: `write:${set[0].slice(4)}`, phase: 'Write', schema: S }),
  (made, [level, set]) => agent(`${common}

Others have written these sets of level ${level}: ${set.join(', ')} (tools/exam-sets/.work/made/<slug>.json). You are the strict reader who comes before thousands of learners who study alone: an examiner of English and a native reader of Vietnamese. FIRST do every question yourself from the text or the lines alone, writing your answers down (print the file without the fields "answer", "answers", "explain" and "meaning" by a small command, so that you do not see the key), and only then compare with the key. Look for, in this order:
1. a wrong key; a second right option; a question that the text does not answer or that can be answered without it; a gap with natural answers that are not listed although the instruction allows them; an instruction that the listed answers break;
2. a rule or a meaning that is false or too absolute; English that is not natural or not correct, or not at the level; a talk that nobody would say; a model that does not do its task, its checklist, its length or its time;
3. in a discussion, a partner's line that makes no sense after another reasonable answer;
4. Vietnamese that is stiff, word for word, or says something else; a gloss with the wrong meaning for that place, or one that gives an answer away; an explanation that does not prove its answer;
5. "how": would somebody who has never seen this task know after it what to do? Is the worked example right, and does it give no answer of the parts away?
For pictures, look at the drawing files themselves and compare with what is said of them.
Correct what is wrong IN the files yourself, with small exact edits, then run the check until every set says OK. In notes: how many of your blind answers differed from the key and why, how many places you corrected, by kind, and the worst five.`, { label: `read:${set[0].slice(4)}`, phase: 'Read', schema: S }).then((read) => ({ set, made, read })),
)
