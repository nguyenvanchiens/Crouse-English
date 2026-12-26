"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Check, Snail, Volume2, X } from "lucide-react";
import type { OwnText } from "@/lib/own-text";
import type { Answer, Graded, Item } from "@/lib/practice";
import { speak, speakIfEnglish } from "@/lib/sound";

/* What the questions of a quick practice are built from: a title, a speaker, options, a bubble, a box to type in. */

/** What a screen that is played, said or written asks of the session. */
export interface Desk {
  /** on to the next screen */
  next: () => void;
  check: () => void;
  /** don't know: the answer is shown */
  giveUp: () => void;
  /** can't listen right now: from here on it is read. `reading`: it was said before */
  readInstead: () => void;
  reading: boolean;
  /** a line of the conversation was heard to its end */
  heard: (line: number) => void;
  /** what the part leaves behind (see lib/part-marks) */
  mark: (mark: string) => void;
  /** what the learner wrote in this lesson, kept at every key */
  own: OwnText;
  write: (own: OwnText) => void;
}

export interface ItemViewProps {
  item: Item;
  answer: Answer | null;
  graded: Graded | null;
  onAnswer: (a: Answer | null) => void;
  /** Enter in a text box: check */
  onEnter: () => void;
  tts: boolean;
  stt: boolean;
  british: boolean;
  desk: Desk;
}
/** The same, of one kind. */
export type ViewOf<K extends Item["kind"]> = ItemViewProps & { item: Extract<Item, { kind: K }> };

/** typing in a box: the session's keys (digits, Enter) leave it alone */
export const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;

export function ItemTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl short:text-xl">{children}</h2>;
}

/** Reads a text aloud, or plays what it is told to (`onPlay`). */
export function Speaker({ text, label, big = false, slow = false, onPlay }: { text: string; label: string; big?: boolean; slow?: boolean; onPlay?: () => void }) {
  return (
    <button
      type="button"
      onClick={() => (onPlay ? onPlay() : speak(text, slow ? { rate: 0.5 } : undefined))}
      aria-label={label}
      className={`grid shrink-0 place-items-center rounded-2xl border-[2.5px] border-ink shadow-[0_4px_0_0_var(--color-ink)] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)] ${
        big ? "size-24 bg-tangerine short:size-16" : slow ? "size-14 bg-card short:size-11" : "size-12 bg-sky-deep short:size-10"
      }`}
    >
      {slow ? <Snail className="size-6" aria-hidden /> : <Volume2 className={big ? "size-11 short:size-8" : "size-6"} aria-hidden />}
    </button>
  );
}

type OptionState = "idle" | "picked" | "right" | "wrong" | "dim";

/** The tick and the cross of answers that stand two by two: on the corner, off the words. */
const CORNER = "absolute -right-2 -top-2.5 size-7 rounded-full border-2 border-ink p-0.5 text-ink";
export const OPTION_TONE: Record<OptionState, string> = {
  idle: "border-ink bg-card shadow-[0_4px_0_0_var(--color-ink)] hover:bg-sky active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)]",
  picked: "translate-y-[2px] border-ink bg-sky-deep shadow-[0_2px_0_0_var(--color-ink)]",
  right: "border-leaf bg-leaf-soft shadow-[0_4px_0_0_var(--color-leaf)]",
  wrong: "practice-shake border-tangerine-deep bg-tangerine-soft shadow-[0_4px_0_0_var(--color-tangerine-deep)]",
  dim: "border-ink/25 bg-card text-ink-soft shadow-none",
};

/** How wide a letter is against its height, in the fonts of the site; "businesswoman" has wide ones. */
const LETTER = 0.58;
/** The size at which the longest word of a text is as wide as its box (the nearest `@container`), less `beside` rem that is taken: no letter leaves the box. */
export const fitting = (text: string, beside: number) =>
  ({ "--fit": `calc((100cqw - ${beside}rem) / ${(LETTER * Math.max(...text.split(/[\s-]+/).map((w) => w.length))).toFixed(2)})` }) as CSSProperties;

