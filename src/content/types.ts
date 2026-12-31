export type Level = "A1" | "A2" | "B1" | "B2" | "C1";
export type PlacementLevel = Level;
export type Goal = "phat-am" | "lo-trinh" | "ielts" | "toeic" | "tre-em";

export interface VocabWord {
  word: string;
  ipa: string;
  meaning: string;
  example: string;
  syllables: string[];
  /** index of the stressed syllable in `syllables` */
  stress: number;
  tip?: string;
}

export interface SentenceMeaning {
  en: string;
  vi: string;
}
interface ExerciseBase {
  /** the full, right English sentence and what it means, shown once the item is checked; added to the lesson
   *  being served from content/meanings (never authored in the lesson files) */
  meaning?: SentenceMeaning;
  /** has words its lesson has not taught yet: not asked in the lesson's very first session */
  notFirst?: true;
}
export interface MultipleChoiceExercise extends ExerciseBase {
  kind: "multiple-choice";
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  /** the options stay as they stand here: a list that several questions share */
  inOrder?: true;
  explain?: string;
}
export interface FillBlankExercise extends ExerciseBase {
  kind: "fill-blank";
  id: string;
  /** contains exactly one "___" */
  prompt: string;
  answers: string[];
  explain?: string;
}
export interface ReorderExercise extends ExerciseBase {
  kind: "reorder";
  id: string;
  prompt: string;
  /** words in the correct order */
  words: string[];
  /** other orders of the same words that say the same */
  also?: string[][];
  explain?: string;
}
export interface ListenChooseExercise extends ExerciseBase {
  kind: "listen-choose";
  id: string;
  /** a question about what was heard (comprehension); without it the learner picks what the audio means */
  question?: string;
  audioText: string;
  options: string[];
  answer: number;
  explain?: string;
}
/** Error correction: the learner rewrites a sentence that contains one typical mistake. */
export interface ErrorCorrectionExercise extends ExerciseBase {
  kind: "correct";
  id: string;
  /** the sentence with the mistake */
  wrong: string;
  /** every accepted corrected sentence; the first one is shown as the answer */
  answers: string[];
  explain?: string;
}
export type Exercise =
  | MultipleChoiceExercise
  | FillBlankExercise
  | ReorderExercise
  | ListenChooseExercise
  | ErrorCorrectionExercise;

export type LectureBlock =
  /** `body` may contain **bold** markers */
  | { kind: "text"; body: string }
  | { kind: "table"; headers: string[]; rows: string[][] }
  | { kind: "example"; en: string; vi: string; note?: string }
  | { kind: "tip"; body: string }
  | { kind: "mistake"; wrong: string; right: string; why: string }
  /** "Tự luyện": one thing to do on one's own with what the lesson taught; may contain **bold** */
  | { kind: "habit"; body: string }
  /** "Ghi nhớ": the lesson's key points, closing the lecture; items may contain **bold** */
  | { kind: "summary"; points: string[] };

export interface LectureStep { type: "lecture"; title: string; blocks: LectureBlock[] }
export interface DialogueLine { speaker: "A" | "B"; en: string; vi: string }
/** A real-life conversation that uses the lesson's language; can be role-played. */
export interface DialogueStep {
  type: "dialogue";
  title: string;
  /** the situation, in Vietnamese */
  context: string;
  roles: { A: string; B: string };
  lines: DialogueLine[];
  /** comprehension check after the dialogue */
  questions?: Exercise[];
}
/** A short text to read, with comprehension questions. */
export interface ReadingStep {
  type: "reading";
  title: string;
  /** English paragraphs of the text */
  paragraphs: string[];
  /** harder words of the text, glossed in Vietnamese */
  glossary: { word: string; meaning: string }[];
  questions: Exercise[];
}
/** A real-world production task: the learner writes, then compares with a model and self-checks. */
export interface TaskStep {
  type: "task";
  /** what to do, in Vietnamese */
  prompt: string;
  hints: string[];
  /** model answer in English */
  model: string;
  /** self-assessment criteria, in Vietnamese */
  checklist: string[];
  /** minimum words before the model answer can be revealed */
  minWords: number;
}
export interface VideoStep { type: "video"; youtubeId: string; title: string }
export interface VocabStep { type: "vocab"; words: VocabWord[] }
export interface ExerciseStep { type: "exercise"; items: Exercise[] }
/** Open speaking: the learner answers a question aloud in their own words. */
export interface FreeSpeaking {
  /** English question, read aloud by the app */
  question: string;
  /** what to talk about, in Vietnamese */
  prompt: string;
  /** a sample spoken answer in English */
  model: string;
}
export interface SpeakingStep {
  type: "speaking";
  sentences: { text: string; meaningVi: string }[];
  free?: FreeSpeaking;
}
export type Step = LectureStep | VideoStep | VocabStep | DialogueStep | ReadingStep | ExerciseStep | SpeakingStep | TaskStep;

/**
 * Outside material that illustrates a lesson, shown with its lecture: a YouTube video played on the page,
 * or a page from a trusted source opened in a new tab. Every entry was checked to exist and to teach the
 * lesson's point; a lesson without a good match has none. Vietnamese explanations come first, English when
 * no Vietnamese one is good enough.
 */
export type LessonMedia =
  | { kind: "youtube"; youtubeId: string; title: string; source: string; minutes: number; lang: "vi" | "en"; note: string }
  | { kind: "link"; url: string; title: string; source: string; lang: "vi" | "en"; note: string };

/** The short sessions a lesson is learned in, in quick practice, in their order: five of them in each lesson (see lib/parts). */
export type LessonPart = "words" | "talk" | "hear" | "drill" | "read" | "own";

