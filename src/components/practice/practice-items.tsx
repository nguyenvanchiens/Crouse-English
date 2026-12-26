"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Lightbulb, Volume2, X } from "lucide-react";
import type { Exercise } from "@/content/types";
import { play } from "@/lib/farm-sfx";
import { sentenceTiles, type Answer, type Graded, type PackTip, type PackWord } from "@/lib/practice";
import { chipText, shuffleAvoidingAnswer } from "@/lib/scoring";
import { speak, speakIfEnglish } from "@/lib/sound";
import { fillGap } from "@/components/ui/blank-sentence";
import { Rich } from "@/components/ui/rich";
import { SoundsWhole } from "@/components/ui/sounds-whole";
import { SpriteView } from "@/components/ui/sprite";
import { ExerciseTitle } from "./exercise-title";
import { boxTone, Bubble, fitting, ItemTitle, Options, OPTION_TONE, Speaker, TextBox, typing, type ItemViewProps, type ViewOf } from "./item-ui";
import { sayItem } from "./item-sound";
import { AskView, CompareView, ComposeView, FrameView, LinesView, MicButton, ReadingView, SaidView, SceneView, TellView, TextView } from "./part-items";
import { useMic } from "./use-mic";

/*
 * The questions of a quick-practice session, one component per kind. Each reports the learner's answer so far
 * (null while there is none) and shows right and wrong once the session has checked it (`graded`). Pairs and
 * speech check themselves: they report only once played out.
 */

/** A word's syllables, the stressed one marked, as the lessons show them. */
function Syllables({ word }: { word: PackWord }) {
  if (!word.syl) return null;
  return (
    <p aria-hidden className="font-display text-xl font-semibold text-ink-soft short:text-base">
      {word.syl.map((s, i) => (
        <span key={i}>
          {i > 0 && <span className="px-0.5 text-ink/30">·</span>}
          <span className={i === word.st ? "font-extrabold text-tangerine-ink" : ""}>{s}</span>
        </span>
      ))}
    </p>
  );
}

/** A longer tip is told when it is of use: after a wrong answer. */
const TIP_LETTERS = 60;

/** A new word: heard, seen with its stress and meaning, and its example, before it is asked. */
export function TeachView({ word }: { word: PackWord }) {
  const tip = word.tip && word.tip.length <= TIP_LETTERS ? word.tip : null;
  return (
    <div className="mx-auto w-full max-w-md">
      <p className="inline-flex items-center rounded-full border-2 border-ink bg-sun px-3 py-0.5 text-sm font-extrabold uppercase tracking-wide">Từ mới</p>
      <div className="clay mt-3 flex flex-col items-center p-6 text-center sm:p-8 short:flex-row short:gap-5 short:p-4 short:text-left">
        <div className="flex shrink-0 items-center gap-5 short:gap-3">
          {/* a number is its own picture, in the letters of the site */}
          {word.img ? (
            <SpriteView of={word.img} className="practice-pop size-24 shrink-0 min-[22rem]:size-28 short:size-16" />
          ) : (
            word.pic && <span aria-hidden className="practice-pop font-display text-7xl font-extrabold leading-none short:text-5xl">{word.pic}</span>
          )}
          <Speaker text={word.w} label={`Nghe từ ${word.w}`} big />
        </div>
        {/* the word is as wide as this at most: beside the picture and the button when the phone is held sideways */}
        <div className="mt-4 w-full @container short:mt-0 short:w-auto short:min-w-0 short:flex-1" style={fitting(word.w, 0)}>
          <p lang="en" className="font-display text-[length:min(3rem,var(--fit))] font-extrabold leading-none short:text-[length:min(2.25rem,var(--fit))]">{word.w}</p>
          <div className="mt-2 flex flex-wrap items-baseline justify-center gap-x-3 short:justify-start">
            <Syllables word={word} />
            <p className="text-lg text-ink-soft">{word.ipa}</p>
          </div>
          <p className="mt-3 font-display text-2xl font-bold short:mt-1 short:text-xl">{word.vi}</p>
        </div>
      </div>
      {word.ex && (
        <button
          type="button"
          onClick={() => speak(word.ex!)}
          className="mt-4 flex w-full items-start gap-3 rounded-2xl border-2 border-ink/15 bg-card p-4 text-left hover:bg-sky short:mt-3 short:p-3"
        >
          <Volume2 className="mt-1 size-5 shrink-0 text-tangerine-deep" aria-hidden />
          <span>
            <span className="sr-only">Nghe câu ví dụ: </span>
            <span lang="en" className="block font-semibold">{word.ex}</span>
            {word.exVi && <span className="block text-ink-soft">{word.exVi}</span>}
          </span>
        </button>
      )}
      {/* only where there is room for it: the word itself comes first */}
      {tip && <p className="-mb-4 mt-3 hidden px-4 text-sm text-ink-soft [@media(min-height:44rem)]:block">Mẹo: {tip}</p>}
    </div>
  );
}