/** Options to pick one of: digits pick them on a keyboard; English ones are read when picked. */
export function Options({
  options,
  notes,
  answerIndex,
  value,
  graded,
  onPick,
  speakText,
  grid = false,
  lang,
}: {
  options: string[];
  /** under each, what it means */
  notes?: readonly string[];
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
    // short answers stand two by two on a low phone, where the last of four would lie under the footer
    <ul className={`grid gap-3 short:gap-2 ${grid ? "sm:grid-cols-2 [@media(max-height:640px)]:grid-cols-2" : "short:grid-cols-2"}`}>
      {options.map((o, i) => {
        const st = stateOf(i);
        return (
          <li key={i} data-right={st === "right" || undefined} className="@container scroll-mb-3 scroll-mt-3">
            <button
              type="button"
              disabled={graded !== null}
              aria-pressed={value === i}
              onClick={() => choose(i)}
              className={`relative flex min-h-14 w-full items-center gap-3 rounded-2xl border-[2.5px] px-4 py-3 text-left text-lg font-semibold transition-[transform,box-shadow,background-color] duration-150 disabled:cursor-default short:min-h-12 short:py-2 short:text-base ${OPTION_TONE[st]}`}
            >
              <kbd aria-hidden className="hidden size-7 shrink-0 place-items-center rounded-lg border-2 border-current font-sans text-sm opacity-60 sm:grid">
                {i + 1}
              </kbd>
              <span className="min-w-0 flex-1">
                <span lang={lang} style={fitting(o, 2.4)} className="text-[length:min(1.125rem,var(--fit))] short:text-[length:min(1rem,var(--fit))]">{o}</span>
                {notes && <span className="block text-sm font-medium text-ink-soft">{notes[i]}</span>}
              </span>
              {st === "right" && <Check className={grid ? `${CORNER} bg-leaf` : "size-6 shrink-0 text-leaf"} strokeWidth={3} aria-label="đáp án đúng" />}
              {st === "wrong" && <X className={grid ? `${CORNER} bg-tangerine-deep` : "size-6 shrink-0 text-tangerine-deep"} strokeWidth={3} aria-label="bạn chọn sai" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The prompt a question is about, in a bubble. */
export function Bubble({ children, lang }: { children: ReactNode; lang?: string }) {
  return (
    <div lang={lang} className="relative rounded-2xl border-[2.5px] border-ink bg-card px-5 py-4 font-display text-2xl font-bold leading-snug short:px-4 short:py-2 short:text-xl">
      {children}
    </div>
  );
}

/** A box to type English in. Enter checks; in a text of several lines (`lines`) it starts a new one. */
export function TextBox({
  value,
  onChange,
  onEnter,
  disabled,
  label,
  placeholder,
  multiline = false,
  lines,
  tone,
}: {
  value: string;
  onChange: (v: string) => void;
  onEnter: () => void;
  disabled: boolean;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  lines?: number;
  tone: string;
}) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => {
    // a phone opens its keyboard only for a tap: focusing here helps a keyboard, and does nothing harmful on a phone
    if (window.matchMedia("(pointer: fine)").matches) ref.current?.focus({ preventScroll: true });
  }, []);
  const tall = multiline || lines !== undefined;
  // as high as what is written: a third line would be out of sight
  useEffect(() => {
    const box = ref.current;
    if (!box || !tall) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`;
  }, [value, tall]);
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
      if (e.key === "Enter" && !e.shiftKey && !lines) {
        e.preventDefault();
        onEnter();
      }
    },
    className: `w-full rounded-2xl border-[2.5px] bg-card px-4 py-3 font-sans text-xl disabled:opacity-100 short:py-2 ${tone}`,
  };
  return tall ? <textarea rows={lines ?? 2} {...common} /> : <input type="text" enterKeyHint="done" {...common} />;
}

export const boxTone = (graded: Graded | null) => (graded === null ? "border-ink" : graded.ok ? "border-leaf bg-leaf-soft" : "border-tangerine-deep bg-tangerine-soft");
