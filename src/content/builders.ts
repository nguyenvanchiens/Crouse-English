import type {
  AskCard,
  DialogueLine,
  DialogueStep,
  ErrorCorrectionExercise,
  Exercise,
  FillBlankExercise,
  Frame,
  FreeSpeaking,
  HeardLine,
  HelpWord,
  LectureBlock,
  Lesson,
  LessonParts,
  ListenChooseExercise,
  MultipleChoiceExercise,
  ReadingStep,
  ReorderExercise,
  TaskStep,
  VocabWord,
} from "./types";

// ---- lecture blocks ----
export const p = (body: string): LectureBlock => ({ kind: "text", body });
export const table = (headers: string[], ...rows: string[][]): LectureBlock => ({ kind: "table", headers, rows });
export const ex = (en: string, vi: string, note?: string): LectureBlock => ({ kind: "example", en, vi, ...(note ? { note } : {}) });
export const tip = (body: string): LectureBlock => ({ kind: "tip", body });
export const mistake = (wrong: string, right: string, why: string): LectureBlock => ({ kind: "mistake", wrong, right, why });
/** "Tự luyện": one thing to do on one's own with what the lesson taught. No invented classroom, no promised result (content.test) */
export const habit = (body: string): LectureBlock => ({ kind: "habit", body });
/** "Ghi nhớ": 3–6 key points that close the lecture */
export const summary = (...points: string[]): LectureBlock => ({ kind: "summary", points });

// ---- dialogue, reading, speaking and task ----
export const A = (en: string, vi: string): DialogueLine => ({ speaker: "A", en, vi });
export const B = (en: string, vi: string): DialogueLine => ({ speaker: "B", en, vi });
export function dialogue(title: string, context: string, roles: { A: string; B: string }, ...lines: DialogueLine[]): DialogueStep {
  return { type: "dialogue", title, context, roles, lines };
}
/** A reading text: `text` is split into paragraphs on blank lines. */
export function reading(o: {
  title: string;
  text: string;
  glossary: [word: string, meaning: string][];
  questions: Exercise[];
}): ReadingStep {
  return {
    type: "reading",
    title: o.title,
    paragraphs: o.text.split(/\n\s*\n/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean),
    glossary: o.glossary.map(([word, meaning]) => ({ word, meaning })),
    questions: o.questions,
  };
}
/** Open speaking prompt: an English question, what to say (Vietnamese) and a sample answer. */
export const free = (question: string, prompt: string, model: string): FreeSpeaking => ({ question, prompt, model });
export function task(o: { prompt: string; hints: string[]; model: string; checklist: string[]; minWords?: number }): TaskStep {
  return { type: "task", prompt: o.prompt, hints: o.hints, model: o.model, checklist: o.checklist, minWords: o.minWords ?? 20 };
}

/** A standard lesson: lecture → vocab → dialogue → reading → exercise → speaking → task. */
export function lesson(o: {
  slug: string;
  title: string;
  minutes: number;
  lecture: { title: string; blocks: LectureBlock[] };
  words: VocabWord[];
  exercises: Exercise[];
  speaking: { text: string; meaningVi: string }[];
  /** open speaking question after the repeat-after-me sentences */
  freeSpeaking?: FreeSpeaking;
  dialogue?: DialogueStep;
  /** comprehension questions on the dialogue */
  dialogueQuestions?: Exercise[];
  reading?: ReadingStep;
  task?: TaskStep;
}): Lesson {
  return {
    slug: o.slug,
    title: o.title,
    minutes: o.minutes,
    steps: [
      { type: "lecture", title: o.lecture.title, blocks: o.lecture.blocks },
      { type: "vocab", words: o.words },
      ...(o.dialogue ? [o.dialogueQuestions ? { ...o.dialogue, questions: o.dialogueQuestions } : o.dialogue] : []),
      ...(o.reading ? [o.reading] : []),
      { type: "exercise", items: o.exercises },
      { type: "speaking", sentences: o.speaking, ...(o.freeSpeaking ? { free: o.freeSpeaking } : {}) },
      ...(o.task ? [o.task] : []),
    ],
  };
}