/** Key points on the card itself; the rest are in the lesson, and behind "Xem mẹo". */
const CARD_POINTS = 3;

/** The lesson's grammar point: its key points, an example to hear and a common mistake. */
export function TipCard({ tip, all = false }: { tip: PackTip; all?: boolean }) {
  return (
    <>
      <h2 className="font-display text-2xl font-extrabold leading-tight short:text-xl">{tip.title}</h2>
      <ul className="mt-3 space-y-2.5 short:mt-2 short:space-y-1">
        {(all ? tip.points : tip.points.slice(0, CARD_POINTS)).map((p) => (
          <li key={p} className="flex gap-2.5">
            <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-tangerine" />
            <span className="min-w-0"><Rich text={p} /></span>
          </li>
        ))}
      </ul>
      {tip.example && (
        <button type="button" onClick={() => speak(tip.example!.en)} className="mt-4 flex w-full items-start gap-3 rounded-2xl border-2 border-ink/15 bg-card p-3 text-left hover:bg-sky short:mt-2 short:p-2">
          <Volume2 className="mt-1 size-5 shrink-0 text-tangerine-deep" aria-hidden />
          <span>
            <span className="sr-only">Nghe câu ví dụ: </span>
            <span lang="en" className="block font-semibold">{tip.example.en}</span>
            <span className="block text-ink-soft">{tip.example.vi}</span>
          </span>
        </button>
      )}
      {tip.mistake && (
        <dl className="mt-3 space-y-1 rounded-2xl bg-sky px-4 py-3 short:mt-2 short:py-2">
          <div className="flex gap-2">
            <dt><X className="mt-0.5 size-5 text-tangerine-deep" strokeWidth={3} aria-label="Câu sai:" /></dt>
            <dd className="text-ink-soft line-through decoration-tangerine-deep">{tip.mistake.wrong}</dd>
          </div>
          <div className="flex gap-2">
            <dt><Check className="mt-0.5 size-5 text-leaf" strokeWidth={3} aria-label="Câu đúng:" /></dt>
            <dd className="font-semibold">{tip.mistake.right}</dd>
          </div>
        </dl>
      )}
    </>
  );
}

/** The grammar point before the first exercise asks about it. */
export function TipView({ tip }: { tip: PackTip }) {
  return (
    <div className="mx-auto w-full max-w-xl">
      <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-leaf-soft px-3 py-0.5 text-sm font-extrabold uppercase tracking-wide">
        <Lightbulb className="size-4" aria-hidden />
        Mẹo của bài
      </p>
      <div className="clay mt-3 p-5 sm:p-7 short:p-4">
        <TipCard tip={tip} />
      </div>
    </div>
  );
}

