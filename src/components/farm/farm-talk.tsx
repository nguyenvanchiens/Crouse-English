"use client";

import { useState } from "react";
import { Check, RotateCcw, Volume2, X } from "lucide-react";
import { ITEMS } from "@/content/farm";
import { NOTEBOOK, WORD_GROUPS, notebookWord, type TalkLine } from "@/content/farm-talk";
import type { OrderLine } from "@/lib/farm";
import { speak } from "@/lib/speech";
import { shuffled } from "@/lib/test-draw";
import { SayButton } from "./farm-parts";

/** the dice of the handlers (never called while rendering) */
const rand = () => Math.random();

/** a reply to pick: whether it fits now, what it does when it does, and why it does not when it does not */
export interface Choice extends TalkLine {
  ok: boolean;
  act: "give" | "later" | null;
  why?: string;
}

/** a conversation with an order's customer, from what they said to how they took the reply */
export interface Talk {
  slot: number;
  orderId: string;
  from: string;
  greeting: TalkLine;
  order: TalkLine;
  lines: OrderLine[];
  choices: Choice[];
  /** the replies tried so far, by index */
  tried: number[];
  /** what the customer said to the last reply */
  answer: TalkLine | null;
  done: boolean;
}

/**
 * Talking to a customer: what they said (to hear again, with its meaning on request), what their order needs
 * against the barn, and three replies to pick from. A wrong reply says why and leaves the others to try.
 */
