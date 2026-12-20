"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Mic, X } from "lucide-react";
import { COLLEAGUES, MEETING } from "@/content/office";
import { STAND_PARTS, STAND_PART_NAMES, STAND_PAY, STAND_TIPS, type StandPart } from "@/content/standup";
import type { OfficeDay } from "@/lib/farm";
import { standChoices, standQuestion, standupOf } from "@/lib/farm-office";
import { matchSpeech } from "@/lib/scoring";
import { listenOnce, speak, useSpeechSupport } from "@/lib/speech";
import { MIC_ERRORS } from "./farm-meeting";
import { SayButton } from "./farm-parts";
import { onSheetArt, personFrames, sheetArt } from "./sheet-art";

/** Anna, the team lead, as she stands on the farm: a still picture, three times as big */
function LeadFace() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(() => sheetArt() !== null);
  useEffect(() => onSheetArt(() => setReady(true)), []);
  useEffect(() => {
    const c = ref.current;
    const img = personFrames("anna")?.down[0];
    if (!c || !img) return;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    // head and shoulders: the top of the figure, the legs left below the frame
    ctx.drawImage(img, Math.round((c.width - img.width) / 2), 3);
  }, [ready]);
  return (
    <span className="grid size-14 shrink-0 place-items-end overflow-hidden rounded-full border-2 border-ink bg-sky">
      <canvas ref={ref} width={34} height={36} className="h-[54px] w-[51px] [image-rendering:pixelated]" aria-hidden />
    </span>
  );
}

/**
 * The daily stand-up: the team lead asks yesterday, today and blockers in turn. For each, a note of the
 * learner's day in Vietnamese, three English lines to pick from (a wrong one says why and costs nothing), and
 * the right one to say out loud, which pays a little more; saying it is never needed to go on.
 */
