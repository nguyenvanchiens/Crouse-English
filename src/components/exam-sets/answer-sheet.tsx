"use client";

import { useRef } from "react";
import { Check, X } from "lucide-react";
import { answerOf, EMPTY_SHEET, groupsOf, isGiven, isRight, LETTERS, onButtons, type SheetItem, type SheetState } from "@/lib/answer-sheet";
import { play } from "@/lib/farm-sfx";

const BOX = "rounded-2xl border-[2.5px] border-ink";

/** A question's options to pick one of: `labels` on the buttons, `row` side by side. */
function Choices({ x, n: at, labels, row, value, checked, onPick }: { x: Extract<SheetItem, { kind: "multiple-choice" }>; n: number; labels: readonly string[]; row: boolean; value: number | null; checked: boolean; onPick: (n: number) => void }) {
  return (
    <fieldset disabled={checked} className={`mt-2 flex gap-2 ${row ? "flex-wrap" : "flex-col"}`}>
      <legend className="sr-only">
        Câu {at}, chọn một đáp án: <span lang="en">{x.prompt.replace("___", "______")}</span>
      </legend>
      {labels.map((label, n) => {
        const tone = checked && n === x.answer ? "bg-leaf-soft" : checked && n === value ? "bg-tangerine/25" : n === value ? "bg-sun" : "bg-card";
        return (
          <label key={label} lang="en" className={`flex min-h-11 cursor-pointer items-center gap-2 font-medium has-[:disabled]:cursor-default has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 ${BOX} ${row ? "min-w-11 justify-center px-3.5" : "px-4 py-2.5"} ${tone} ${checked ? "" : "hover:bg-sun-soft"}`}>
            <input type="radio" name={x.id} checked={value === n} onChange={() => onPick(n)} className="sr-only" aria-label={row && label.length === 1 ? `${label}: ${x.options[n]}` : undefined} />
            <span>{label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

function Prompt({ x, n, value, checked, onType }: { x: SheetItem; n: number; value: string; checked: boolean; onType: (text: string) => void }) {
  // "Gap 3" has its number already
  const number = !/^Gap \d/.test(x.prompt) && <span className="mr-2 font-extrabold tabular-nums">{n}.</span>;
  if (x.kind === "multiple-choice")
    return (
      <p lang="en" className="font-display text-lg font-bold leading-snug">
        {number}
        {x.prompt.replace("___", "______")}
      </p>
    );
  const [before, after = ""] = x.prompt.split("___");
  return (
    <p className="text-lg leading-loose">
      {number}
      {before}
      <input
        aria-label={`Câu ${n}, chỗ trống: ${x.prompt.replace("___", "______")}`}
        value={value}
        onChange={(e) => onType(e.target.value)}
        disabled={checked}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        lang="en"
        className="mx-1 inline-block w-44 max-w-full rounded-xl border-[2.5px] border-ink bg-card px-3 py-0.5 align-baseline text-lg disabled:bg-sky"
      />
      {after}
    </p>
  );
}

/** All the questions of a part at once, as on an exam's paper, marked together once asked. */
export function AnswerSheet({ items, state, onChange, onChecked }: { items: SheetItem[]; state: SheetState; onChange: (s: SheetState) => void; onChecked: () => void }) {
  const { given, checked } = state;
  const result = useRef<HTMLParagraphElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const give = (id: string, g: number | string) => onChange({ given: { ...given, [id]: g }, checked: false });
  const empty = items.filter((x) => !isGiven(x, given)).length;
  const right = items.filter((x) => isRight(x, given)).length;
  const mark = () => {
    play(right >= 0.7 * items.length ? "level" : "right");
    onChange({ given, checked: true });
    onChecked();
    requestAnimationFrame(() => result.current?.focus());
  };
  return (
    <div ref={top} tabIndex={-1} className="focus-quiet space-y-6">
      {groupsOf(items).map((g) => {
        const letters = g.list !== null && !onButtons(g.list);
        return (
          <div key={g.items[0].id} className="space-y-5">
            {letters && (
              <ol className={`space-y-2 bg-sky px-4 py-3 ${BOX}`}>
                {g.list!.map((o, i) => (
                  <li key={o} className="flex gap-3 leading-snug">
                    <span className="font-display font-extrabold">{LETTERS[i]}</span>
                    <span lang="en">{o}</span>
                  </li>
                ))}
              </ol>
            )}
            {g.items.map((x) => {
              const n = items.indexOf(x) + 1;
              const g_ = given[x.id];
              const ok = isRight(x, given);
              return (
                <div key={x.id}>
                  <Prompt x={x} n={n} value={typeof g_ === "string" ? g_ : ""} checked={checked} onType={(text) => give(x.id, text)} />
                  {x.kind === "multiple-choice" && (
                    <Choices x={x} n={n} labels={letters ? x.options.map((_, i) => LETTERS[i]) : x.options} row={g.list !== null} value={typeof g_ === "number" ? g_ : null} checked={checked} onPick={(k) => give(x.id, k)} />
                  )}
                  {checked && (
                    <div className={`mt-2 border-l-4 pl-3 ${ok ? "border-leaf" : "border-tangerine-deep"}`}>
                      <p className="flex items-start gap-1.5 font-semibold">
                        {ok ? <Check className="mt-0.5 size-5 shrink-0 text-leaf" strokeWidth={3} aria-hidden /> : <X className="mt-0.5 size-5 shrink-0" strokeWidth={3} aria-hidden />}
                        <span>
                          {ok ? "Đúng." : `Chưa đúng. Đáp án: ${letters && x.kind === "multiple-choice" ? LETTERS[x.answer] : answerOf(x)}`}
                        </span>
                      </p>
                      {x.explain && <p className="mt-0.5">{x.explain}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
      <div className="border-t-2 border-ink/15 pt-4">
        <p ref={result} tabIndex={-1} role="status" className={checked ? "focus-quiet font-display text-2xl font-extrabold" : "sr-only"}>
          {checked && `Đúng ${right}/${items.length} câu`}
        </p>
        {checked ? (
          <button
            type="button"
            className="btn btn-ghost mt-3"
            onClick={() => {
              onChange(EMPTY_SHEET);
              top.current?.focus();
            }}
          >
            Làm lại
          </button>
        ) : (
          <button type="button" className="btn btn-primary" disabled={empty === items.length} onClick={mark}>
            {empty > 0 && empty < items.length ? `Chấm bài, còn ${empty} câu trống` : "Chấm bài"}
          </button>
        )}
      </div>
    </div>
  );
}
