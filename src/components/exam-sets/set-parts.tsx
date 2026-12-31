"use client";

import { useState, type ReactNode } from "react";
import { Check, Lightbulb, LoaderCircle, Pause, Play, RotateCcw, Snail, Square, Volume2 } from "lucide-react";
import { AskAi } from "@/components/ask-ai";
import { KeepWords } from "@/components/keep-words";
import { StepExercise } from "@/components/lesson/step-exercise";
import { StepTask, type TaskProgress } from "@/components/lesson/step-task";
import { GlossNote } from "@/components/practice/part-items";
import { SpeakingTimer } from "@/components/speaking-timer";
import { useStorySound } from "@/components/stories/use-story-sound";
import { GlossWords } from "@/components/ui/gloss-words";
import type { DrillPart } from "@/content/exam-sets/types";
import type { Level } from "@/content/types";
import { EMPTY_SHEET, isSheetItem, type SheetState } from "@/lib/answer-sheet";
import { AI_EXAM, askToExamine } from "@/lib/ask-ai";
import type { LinesSound, PartPage, ReadPage, TalkPage, WritePage } from "@/lib/exam-set-page";
import type { ExerciseProgress } from "@/lib/lesson-draft";
import { speak } from "@/lib/sound";
import { AnswerSheet } from "./answer-sheet";
import { useLines, type Lines } from "./use-lines";

/*
 * The parts of a set of exam practice, a screen each. `saved`: where the learner was in it, as the part itself kept it.
 */

type Of<K extends PartPage["kind"]> = Extract<PartPage, { kind: K }>;
interface PartProps<P> {
  part: P;
  level: Level;
  /** it was done before, or just now */
  done: boolean;
  saved: unknown;
  onSave: (saved: unknown) => void;
  onDone: () => void;
}

const CARD = "clay p-4 sm:p-7";
const nothing = () => undefined;
/** What has just been shown is where a keyboard or a screen reader goes on from: the button that showed it is gone. */
const focusOn = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** A recording heard whole, as in the exam: a button, how far it is, and slower for who needs it. */
function Recording({ sound }: { sound: LinesSound }) {
  const s = useStorySound(sound, 0, nothing);
  const { source, playing, second, seconds, slow } = s;
  const Icon = source === "loading" ? LoaderCircle : source === "none" ? RotateCcw : playing ? Pause : Play;
  const label = source === "loading" ? "Đang tải tiếng" : source === "none" ? "Tải lại tiếng" : playing ? "Dừng" : second > 0 ? "Nghe tiếp" : "Nghe";
  return (
    <div className="sticky top-2 z-20 flex items-center gap-3 rounded-[1.25rem] border-[2.5px] border-ink bg-card px-3 py-2 shadow-[0_4px_0_0_var(--color-ink)]">
      <button type="button" aria-label={label} disabled={source === "loading"} onClick={() => (source === "none" ? s.retry() : playing ? s.stop() : s.play())} className="grid size-12 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-tangerine transition-transform active:translate-y-0.5">
        <Icon className={`size-6 ${source === "loading" ? "animate-spin" : ""} ${Icon === Play || Icon === Pause ? "fill-ink" : ""}`} strokeWidth={2.5} aria-hidden />
      </button>
      <div className="min-w-0 flex-1">
        <div aria-hidden className="h-3 overflow-hidden rounded-full border-2 border-ink bg-card">
          <div className="h-full bg-tangerine" style={{ width: `${Math.min(100, (100 * second) / seconds)}%` }} />
        </div>
        <p className="mt-1 text-sm font-medium tabular-nums text-ink-soft">{source === "none" ? "Chưa tải được tiếng" : `${clock(second)} / ${clock(seconds)}`}</p>
      </div>
      <button type="button" onClick={s.turnSlow} aria-pressed={slow} aria-label="Nghe chậm" title="Nghe chậm" className={`grid size-11 shrink-0 place-items-center rounded-xl border-2 border-ink ${slow ? "bg-sun" : "bg-card hover:bg-sky"}`}>
        <Snail className="size-6" aria-hidden />
      </button>
    </div>
  );
}

const isSheet = (x: unknown): x is SheetState => typeof x === "object" && x !== null && "given" in x && "checked" in x;

/** Two people speak under one name ("Recording 2"): their lines are told apart by a dash. */
const twoIn = (lines: Of<"listen">["lines"], who?: string) => new Set(lines.filter((l) => l.who === who).map((l) => l.voice)).size > 1;