export function WordChoiceView({ item, answer, graded, onAnswer, tts }: ItemViewProps) {
  if (item.kind !== "meaning" && item.kind !== "recall" && item.kind !== "listen" && item.kind !== "hear") return null;
  const value = answer?.kind === "choice" ? answer.index : null;
  const w = item.word;
  const pick = (i: number) => onAnswer({ kind: "choice", index: i });
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      {item.kind === "meaning" && (
        <>
          <ItemTitle>Chọn nghĩa đúng</ItemTitle>
          <div className="flex items-center gap-4 @container" style={fitting(w.w, 4.5)}>
            {tts && <Speaker text={w.w} label={`Nghe từ ${w.w}`} />}
            <div>
              <p lang="en" className="font-display text-[length:min(2.25rem,var(--fit))] font-extrabold leading-none short:text-[length:min(1.875rem,var(--fit))]">{w.w}</p>
              <p className="mt-1 text-ink-soft">{w.ipa}</p>
            </div>
          </div>
          <Options options={item.options} answerIndex={item.answer} value={value} graded={graded} onPick={pick} grid />
        </>
      )}
      {item.kind === "recall" && (
        <>
          <ItemTitle>Từ tiếng Anh nào nghĩa là</ItemTitle>
          <Bubble>
            {w.img && <SpriteView of={w.img} className="mr-3 inline-block! size-14 align-middle short:size-10" />}
            {w.pic && <span aria-hidden className="mr-3 align-middle font-display text-4xl font-extrabold short:text-2xl">{w.pic}</span>}“{w.vi}”
          </Bubble>
          <Options options={item.options} answerIndex={item.answer} value={value} graded={graded} onPick={pick} speakText={(o) => o} grid lang="en" />
        </>
      )}
      {(item.kind === "listen" || item.kind === "hear") && (
        <>
          <ItemTitle>{item.kind === "hear" ? "Nghe rồi chọn nghĩa của từ" : "Nghe rồi chọn từ bạn nghe thấy"}</ItemTitle>
          <div className="flex items-center justify-center gap-4 py-2 short:justify-start short:py-0">
            <Speaker text={w.w} label="Nghe lại" big />
            <Speaker text={w.w} label="Nghe chậm" slow />
          </div>
          {!tts && <p className="text-center text-ink-soft">Máy chưa đọc to được: từ cần nghe là <strong lang="en">{w.w}</strong>.</p>}
          <Options options={item.options} answerIndex={item.answer} value={value} graded={graded} onPick={pick} grid lang={item.kind === "listen" ? "en" : undefined} />
        </>
      )}
    </div>
  );
}

/**
 * Words and meanings to match: a right pair turns green and stays, a wrong one shakes. The side tapped first is
 * the question, so its word is the one mixed up, and the only one that counts as wrong.
 */
