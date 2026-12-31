"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import type { Course, PlacementQuestion } from "@/content/types";
import { contentHours, formatHours, suggestCourseSlug } from "@/lib/course-utils";
import { DONT_KNOW, PLACEMENT_LEVELS, placementSettled, scorePlacement, type PlacementResult } from "@/lib/placement";
import { sinceText, testDay } from "@/lib/level-tests";
import { progress, useProgress } from "@/lib/progress";
import type { LevelTest } from "@/lib/progress-core";
import { POINTS } from "@/lib/points";
import { addSeen, getSeen } from "@/lib/seen";
import { PLACEMENT_MIX, drawPlacement, resolveDrawn } from "@/lib/test-draw";
import { speak, useSpeechSupport } from "@/lib/speech";
import { CourseCard } from "@/components/course/course-card";
import { LEVEL_LABEL } from "@/components/course/goal-meta";
import { OptionList } from "@/components/ui/option-list";
import { ProgressBar } from "@/components/ui/progress-bar";

const SKILL_LABEL: Record<PlacementQuestion["skill"], string> = {
  vocab: "Từ vựng",
  grammar: "Ngữ pháp",
  listening: "Nghe",
  reading: "Đọc hiểu",
};

const PER_ATTEMPT = PLACEMENT_LEVELS.length * Object.values(PLACEMENT_MIX).reduce((a, b) => a + b, 0);

/**
 * `bank` holds every placement question; each attempt draws a fresh 8 per level from it, asked level by level
 * until the level to start with is settled: a beginner is done in a few minutes, not after forty questions.
 */