/** `syllables` written as "com|for|ta|ble" */
export function word(
  w: string, ipa: string, meaning: string, example: string, syllables: string, stress: number, tip?: string,
): VocabWord {
  return { word: w, ipa, meaning, example, syllables: syllables.split("|"), stress, ...(tip ? { tip } : {}) };
}

export function mc(id: string, prompt: string, options: string[], answer: number, explain?: string): MultipleChoiceExercise {
  return { kind: "multiple-choice", id, prompt, options, answer, ...(explain ? { explain } : {}) };
}

export function fill(id: string, prompt: string, answers: string[], explain?: string): FillBlankExercise {
  return { kind: "fill-blank", id, prompt, answers, ...(explain ? { explain } : {}) };
}

/** `also`: the same words in other orders that say the same; one that says something else is wrong, the meaning shown tells which. */
export function reorder(id: string, sentence: string, explain?: string, also: string[] = []): ReorderExercise {
  return {
    kind: "reorder",
    id,
    prompt: "Sắp xếp các từ thành câu hoàn chỉnh",
    words: sentence.split(" "),
    ...(also.length ? { also: also.map((s) => s.split(" ")) } : {}),
    ...(explain ? { explain } : {}),
  };
}

export function listen(id: string, audioText: string, options: string[], answer: number, explain?: string): ListenChooseExercise {
  return { kind: "listen-choose", id, audioText, options, answer, ...(explain ? { explain } : {}) };
}

/** Listening comprehension: hear `audioText`, then answer `question`. */
export function listenQ(
  id: string, question: string, audioText: string, options: string[], answer: number, explain?: string,
): ListenChooseExercise {
  return { kind: "listen-choose", id, question, audioText, options, answer, ...(explain ? { explain } : {}) };
}

/** Error correction: `wrong` has one typical mistake; `right` lists every accepted fix. */
export function correct(id: string, wrong: string, right: string | string[], explain?: string): ErrorCorrectionExercise {
  return { kind: "correct", id, wrong, answers: Array.isArray(right) ? right : [right], ...(explain ? { explain } : {}) };
}

export const say = (text: string, meaningVi: string) => ({ text, meaningVi });

// ---- the short sessions of a lesson (content/parts) ----
export const parts = (o: LessonParts): LessonParts => o;
/** What the learner is asked when something is said to them. */
export const REPLY = "Bạn đáp lại thế nào?";
/** Something said to the learner, and three things to answer with. */
export const reply = (id: string, heard: string, options: string[], answer: number, explain: string): ListenChooseExercise =>
  listenQ(id, REPLY, heard, options, answer, explain);
/** A line of a recording of real people. */
export const heard = (who: string, en: string, vi: string, note?: string): HeardLine => ({ who, en, vi, ...(note ? { note } : {}) });
/** A cue card: the learner asks (or asks for something), and is answered. */
export const askCard = (card: string, cue: string, en: string | string[], vi: string, answer: string, answerVi: string): AskCard => ({
  card,
  cue,
  en: Array.isArray(en) ? en : [en],
  vi,
  reply: answer,
  replyVi: answerVi,
});
/** A sentence with one gap, written "I'm from ___.": what it means, what the model puts in the gap, and other words that fill it. */
export function frame(sentence: string, vi: string, sample: string, help: HelpWord[] = []): Frame {
  const [before, after] = sentence.split("___");
  return { before: before.trimEnd(), after, vi, sample, help };
}
/** A statement to judge by the text, in the words of the exam; `en` is the statement, `vi` what it means. */
export const statement = (id: string, en: string, vi: string, answer: "True" | "False" | "They don't say", explain: string): MultipleChoiceExercise => ({
  ...mc(id, en, ["True", "False", "They don't say"], ["True", "False", "They don't say"].indexOf(answer), explain),
  meaning: { en, vi },
});

/** Sample public video used until real lesson videos exist (YouTube IFrame API demo). */
export const SAMPLE_VIDEO_ID = "M7lc1UVf-VE";