export function PairsView({ item, graded, onAnswer }: ItemViewProps) {
  const pairs = item.kind === "pairs" ? item.pairs : [];
  const [left] = useState(() => shuffleOrder(pairs.length));
  const [right] = useState(() => shuffleOrder(pairs.length));
  const [pickL, setPickL] = useState<number | null>(null);
  const [pickR, setPickR] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [miss, setMiss] = useState<[number, number] | null>(null);
  const missed = useRef(new Set<string>());
  const report = useRef(onAnswer);
  useEffect(() => {
    report.current = onAnswer;
  });

  const tryPair = (l: number | null, r: number | null, askedFirst: number | null) => {
    if (l === null || r === null) return;
    setPickL(null);
    setPickR(null);
    if (l === r) {
      play("pop");
      const next = [...matched, l];
      setMatched(next);
      if (next.length === pairs.length) setTimeout(() => report.current({ kind: "pairs", missed: [...missed.current] }), 300);
    } else {
      play("wrong");
      if (askedFirst !== null) missed.current.add(pairs[askedFirst].key);
      setMiss([l, r]);
      setTimeout(() => setMiss(null), 450);
    }
  };
  const tapL = (i: number) => {
    if (matched.includes(i)) return;
    speak(pairs[i].word.w, { accent: pairs[i].word.gb ? "GB" : "US" });
    setPickL(i);
    tryPair(i, pickR, pickR);
  };
  const tapR = (i: number) => {
    if (matched.includes(i)) return;
    setPickR(i);
    tryPair(pickL, i, pickL);
  };
  const taps = useRef({ tapL, tapR });
  useEffect(() => {
    taps.current = { tapL, tapR };
  });
  useEffect(() => {
    if (graded) return;
    // a keyboard: 1–5 the words, then 6–9 and 0 the meanings
    const onKey = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey || !/^\d$/.test(e.key)) return;
      const k = e.key === "0" ? 10 : Number(e.key);
      if (k <= pairs.length) taps.current.tapL(left[k - 1]);
      else if (k <= pairs.length * 2) taps.current.tapR(right[k - pairs.length - 1]);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [graded, left, right, pairs.length]);

  const tone = (side: "l" | "r", i: number) => {
    if (matched.includes(i)) return "border-leaf/50 bg-leaf-soft text-ink-soft shadow-none";
    if (miss && (side === "l" ? miss[0] : miss[1]) === i) return OPTION_TONE.wrong;
    if ((side === "l" ? pickL : pickR) === i) return OPTION_TONE.picked;
    return OPTION_TONE.idle;
  };
  const cell = "flex h-full min-h-14 w-full items-center gap-2 rounded-2xl border-[2.5px] px-3 py-2 text-left text-lg font-semibold transition-[transform,box-shadow,background-color] duration-150 short:min-h-11 short:text-base";
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>Ghép từ với nghĩa của nó</ItemTitle>
      {/* two lists sharing the rows of one grid, so a meaning on two lines keeps its row level with the words */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-3 short:gap-y-2" style={{ gridTemplateRows: `repeat(${pairs.length}, auto)` }}>
        <ul className="row-span-full grid grid-rows-subgrid" aria-label="Từ tiếng Anh">
          {left.map((i, k) => (
            <li key={i} className="@container" style={fitting(pairs[i].word.w, 1.85)}>
              <button type="button" lang="en" disabled={matched.includes(i) || graded !== null} aria-pressed={pickL === i} onClick={() => tapL(i)} className={`${cell} ${tone("l", i)}`}>
                <kbd aria-hidden className="hidden size-6 shrink-0 place-items-center rounded-md border-2 border-current font-sans text-xs opacity-50 sm:grid">{k + 1}</kbd>
                <span className="text-[length:min(1.125rem,var(--fit))] short:text-[length:min(1rem,var(--fit))]">{pairs[i].word.w}</span>
              </button>
            </li>
          ))}
        </ul>
        <ul className="row-span-full grid grid-rows-subgrid" aria-label="Nghĩa tiếng Việt">
          {right.map((i, k) => (
            <li key={i}>
              <button type="button" disabled={matched.includes(i) || graded !== null} aria-pressed={pickR === i} onClick={() => tapR(i)} className={`${cell} ${tone("r", i)}`}>
                <kbd aria-hidden className="hidden size-6 shrink-0 place-items-center rounded-md border-2 border-current font-sans text-xs opacity-50 sm:grid">{(k + pairs.length + 1) % 10}</kbd>
                {pairs[i].word.vi}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p role="status" className="sr-only">{`Đã ghép ${matched.length}/${pairs.length} cặp`}</p>
    </div>
  );
}

function shuffleOrder(n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** The meaning and the sound: type the word. */
export function SpellView({ item, answer, graded, onAnswer, onEnter, tts }: ItemViewProps) {
  if (item.kind !== "spell") return null;
  const w = item.word;
  const value = answer?.kind === "text" ? answer.value : "";
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>Viết từ tiếng Anh</ItemTitle>
      <div className="flex items-center gap-4">
        {tts && <Speaker text={w.w} label="Nghe từ cần viết" />}
        <Bubble>“{w.vi}”</Bubble>
      </div>
      <p className="text-ink-soft">
        {w.ipa} · bắt đầu bằng <strong lang="en" className="text-ink">“{w.w[0]}”</strong>, {w.w.length} chữ cái
      </p>
      <TextBox value={value} onChange={(v) => onAnswer(v.trim() ? { kind: "text", value: v } : null)} onEnter={onEnter} disabled={graded !== null} label="Từ tiếng Anh" placeholder="Gõ từ tiếng Anh" tone={boxTone(graded)} />
    </div>
  );
}

/**
 * A question of tiles. A word under the bar at the bottom is not seen, so where there is less room everything stands
 * closer and the tiles are a little smaller (still 44 px high).
 */
const TILES = [
  "mx-auto flex w-full max-w-xl flex-col gap-(--apart) [--apart:1.25rem] [--side:0.875rem] [--tile:3rem]",
  // a phone
  "max-sm:[@media(min-height:44.01rem)_and_(max-height:50rem)]:[--apart:0.75rem] max-sm:[@media(min-height:44.01rem)_and_(max-height:50rem)]:[--side:0.75rem] max-sm:[@media(min-height:44.01rem)_and_(max-height:50rem)]:[--tile:2.75rem]",
  // a low window, and on a low phone what is over the tiles is smaller, too
  "[@media(max-height:44rem)]:[--apart:0.5rem] [@media(max-height:44rem)]:[--side:0.625rem] [@media(max-height:44rem)]:[--tile:2.75rem] max-sm:[@media(max-height:44rem)]:[&_h2]:text-xl",
  // a phone held sideways: the sentence is written beside the question
  "short:min-[32rem]:grid short:min-[32rem]:max-w-none short:min-[32rem]:grid-cols-2 short:min-[32rem]:grid-rows-[auto_1fr] short:min-[32rem]:items-start",
].join(" ");
/** The lines the sentence is written on: under each row of tiles but the last, in the gap before the next one. */
const RULED =
  "[--row:calc(var(--tile)_+_0.5rem)] bg-[repeating-linear-gradient(to_bottom,transparent_0_calc(var(--row)_-_4px),color-mix(in_srgb,var(--color-ink)_10%,transparent)_calc(var(--row)_-_4px)_calc(var(--row)_-_2.5px),transparent_calc(var(--row)_-_2.5px)_var(--row))] bg-origin-content bg-clip-content";
/** A word just placed, in an order that takes more rows than the box shows: its row comes into sight, and nothing else moves. */
const intoSight = (tile: HTMLElement | null) => {
  tile?.parentElement?.scrollTo({ top: tile.offsetTop });
};

/**
 * Tiles to build a sentence from. Nothing jumps: a picked tile leaves its place empty, and the box is from the start as
 * high as the right sentence (`right`) needs. The tiles in it are a little narrower, so that most other orders fit, too.
 */
function Tiles({ tiles, right, graded, onAnswer, endMark }: { tiles: string[]; right: string[]; graded: Graded | null; onAnswer: (a: Answer | null) => void; endMark?: string | null }) {
  // the session shows each question afresh (keyed by its id), so the tiles start empty
  const [picked, setPicked] = useState<number[]>([]);
  /** its first words are out of sight, over the edge of the box */
  const [above, setAbove] = useState(false);
  const set = (next: number[]) => {
    setPicked(next);
    onAnswer(next.length ? { kind: "tiles", words: next.map((i) => tiles[i]) } : null);
  };
  const chip = "min-h-(--tile) min-w-11 rounded-xl border-[2.5px] font-display text-lg font-semibold transition-[transform,box-shadow] duration-100 short:text-base";
  const wide = "px-(--side)";
  const lock = graded !== null;
  return (
    <>
      <div
        role="group"
        aria-label="Câu của bạn"
        className={`relative rounded-2xl border-[2.5px] border-dashed p-2 short:min-[32rem]:col-start-2 short:min-[32rem]:row-span-2 short:min-[32rem]:row-start-1 ${
          lock ? (graded.ok ? "border-leaf bg-leaf-soft" : "border-tangerine-deep bg-tangerine-soft") : "border-ink/40 bg-card"
        }`}
      >
        {/* the right sentence, not seen: it holds the room, and its last mark where it belongs */}
        <div aria-hidden className="invisible flex flex-wrap gap-2">
          {right.map((t, i) => (
            <span key={i} className={`${chip} ${wide}`}>
              {t}
            </span>
          ))}
          {endMark && <span className="visible ml-auto self-end px-1 font-display text-2xl font-bold text-ink-soft">{endMark}</span>}
        </div>
        <div onScroll={(e) => setAbove(e.currentTarget.scrollTop > 0)} className={`absolute inset-0 flex flex-wrap content-start gap-2 overflow-y-auto overflow-x-hidden p-2 ${RULED}`}>
          {picked.length === 0 && <p className="flex min-h-(--tile) items-center px-1 text-ink-soft">Chạm các từ theo đúng thứ tự</p>}
          {picked.map((i, k) => (
            <button
              key={i}
              ref={intoSight}
              type="button"
              lang="en"
              disabled={lock}
              onClick={() => set(picked.filter((_, j) => j !== k))}
              aria-label={`${tiles[i]}, chạm để bỏ ra`}
              className={`${chip} practice-pop border-ink bg-sun px-[calc(var(--side)_-_2px)] shadow-[0_3px_0_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none disabled:shadow-none`}
            >
              {tiles[i]}
            </button>
          ))}
        </div>
        {above && <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-3 rounded-t-[0.8rem] bg-linear-to-b from-ink/30" />}
      </div>
      <div role="group" aria-label="Các từ để chọn" className="flex flex-wrap justify-center gap-2 short:min-[32rem]:col-span-2">
        {tiles.map((t, i) =>
          picked.includes(i) ? (
            <span key={i} aria-hidden className={`${chip} ${wide} border-ink/15 bg-ink/10 text-transparent`}>
              {t}
            </span>
          ) : (
            <button
              key={i}
              type="button"
              lang="en"
              disabled={lock}
              onClick={() => {
                set([...picked, i]);
                speakIfEnglish(t);
              }}
              className={`${chip} ${wide} border-ink bg-card shadow-[0_3px_0_0_var(--color-ink)] hover:bg-sky active:translate-y-0.5 active:shadow-none disabled:opacity-60`}
            >
              {t}
            </button>
          ),
        )}
      </div>
    </>
  );
}

/** The meaning: build the English sentence from tiles. */
export function BuildView({ item, graded, onAnswer }: ItemViewProps) {
  if (item.kind !== "build") return null;
  return (
    <div className={`${TILES} max-sm:[@media(max-height:44rem)]:[&>h2+div]:px-4 max-sm:[@media(max-height:44rem)]:[&>h2+div]:py-1.5 max-sm:[@media(max-height:44rem)]:[&>h2+div]:text-xl`}>
      <ItemTitle>Dịch câu này sang tiếng Anh</ItemTitle>
      <Bubble>{item.sentence.vi}</Bubble>
      <Tiles tiles={item.tiles} right={sentenceTiles(item.sentence.en)} graded={graded} onAnswer={onAnswer} />
    </div>
  );
}

/** A sentence to say aloud: the microphone listens once; the session checks what it heard. */
export function SpeakView({ item, graded, onAnswer }: ViewOf<"speak">) {
  const mic = useMic((heard) => onAnswer({ kind: "speech", heard }));
  const s = item.sentence;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>Đọc to câu này</ItemTitle>
      <div className="flex items-center gap-4">
        <Speaker text={s.en} label="Nghe câu mẫu" />
        <div>
          {graded?.heard ? (
            <p lang="en" className="font-display text-2xl font-bold leading-snug short:text-xl">
              {graded.heard.map((h, i) => (
                <span key={i} className={h.matched ? "text-leaf-ink" : "text-tangerine-ink underline decoration-wavy"}>
                  {h.word}{" "}
                </span>
              ))}
            </p>
          ) : (
            <p lang="en" className="font-display text-2xl font-bold leading-snug short:text-xl">{s.en}</p>
          )}
          <p className="text-ink-soft">{s.vi}</p>
        </div>
      </div>
      {graded === null && <MicButton listening={mic.listening} onPress={mic.start} />}
      <p role="status" className="min-h-6 text-center font-semibold text-tangerine-ink">{mic.problem}</p>
    </div>
  );
}

/** A sentence with a gap; `shown`: the word put in it. */
function GapSentence({ prompt, shown }: { prompt: string; shown: string | null }) {
  const [before, after = ""] = prompt.split("___");
  return (
    <>
      <SoundsWhole>{before}</SoundsWhole>
      <span className={`ml-1 inline-block min-w-16 border-b-[3px] border-ink px-1 text-center ${/^[.,!?;:]/.test(after) ? "" : "mr-1"} ${shown ? "rounded-t-md bg-sun-soft" : ""}`}>
        {shown ?? <span className="sr-only">chỗ trống</span>}
      </span>
      <SoundsWhole>{after}</SoundsWhole>
    </>
  );
}
/** The word in the gap: the right one once checked, before that the one picked. */
const inGap = (options: readonly string[], right: number, picked: number | null, graded: Graded | null): string | null => (graded ? options[right] : picked !== null ? options[picked] : null);

/** A word in its own sentence, the sentence's meaning beside it: which one goes there. */
function GapView({ item, answer, graded, onAnswer }: ViewOf<"gap">) {
  const value = answer?.kind === "choice" ? answer.index : null;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>Chọn từ đúng để điền vào chỗ trống</ItemTitle>
      <div>
        <Bubble lang="en">
          <GapSentence prompt={item.prompt} shown={inGap(item.options, item.answer, value, graded)} />
        </Bubble>
        {item.word.exVi && <p className="mt-2 px-1 text-pretty text-ink-soft">{item.word.exVi}</p>}
      </div>
      <Options options={item.options} answerIndex={item.answer} value={value} graded={graded} onPick={(i) => onAnswer({ kind: "choice", index: i })} speakText={(o) => fillGap(item.prompt, o)} grid lang="en" />
    </div>
  );
}

function ExerciseChoice({ x, answer, graded, onAnswer, tts }: { x: Extract<Exercise, { kind: "multiple-choice" | "listen-choose" }> } & Pick<ItemViewProps, "answer" | "graded" | "onAnswer" | "tts">) {
  const value = answer?.kind === "choice" ? answer.index : null;
  const pick = (i: number) => onAnswer({ kind: "choice", index: i });
  if (x.kind === "listen-choose") {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
        <ExerciseTitle>{x.question ?? "Nghe rồi chọn nghĩa đúng"}</ExerciseTitle>
        <div className="flex items-center justify-center gap-4 short:justify-start">
          <Speaker text={x.audioText} label="Nghe lại" big />
          <Speaker text={x.audioText} label="Nghe chậm" slow />
        </div>
        {(!tts || graded) && (
          <p className="rounded-2xl bg-card px-4 py-3 text-center">
            {tts ? "Câu vừa nghe: " : "Máy chưa đọc to được. Câu gốc: "}
            <strong lang="en">{x.audioText}</strong>
          </p>
        )}
        <Options options={x.options} answerIndex={x.answer} value={value} graded={graded} onPick={pick} />
      </div>
    );
  }
  const gapped = x.prompt.includes("___");
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ExerciseTitle>{gapped ? "Chọn từ đúng để điền vào chỗ trống" : "Chọn đáp án đúng"}</ExerciseTitle>
      <Bubble lang={gapped ? "en" : undefined}>
        {gapped ? (
          <GapSentence prompt={x.prompt} shown={inGap(x.options, x.answer, value, graded)} />
        ) : (
          <SoundsWhole>{x.prompt}</SoundsWhole>
        )}
      </Bubble>
      <Options
        options={x.options}
        answerIndex={x.answer}
        value={value}
        graded={graded}
        onPick={pick}
        speakText={gapped ? (o) => fillGap(x.prompt, o) : (o) => o}
        grid={x.options.every((o) => o.length <= 18)}
      />
    </div>
  );
}