export function TalkPanel({ talk, barn, onPick, onClose }: { talk: Talk; barn: Record<string, number>; onPick: (k: number) => void; onClose: () => void }) {
  const [showVi, setShowVi] = useState(false);
  const said = `${talk.greeting.en} ${talk.order.en}`.trim();
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-ink bg-sun-soft p-4">
        <div className="flex items-start gap-3">
          <p lang="en" className="flex-1 text-lg font-semibold leading-snug">
            {said}
          </p>
          <SayButton text={said} label={`Nghe ${talk.from} nói`} />
        </div>
        {showVi && <p className="mt-2 text-ink-soft">{`${talk.greeting.vi} ${talk.order.vi}`.trim()}</p>}
        <button type="button" onClick={() => setShowVi((v) => !v)} className="mt-2 min-h-9 text-sm font-semibold underline underline-offset-4">
          {showVi ? "Ẩn nghĩa" : "Xem nghĩa"}
        </button>
        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Hàng khách cần, so với kho">
          {talk.lines.map((l) => {
            const have = barn[l.item] ?? 0;
            const item = ITEMS[l.item];
            return (
              <li key={l.item} className={`rounded-full border-2 border-ink px-3 py-1 text-sm font-bold ${have >= l.qty ? "bg-[#c9f0c4]" : "bg-card"}`}>
                <span aria-hidden>{item.emoji}</span> <span lang="en">{l.qty === 1 ? item.en : item.plural}</span>: {Math.min(have, l.qty)}/{l.qty}
                {have >= l.qty && <Check className="ml-1 inline size-4" aria-label="đủ" />}
              </li>
            );
          })}
        </ul>
      </div>

      <fieldset>
        <legend className="font-display text-lg font-bold">Bạn trả lời:</legend>
        <ul className="mt-2 space-y-2">
          {talk.choices.map((c, k) => {
            const tried = talk.tried.includes(k);
            return (
              <li key={k}>
                <button
                  type="button"
                  disabled={talk.done || tried}
                  onClick={() => onPick(k)}
                  className={`flex min-h-12 w-full items-start gap-2 rounded-2xl border-2 border-ink px-4 py-2.5 text-left font-semibold ${
                    tried ? (c.ok ? "bg-[#c9f0c4]" : "bg-[#ffd6d0]") : "bg-card hover:bg-sun-soft disabled:opacity-70"
                  }`}
                >
                  {tried && (c.ok ? <Check className="mt-0.5 size-5 shrink-0" aria-label="Đúng" /> : <X className="mt-0.5 size-5 shrink-0" aria-label="Chưa hợp" />)}
                  <span lang="en">{c.en}</span>
                </button>
                {tried && (
                  <p className="mt-1 px-2 text-sm">
                    <span className="text-ink-soft">{c.vi}</span>
                    {!c.ok && c.why && <span className="mt-0.5 block font-semibold">{c.why}</span>}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      {talk.answer && (
        <div className="rounded-2xl border-2 border-ink bg-card p-3" role="status">
          <div className="flex items-start gap-2">
            <p className="flex-1">
              <span className="font-bold">{talk.from}:</span> <span lang="en">{talk.answer.en}</span>
            </p>
            <SayButton text={talk.answer.en} label="Nghe lại" />
          </div>
          <p className="text-sm text-ink-soft">{talk.answer.vi}</p>
        </div>
      )}
      {talk.done && (
        <button type="button" onClick={onClose} className="btn btn-primary w-full">
          Tạm biệt 👋
        </button>
      )}
    </div>
  );
}

interface Review { ids: string[]; k: number; options: string[]; picked: string | null; score: number }

/** four meanings for a word: its own and three from the other words learned */
function optionsFor(id: string, learned: string[]): string[] {
  const w = notebookWord(id)!;
  const others = shuffled(
    [...new Set(learned.map((x) => notebookWord(x)!.vi).filter((vi) => vi !== w.vi))],
    rand,
  ).slice(0, 3);
  return shuffled([w.vi, ...others], rand);
}

/**
 * The notebook: every word found on the farm, by kind, to hear again; the words still to find show as locks,
 * with how to find them. With four words or more, a quick review: hear a word, pick its meaning.
 */
export function NotebookPanel({ words }: { words: Record<string, number> }) {
  const learned = NOTEBOOK.filter((w) => w.id in words).map((w) => w.id);
  const [review, setReview] = useState<Review | null>(null);

  const start = () => {
    const ids = shuffled(learned, rand).slice(0, 10);
    setReview({ ids, k: 0, options: optionsFor(ids[0], learned), picked: null, score: 0 });
    speak(notebookWord(ids[0])!.en);
  };
  const pick = (o: string) => {
    if (!review || review.picked) return;
    const right = o === notebookWord(review.ids[review.k])!.vi;
    setReview({ ...review, picked: o, score: review.score + (right ? 1 : 0) });
  };
  const next = () => {
    if (!review) return;
    const k = review.k + 1;
    if (k >= review.ids.length) return setReview({ ...review, k });
    setReview({ ...review, k, options: optionsFor(review.ids[k], learned), picked: null });
    speak(notebookWord(review.ids[k])!.en);
  };

  if (review) {
    const finished = review.k >= review.ids.length;
    if (finished)
      return (
        <div className="space-y-4 text-center">
          <p className="font-display text-3xl font-extrabold">
            Đúng {review.score}/{review.ids.length}
          </p>
          <p className="text-ink-soft">{review.score === review.ids.length ? "Nhớ hết cả rồi, giỏi quá!" : "Từ nào sai, lần sau gặp trên nông trại để ý thêm nhé."}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={start} className="btn btn-primary">
              <RotateCcw className="size-5" aria-hidden /> Ôn lượt khác
            </button>
            <button type="button" onClick={() => setReview(null)} className="btn btn-ghost bg-card">
              Về sổ tay
            </button>
          </div>
        </div>
      );
    const w = notebookWord(review.ids[review.k])!;
    return (
      <div className="space-y-4">
        <p className="text-sm font-semibold text-ink-soft">
          Từ {review.k + 1}/{review.ids.length} · đúng {review.score}
        </p>
        <div className="flex items-center gap-3">
          <p lang="en" className="font-display text-4xl font-extrabold">
            {w.en}
          </p>
          <SayButton text={w.en} label={`Nghe ${w.en}`} />
        </div>
        <p className="font-semibold">Nghĩa là gì?</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {review.options.map((o) => {
            const isRight = o === w.vi;
            const state = review.picked ? (isRight ? "bg-[#c9f0c4]" : o === review.picked ? "bg-[#ffd6d0]" : "bg-card") : "bg-card hover:bg-sun-soft";
            return (
              <li key={o}>
                <button type="button" disabled={!!review.picked} onClick={() => pick(o)} className={`min-h-12 w-full rounded-2xl border-2 border-ink px-4 py-2 text-left font-semibold ${state}`}>
                  {o}
                </button>
              </li>
            );
          })}
        </ul>
        {review.picked && (
          <button type="button" onClick={next} className="btn btn-primary w-full">
            {review.k + 1 < review.ids.length ? "Từ tiếp theo" : "Xem kết quả"}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-soft">
          Đã có <strong className="text-ink">{learned.length}</strong>/{NOTEBOOK.length} từ. Gặp thứ gì mới trên nông trại, từ đó tự vào sổ. Bấm vào một từ để nghe.
        </p>
        <button type="button" onClick={start} disabled={learned.length < 4} className="btn btn-primary disabled:opacity-60">
          Ôn nhanh
        </button>
      </div>
      {learned.length < 4 && <p className="text-sm text-ink-soft">Có từ 4 từ trở lên là ôn được.</p>}
      {WORD_GROUPS.map((g) => {
        const list = NOTEBOOK.filter((w) => w.group === g.group);
        const have = list.filter((w) => w.id in words).length;
        return (
          <section key={g.group} aria-labelledby={`nb-${g.group}`}>
            <h3 id={`nb-${g.group}`} className="flex items-baseline justify-between gap-2 font-display text-lg font-bold">
              {g.title}
              <span className="text-sm font-semibold text-ink-soft">
                {have}/{list.length}
              </span>
            </h3>
            {have < list.length && <p className="text-xs text-ink-soft">{g.hint}</p>}
            {/* the words found, as cards to hear; those still to find, small and faded after them */}
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {list.filter((w) => w.id in words).map((w) => (
                  <li key={w.id}>
                    <button
                      type="button"
                      onClick={() => speak(w.en)}
                      aria-label={`${w.en}, ${w.vi}. Bấm để nghe`}
                      className="flex h-full min-h-14 w-full items-center gap-2 rounded-2xl border-2 border-ink bg-card p-2 text-left hover:bg-sun-soft"
                    >
                      <span aria-hidden className="text-2xl">
                        {w.emoji}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span lang="en" className="block font-bold leading-tight [overflow-wrap:anywhere]">
                          {w.en}
                        </span>
                        <span className="block break-words text-xs leading-tight text-ink-soft">{w.vi}</span>
                      </span>
                      <Volume2 className="hidden size-4 shrink-0 text-ink-soft sm:block" aria-hidden />
                    </button>
                  </li>
              ))}
            </ul>
            {have < list.length && (
              <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={`${list.length - have} từ chưa mở`}>
                {list.filter((w) => !(w.id in words)).map((w) => (
                  <li key={w.id} title="Chưa mở" className="grid size-10 place-items-center rounded-xl border-2 border-dashed border-ink/30 text-xl opacity-50 grayscale">
                    <span aria-hidden>{w.emoji}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