/** A piece of a conversation asked about on its own: the lines from the end of the piece before, up to `to` (not included). */
export interface ScenePiece {
  to: number;
  /** its questions, by id: answered by ear, before the words are seen */
  ask: string[];
}

/** One line of a recording of real people. */
export interface HeardLine {
  who: string;
  en: string;
  vi: string;
  /** what is heard but is not a word, in Vietnamese: "tiếng ho" */
  note?: string;
}

/** "Đổi vai: bạn hỏi": the learner asks, and is answered. */
export interface AskCard {
  /** as on an examiner's card, one or two English words: "NAME?" */
  card: string;
  /** what to find out, or to ask for, in Vietnamese */
  cue: string;
  /** every good way to say it, the best first */
  en: string[];
  /** what the first one means */
  vi: string;
  /** what the other person answers */
  reply: string;
  replyVi: string;
}

/** A sentence about oneself with one gap: `before`, what the learner writes, `after`. */
export interface Frame {
  before: string;
  after: string;
  /** the whole sentence in Vietnamese, "…" for the gap */
  vi: string;
  /** what the model answer has in the gap */
  sample: string;
  /** words that fill this gap, ready to be tapped: each makes a right sentence */
  help: HelpWord[];
}
export type HelpWord = [en: string, vi: string];

/** Real people: a passage cut from a VOA lesson, or from a podcast of NASA (content/audio/clips.json). */
export interface RealPassage {
  /** whose recording it is, where it is not VOA's */
  by?: "nasa";
  title: string;
  /** who and where, in Vietnamese, giving no answer away */
  context: string;
  lines: HeardLine[];
  pieces: ScenePiece[];
  questions: MultipleChoiceExercise[];
}

/** What a lesson's short sessions need on top of the lesson itself (content/parts). */
export interface LessonParts {
  /** more words, from the word bank: met just before the text each of them stands in */
  words: { talk?: string[]; hear?: string[]; read: string[] };
  /** the lesson's conversation */
  talk: {
    pieces: ScenePiece[];
    /** "Bạn đáp lại thế nào?": something said to the learner, and what to answer */
    replies: ListenChooseExercise[];
  };
  /** real people, where they have a part of their own */
  hear?: RealPassage & {
    /** a short recorded message or announcement, with its question */
    message: ListenChooseExercise;
    messageVi: string;
  };
  /** the lesson's point, practised on its own: short, as "Used to: trước đây từng" */
  drill?: { title: string };
  /** sentences to build with that point, English then Vietnamese, where the lesson has few that are short enough */
  build?: [en: string, vi: string][];
  /** the lesson's reading text */
  read: {
    /** a statement in English, as in the exam: True, False, They don't say */
    statement?: MultipleChoiceExercise;
  };
  /** the learner's own words */
  own: {
    title: string;
    ask: AskCard[];
    /** the frames, by their number, that the lesson's very first session already ends with */
    first?: number[];
    write: { frames: Frame[] } | { prompt: string; points: string[]; model: string; minWords: number; /** words for the message */ help: HelpWord[] };
    /** what to look at again in one's own text */
    check: [string, string];
  };
}

export interface Lesson {
  slug: string;
  title: string;
  minutes: number;
  media?: LessonMedia;
  /** the names of its short sessions, but the first: a lesson that has them is learned part by part in quick practice */
  parts?: Partial<Record<Exclude<LessonPart, "words">, string>>;
  /** words from the course's bank that those sessions teach besides the lesson's own, as they are written */
  extras?: string[];
  /** added to a course that people had already begun: nobody who is past its place is asked to go back for it */
  late?: boolean;
  /** generated chapter review: a single exercise step drawn from the chapter's lessons */
  review?: boolean;
  /** generated end-of-course test; the certificate needs FINAL_PASS on it */
  final?: boolean;
  steps: Step[];
}
export interface Module { id: string; title: string; lessons: Lesson[] }

export interface Course {
  slug: string;
  title: string;
  level: Level;
  goal: Goal;
  summary: string;
  outcomes: string[];
  audience: string[];
  faqs: { q: string; a: string }[];
  status: "open" | "soon";
  modules: Module[];
  /** items written only for the end-of-course test, never shown in a lesson: FINAL_PER_CHAPTER per chapter */
  finalTest?: Exercise[];
  /** extra vocabulary by topic, learned through the spaced-repetition review rather than in lessons */
  wordBank?: WordTopic[];
  /** the same bank on a page that shows progress (summarizeCourse): spelled only, its topics in the order they are learned */
  bank?: TopicOutline[];
  /** what to do outside the course to actually reach the level */
  selfStudy?: SelfStudyPlan;
}

export interface WordTopic {
  /** unique within the course, kebab-case */
  id: string;
  /** Vietnamese topic name */
  title: string;
  words: VocabWord[];
  /** added later (see Lesson.late): the games keep the words they had */
  late?: boolean;
}

/** A topic of a word bank as a page carries it: one string weighs less than half of the same words in a list. */
export interface TopicOutline {
  id: string;
  title: string;
  /** its words, "|" between them */
  words: string;
}

export interface StudyResource {
  name: string;
  url: string;
  /** what it is and how to use it, in Vietnamese */
  how: string;
  kind: "listening" | "reading" | "speaking" | "writing" | "vocab";
}

export interface SelfStudyPlan {
  /** suggested hours per week outside the lessons */
  weeklyHours: number;
  /** a typical week, in Vietnamese */
  routine: string[];
  resources: StudyResource[];
}

export interface PlacementQuestion {
  id: string;
  level: PlacementLevel;
  skill: "vocab" | "grammar" | "listening" | "reading";
  /** reading questions: the short text the question is about */
  passage?: string;
  prompt: string;
  audioText?: string;
  options: string[];
  answer: number;
}