/** One of the lesson's own exercises. */
export function ExerciseView(props: ViewOf<"exercise">) {
  const { item, answer, graded, onAnswer, onEnter, tts, british } = props;
  const x = item.exercise;
  if (item.of) return <SaidView {...props} onHear={(slow) => void sayItem(item, { tts, british, slow })} />;
  switch (x.kind) {
    case "multiple-choice":
    case "listen-choose":
      return <ExerciseChoice x={x} answer={answer} graded={graded} onAnswer={onAnswer} tts={props.tts} />;
    case "reorder":
      return <ReorderExercise words={x.words} vi={x.meaning?.vi} graded={graded} onAnswer={onAnswer} />;
    case "fill-blank": {
      const [before, after = ""] = x.prompt.split("___");
      const value = answer?.kind === "text" ? answer.value : "";
      return (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
          <ExerciseTitle>Điền từ còn thiếu</ExerciseTitle>
          <Bubble lang="en">
            <SoundsWhole>{before}</SoundsWhole>
            <span className={`ml-1 inline-block min-w-16 border-b-[3px] border-ink px-1 text-center text-tangerine-ink ${/^[.,!?;:]/.test(after) ? "" : "mr-1"}`}>{value.trim() || "…"}</span>
            <SoundsWhole>{after}</SoundsWhole>
          </Bubble>
          <TextBox value={value} onChange={(v) => onAnswer(v.trim() ? { kind: "text", value: v } : null)} onEnter={onEnter} disabled={graded !== null} label="Từ còn thiếu" placeholder="Gõ từ còn thiếu" tone={boxTone(graded)} />
        </div>
      );
    }
    case "correct":
      return <CorrectExercise wrong={x.wrong} graded={graded} onAnswer={onAnswer} onEnter={onEnter} />;
  }
}

