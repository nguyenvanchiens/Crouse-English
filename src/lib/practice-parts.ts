import type { Exercise, LessonPart } from "@/content/types";
import { apartFrom, sureOf, TAUGHT_AT_ONCE } from "./due";
import { freshWords } from "./new-words";
import { sentenceOf, type Item, type PackParts, type PracticePack, type Said, type Scene, type SceneAsk } from "./practice";
import { buildItem, canAsk, eachOnce, first, isPicked, kit, ownBook, speakItem, type Ask, type SessionContext } from "./practice-build";
import { END_SECONDS, PACES, secondsOf, SESSION_SECONDS } from "./practice-time";
import { exerciseKey, vocabKey } from "./progress-core";
import { normalize } from "./scoring";
import { freshFirst } from "./test-draw";
import { turned } from "./turned";
import type { KeyedWord } from "./word-book";

/*
 * Puts together the short sessions of a lesson learned part by part, but the first (its words, see practice-build):
 *   talk  its conversation, heard piece by piece, then whole with its lines; something to answer, a sentence to say
 *   hear  real people, the same way; a short message
 *   drill its grammar point and its exercises, those to choose from before those to write; a sentence to build, one to say
 *   read  its reading text, questions about it, exercises
 *   own   two things to ask, some sentences about oneself to write, look at again and say
 * Each opens with a board of old words, teaches three new ones just before what follows, and matches them again at the
 * end; four where a beginner is to hear people talk. What is only good to have comes in while there is time for it. In
 * what A1 gives to hear, and from B1 on, where a conversation, a text or a message may take nearly all of it, so do that
 * last board, a third one and an exercise: see Slot.
 */

/**
 * Some screens in their place in the session. `want`: only if there is time, the lowest first. `gives`: there unless a
 * session of B1 or above, or one of A1 to hear, is full without it; the lowest stays longest.
 */
interface Slot {
  items: Item[];
  want?: number;
  gives?: number;
}
/** The seconds a session may take with all that `gives` in it. */
const FULL = 1.15 * SESSION_SECONDS;

function inTime(slots: readonly Slot[], full: number): Item[] {
  const seconds = (x: Slot) => x.items.reduce((n, i) => n + secondsOf(i), 0);
  let took = END_SECONDS;
  const taken = new Set<Slot>();
  const take = (xs: readonly Slot[], most: number) => {
    for (const x of xs) {
      if (took + seconds(x) > most) continue;
      taken.add(x);
      took += seconds(x);
    }
  };
  take(slots.filter((x) => x.want === undefined && x.gives === undefined), Infinity);
  take(slots.filter((x) => x.gives !== undefined).sort((a, b) => a.gives! - b.gives!), full);
  take(slots.filter((x) => x.want !== undefined).sort((a, b) => a.want! - b.want!), SESSION_SECONDS);
  return slots.flatMap((x) => (taken.has(x) ? x.items : []));
}

/** From this many old words waiting, a third board of them comes before what is only good to have. */
const THIRD_BOARD_AT = 12;
/** Questions about the reading text in one session. */
const READING_QUESTIONS = 3;
/** Exercises of each kind, those to choose from and those to write, in the session that is made of them. */
const DRILLED = 3;

