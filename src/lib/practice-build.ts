import { REPLY } from "@/content/builders";
import type { Exercise, LessonPart } from "@/content/types";
import { apartFrom, comingWords, dueWords, reviewPlan, TAUGHT_AT_ONCE } from "./due";
import type { Piece } from "./listen-again";
import { freshWords } from "./new-words";
import { buildable, choice, distractors, gapOf, isScored, sentenceOf, sentenceTiles, type Item, type Mistake, type PackWord, type PracticePack } from "./practice";
import { secondsOf, SESSION_SECONDS, sessionSeconds } from "./practice-time";
import { cardOf, exerciseKey, lessonKey, marksOf, vocabKey, type ProgressState, type SrsCard } from "./progress-core";
import { normalize } from "./scoring";
import { freshFirst, shuffled, type Rng } from "./test-draw";
import { turned } from "./turned";
import { listsIn, sharesMeaning, wordBook, type KeyedWord, type WordBook } from "./word-book";

/*
 * Puts a session together, in the browser. A lesson's: its new words taught and asked, the words due from every
 * course beside them, its grammar and exercises, a sentence to build and one to say. A review's: words due and
 * exercises done wrong. Into the places these leave come words met but never asked: those of lessons done in full,
 * and those the learner added. Which words, how many and in what order is the queue's business (due.ts): both start
 * from its top, which is what "Mai có gì?" named the day before.
 */

/** Pairs on a board. */
export const BOARD = 5;
/** The most questions a lesson's session asks, and the most screens it has with its cards to read; one more where it ends with the learner's own sentences (firstOwn). */
export const MAX_QUESTIONS = 14;
export const MAX_SCREENS = 18;
/** A lesson's session asks this many words one by one, new and old together. */
const SINGLES = 6;
/** Lesson exercises in a session: the first one leaves room for the grammar point; a chapter review is made of them. */
const EXERCISES = { first: 3, later: 4, review: 8 } as const;
/** In a review: its questions and its boards, at most; words written out; and what it is filled up to when little is due. */
const REVIEW_QUESTIONS = 18;
const REVIEW_BOARDS = 3;
const REVIEW_SPELLED = 4;
const REVIEW_FILL = 14;

/** What every session is built from. */
export interface BuildContext {
  srs: Record<string, SrsCard>;
  today: string;
  /** the device can read aloud */
  tts: boolean;
  rng: Rng;
  /** the words of every course the learner has met; without it, the lesson's own */
  book?: WordBook;
  /** exercises done wrong and due, the longest waiting first */
  mistakes?: readonly Mistake[];
  /** words met but never asked (see neverAsked): of lessons done in full, and added by the learner */
  taught?: readonly KeyedWord[];
  added?: readonly KeyedWord[];
  /** something due did not load: a review then asks nothing in its place */
  missing?: boolean;
}
export interface SessionContext extends BuildContext {
  /** exercise ids met in earlier sessions of this lesson, oldest first */
  seen: readonly string[];
  /** the device can hear speech */
  stt: boolean;
  /** sessions of this lesson before this one (see sessionsBefore) */
  sessions: number;
  /** the words of a lesson learned part by part: its first session */
  words?: boolean;
  /** the first of them there is time for is heard and asked at the end of a chapter's practice (see listen-again.ts) */
  pieces?: readonly Piece[];
}

/**
 * How often a lesson was practised before; done in full, its grammar has been read too. Its words, where it is learned
 * part by part, are asked a first time however many of the other parts came before: its grammar card is among them.
 */
export const sessionsBefore = (state: ProgressState, course: string, lesson: string, part: LessonPart | null = null): number => {
  const key = lessonKey(course, lesson);
  const full = state.lessons[key]?.done ? 1 : 0;
  return part === "words" && !marksOf(state, key).includes("words") ? full : Math.max(state.practiced[key]?.n ?? 0, full);
};

/** A word to ask: its card's box, and whether it was learned before this session. */
export interface Ask {
  key: string;
  word: PackWord;
  box: number;
  old: boolean;
}
type QuizKind = "meaning" | "recall" | "listen" | "hear";