/** `vi`: what the sentence means, for words that make more than one. */
function ReorderExercise({ words, vi, graded, onAnswer }: { words: string[]; vi?: string; graded: Graded | null; onAnswer: (a: Answer | null) => void }) {
  const right = words.map((w, i) => chipText(w, i === 0));
  const [tiles] = useState(() => shuffleAvoidingAnswer(words).map((i) => right[i]));
  const endMark = /[?!.]$/.exec(words[words.length - 1])?.[0] ?? null;
  return (
    <div className={TILES}>
      <ExerciseTitle>{endMark === "?" ? "Sắp xếp thành câu hỏi đúng" : "Sắp xếp thành câu đúng"}</ExerciseTitle>
      {vi && <p className="mt-[calc(var(--apart)*-0.6)] text-lg [@media(max-height:44rem)]:text-base">Câu cần xếp: “{vi}”</p>}
      <Tiles tiles={tiles} right={right} graded={graded} onAnswer={onAnswer} endMark={endMark} />
    </div>
  );
}

function CorrectExercise({ wrong, graded, onAnswer, onEnter }: { wrong: string; graded: Graded | null; onAnswer: (a: Answer | null) => void; onEnter: () => void }) {
  // the learner edits the wrong sentence rather than retyping it; an unchanged sentence is no answer yet
  const [text, setText] = useState(wrong);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ExerciseTitle>Câu này có một lỗi: sửa lại cho đúng</ExerciseTitle>
      <p className="flex items-start gap-2 rounded-2xl border-2 border-dashed border-tangerine-deep bg-tangerine-soft px-4 py-3 short:py-2">
        <X className="mt-1 size-5 shrink-0 text-tangerine-deep" strokeWidth={3} aria-label="Câu sai:" />
        <span lang="en" className="font-display text-xl font-bold">{wrong}</span>
      </p>
      <TextBox
        value={text}
        onChange={(v) => {
          setText(v);
          onAnswer(v.trim() && v.trim() !== wrong.trim() ? { kind: "text", value: v } : null);
        }}
        onEnter={onEnter}
        disabled={graded !== null}
        label="Câu đã sửa"
        multiline
        tone={boxTone(graded)}
      />
    </div>
  );
}