export function buildPart(pack: PracticePack, part: Exclude<LessonPart, "words">, ctx: SessionContext): Item[] {
  const parts = pack.parts;
  if (!parts) return [];
  const { rng, srs, seen, tts } = ctx;
  const k = kit(ctx, ctx.book ?? ownBook(pack));
  const { taught = [], added = [] } = ctx;

  // the words: those taught now, those due, and those of full lessons never asked
  const queued = { srs, due: k.due, taught };
  const now = freshWords(pack, part, { ...queued, added });
  const fresh = [...now.own, ...now.extra, ...now.added].map((x) => first(x, false));
  const queue: Ask[] = [...apartFrom(k.due, fresh), ...apartFrom(taught, fresh).slice(0, TAUGHT_AT_ONCE).map((x) => first(x, true))];
  const waiting = queue.length;
  // with little due, the lesson's own once more, those known least first
  const known = pack.words
    .map((word): Ask => ({ key: vocabKey(pack.course, word.w), word, box: srs[vocabKey(pack.course, word.w)]?.box ?? 0, old: false }))
    .filter((x) => srs[x.key] !== undefined && !queue.some((q) => q.key === x.key))
    .sort((a, b) => a.box - b.box);
  /** A board; the words of one too small to match are each asked alone. */
  const boardOf = (on: Ask[]): Item[] => (on.length >= 3 ? [k.board(on)] : on.filter((x) => !fresh.includes(x)).map(k.quizByBox));
  const opening = k.fillBoard([], queue, known);
  const closing = k.fillBoard(fresh, queue, known.filter((x) => !opening.includes(x)));
  const between = k.fillBoard([], queue);
  // the end screen of the day before may have named the first of them, not knowing yet what the learner would add
  const may = freshWords(pack, part, { ...queued, added: [] });
  const named = new Set(sureOf<KeyedWord>(k.due, taught, [...may.own, ...may.extra]).map((x) => x.key));
  const sure = (x: Ask) => named.has(x.key);
  // no board could take these, a word like another on it: one named is asked alone, and so are the last one or two
  const alone = queue.filter(sure);
  const last = queue.length <= 2 ? queue.filter((x) => !sure(x)) : [];

  const cards = fresh.flatMap((x, i): Item[] => [k.teach(x), k.quiz((["meaning", "recall", "listen"] as const)[tts ? i % 3 : i % 2], x)]);
  const opens: Slot = { items: boardOf(opening) };
  const closes: Slot[] = [{ items: boardOf(closing), ...(closing.some(sure) ? {} : { gives: 1 }) }, { items: alone.map(k.quizByBox) }, { items: last.map(k.quizByBox), gives: 4 }];
  const more: Slot = { items: boardOf(between), ...(between.some(sure) ? {} : waiting >= THIRD_BOARD_AT ? { gives: 2 } : { want: 1 }) };

  const exercise = (x: Exercise, about: Partial<Extract<Item, { kind: "exercise" }>> = {}): Item => ({ id: k.id("exercise"), kind: "exercise", exercise: turned(x, rng), key: exerciseKey(pack.course, x.id), ...about });
  const said = ({ exercise: x, sound }: Said, of: "reply" | "message") => exercise(x, { of, ...(sound ? { sound } : tts ? {} : { read: true }) });
  const heard = (scene: Scene, asks: readonly SceneAsk[]): Item[] => [
    ...asks.map((q, i): Item => ({ id: k.id("scene"), kind: "scene", scene, ...q, exercise: turned(q.exercise, rng), ...(i > 0 && asks[i - 1].from === q.from ? { again: true } : {}), ...(scene.sound || tts ? {} : { read: true }) })),
    { id: k.id("lines"), kind: "lines", scene },
  ];
  // a mistake due that this part asks in any case is not asked twice
  const keyOf = (x: Exercise) => exerciseKey(pack.course, x.id);
  const its = new Set((part === "talk" ? parts.talk.replies : part === "hear" && parts.hear ? [parts.hear.message] : []).map((x) => keyOf(x.exercise)));
  const again = ctx.mistakes?.find((m) => !its.has(m.key) && canAsk(m.exercise, tts, m.sound));
  const draw = (pool: readonly Exercise[], n = pool.length) => freshFirst(pool.filter((x) => canAsk(x, tts) && keyOf(x) !== again?.key), seen, rng).slice(0, n);
  const mistake: Slot = { items: again ? [k.mistake(again)] : [], want: 4 };
  /** A sentence to say, another than those the session has. */
  const speak = (has: readonly string[]): Slot => ({ items: ctx.stt ? speakItem(pack, rng, k.id, has) : [], want: 3 });
  const sentencesOf = (xs: readonly Exercise[]) => [...xs, ...(again ? [again.exercise] : [])].map((x) => sentenceOf(x) ?? "");

  const of: { [P in typeof part]: (p: PackParts) => Slot[] } = {
    talk: ({ talk }) => {
      const replies = freshFirst(talk.replies.map((r) => ({ ...r, id: r.exercise.id })), seen, rng).map((r) => said(r, "reply"));
      return [opens, { items: cards }, { items: heard(talk.scene, talk.asks) }, { items: replies.slice(0, 1) }, more, { items: replies.slice(1, 2), want: 2 }, mistake, speak(sentencesOf([])), ...closes];
    },
    hear: ({ hear }) => (hear ? [opens, { items: cards }, { items: heard(hear.scene, hear.asks) }, more, { items: [said(hear.message, "message")] }, mistake, ...closes] : []),
    drill: () => {
      // the card of the point shows a sentence or two whole: nothing asks for them right after it
      const shown = [pack.tip?.example?.en, pack.tip?.mistake?.right].flatMap((s) => (s ? [normalize(s)] : []));
      const open = pack.exercises.filter((x) => ![sentenceOf(x) ?? "", ...(x.kind === "correct" ? x.answers : [])].some((s) => shown.includes(normalize(s))));
      const typed = draw(open.filter((x) => !isPicked(x)));
      const mended = typed.find((x) => x.kind === "correct");
      const picked = draw(open.filter(isPicked), DRILLED);
      const drilled = eachOnce([...picked, ...typed.filter((x) => x.kind !== "correct" || x === mended)]).slice(0, picked.length + DRILLED);
      const has = [...sentencesOf(drilled), ...shown];
      const build = buildItem(pack, fresh, rng, k.id, has);
      const xs = drilled.map((x): Slot => ({ items: [exercise(x)] }));
      const last = xs.length === 2 * DRILLED ? [{ ...xs.pop()!, want: 2 }] : [];
      const tip: Item[] = pack.tip ? [{ id: k.id("tip"), kind: "tip", tip: pack.tip }] : [];
      return [opens, { items: cards }, { items: tip }, ...xs.slice(0, 2), { items: build, want: 0 }, ...xs.slice(2, 3), more, ...xs.slice(3), ...last, mistake, speak([...has, ...build.map((x) => x.sentence.en)]), ...closes];
    },
    read: ({ read }) => {
      const { questions, statement } = read;
      const some = freshFirst(questions, seen, rng).slice(0, READING_QUESTIONS);
      const ask = (x: Exercise): Item => ({ id: k.id("reading"), kind: "reading", text: read, exercise: turned(x, rng) });
      const [x1, x2] = eachOnce(draw(pack.exercises)).slice(0, 2).map((x) => [exercise(x)]);
      return [
        opens,
        { items: cards },
        { items: [{ id: k.id("text"), kind: "text", text: read }, ...questions.filter((x) => some.includes(x)).map(ask), ...(statement ? [ask(statement)] : [])] },
        more,
        { items: x1 ?? [], gives: 3 },
        { items: x2 ?? [], want: 2 },
        mistake,
        ...closes,
      ];
    },
    own: ({ own }) => {
      const typed = draw(pack.exercises.filter((x) => x.kind === "fill-blank" || x.kind === "correct"), 2).map((x) => [exercise(x)]);
      // a whole message takes most of the five minutes: what else is asked gives way to it
      const long = !("frames" in own.write);
      const write: Item[] = "frames" in own.write ? own.write.frames.map((frame, n) => ({ id: k.id("frame"), kind: "frame", n, frame, own })) : [{ id: k.id("compose"), kind: "compose", own }];
      return [
        opens,
        { items: typed[0] ?? [], ...(long ? { want: 2 } : {}) },
        { items: typed[1] ?? [], want: 2 },
        mistake,
        { items: own.ask.map((card) => ({ id: k.id("ask"), kind: "ask", card })) },
        long && more.gives ? { items: more.items, want: 1 } : more,
        ...closes,
        { items: [...write, { id: k.id("compare"), kind: "compare", own }, { id: k.id("tell"), kind: "tell", own }] },
      ];
    },
  };
  const heardFirst = parts.hear !== undefined && (part === "talk" || part === "hear");
  return inTime(of[part](parts), PACES[pack.level] || heardFirst ? FULL : Infinity);
}