/** An exercise answered by picking or ordering what is on the screen; the others are typed from memory. */
export const isPicked = (x: Exercise) => x.kind === "multiple-choice" || x.kind === "listen-choose" || x.kind === "reorder";
/** Whether a word can be typed: plain letters, and not many. */
export const spellable = (w: PackWord, max = 12) => /^[a-z'-]+$/i.test(w.w) && w.w.length >= 2 && w.w.length <= max;
const sounds = (a: PackWord, b: PackWord) => normalize(a.w) === normalize(b.w) || (a.ipa !== "" && a.ipa === b.ipa);

/** Wrong answers for a learner with only a word or two of their own to choose among. */
const PLAIN: PackWord[] = ["house: ngôi nhà", "water: nước", "morning: buổi sáng", "friend: bạn bè", "bread: bánh mì", "car: xe hơi"].map((x) => {
  const [w, vi] = x.split(": ");
  return { w, ipa: "", vi };
});

/** The ways to ask a word, and the words due, for a session built from `ctx`. */
export function kit({ srs, today, tts, rng }: BuildContext, book: WordBook) {
  let n = 0;
  const id = (k: string) => `${k}-${n++}`;
  const old = (x: Ask) => (x.old ? { old: true } : {});

  /** One word asked by itself, among wrong answers that are never right too. */
  const quiz = (kind: QuizKind, x: Ask): Item => {
    const of = (w: PackWord) => (kind === "meaning" || kind === "hear" ? w.vi : w.w);
    const apart = (w: PackWord) => !sharesMeaning(w, x.word) && !sounds(w, x.word);
    const among = (words: PackWord[]) => distractors(of(x.word), words.map(of), 3, rng);
    const near = book.near(x.key).filter(apart).slice(0, 12);
    const theirs = among(near);
    const wrong = theirs.length < 3 ? among([...near, ...PLAIN.filter(apart)]) : theirs;
    return { id: id(kind), kind, word: x.word, key: x.key, ...choice(of(x.word), wrong, rng), ...old(x) };
  };
  /** A word taken out of its example, to be found among others of the session (`beside`) and those around it; null where its example does not serve. */
  const gap = (x: Ask, beside: readonly Ask[]): Item | null => {
    const prompt = gapOf(x.word);
    if (prompt === null) return null;
    const apart = (w: PackWord) => !sharesMeaning(w, x.word) && !sounds(w, x.word);
    const near = distractors(x.word.w, beside.map((b) => b.word).filter(apart).map((w) => w.w), 3, rng);
    const wrong = near.length === 3 ? near : [...near, ...distractors(x.word.w, book.near(x.key).filter(apart).map((w) => w.w).filter((w) => !near.includes(w)), 3 - near.length, rng)];
    return { id: id("gap"), kind: "gap", word: x.word, key: x.key, prompt, ...choice(x.word.w, wrong, rng), ...old(x) };
  };
  let asked = 0;
  /** Every third one by ear; and the harder the longer it will be away once right: recognised at first, then recalled. */
  const quizByBox = (x: Ask): Item => {
    const byEar = tts && asked++ % 3 === 1;
    if (x.box >= 2) return quiz(byEar ? "hear" : "recall", x);
    return quiz(byEar ? "listen" : "meaning", x);
  };

  /** Takes from `queue`, front first, the words that can share a board with those on it: no two could be swapped. */
  const fillBoard = (start: readonly Ask[], queue: Ask[], ...spare: readonly Ask[][]): Ask[] => {
    const on: Ask[] = [];
    const fits = (x: Ask) => on.every((o) => normalize(o.word.w) !== normalize(x.word.w) && !sharesMeaning(o.word, x.word));
    for (const x of start) if (on.length < BOARD && fits(x)) on.push(x);
    for (let i = 0; i < queue.length && on.length < BOARD; ) {
      if (fits(queue[i])) on.push(...queue.splice(i, 1));
      else i++;
    }
    for (const x of spare.flat()) if (on.length < BOARD && fits(x)) on.push(x);
    return on;
  };
  const board = (on: readonly Ask[]): Item => ({ id: id("pairs"), kind: "pairs", pairs: on.map((x) => ({ key: x.key, word: x.word })) });

  return {
    quiz,
    gap,
    quizByBox,
    fillBoard,
    board,
    teach: (x: Ask): Item => ({ id: id("teach"), kind: "teach", word: x.word, key: x.key }),
    spell: (x: Ask): Item => ({ id: id("spell"), kind: "spell", word: x.word, key: x.key, ...old(x) }),
    mistake: ({ key, exercise, from, gb, sound }: Mistake): Item => ({
      id: id("exercise"),
      kind: "exercise",
      exercise: turned(exercise, rng),
      key,
      from,
      ...(gb ? { gb } : {}),
      // only what is said to the learner in a lesson's sessions has a recording of its own
      ...(sound ? { sound, of: exercise.kind === "listen-choose" && exercise.question === REPLY ? ("reply" as const) : ("message" as const) } : {}),
    }),
    id,
    due: dueWords(srs, today, (k) => book.get(k) !== undefined).map((key): Ask => ({ key, word: book.get(key)!, box: srs[key].box, old: true })),
  };
}

/** Whether an exercise can be asked here: one that is heard needs the device's voice, or its recording. */
export const canAsk = (x: Exercise, tts: boolean, sound?: unknown) => tts || sound !== undefined || x.kind !== "listen-choose";
/** A word never asked: learned in a full lesson (`old`), or new. */
export const first = (x: KeyedWord, old: boolean): Ask => ({ ...x, box: 0, old });
/** The words a session is built from when nothing else was loaded: its lesson's. */
export const ownBook = (pack: PracticePack): WordBook => wordBook([{ course: pack.course, lists: listsIn(pack) }]);
const byBox = (a: Ask, b: Ask) => a.box - b.box;

/**
 * A session for one lesson. Never empty for a lesson with words or exercises.
 *
 * The first one teaches before it tests: its grammar point comes before the exercises, which are then only picked
 * or put in order, none of them kept for later by the lesson. Typing them from memory starts with the second session.
 * A chapter review is mostly exercises.
 */
export function buildSession(pack: PracticePack, ctx: SessionContext): Item[] {
  const { rng, tts } = ctx;
  const k = kit(ctx, ctx.book ?? ownBook(pack));
  const own = pack.words.map((word): Ask => {
    const key = vocabKey(pack.course, word.w);
    return { key, word, box: cardOf(ctx.srs, key)?.box ?? 0, old: false };
  });
  const mine = new Set(own.map((x) => x.key));
  const { taught: learned = [] } = ctx;
  const taughtNow = freshWords(pack, ctx.words ? "words" : null, { srs: ctx.srs, due: k.due, taught: learned, added: ctx.added ?? [] });
  const fresh = [...taughtNow.own, ...taughtNow.added].map((x) => first(x, false));
  const due = apartFrom(k.due, fresh);
  // a lesson's own before the others; a chapter's practice asks them in their order, as "Mai có gì?" named them
  const taught = apartFrom(learned, fresh).sort((a, b) => (pack.review ? 0 : Number(mine.has(b.key)) - Number(mine.has(a.key))));
  const alone = pack.review ? 3 : Math.max(0, SINGLES - fresh.length);
  // the weakest of those due that fit, then some of those taught in full lessons
  const places = pack.review ? alone + BOARD : alone + (BOARD - fresh.length) + BOARD + 1;
  const queue = due.slice(0, places);
  queue.push(...taught.slice(0, Math.min(TAUGHT_AT_ONCE, places - queue.length)).map((x) => first(x, !mine.has(x.key))));
  // the weakest opens, the next go on the boards, the strongest are asked alone
  queue.sort(byBox);
  const singles = queue.splice(0, 1);
  const strongest = pack.review ? -1 : queue.findLastIndex((x) => x.box >= 2 && spellable(x.word));
  let spelled: Ask | undefined = queue.splice(strongest, strongest < 0 ? 0 : 1)[0];
  if (queue.length > 0) singles.push(...queue.splice(Math.max(0, queue.length - (alone - singles.length))));

  // a session asks about its lesson too: with few new and few due, the words of the lesson known least
  const met = (x: Ask) => cardOf(ctx.srs, x.key) !== undefined;
  const known = shuffled(apartFrom(own.filter(met), [...singles, ...queue, ...(spelled ? [spelled] : [])]), rng).sort(byBox);
  while (fresh.length + singles.length < 4 && known.length > 0) singles.push(known.shift()!);

  const board1 = k.fillBoard(fresh, queue, known, singles);
  const board2 = queue.length > 1 ? k.fillBoard([], queue, singles) : [];
  singles.push(...queue); // one left over, or one that no board could take

  const [opener, next, ...others] = singles.map(k.quizByBox);
  const order: QuizKind[] = tts ? ["meaning", "recall", "listen", "recall"] : ["meaning", "recall", "meaning", "recall"];
  const cards = fresh.map((x, i) => [k.teach(x), k.quiz(order[i % order.length], x)]);
  const boardOf = (on: Ask[]) => (on.length >= 3 ? [k.board(on)] : []);
  const words = [opener, ...cards.slice(0, 2).flat(), next, ...cards.slice(2).flat(), ...others].filter((x) => x !== undefined);

  const focus = [...known, ...singles.filter((x) => !x.old), ...fresh];
  if (!pack.review) spelled ??= focus.find((x) => met(x) && spellable(x.word)) ?? focus.find((x) => spellable(x.word, 10));
  const spell = spelled ? [k.spell(spelled)] : [];
  const boards = [boardOf(board1), boardOf(board2)];

  // what is left of the session is for sentences, the lesson's exercises before all
  const isFirst = ctx.sessions === 0 && !pack.review;
  const lesson = isFirst ? forFirst(pack) : pack;
  const again = isFirst ? undefined : ctx.mistakes?.find((m) => canAsk(m.exercise, tts, m.sound));
  const heard = lesson.exercises.filter((x) => canAsk(x, tts) && exerciseKey(pack.course, x.id) !== again?.key);
  const picked = isFirst ? heard.filter(isPicked) : [];
  const pool: Exercise[] = [];
  for (const x of eachOnce(freshFirst(picked.length > 0 ? picked : heard, ctx.seen, rng))) if (x.kind !== "correct" || !pool.some((e) => e.kind === "correct")) pool.push(x);
  const tip = isFirst && pack.tip && pool.length > 0 ? [{ id: k.id("tip"), kind: "tip" as const, tip: pack.tip }] : [];
  const most = EXERCISES[pack.review ? "review" : isFirst ? "first" : "later"];
  const has = [...pool.slice(0, most), ...(again ? [again.exercise] : [])].map((x) => sentenceOf(x) ?? "");
  const sentence = buildItem(lesson, [...fresh, ...singles], rng, k.id, has);
  const speak = ctx.stt ? speakItem(pack, rng, k.id, [...has, ...sentence.map((x) => x.sentence.en)]) : [];

  // where old words wait too, they take the places of the third exercise, the sentence to say, then the one to build
  const about = isFirst && ctx.seen.length === 0 ? firstOwn(pack, k.id) : [];

  const asked = [...words, ...boards.flat(), ...spell];
  const screens = about.length > 0 ? MAX_SCREENS + 1 - about.length : MAX_SCREENS;
  let room = Math.min(MAX_QUESTIONS - asked.filter(isScored).length, screens - asked.length - tip.length);
  const fit = <T,>(xs: T[], max = xs.length): T[] => {
    const some = xs.slice(0, Math.max(0, Math.min(max, room)));
    room -= some.length;
    return some;
  };
  const exercises = fit(pool, 2);
  const build = fit(sentence);
  const mistake = fit(again ? [k.mistake(again)] : []);
  const said = fit(speak);
  exercises.push(...fit(pool.slice(2), most - 2));
  const [e1, e2, ...rest] = exercises.map((x): Item => ({ id: k.id("exercise"), kind: "exercise", exercise: turned(x, rng), key: exerciseKey(pack.course, x.id), ...(pack.british ? { gb: true } : {}) }));

  const all = (more: Item[]) => [...words, ...boards[0], ...mistake, ...tip, e1, ...build, ...boards[1], e2, ...spell, ...more, ...said, ...about].filter((x) => x !== undefined);
  // two exercises of a chapter's practice give way to a piece where there is no time for all of them
  for (const piece of (pack.review && ctx.pieces) || []) {
    for (let less = 0; less <= 2; less++) {
      const items = closedBy([piece], all(rest.slice(0, Math.max(0, rest.length - less))), ctx, k.id);
      if (items.at(-1)?.kind === "scene") return items;
    }
  }
  return all(rest);
}

/** Real people may take a session so many seconds over its time: a full review leaves none, and from A2 on they are heard at its end. */
const REAL_OVER = 30;

/** A session with a piece to hear at its end: the first of them there is time for. */
function closedBy(pieces: readonly Piece[], items: Item[], { rng, tts }: Pick<BuildContext, "rng" | "tts">, id: (k: string) => string): Item[] {
  const left = SESSION_SECONDS - sessionSeconds(items);
  for (const { scene, exercise, title } of pieces) {
    const heard = { kind: "scene" as const, scene, from: 0, to: scene.lines.length, exercise, lesson: title, ...(scene.sound || tts ? {} : { read: true }) };
    if (secondsOf({ id: "", ...heard }) <= left + (scene.real ? REAL_OVER : 0)) return [...items, { id: id("scene"), ...heard, exercise: turned(exercise, rng) }];
  }
  return items;
}

/** A lesson as its first session asks it: without what it keeps for later, as an exercise or as a sentence to build. */
function forFirst(pack: PracticePack): PracticePack {
  const later = new Set(pack.exercises.filter((x) => x.notFirst).map((x) => normalize(sentenceOf(x) ?? "")));
  if (later.size === 0) return pack;
  return { ...pack, exercises: pack.exercises.filter((x) => !x.notFirst), sentences: pack.sentences.filter((s) => !later.has(normalize(s.en))) };
}

/**
 * The sentences of its last part that a lesson's very first session already ends with, then said aloud; most lessons
 * have none. Asked for once: who passed them over, or wrote them in that part, has met something of the lesson by then.
 */
function firstOwn(pack: PracticePack, id: (k: string) => string): Item[] {
  const own = pack.parts?.own;
  if (!own?.first || !("frames" in own.write)) return [];
  const { first: only, write } = own;
  return [...only.map((n): Item => ({ id: id("frame"), kind: "frame", n, frame: write.frames[n], own, only })), { id: id("tell"), kind: "tell", own, only }];
}

/** Words that would complete a second right sentence out of many a first: "at six (o'clock)", "I'm twenty (years old)". */
const COMPLETES = new Set(["o'clock", "years", "old", "if"]);

/** Without those exercises that ask for the same sentence as one before them. */
export function eachOnce(xs: readonly Exercise[]): Exercise[] {
  const met = new Set<string>();
  return xs.filter((x) => {
    const en = normalize(sentenceOf(x) ?? "");
    if (en === "") return true;
    return !met.has(en) && met.add(en);
  });
}

/** Those of `sentences` that nothing else in the session asks for, `has` being its sentences; all of them where none is left. */
function notYet<T extends { en: string }>(sentences: readonly T[], has: readonly string[]): readonly T[] {
  const asked = new Set(has.map(normalize));
  const left = sentences.filter((s) => !asked.has(normalize(s.en)));
  return left.length > 0 ? left : sentences;
}

/** A sentence to say aloud, another than those the session has (`has`). */
export function speakItem(pack: PracticePack, rng: Rng, id: (k: string) => string, has: readonly string[]): Item[] {
  const some = notYet(pack.speak, has);
  return some.length > 0 ? [{ id: id("speak"), kind: "speak", sentence: some[Math.floor(rng() * some.length)] }] : [];
}

/** A sentence to build from tiles, another than those the session has (`has`), one using a word of it if there is one. */
export function buildItem(pack: PracticePack, focus: readonly Ask[], rng: Rng, id: (k: string) => string, has: readonly string[]): Extract<Item, { kind: "build" }>[] {
  const focusRe = focus.map((x) => new RegExp(`\\b${x.word.w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"));
  const candidates = shuffled(notYet(pack.sentences.filter((s) => buildable(s.en)), has), rng);
  const sentence = candidates.find((s) => focusRe.some((re) => re.test(s.en))) ?? candidates[0];
  if (!sentence) return [];
  const names = new Set(pack.names ?? []);
  const tiles = sentenceTiles(sentence.en, names);
  const own = new Set(tiles.map((t) => t.toLowerCase()));
  // wrong tiles: never a first word (a name there is lower-cased like any other) nor one with a capital
  const extra = distractors(
    "",
    pack.sentences.flatMap((s) => sentenceTiles(s.en, names).slice(1)).filter((t) => !own.has(t.toLowerCase()) && !/^[A-Z]/.test(t) && !COMPLETES.has(t)),
    Math.min(3, Math.max(2, 10 - tiles.length)),
    rng,
  );
  return [{ id: id("build"), kind: "build", sentence, tiles: shuffled([...tiles, ...extra], rng) }];
}

/** `extras` put among `main`, evenly and in their order, the first of `main` still first. */
function spread<T>(main: readonly T[], extras: readonly T[]): T[] {
  const out: T[] = [];
  let e = 0;
  main.forEach((x, i) => {
    out.push(x);
    while (e < extras.length && (e + 1) * (main.length + 1) <= (i + 1) * (extras.length + 1)) out.push(extras[e++]);
  });
  return [...out, ...extras.slice(e)];
}

/**
 * A review of everything learned: the words due from every course, the weakest first, and the exercises done wrong.
 * With places left it asks words of full lessons for the first time and teaches some the learner added, then goes over
 * those coming up (right before its day, a word stays where it is). Empty for a learner who has met nothing, and when
 * all that waits did not load. `pieces`: the first of them there is time for is heard and asked at its end.
 */
export function buildReview({ pieces = [], ...ctx }: BuildContext & { pieces?: readonly Piece[] }): Item[] {
  const book = ctx.book ?? wordBook([]);
  const k = kit(ctx, book);
  const { taught = [], missing = false } = ctx;
  const added = missing ? [] : (ctx.added ?? []);
  const wrong = (ctx.mistakes ?? []).filter((m) => canAsk(m.exercise, ctx.tts, m.sound));
  const plan = reviewPlan({ words: k.due.length, mistakes: wrong.length, taught: taught.length, added: added.length });
  const mistakes = wrong.slice(0, plan.mistakes).map(k.mistake);
  const queue = [...k.due.slice(0, plan.words), ...taught.slice(0, plan.taught).map((x) => first(x, true))].sort(byBox);
  // taught, asked, and matched on the second board
  const fresh = added.slice(0, plan.added).map((x) => first(x, false));
  const fill = missing ? 0 : REVIEW_FILL - queue.length - fresh.length;
  if (fill > 0) {
    const coming = comingWords(ctx.srs, ctx.today, (key) => book.get(key) !== undefined);
    queue.push(...coming.slice(0, fill).map((key): Ask => ({ key, word: book.get(key)!, box: ctx.srs[key].box, old: true })));
  }

  const pool = [...queue];
  const weakest = k.fillBoard([], queue);
  // too few for a board: each asked alone
  if (weakest.length < 3) queue.unshift(...weakest.splice(0));
  const boards = weakest.length > 0 ? [weakest] : [];
  /** Questions left for words asked one by one. */
  const alone = () => REVIEW_QUESTIONS - boards.length - mistakes.length - fresh.length;
  // the words just taught are matched on the second board; another only when not every word could be asked alone
  let rest = queue;
  for (let start = fresh; boards.length < REVIEW_BOARDS && (start.length > 0 || rest.length > alone()); start = []) {
    const left = [...rest];
    const on = k.fillBoard(start, left, pool);
    if (on.length < 3) break;
    boards.push(on);
    rest = left;
  }
  const singles = rest.slice(0, alone());
  const matched = boards.map(k.board);
  const opening = weakest.length > 0 ? matched.splice(0, 1) : [];

  // written out: the strongest, those that will be away the longest
  const spelled = new Set(singles.filter((x) => x.box >= 4 && spellable(x.word)).slice(-REVIEW_SPELLED));
  const main = singles.map((x) => [spelled.has(x) ? k.spell(x) : k.quizByBox(x)]);
  const cards = fresh.map((x) => [k.teach(x), k.quizByBox(x)]);
  // few words: asked again, by ear and by eye, then recalled; those just taught at the very end, after their cards
  const asked = main.length + cards.length + boards.length + mistakes.length;
  const over = repeats([...pool, ...fresh], Math.max(0, 8 - asked), ctx.tts);
  const again = (old: boolean) => over.flatMap(([kind, x]) => (x.old === old ? [k.quiz(kind, x)] : []));
  main.push(...again(true).map((x) => [x]));

  const extras = spread([...cards, ...matched.map((b) => [b])], mistakes.map((m) => [m]));
  const items = [...opening, ...spread(main, extras).flat(), ...again(false)];
  return items.length > 0 ? closedBy(pieces, items, ctx, k.id) : items;
}

/** `n` more questions on a few words, no word asked the same way twice. */
function repeats(xs: readonly Ask[], n: number, tts: boolean): [QuizKind, Ask][] {
  const kinds: QuizKind[] = tts ? ["listen", "recall", "meaning"] : ["recall", "meaning"];
  return kinds.flatMap((kind) => xs.map((x): [QuizKind, Ask] => [kind, x])).slice(0, n);
}