/** The view for an item. */
export function ItemView(props: ItemViewProps) {
  const { item } = props;
  switch (item.kind) {
    case "teach":
      return <TeachView word={item.word} />;
    case "tip":
      return <TipView tip={item.tip} />;
    case "meaning":
    case "recall":
    case "listen":
    case "hear":
      return <WordChoiceView {...props} />;
    case "gap":
      return <GapView {...props} item={item} />;
    case "pairs":
      return <PairsView {...props} />;
    case "spell":
      return <SpellView {...props} />;
    case "build":
      return <BuildView {...props} />;
    case "speak":
      return <SpeakView {...props} item={item} />;
    case "exercise":
      return <ExerciseView {...props} item={item} />;
    case "scene":
      return <SceneView {...props} item={item} />;
    case "lines":
      return <LinesView {...props} item={item} />;
    case "text":
      return <TextView {...props} item={item} />;
    case "reading": {
      const x = item.exercise;
      const byOptions = x.kind === "multiple-choice" || x.kind === "listen-choose";
      return (
        <ReadingView {...props} item={item}>
          {byOptions ? undefined : <ExerciseView {...props} item={{ id: item.id, kind: "exercise", exercise: x, key: x.id }} />}
        </ReadingView>
      );
    }
    case "ask":
      return <AskView {...props} item={item} />;
    case "frame":
      return <FrameView {...props} item={item} />;
    case "compose":
      return <ComposeView {...props} item={item} />;
    case "compare":
      return <CompareView {...props} item={item} />;
    case "tell":
      return <TellView {...props} item={item} />;
  }
}