export function StandupPanel({
  office,
  onPick,
  onMiss,
  onSay,
  onSayMiss,
}: {
  office: OfficeDay;
  /** a part answered right: at the first pick or not */
  onPick: (part: StandPart, first: boolean) => void;
  onMiss: () => void;
  /** a part's line said: heard by the browser, or by the learner's word where it cannot listen */
  onSay: (part: StandPart, self: boolean) => void;
  onSayMiss: () => void;
}) {
  const day = office.day;
  const lead = COLLEAGUES.anna;
  const firstOpen = STAND_PARTS.findIndex((p) => !office.stand[p]);
  const [step, setStep] = useState<number>(firstOpen < 0 ? STAND_PARTS.length : firstOpen);
  const [tried, setTried] = useState<Record<string, number[]>>({});
  const over = step >= STAND_PARTS.length;
  const part = STAND_PARTS[Math.min(step, STAND_PARTS.length - 1)];
  const question = over ? standupOf(day).reply : standQuestion(day, part);

  // the lead's line is heard as the step opens, as on a call
  useEffect(() => {
    speak(question.en);
  }, [question.en]);
  // a new step starts at the top of the dialog, where the lead's question is
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    root.current?.closest(".overflow-y-auto")?.scrollTo({ top: 0 });
  }, [step]);

  return (
    <div ref={root} className="space-y-3">
      <p className="text-sm text-ink-soft">
        Họp đầu ngày: trả lời 3 câu của trưởng nhóm. Chọn đúng +{STAND_PAY.pickFirst.coins} xu, đọc to thêm +{STAND_PAY.say.coins} xu.
      </p>
      {/* the three parts: done, open, still to come; a done one can be opened again */}
      <ol className="grid grid-cols-3 gap-1.5" aria-label="Các phần của buổi họp">
        {STAND_PARTS.map((p, i) => {
          const done = !!office.stand[p];
          const here = !over && i === step;
          return (
            <li key={p}>
              <button
                type="button"
                disabled={!done && !here}
                aria-current={here ? "step" : undefined}
                onClick={() => setStep(i)}
                className={`flex min-h-10 w-full items-center justify-center gap-1 rounded-full border-2 px-2 text-xs font-bold sm:text-sm ${
                  here ? "border-ink bg-sun" : done ? "border-ink bg-[#c9f0c4]" : "border-ink/30 bg-card text-ink-soft"
                }`}
              >
                {done && <Check className="size-4 shrink-0" aria-hidden />}
                <span lang="en">{STAND_PART_NAMES[p].en}</span>
                <span className="sr-only">
                  {" "}
                  · {STAND_PART_NAMES[p].vi}
                  {done ? " (xong)" : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* the lead speaks */}
      <div className="flex items-end gap-2">
        <LeadFace />
        <div className="min-w-0 flex-1 rounded-2xl rounded-bl-sm border-2 border-ink bg-card p-3">
          <p className="text-xs font-bold text-ink-soft">
            <span lang="en">{lead.name}</span> · <span lang="en">{lead.role}</span>
          </p>
          <div className="mt-0.5 flex items-start gap-2">
            <p lang="en" className="flex-1 font-semibold leading-snug">
              {question.en}
            </p>
            <SayButton text={question.en} label={`Nghe ${lead.name} nói`} />
          </div>
          <p className="mt-0.5 text-sm text-ink-soft">{question.vi}</p>
        </div>
      </div>

      {over ? (
        <Wrap office={office} onAgain={() => setStep(0)} />
      ) : (
        <Step
          key={part}
          office={office}
          part={part}
          tried={tried[part] ?? []}
          onTry={(k, ok) => {
            const mine = tried[part] ?? [];
            setTried({ ...tried, [part]: [...mine, k] });
            if (ok) onPick(part, mine.length === 0);
            else onMiss();
          }}
          onSay={(self) => onSay(part, self)}
          onSayMiss={onSayMiss}
          onNext={() => setStep(step + 1)}
        />
      )}
    </div>
  );
}

/** one part: the learner's note, the three lines, then the right one to say */
function Step({
  office,
  part,
  tried,
  onTry,
  onSay,
  onSayMiss,
  onNext,
}: {
  office: OfficeDay;
  part: StandPart;
  tried: number[];
  onTry: (k: number, ok: boolean) => void;
  onSay: (self: boolean) => void;
  onSayMiss: () => void;
  onNext: () => void;
}) {
  const day = office.day;
  const line = standupOf(day)[part].right;
  const choices = standChoices(day, part);
  const done = !!office.stand[part];
  const said = office.standSaid.includes(part);
  const last = part === STAND_PARTS[STAND_PARTS.length - 1];
  /** the right line picked just now (not a part done before, opened again) */
  const [justPicked, setJustPicked] = useState(false);

  return (
    <div className="space-y-3">
      <p className="rounded-2xl border-2 border-dashed border-ink/40 bg-sun-soft px-3 py-2 text-sm">
        <span className="font-bold">📝 Ghi chú của bạn:</span> {line.vi}
      </p>
      <fieldset>
        <legend className="font-display text-lg font-bold">
          Your answer · <span className="font-semibold">Bạn nói:</span>
        </legend>
        <ul className="mt-2 space-y-2">
          {choices.map((c, k) => {
            const shown = tried.includes(k) || (done && c.ok);
            return (
              <li key={k}>
                <button
                  type="button"
                  disabled={done || tried.includes(k)}
                  onClick={() => {
                    if (!c.ok) speak(c.en);
                    else setJustPicked(true);
                    onTry(k, c.ok);
                  }}
                  className={`flex min-h-12 w-full items-start gap-2 rounded-2xl border-2 border-ink px-4 py-2.5 text-left font-semibold ${
                    shown ? (c.ok ? "bg-[#c9f0c4]" : "bg-[#ffd6d0]") : "bg-card enabled:hover:bg-sun-soft disabled:opacity-70"
                  }`}
                >
                  {shown && (c.ok ? <Check className="mt-0.5 size-5 shrink-0" aria-label="Đúng" /> : <X className="mt-0.5 size-5 shrink-0" aria-label="Chưa đúng" />)}
                  <span lang="en">{c.en}</span>
                </button>
                {shown && !c.ok && c.why && <p className="mt-1 px-2 text-sm font-semibold">{c.why}</p>}
              </li>
            );
          })}
        </ul>
      </fieldset>

      {done && <SayIt text={line.en} said={said} scrollIn={justPicked} onSay={onSay} onMiss={onSayMiss} />}
      {done && (
        <button type="button" onClick={onNext} className={`btn w-full ${said ? "btn-primary" : "border-2 border-ink bg-card"}`}>
          {last ? "Finish · Xong buổi họp →" : `Next: ${STAND_PART_NAMES[STAND_PARTS[STAND_PARTS.indexOf(part) + 1]].en} →`}
        </button>
      )}
    </div>
  );
}

/** the right line, to say out loud: the browser listens where it can, else the learner says it and marks it */
function SayIt({ text, said, scrollIn, onSay, onMiss }: { text: string; said: boolean; scrollIn: boolean; onSay: (self: boolean) => void; onMiss: () => void }) {
  const { stt } = useSpeechSupport();
  const [heard, setHeard] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const match = heard !== null ? matchSpeech(text, heard) : null;
  // the line to say comes into view as it appears after a pick, under the lines picked from
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!scrollIn) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [scrollIn]);
  const record = () => {
    setErr(null);
    setHeard(null);
    setBusy(true);
    listenOnce({
      onResult: (t) => {
        setHeard(t);
        if (said) return;
        if (matchSpeech(text, t).percent >= MEETING.pass) onSay(false);
        else onMiss();
      },
      onError: (code) => setErr(MIC_ERRORS[code] ?? "Chưa nghe được, thử lại nhé."),
      onEnd: () => setBusy(false),
    });
  };
  return (
    <div ref={box} className="scroll-mb-16 rounded-2xl border-2 border-ink bg-card p-3">
      <p className="text-sm font-bold">
        🎤 Say it · Đọc to câu của bạn {said && <Check className="inline size-4 align-[-2px]" aria-label="đã đọc" />}
      </p>
      <div className="mt-1 flex items-start gap-2">
        <p lang="en" className="flex-1 text-lg font-semibold leading-snug">
          {match
            ? match.words.map((w, i) => (
                <span key={i} className={`rounded px-0.5 ${w.matched ? "bg-[#c9f0c4]" : "bg-[#ffd6d0] underline decoration-wavy"}`}>
                  {w.word}
                  {!w.matched && <span className="sr-only"> (chưa rõ)</span>}{" "}
                </span>
              ))
            : text}
        </p>
        <SayButton text={text} label="Nghe mẫu" />
      </div>
      {stt ? (
        <button type="button" disabled={busy} onClick={record} className="btn btn-primary mt-2 inline-flex w-full items-center justify-center gap-2">
          <Mic className="size-5" aria-hidden /> {busy ? "Listening… · Đang nghe…" : said ? "Say it again · Nói lại" : "Speak · Bấm rồi nói"}
        </button>
      ) : (
        <button type="button" disabled={said} onClick={() => onSay(true)} className="btn btn-primary mt-2 w-full">
          {said ? "Đã đọc ✓" : `I said it · Mình đã đọc (+${STAND_PAY.saySelf.coins} xu)`}
        </button>
      )}
      <div role="status" className="mt-1 text-sm">
        {err && <p className="font-semibold">{err}</p>}
        {match && (
          <p className="font-semibold">
            Khớp {match.percent}%. {match.percent >= MEETING.pass ? "Rõ lắm! 👏" : "Gần được rồi, nghe mẫu rồi thử lại nhé."}
          </p>
        )}
      </div>
    </div>
  );
}

/** the stand-up given: the learner's three lines to hear again, and the patterns behind them */
function Wrap({ office, onAgain }: { office: OfficeDay; onAgain: () => void }) {
  const s = standupOf(office.day);
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border-2 border-ink bg-[#c9f0c4] p-3">
        <p className="text-sm font-bold">✅ Your stand-up · Phần của bạn hôm nay</p>
        <ul className="mt-2 space-y-1.5">
          {STAND_PARTS.map((p) => (
            <li key={p} className="flex items-start gap-2">
              <span className="w-16 shrink-0 pt-1.5 text-xs font-bold text-ink-soft" lang="en">
                {STAND_PART_NAMES[p].en}
              </span>
              <p lang="en" className="flex-1 pt-1 font-semibold leading-snug">
                {s[p].right.en}
                {office.standSaid.includes(p) && <span className="ml-1 text-sm" aria-label="đã đọc to">🎤</span>}
              </p>
              <SayButton text={s[p].right.en} label="Nghe câu này" />
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl border-2 border-ink bg-card p-3">
        <p className="text-sm font-bold">💡 Stand-up patterns · Mẫu câu</p>
        <ul className="mt-1 space-y-1 text-sm">
          {STAND_TIPS.map((t) => (
            <li key={t.part}>
              <span lang="en" className="font-semibold">
                {t.en}
              </span>{" "}
              <span className="text-ink-soft">({t.vi})</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-ink-soft">Mai có buổi họp mới. Muốn luyện nói lại thì bấm từng phần ở trên.</p>
      <button type="button" onClick={onAgain} className="btn w-full border-2 border-ink bg-card">
        Practise again · Luyện lại từ đầu
      </button>
    </div>
  );
}