function ListenView({ part, saved, onSave, onDone }: PartProps<Of<"listen">>) {
  const sheet = isSheet(saved) ? saved : EMPTY_SHEET;
  const items = part.items.filter(isSheetItem);
  return (
    <div className="space-y-6">
      <p className="text-ink-soft">Đọc câu hỏi trước rồi mới bấm nghe. {part.once ? "Đoạn này trong đề thi chỉ được nghe một lần." : "Nghe hai lần, lần đầu chọn, lần sau soát lại."} Lời chỉ hiện ra khi đã chấm bài.</p>
      <Recording sound={part.sound} />
      <div className={CARD}>
        <AnswerSheet items={items} state={sheet} onChange={onSave} onChecked={onDone} />
      </div>
      {sheet.checked && (
        <section aria-labelledby="said-title" className={CARD}>
          <h3 id="said-title" className="font-display text-xl font-extrabold">Lời đoạn nghe</h3>
          <p className="mt-1 text-ink-soft">Nghe thêm một lần, vừa nghe vừa nhìn chữ, để ý chỗ có đáp án.</p>
          <div className="mt-3 space-y-3">
            {part.lines.map((l, i) => (
              <div key={i}>
                {l.who && l.who !== part.lines[i - 1]?.who && <p lang="en" className="font-display font-extrabold">{l.who}</p>}
                <p lang="en" className="text-lg leading-relaxed">{twoIn(part.lines, l.who) && "– "}{l.en}</p>
                <p className="text-ink-soft">{l.vi}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ReadView({ part, saved, onSave, onDone }: PartProps<ReadPage>) {
  const sheet = isSheet(saved) ? saved : EMPTY_SHEET;
  const [tapped, setTapped] = useState<{ where: string; at: number } | null>(null);
  const word = tapped ? (part.texts.flatMap((t, i) => t.paras.map((p, k) => ({ where: `${i}.${k}`, p }))).find((x) => x.where === tapped.where)?.p[tapped.at] ?? null) : null;
  return (
    <div className="space-y-6">
      <div className={`${CARD} space-y-6`}>
        {part.texts.map((t, i) => (
          <article key={i} className={i > 0 ? "border-t-2 border-ink/15 pt-5" : ""}>
            {t.title && <h3 lang="en" className="font-display text-xl font-extrabold">{t.title}</h3>}
            <div lang="en" className="mt-2 space-y-3 text-lg leading-relaxed">
              {t.paras.map((pieces, k) => {
                const where = `${i}.${k}`;
                return (
                  <p key={k}>
                    <GlossWords
                      pieces={pieces}
                      tapped={tapped?.where === where ? tapped.at : null}
                      onTap={(at) => {
                        setTapped({ where, at });
                        speak(pieces[at].t);
                      }}
                    />
                  </p>
                );
              })}
            </div>
          </article>
        ))}
        <div role="status" className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 rounded-2xl border-2 border-ink bg-card px-3 md:bottom-4">
          <GlossNote word={word} />
        </div>
      </div>
      <div className={CARD}>
        <AnswerSheet items={part.items.filter(isSheetItem)} state={sheet} onChange={onSave} onChecked={onDone} />
      </div>
    </div>
  );
}

function DrillView({ part, saved, onSave, onDone }: PartProps<DrillPart>) {
  return (
    <div className="space-y-6">
      {part.words && part.words.length > 0 && <KeepWords title="Học trước" words={part.words} />}
      <StepExercise items={part.items} saved={saved as ExerciseProgress | undefined} onProgress={onSave} onComplete={onDone} />
    </div>
  );
}

function PlayButton({ lines, from, to, children }: { lines: Lines; from: number; to?: number; children: string }) {
  const on = lines.playing === from;
  return (
    <button type="button" onClick={() => lines.play(from, to)} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-sky px-4 font-semibold hover:bg-sun-soft">
      {on ? <Square className="size-4 fill-current" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
      {on ? "Dừng" : children}
    </button>
  );
}

function Checklist({ list, checked, onToggle }: { list: string[]; checked: readonly number[]; onToggle: (i: number) => void }) {
  return (
    <fieldset>
      <legend className="font-display text-xl font-extrabold">Tự chấm</legend>
      <ul className="mt-2 space-y-1">
        {list.map((c, i) => (
          <li key={c}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-2 py-1.5 hover:bg-sun-soft">
              <input type="checkbox" checked={checked.includes(i)} onChange={() => onToggle(i)} className="mt-1 size-5 shrink-0 accent-[var(--color-leaf)]" />
              <span>{c}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-ink-soft" aria-live="polite">
        Đạt {checked.length}/{list.length}. Điều nào chưa đạt, hãy nói lại lần nữa cho đạt.
      </p>
    </fieldset>
  );
}

const Said = ({ en, id, children }: { en: string; id?: string; children?: ReactNode }) => (
  <div id={id} tabIndex={-1} className="focus-quiet rounded-2xl border-2 border-ink bg-leaf-soft px-4 py-3">
    <p lang="en" className="text-lg leading-relaxed">{en}</p>
    {children}
  </div>
);

interface Spoken {
  /** how far: of a talk 1 once it was given; of a discussion the turns answered */
  n: number;
  checked: number[];
}
const spokenOf = (x: unknown): Spoken => {
  const s = (typeof x === "object" && x !== null ? x : {}) as Partial<Spoken>;
  return { n: Number.isInteger(s.n) ? s.n! : 0, checked: Array.isArray(s.checked) ? s.checked : [] };
};
const turnedAt = (list: number[], i: number) => (list.includes(i) ? list.filter((x) => x !== i) : [...list, i]);

function Pictures({ list }: { list: TalkPage["pictures"] }) {
  if (list.length === 0) return null;
  return (
    <div className={`mb-5 grid gap-3 ${list.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {list.map((p, i) => (
        <figure key={p.src}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a drawing of the site, its size known */}
          <img src={p.src} alt={p.alt} width={800} height={450} className="w-full rounded-2xl border-[2.5px] border-ink" />
          {list.length > 1 && <figcaption className="mt-1 text-sm font-semibold text-ink-soft">Tranh {i + 1}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

function TalkView({ part, level, saved, onSave, onDone }: PartProps<TalkPage>) {
  const spoken = spokenOf(saved);
  const [seen, setSeen] = useState<readonly number[]>([]);
  const lines = useLines(part.sound, [...part.model, ...part.follow.map((f) => f.q)]);
  const given = spoken.n > 0;
  return (
    <div className="space-y-6">
      <div className={CARD}>
        <Pictures list={part.pictures} />
        <div className="rounded-2xl border-2 border-ink bg-leaf-soft px-4 py-3">
          <p className="flex items-center gap-2 font-semibold">
            <Lightbulb className="size-5" aria-hidden />
            Có thể dùng
          </p>
          <ul lang="en" className="mt-2 list-disc space-y-1 pl-6">
            {part.hints.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
        <p className="mt-4 text-lg">Ghi vài chữ làm ý, không viết cả câu. Rồi nói to bằng tiếng Anh cho tới khi hết giờ.</p>
        <SpeakingTimer ready={1} talk={part.talk} />
        {!given && (
          <button
            type="button"
            className="btn btn-ghost mt-5"
            onClick={() => {
              onSave({ ...spoken, n: 1 });
              onDone();
              focusOn("follow-title");
            }}
          >
            <Check className="size-5" aria-hidden />
            Tôi nói xong rồi
          </button>
        )}
      </div>
      {given && (
        <>
          <section aria-labelledby="follow-title" className={CARD}>
            <h3 id="follow-title" tabIndex={-1} className="focus-quiet font-display text-xl font-extrabold">Giám khảo hỏi thêm</h3>
            <p className="mt-1 text-ink-soft">Nghe câu hỏi rồi trả lời ngay, khoảng nửa phút. Sau đó mới xem.</p>
            <ol className="mt-3 space-y-4">
              {part.follow.map((f, i) => (
                <li key={f.q} className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <PlayButton lines={lines} from={part.model.length + i}>{`Nghe câu hỏi ${i + 1}`}</PlayButton>
                    {!seen.includes(i) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSeen([...seen, i]);
                          focusOn(`asked-${i}`);
                        }}
                        className="min-h-11 px-2 font-semibold underline underline-offset-4">
                        Trả lời xong, xem mẫu
                      </button>
                    )}
                  </div>
                  {seen.includes(i) && (
                    <>
                      <p id={`asked-${i}`} tabIndex={-1} lang="en" className="focus-quiet text-lg font-semibold">{f.q}</p>
                      <Said en={f.model} />
                    </>
                  )}
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="model-title" className={CARD}>
            <h3 id="model-title" className="mb-3 font-display text-xl font-extrabold">Một bài nói mẫu</h3>
            <PlayButton lines={lines} from={0} to={part.model.length - 1}>Nghe bài mẫu</PlayButton>
            <div lang="en" className="mt-3 space-y-3 text-lg leading-relaxed">
              {part.model.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
          <div className={`${CARD} space-y-6`}>
            <Checklist list={part.checklist} checked={spoken.checked} onToggle={(i) => onSave({ ...spoken, checked: turnedAt(spoken.checked, i) })} />
            <AskAi {...AI_EXAM} text={askToExamine(level, [part.task, ...part.pictures.map((p, i) => `Picture ${i + 1}: ${p.alt}`)].join("\n"))} />
          </div>
        </>
      )}
    </div>
  );
}

function DiscussView({ part, level, saved, onSave, onDone }: PartProps<Of<"discuss">>) {
  const spoken = spokenOf(saved);
  const at = Math.min(spoken.n, part.turns.length);
  /** the turn whose words are shown before they were answered */
  const [open, setOpen] = useState<number | null>(null);
  const lines = useLines(part.sound, part.turns.map((t) => t.partner));
  const over = at === part.turns.length;
  const answer = () => {
    onSave({ ...spoken, n: at + 1 });
    if (at + 1 === part.turns.length) onDone();
    focusOn(`said-${at}`);
  };
  return (
    <div className="space-y-6">
      <div className={CARD}>
        <h3 className="font-display text-xl font-extrabold">Các ý để bàn</h3>
        <ul lang="en" className="mt-2 list-disc space-y-1 pl-6 text-lg">
          {part.options.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
        <p className="mt-4 text-ink-soft">Mỗi lượt: nghe người kia nói, đáp lại thành tiếng, rồi xem một câu trả lời mẫu. Câu của bạn khác mẫu cũng được.</p>
      </div>
      <ol className="space-y-4" aria-label="Cuộc thảo luận">
        {part.turns.slice(0, at + 1).map((t, i) => {
          const done = i < at;
          return (
            <li key={i} className={`${CARD} space-y-3`}>
              <div className="flex flex-wrap items-center gap-2">
                <PlayButton lines={lines} from={i}>{done ? "Nghe lại" : "Nghe người kia nói"}</PlayButton>
                {!done && open !== i && (
                  <button type="button" onClick={() => setOpen(i)} className="min-h-11 px-2 font-semibold underline underline-offset-4">
                    Hiện chữ
                  </button>
                )}
              </div>
              {(done || open === i) && (
                <div>
                  <p lang="en" className="text-lg leading-relaxed">{t.partner}</p>
                  <p className="text-ink-soft">{t.vi}</p>
                </div>
              )}
              {done ? (
                <Said id={`said-${i}`} en={t.model} />
              ) : (
                <>
                  <p>
                    <strong>Bạn đáp lại:</strong> {t.you}
                  </p>
                  <button type="button" className="btn btn-primary" onClick={answer}>
                    <Check className="size-5" aria-hidden />
                    Tôi đáp rồi, xem mẫu
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ol>
      {over && (
        <div className={`${CARD} space-y-6`}>
          <Checklist list={part.checklist} checked={spoken.checked} onToggle={(i) => onSave({ ...spoken, checked: turnedAt(spoken.checked, i) })} />
          <AskAi {...AI_EXAM} text={askToExamine(level, part.task, part.options)} />
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setOpen(null);
              onSave({ n: 0, checked: [] });
            }}
          >
            <RotateCcw className="size-5" aria-hidden />
            Thảo luận lại từ đầu
          </button>
        </div>
      )}
    </div>
  );
}

function WriteView({ part, done, saved, onSave, onDone }: PartProps<WritePage>) {
  const { pictures, given = [], prompt, hints, model, checklist, minWords } = part;
  return (
    <div className="space-y-6">
      {(pictures.length > 0 || given.length > 0) && (
        <div className={CARD}>
          <Pictures list={pictures} />
          <div className="space-y-5">
            {given.map((g, i) => (
              <div key={i} lang="en">
                {g.title && <h3 className="font-display text-xl font-extrabold">{g.title}</h3>}
                <div className="mt-1 space-y-1.5 text-lg leading-relaxed">
                  {g.lines.map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <StepTask
        step={{ type: "task", prompt, hints, model, checklist, minWords }}
        asked={[part.task, ...pictures.map((p, i) => `Picture ${i + 1}: ${p.alt}`), ...given.flatMap((g) => [g.title ?? "", ...g.lines])].filter(Boolean).join("\n")}
        done={done}
        saved={saved as TaskProgress | undefined}
        onProgress={onSave}
        onComplete={onDone}
      />
    </div>
  );
}

export function SetPartView({ part, ...rest }: PartProps<PartPage>) {
  switch (part.kind) {
    case "listen":
      return <ListenView part={part} {...rest} />;
    case "read":
      return <ReadView part={part} {...rest} />;
    case "drill":
      return <DrillView part={part} {...rest} />;
    case "talk":
      return <TalkView part={part} {...rest} />;
    case "discuss":
      return <DiscussView part={part} {...rest} />;
    case "write":
      return <WriteView part={part} {...rest} />;
  }
}