export function PlacementTest({ bank, courses }: { bank: PlacementQuestion[]; courses: Course[] }) {
  const { state, ready } = useProgress();
  const { tts } = useSpeechSupport();
  const [stage, setStage] = useState<"intro" | "quiz" | "result">("intro");
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [firstTime, setFirstTime] = useState(false);
  const [before, setBefore] = useState<LevelTest | null>(null);
  const [questions, setQuestions] = useState<PlacementQuestion[]>([]);
  const topRef = useRef<HTMLDivElement>(null);

  // each question from its top, and above all the result, which may come after any of them
  useEffect(() => {
    if (stage === "intro") return;
    topRef.current?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ block: "start" });
  }, [stage, i]);

  const q = questions[i];
  const choice = q ? (answers[q.id] ?? null) : null;

  function start() {
    setQuestions(resolveDrawn(bank, drawPlacement(bank, PLACEMENT_LEVELS, getSeen("placement"), Math.random)) ?? []);
    setAnswers({});
    setI(0);
    setResult(null);
    setStage("quiz");
  }

  function next(all = answers) {
    if (!placementSettled(questions, all)) {
      setI(i + 1);
      return;
    }
    const r = scorePlacement(questions, all);
    // the questions never asked stay new for the next attempt
    addSeen("placement", questions.filter((x) => all[x.id] !== undefined).map((x) => x.id));
    setFirstTime(!state.points.awarded.includes("placement"));
    setBefore(state.placement);
    progress.savePlacement(r.level, r.startLevel, r.score);
    setResult(r);
    setStage("result");
  }

  if (stage === "intro") {
    return (
      <div className="clay p-5 sm:p-10">
        <h1 className="font-display text-3xl font-extrabold leading-tight min-[22rem]:text-4xl sm:text-5xl">Kiểm tra trình độ</h1>
        <p className="mt-3 text-lg text-ink-soft">
          Bài tự dừng khi đã chắc trình độ của bạn: người mới thường chỉ khoảng <strong>8&nbsp;câu, vài phút</strong>.
        </p>
        <p className="mt-3 rounded-2xl border-2 border-ink bg-sun-soft px-4 py-3">
          Câu nào không biết, bấm <strong>Tôi không biết</strong>, đừng đoán.
        </p>
        {/* what can wait stands under the button: on a phone it must be seen without scrolling */}
        <button type="button" className="btn btn-primary mt-5 text-lg" onClick={start}>Bắt đầu kiểm tra</button>
        {ready && state.placement && (
          <p className="mt-6 rounded-2xl bg-sky px-4 py-3">
            Lần trước, ngày {testDay(state.placement)}, bạn ở cấp <strong>{state.placement.startLevel}</strong> ({LEVEL_LABEL[state.placement.startLevel].toLowerCase()}).
          </p>
        )}
        <div className="mt-6 space-y-3 text-ink-soft">
          <p>Có từ vựng, ngữ pháp, nghe và đọc hiểu, đi dần từ A1 lên C1. Người đã khá làm nhiều hơn, tối đa {PER_ATTEMPT} câu, khoảng 20 phút.</p>
          <p>Mỗi câu chỉ trả lời một lần, không quay lại câu trước. Đoán trúng làm kết quả cao hơn sức thật, và bạn sẽ được xếp vào khóa quá khó.</p>
          <p>Làm lại lần sau là bộ câu hỏi khác.</p>
        </div>
      </div>
    );
  }

  if (stage === "result" && result) {
    const suggested = courses.find((c) => c.slug === suggestCourseSlug(result.startLevel));
    const passedAny = result.startLevel !== "A1";
    const pronunciation = courses.find((c) => c.goal === "phat-am");
    const asked = PLACEMENT_LEVELS.reduce((n, l) => n + result.perLevel[l].asked, 0);
    const right = PLACEMENT_LEVELS.reduce((n, l) => n + result.perLevel[l].correct, 0);
    return (
      <div className="space-y-8">
        <div ref={topRef} tabIndex={-1} className="clay card-in focus-quiet scroll-mt-24 p-8 text-center sm:p-10">
          <p className="font-semibold text-ink-soft">Bạn nên bắt đầu từ cấp</p>
          <p className="mt-2 font-display text-7xl font-extrabold">{result.startLevel}</p>
          <p className="font-display text-2xl font-bold">{LEVEL_LABEL[result.startLevel]}</p>
          <p className="mt-3 text-ink-soft">
            {result.mastered
              ? "Bạn đã vượt qua cả cấp C1. Khóa C1 vẫn hữu ích để ôn và mài giũa văn phong học thuật. "
              : passedAny
                ? `Bạn đã vững đến cấp ${result.level}. `
                : "Bạn chưa vượt qua cấp nào, hãy bắt đầu từ nền tảng. "}
            Bạn đúng {right}/{asked} câu.
            {result.dontKnow > 0 && ` Bạn chọn “Tôi không biết” ở ${result.dontKnow} câu, các câu này được tính là chưa đúng.`}
            {asked < questions.length && ` Bài dừng sau câu ${asked} vì các câu còn lại không làm đổi kết quả.`}
          </p>
          {before && <p className="mt-3 rounded-2xl bg-sun-soft px-4 py-3 font-semibold">{sinceText(before, result)}</p>}
          {result.gaps.length > 0 && (
            <p className="mt-3 text-ink-soft">
              Cấp {result.gaps.join(", ")} bạn làm chưa đạt 60% nhưng các cấp trên lại đạt, nên có thể chỉ là sơ suất. Hãy
              xem lại bài ôn tập chương của cấp {result.gaps.join(", ")} để lấp lỗ hổng.
            </p>
          )}
          {firstTime && <p className="mt-2 font-display text-lg font-bold">+{POINTS.placement} điểm học cho lần kiểm tra đầu tiên</p>}
          <dl className="mx-auto mt-8 grid max-w-md gap-3 text-left">
            {PLACEMENT_LEVELS.map((l) => {
              const { correct, asked: n } = result.perLevel[l];
              return (
                <div key={l} className="grid grid-cols-[3rem_1fr_5rem] items-center gap-3">
                  <dt className="font-display font-bold">{l}</dt>
                  <dd><ProgressBar value={n ? (correct / n) * 100 : 0} label={n ? `Cấp ${l}: đúng ${correct}/${n} câu đã hỏi` : `Cấp ${l}: chưa hỏi`} /></dd>
                  <dd className={`text-right text-sm ${n ? "font-semibold" : "text-ink-soft"}`}>{n ? `${correct}/${n}` : "Chưa hỏi"}</dd>
                </div>
              );
            })}
          </dl>
        </div>
        {suggested && (
          <div>
            <h2 className="mb-4 font-display text-3xl font-extrabold">Khóa học gợi ý cho bạn</h2>
            <CourseCard course={suggested} />
            {result.startLevel === "A1" && pronunciation && (
              <p className="mt-5 text-ink-soft">
                Muốn luyện riêng phát âm, có khóa{" "}
                <Link href={`/khoa-hoc/${pronunciation.slug}`} className="inline-block font-semibold text-ink underline underline-offset-4">
                  {pronunciation.title}
                </Link>{" "}
                (khoảng {formatHours(contentHours(pronunciation))} giờ bài học), học lúc nào cũng được.
              </p>
            )}
          </div>
        )}
        <button type="button" className="btn btn-ghost" onClick={start}>Làm lại bài kiểm tra</button>
      </div>
    );
  }

  return (
    <div ref={topRef} tabIndex={-1} className="clay focus-quiet scroll-mt-24 p-6 sm:p-8">
      <LevelSteps questions={questions} at={i} />
      <p className="mt-5 text-sm font-semibold text-ink-soft">
        Câu {i + 1} · cấp {q.level} · {SKILL_LABEL[q.skill].toLowerCase()}
      </p>
      {q.passage && (
        <p lang="en" className="mt-3 rounded-2xl border-2 border-ink bg-card px-5 py-4 text-lg leading-relaxed">{q.passage}</p>
      )}
      <h2 className="mt-3 font-display text-3xl font-extrabold leading-snug">{q.prompt}</h2>
      {q.audioText && (
        <div className="mt-4">
          <button type="button" className="btn btn-ghost" onClick={() => speak(q.audioText!)} disabled={!tts}>
            <Volume2 className="size-5" aria-hidden />
            Nghe
          </button>
          {!tts && <p className="mt-2 text-sm text-ink-soft">Trình duyệt không đọc to được. Câu gốc: {q.audioText}</p>}
        </div>
      )}
      <div className="mt-6">
        <OptionList
          key={q.id}
          name={q.id}
          options={q.options}
          value={choice}
          onChange={(k) => setAnswers({ ...answers, [q.id]: k })}
          speakOptions={q.skill !== "listening"}
        />
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" disabled={choice === null || choice === DONT_KNOW} onClick={() => next()}>
          {/* never "see the result" early: that would tell whether the picked answer is right */}
          {i < questions.length - 1 ? "Câu tiếp" : "Xem kết quả"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            const all = { ...answers, [q.id]: DONT_KNOW };
            setAnswers(all);
            next(all);
          }}
        >
          Tôi không biết
        </button>
      </div>
    </div>
  );
}

/** How far up the levels the test has come: one step a level, filling as its questions are answered. */
function LevelSteps({ questions, at }: { questions: PlacementQuestion[]; at: number }) {
  const level = questions[at].level;
  return (
    <div role="progressbar" aria-label={`Câu ${at + 1}, đang hỏi cấp ${level}`} aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={at} className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
      {PLACEMENT_LEVELS.map((l) => {
        const mine = questions.filter((q) => q.level === l).length;
        const done = questions.slice(0, at).filter((q) => q.level === l).length;
        return (
          <div key={l} aria-hidden>
            <p className={`text-center font-display font-bold ${l === level ? "" : "text-ink-soft"}`}>{l}</p>
            <div className={`mt-1 h-3.5 overflow-hidden rounded-full border-2 bg-card ${l === level || done > 0 ? "border-ink" : "border-ink/30"}`}>
              <div className="h-full rounded-full bg-leaf transition-[width] duration-500" style={{ width: `${mine ? (done / mine) * 100 : 0}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
