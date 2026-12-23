"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Check, Lightbulb, Mic, Snail, Volume2, X } from "lucide-react";
import type { Exercise } from "@/content/types";
import { play } from "@/lib/farm-sfx";
import type { Answer, Graded, Item, PackSentence, PackTip, PackWord } from "@/lib/practice";
import { chipText, shuffleAvoidingAnswer } from "@/lib/scoring";
import { listenOnce, speak, speakIfEnglish, stopSpeaking } from "@/lib/speech";
import { fillGap } from "@/components/ui/blank-sentence";
import { Rich } from "@/components/ui/rich";

/*
 * The questions of a quick-practice session, one component per kind. Each reports the learner's answer so far
 * (null while there is none) and shows right and wrong once the session has checked it (`graded`). Pairs and
 * speech check themselves: they report only once played out.
 */

export interface ItemViewProps {
  item: Item;
  answer: Answer | null;
  graded: Graded | null;
  onAnswer: (a: Answer | null) => void;
  /** Enter in a text box: check */
  onEnter: () => void;
  tts: boolean;
}

/** typing in a box: the session's keys (digits, Enter) leave it alone */
const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;

export function ItemTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl short:text-xl">{children}</h2>;
}

function Speaker({ text, label, big = false, slow = false }: { text: string; label: string; big?: boolean; slow?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => speak(text, slow ? { rate: 0.5 } : undefined)}
      aria-label={label}
      className={`grid shrink-0 place-items-center rounded-2xl border-[2.5px] border-ink shadow-[0_4px_0_0_var(--color-ink)] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)] ${
        big ? "size-24 bg-tangerine short:size-16" : slow ? "size-14 bg-card short:size-11" : "size-12 bg-sky-deep short:size-10"
      }`}
    >
      {slow ? <Snail className="size-6" aria-hidden /> : <Volume2 className={big ? "size-11 short:size-8" : "size-6"} aria-hidden />}
    </button>
  );
}

/** A word's syllables, the stressed one marked, as the lessons show them. */
function Syllables({ word }: { word: PackWord }) {
  if (!word.syl) return null;
  return (
    <p aria-hidden className="font-display text-xl font-semibold text-ink-soft short:text-base">
      {word.syl.map((s, i) => (
        <span key={i}>
          {i > 0 && <span className="px-0.5 text-ink/30">·</span>}
          <span className={i === word.st ? "font-extrabold text-tangerine-deep" : ""}>{s}</span>
        </span>
      ))}
    </p>
  );
}

