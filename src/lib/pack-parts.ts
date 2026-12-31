import { COURSES } from "@/content";
import { exampleMeaning, lessonWithMeanings } from "@/content/meanings";
import { OFTEN } from "@/content/in-text/often";
import { LESSON_PARTS } from "@/content/parts";
import { IN_TEXT, PHRASES } from "@/content/phrases";
import { REAL } from "@/content/real";
import type { Course, Exercise, Lesson, RealPassage, ScenePiece, VocabWord } from "@/content/types";
import { scenePicture } from "@/content/pictures";
import { wordPicture } from "@/content/pictures/words";
import { WORD_PICS } from "@/content/word-pics";
import { flattenLessons, hasPics } from "./course-utils";
import { glossText } from "./gloss";
import type { Cut, PackParts, PackWord, Scene, SceneAsk } from "./practice";
import { PACES } from "./practice-time";
import { clipSound, dialogueSound, saidCut } from "./recordings";

/*
 * What the short sessions of a lesson are made of (see lib/parts, lib/practice-parts), put together at build time from
 * the lesson, from content/parts and from the recordings' times in content/audio.
 */

/** `taughtIn`: the lesson whose new word it is, for its drawing. */
export function packWord(course: Course, w: VocabWord, withExample: boolean, taughtIn?: Lesson): PackWord {
  const img = taughtIn && wordPicture(course.slug, taughtIn.slug, w.word);
  const pic = !img && withExample && hasPics(course) ? WORD_PICS[w.word.toLowerCase()] : undefined;
  const exVi = withExample && w.example ? exampleMeaning(w.example) : undefined;
  return {
    w: w.word,
    ipa: w.ipa,
    vi: w.meaning,
    ...(withExample && w.example ? { ex: w.example } : {}),
    ...(exVi ? { exVi } : {}),
    ...(withExample && w.syllables?.length > 1 ? { syl: w.syllables, st: w.stress } : {}),
    ...(pic ? { pic } : {}),
    ...(img ? { img } : {}),
    ...(withExample && w.tip ? { tip: w.tip } : {}),
    ...(course.goal === "phat-am" ? { gb: true } : {}),
  };
}

/** The questions of a scene in the order of its pieces, each with the lines it is about. */
function asksOf(pieces: readonly ScenePiece[], questions: readonly Exercise[]): SceneAsk[] {
  let from = 0;
  return pieces.flatMap(({ to, ask }) => {
    const start = from;
    from = to;
    return ask.map((id) => {
      const exercise = questions.find((q) => q.id === id);
      if (!exercise) throw new Error(`no question ${id}`);
      return { from: start, to, exercise };
    });
  });
}

function realScene(lesson: string, { by, title, context, lines, pieces, questions }: RealPassage): { scene: Scene; asks: SceneAsk[] } {
  return { scene: { title, context, lines: lines.map((l) => ({ ...l })), real: true, ...(by && { by }), ...clipSound(lesson) }, asks: asksOf(pieces, questions) };
}

/** Real people to hear once a lesson is behind the learner, where they have no part of their own: from A2 on. */
export function realAfter(course: Course, lesson: Lesson): { scene: Scene; asks: SceneAsk[] } | undefined {
  const passage = REAL[course.slug]?.[lesson.slug];
  return passage && realScene(lesson.slug, passage);
}

/** The bank's words, by spelling. */
const bankOf = (course: Course) => new Map((course.wordBank ?? []).flatMap((t) => t.words.map((w) => [w.word.toLowerCase(), w] as const)));

/** The words a text of the course can explain: its lessons' and its bank's, then those of the levels below. */
const taught = new WeakMap<Course, { w: string; vi: string }[]>();
export function wordsOf(course: Course): { w: string; vi: string }[] {
  const known = taught.get(course);
  if (known) return known;
  const own = [...flattenLessons(course).flatMap(({ lesson }) => lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words : []))), ...(course.wordBank ?? []).flatMap((t) => t.words)];
  const below = COURSES.slice(0, Math.max(0, COURSES.findIndex((c) => c.slug === course.slug))).findLast((c) => c.goal === "lo-trinh");
  const words = [...own.map((w) => ({ w: w.word, vi: w.meaning })), ...(below ? wordsOf(below) : [])];
  taught.set(course, words);
  return words;
}

export function packParts(course: Course, plain: Lesson): PackParts | undefined {
  const parts = LESSON_PARTS[course.slug]?.[plain.slug];
  if (!parts || !plain.parts) return undefined;
  const { steps } = lessonWithMeanings(plain);
  const dialogue = steps.find((s) => s.type === "dialogue");
  const reading = steps.find((s) => s.type === "reading");
  if (!dialogue || !reading) throw new Error(`${plain.slug}: a lesson learned part by part needs a conversation and a text`);
  const bank = bankOf(course);
  const extra = (words: readonly string[]) =>
    words.map((w) => {
      const word = bank.get(w.toLowerCase());
      if (!word) throw new Error(`${plain.slug}: "${w}" is not in the word bank`);
      return packWord(course, word, true, plain);
    });
  const cut = (id: string): { sound?: Cut } => {
    const sound = saidCut(plain.slug, id);
    return sound ? { sound } : {};
  };
  // "Thầy Tom, giáo viên": the name is enough beside a line
  const who = (role: string) => role.split(/[,(]/)[0].trim();
  const { hear, own, words } = parts;
  const picture = scenePicture(plain.slug);
  const pace = PACES[course.level] ? { pace: PACES[course.level] } : {};
  return {
    names: plain.parts,
    extra: { talk: extra(words.talk ?? []), hear: extra(words.hear ?? []), read: extra(words.read) },
    talk: {
      scene: {
        title: dialogue.title,
        context: dialogue.context,
        lines: dialogue.lines.map((l) => ({ who: who(dialogue.roles[l.speaker]), en: l.en, vi: l.vi, ...(l.speaker === "B" ? { b: true as const } : {}) })),
        ...dialogueSound(plain.slug),
        ...(picture ? { picture } : {}),
      },
      asks: asksOf(parts.talk.pieces, dialogue.questions ?? []),
      replies: parts.talk.replies.map((exercise) => ({ exercise, ...cut(exercise.id) })),
    },
    ...(hear
      ? {
          hear: {
            ...realScene(plain.slug, hear),
            message: { exercise: { ...hear.message, meaning: { en: hear.message.audioText, vi: hear.messageVi } }, ...cut(hear.message.id) },
          },
        }
      : {}),
    read: {
      title: reading.title,
      paragraphs: reading.paragraphs,
      glossed: glossText(reading.paragraphs, reading.glossary, [...[IN_TEXT[plain.slug] ?? {}, PHRASES, course.level === "B2" || course.level === "C1" ? OFTEN : {}].flatMap((words) => Object.entries(words).map(([w, vi]) => ({ w, vi }))), ...wordsOf(course)]),
      questions: reading.questions,
      ...pace,
      ...(parts.read.statement ? { statement: parts.read.statement } : {}),
    },
    own: { ...own, ...pace, ask: own.ask.map((card, i) => ({ ...card, ...cut(`ask-${i}`) })) },
  };
}