/** A new word: heard, seen with its stress and meaning, and its example, before it is asked. */
export function TeachView({ word }: { word: PackWord }) {
  return (
    <div className="mx-auto w-full max-w-md">
      <p className="inline-flex items-center rounded-full border-2 border-ink bg-sun px-3 py-0.5 text-sm font-extrabold uppercase tracking-wide">Từ mới</p>
      <div className="clay mt-3 flex flex-col items-center p-6 text-center sm:p-8 short:flex-row short:gap-5 short:p-4 short:text-left">
        <div className="flex items-center gap-5 short:gap-3">
          {word.pic && <span aria-hidden className="practice-pop text-7xl leading-none short:text-5xl">{word.pic}</span>}
          <Speaker text={word.w} label={`Nghe từ ${word.w}`} big />
        </div>
        <div className="mt-4 short:mt-0">
          <p lang="en" className="font-display text-5xl font-extrabold leading-none short:text-4xl">{word.w}</p>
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

type OptionState = "idle" | "picked" | "right" | "wrong" | "dim";

const OPTION_TONE: Record<OptionState, string> = {
  idle: "border-ink bg-card shadow-[0_4px_0_0_var(--color-ink)] hover:bg-sky active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)]",
  picked: "translate-y-[2px] border-ink bg-sky-deep shadow-[0_2px_0_0_var(--color-ink)]",
  right: "border-leaf bg-leaf-soft shadow-[0_4px_0_0_var(--color-leaf)]",
  wrong: "practice-shake border-tangerine-deep bg-tangerine-soft shadow-[0_4px_0_0_var(--color-tangerine-deep)]",
  dim: "border-ink/25 bg-card text-ink-soft shadow-none",
};

/** Options to pick one of: digits pick them on a keyboard; English ones are read when picked. */
function Options({
  options,
  answerIndex,
  value,
  graded,
  onPick,
  speakText,
  grid = false,
  lang,
}: {
  options: string[];
  answerIndex: number;
  value: number | null;
  graded: Graded | null;
  onPick: (i: number) => void;
  speakText?: (option: string) => string | null;
  grid?: boolean;
  lang?: string;
}) {
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });
  const choose = (i: number) => {
    pick.current(i);
    const say = speakText?.(options[i]);
    if (say) speakIfEnglish(say);
  };
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  });
  useEffect(() => {
    if (graded) return;
    const onKey = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= options.length) {
        e.preventDefault();
        chooseRef.current(n - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [graded, options.length]);

  const stateOf = (i: number): OptionState => {
    if (!graded) return value === i ? "picked" : "idle";
    if (i === answerIndex) return "right";
    return value === i ? "wrong" : "dim";
  };
  return (
    <ul className={`grid gap-3 short:gap-2 ${grid ? "sm:grid-cols-2 short:grid-cols-2" : "short:grid-cols-2"}`}>
      {options.map((o, i) => {
        const st = stateOf(i);
        return (
          <li key={i}>
            <button
              type="button"
              disabled={graded !== null}
              aria-pressed={value === i}
              onClick={() => choose(i)}
              className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-[2.5px] px-4 py-3 text-left text-lg font-semibold transition-[transform,box-shadow,background-color] duration-150 disabled:cursor-default short:min-h-12 short:py-2 short:text-base ${OPTION_TONE[st]}`}
            >
              <kbd aria-hidden className="hidden size-7 shrink-0 place-items-center rounded-lg border-2 border-current font-sans text-sm opacity-60 sm:grid">
                {i + 1}
              </kbd>
              <span lang={lang} className="flex-1">{o}</span>
              {st === "right" && <Check className="size-6 shrink-0 text-leaf" strokeWidth={3} aria-label="đáp án đúng" />}
              {st === "wrong" && <X className="size-6 shrink-0 text-tangerine-deep" strokeWidth={3} aria-label="bạn chọn sai" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The prompt a question is about, in a bubble. */
function Bubble({ children, lang }: { children: ReactNode; lang?: string }) {
  return (
    <div lang={lang} className="relative rounded-2xl border-[2.5px] border-ink bg-card px-5 py-4 font-display text-2xl font-bold leading-snug short:px-4 short:py-2 short:text-xl">
      {children}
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
          <div className="flex items-center gap-4">
            {tts && <Speaker text={w.w} label={`Nghe từ ${w.w}`} />}
            <div>
              <p lang="en" className="font-display text-4xl font-extrabold leading-none short:text-3xl">{w.w}</p>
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
            {w.pic && <span aria-hidden className="mr-3 text-4xl align-middle short:text-2xl">{w.pic}</span>}“{w.vi}”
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
            <li key={i}>
              <button type="button" lang="en" disabled={matched.includes(i) || graded !== null} aria-pressed={pickL === i} onClick={() => tapL(i)} className={`${cell} ${tone("l", i)}`}>
                <kbd aria-hidden className="hidden size-6 shrink-0 place-items-center rounded-md border-2 border-current font-sans text-xs opacity-50 sm:grid">{k + 1}</kbd>
                {pairs[i].word.w}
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

function TextBox({
  value,
  onChange,
  onEnter,
  disabled,
  label,
  placeholder,
  multiline = false,
  tone,
}: {
  value: string;
  onChange: (v: string) => void;
  onEnter: () => void;
  disabled: boolean;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  tone: string;
}) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => {
    // a phone opens its keyboard only for a tap: focusing here helps a keyboard, and does nothing harmful on a phone
    if (window.matchMedia("(pointer: fine)").matches) ref.current?.focus({ preventScroll: true });
  }, []);
  const common = {
    ref,
    lang: "en",
    "aria-label": label,
    value,
    disabled,
    placeholder,
    autoComplete: "off",
    autoCapitalize: "off",
    autoCorrect: "off",
    spellCheck: false,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    onKeyDown: (e: ReactKeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        onEnter();
      }
    },
    className: `w-full rounded-2xl border-[2.5px] bg-card px-4 py-3 font-sans text-xl disabled:opacity-100 short:py-2 ${tone}`,
  };
  return multiline ? <textarea rows={2} {...common} /> : <input type="text" enterKeyHint="done" {...common} />;
}

const boxTone = (graded: Graded | null) => (graded === null ? "border-ink" : graded.ok ? "border-leaf bg-leaf-soft" : "border-tangerine-deep bg-tangerine-soft");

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

/** Tiles to build a sentence from: a picked tile leaves its place empty, so nothing jumps. */
function Tiles({ tiles, graded, onAnswer, endMark }: { tiles: string[]; graded: Graded | null; onAnswer: (a: Answer | null) => void; endMark?: string | null }) {
  // the session shows each question afresh (keyed by its id), so the tiles start empty
  const [picked, setPicked] = useState<number[]>([]);
  const set = (next: number[]) => {
    setPicked(next);
    onAnswer(next.length ? { kind: "tiles", words: next.map((i) => tiles[i]) } : null);
  };
  const chip =
    "min-h-12 rounded-xl border-[2.5px] px-3.5 font-display text-lg font-semibold transition-[transform,box-shadow] duration-100 short:min-h-10 short:text-base";
  const lock = graded !== null;
  return (
    <>
      <div
        role="group"
        aria-label="Câu của bạn"
        className={`flex min-h-[7.5rem] flex-wrap content-start items-start gap-2 rounded-2xl border-[2.5px] border-dashed p-3 short:min-h-16 ${
          lock ? (graded.ok ? "border-leaf bg-leaf-soft" : "border-tangerine-deep bg-tangerine-soft") : "border-ink/40 bg-card"
        } bg-[repeating-linear-gradient(to_bottom,transparent_0_3.6rem,color-mix(in_srgb,var(--color-ink)_10%,transparent)_3.6rem_3.7rem)]`}
      >
        {picked.length === 0 && <p className="px-1 py-2.5 text-ink-soft">Chạm vào các từ bên dưới theo đúng thứ tự</p>}
        {picked.map((i, k) => (
          <button
            key={i}
            type="button"
            lang="en"
            disabled={lock}
            onClick={() => set(picked.filter((_, j) => j !== k))}
            aria-label={`${tiles[i]}, chạm để bỏ ra`}
            className={`${chip} practice-pop border-ink bg-sun shadow-[0_3px_0_0_var(--color-ink)] active:translate-y-0.5 active:shadow-none disabled:shadow-none`}
          >
            {tiles[i]}
          </button>
        ))}
        {endMark && <span aria-hidden className="ml-auto self-end px-1 font-display text-2xl font-bold text-ink-soft">{endMark}</span>}
      </div>
      <div role="group" aria-label="Các từ để chọn" className="flex flex-wrap justify-center gap-2">
        {tiles.map((t, i) =>
          picked.includes(i) ? (
            <span key={i} aria-hidden className={`${chip} border-ink/15 bg-ink/10 text-transparent`}>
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
              className={`${chip} border-ink bg-card shadow-[0_3px_0_0_var(--color-ink)] hover:bg-sky active:translate-y-0.5 active:shadow-none disabled:opacity-60`}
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
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>Dịch câu này sang tiếng Anh</ItemTitle>
      <Bubble>{item.sentence.vi}</Bubble>
      <Tiles tiles={item.tiles} graded={graded} onAnswer={onAnswer} />
    </div>
  );
}

/** A sentence to say aloud: the microphone listens once; the session checks what it heard. */
export function SpeakView({ item, graded, onAnswer }: ItemViewProps) {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  if (item.kind !== "speak") return null;
  const s: PackSentence = item.sentence;
  const start = () => {
    if (listening) {
      stop.current?.();
      return;
    }
    stopSpeaking();
    setProblem(null);
    setListening(true);
    stop.current = listenOnce({
      onResult: (heard) => onAnswer({ kind: "speech", heard }),
      onError: (code) =>
        setProblem(
          code === "not-allowed" || code === "service-not-allowed"
            ? "Trình duyệt chưa cho dùng micro. Bấm “Không nói được lúc này” để bỏ qua."
            : code === "no-speech"
              ? "Chưa nghe thấy gì. Bấm micro rồi nói to, rõ hơn nhé."
              : "Chưa nghe được. Thử lại, hoặc bỏ qua câu này.",
        ),
      onEnd: () => setListening(false),
    });
  };
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>Đọc to câu này</ItemTitle>
      <div className="flex items-center gap-4">
        <Speaker text={s.en} label="Nghe câu mẫu" />
        <div>
          {graded?.heard ? (
            <p lang="en" className="font-display text-2xl font-bold leading-snug short:text-xl">
              {graded.heard.map((h, i) => (
                <span key={i} className={h.matched ? "text-leaf" : "text-tangerine-deep underline decoration-wavy"}>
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
      {graded === null && (
        <button
          type="button"
          onClick={start}
          aria-pressed={listening}
          className={`mx-auto flex min-h-16 items-center gap-3 rounded-full border-[2.5px] border-ink px-7 font-display text-xl font-bold shadow-[0_4px_0_0_var(--color-ink)] active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)] ${
            listening ? "node-ring bg-tangerine" : "bg-sky-deep hover:bg-sky"
          }`}
        >
          <Mic className="size-7" aria-hidden />
          {listening ? "Đang nghe… nói đi" : "Bấm rồi nói"}
        </button>
      )}
      <p role="status" className="min-h-6 text-center font-semibold text-tangerine-deep">{problem}</p>
    </div>
  );
}

function ExerciseChoice({ x, answer, graded, onAnswer, tts }: { x: Extract<Exercise, { kind: "multiple-choice" | "listen-choose" }> } & Omit<ItemViewProps, "item" | "onEnter">) {
  const value = answer?.kind === "choice" ? answer.index : null;
  const pick = (i: number) => onAnswer({ kind: "choice", index: i });
  if (x.kind === "listen-choose") {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
        <ItemTitle>{x.question ?? "Nghe rồi chọn nghĩa đúng"}</ItemTitle>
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
  const [before, after = ""] = x.prompt.split("___");
  const shown = graded ? x.options[x.answer] : value !== null ? x.options[value] : null;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>{gapped ? "Chọn từ đúng để điền vào chỗ trống" : "Chọn đáp án đúng"}</ItemTitle>
      <Bubble lang={gapped ? "en" : undefined}>
        {gapped ? (
          <>
            {before}
            <span className={`ml-1 inline-block min-w-16 border-b-[3px] border-ink px-1 text-center ${/^[.,!?;:]/.test(after) ? "" : "mr-1"} ${shown ? "rounded-t-md bg-sun-soft" : ""}`}>
              {shown ?? <span className="sr-only">chỗ trống</span>}
            </span>
            {after}
          </>
        ) : (
          x.prompt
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
export function ExerciseView(props: ItemViewProps) {
  const { item, answer, graded, onAnswer, onEnter } = props;
  if (item.kind !== "exercise") return null;
  const x = item.exercise;
  switch (x.kind) {
    case "multiple-choice":
    case "listen-choose":
      return <ExerciseChoice x={x} answer={answer} graded={graded} onAnswer={onAnswer} tts={props.tts} />;
    case "reorder":
      return <ReorderExercise words={x.words} graded={graded} onAnswer={onAnswer} />;
    case "fill-blank": {
      const [before, after = ""] = x.prompt.split("___");
      const value = answer?.kind === "text" ? answer.value : "";
      return (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
          <ItemTitle>Điền từ còn thiếu</ItemTitle>
          <Bubble lang="en">
            {before}
            <span className={`ml-1 inline-block min-w-16 border-b-[3px] border-ink px-1 text-center text-tangerine-deep ${/^[.,!?;:]/.test(after) ? "" : "mr-1"}`}>{value.trim() || "…"}</span>
            {after}
          </Bubble>
          <TextBox value={value} onChange={(v) => onAnswer(v.trim() ? { kind: "text", value: v } : null)} onEnter={onEnter} disabled={graded !== null} label="Từ còn thiếu" placeholder="Gõ từ còn thiếu" tone={boxTone(graded)} />
        </div>
      );
    }
    case "correct":
      return <CorrectExercise wrong={x.wrong} graded={graded} onAnswer={onAnswer} onEnter={onEnter} />;
  }
}

function ReorderExercise({ words, graded, onAnswer }: { words: string[]; graded: Graded | null; onAnswer: (a: Answer | null) => void }) {
  const [tiles] = useState(() => shuffleAvoidingAnswer(words).map((i) => chipText(words[i], i === 0)));
  const endMark = /[?!.]$/.exec(words[words.length - 1])?.[0] ?? null;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>{endMark === "?" ? "Sắp xếp thành câu hỏi đúng" : "Sắp xếp thành câu đúng"}</ItemTitle>
      <Tiles tiles={tiles} graded={graded} onAnswer={onAnswer} endMark={endMark} />
    </div>
  );
}

function CorrectExercise({ wrong, graded, onAnswer, onEnter }: { wrong: string; graded: Graded | null; onAnswer: (a: Answer | null) => void; onEnter: () => void }) {
  // the learner edits the wrong sentence rather than retyping it; an unchanged sentence is no answer yet
  const [text, setText] = useState(wrong);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 short:gap-3">
      <ItemTitle>Câu này có một lỗi: sửa lại cho đúng</ItemTitle>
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
  switch (props.item.kind) {
    case "teach":
      return <TeachView word={props.item.word} />;
    case "tip":
      return <TipView tip={props.item.tip} />;
    case "meaning":
    case "recall":
    case "listen":
    case "hear":
      return <WordChoiceView {...props} />;
    case "pairs":
      return <PairsView {...props} />;
    case "spell":
      return <SpellView {...props} />;
    case "build":
      return <BuildView {...props} />;
    case "speak":
      return <SpeakView {...props} />;
    case "exercise":
      return <ExerciseView {...props} />;
  }
}
