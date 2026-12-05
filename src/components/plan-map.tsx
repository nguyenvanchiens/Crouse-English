"use client";

import Link from "next/link";
import { ArrowRight, Briefcase, Check, ChevronDown, Circle, Flag, Lock, MapPin, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { OFFICIAL_CHECKS, OFFICIAL_EXAMS, PLAN_START } from "@/content/my-plan";
import { DESTINATION, STAGE_USE, type StageUse } from "@/content/plan-map";
import { useAuth } from "@/lib/auth";
import { usePlan } from "@/lib/my-plan";
import { PLAN_FINAL_PASS, grammarDoneOf, planStage, type PlanInput } from "@/lib/plan-stage";
import { lessonKey, todayKey } from "@/lib/progress-core";
import { useProgress } from "@/lib/progress";
import { buildSchedule } from "@/lib/schedule";
import { parseDayKey } from "@/lib/schedule-describe";
import { ProgressBar } from "@/components/ui/progress-bar";

export interface StageGoal { summary: string; outcomes: string[] }

type Mark = "done" | "weak" | "here" | "todo";
interface MapLesson { key: string; href: string; title: string; note?: string; minutes?: number; mark: Mark; score?: number; review: boolean }
interface MapChapter { title: string; lessons: MapLesson[] }
interface Gate { label: string; done: boolean; note?: string }
interface MapStage {
  id: string;
  badge: string;
  name: string;
  goal?: StageGoal;
  use?: StageUse;
  chapters: MapChapter[];
  gates: Gate[];
  state: "passed" | "current" | "next";
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

const MARK_LABEL: Record<Mark, string> = { done: "đã học", weak: "đã học, nên ôn lại", here: "bạn đang ở đây", todo: "chưa học" };

function MarkIcon({ mark }: { mark: Mark }) {
  if (mark === "done") return <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink bg-leaf text-card"><Check className="size-4" strokeWidth={3} aria-hidden /></span>;
  if (mark === "weak") return <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink bg-tangerine-soft"><RotateCcw className="size-3.5" strokeWidth={3} aria-hidden /></span>;
  if (mark === "here") return <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun"><MapPin className="size-4" strokeWidth={2.5} aria-hidden /></span>;
  return <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink/30 bg-card"><Circle className="size-2.5 fill-ink/25 text-transparent" aria-hidden /></span>;
}

/** The whole path as a textbook's table of contents: stages, chapters and lessons, with where the learner is now. */
export function PlanMap({ input, goals }: { input: PlanInput; goals: Record<string, StageGoal> }) {
  const { session, ready } = useAuth();
  const { state, ready: progressReady } = useProgress();
  const data = usePlan();

  if (!ready || !progressReady) return <div className="clay h-96 animate-pulse bg-card" aria-hidden />;

  if (!session) {
    return (
      <div className="clay mx-auto max-w-xl p-8 text-center">
        <Lock className="mx-auto size-10 text-ink-soft" aria-hidden />
        <h1 className="mt-4 font-display text-4xl font-extrabold">Trang riêng</h1>
        <p className="mt-3 text-lg text-ink-soft">Trang này chỉ hiện sau khi đăng nhập.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dang-nhap" className="btn btn-primary">Đăng nhập</Link>
        </div>
      </div>
    );
  }

  const { grammar, ipa, levels, baseCourse, ipaCourse } = input;
  const stage = planStage(input, state, data);
  const rec = (course: string, slug: string) => state.lessons[lessonKey(course, slug)];

  // ---- the base stage: A1 grammar by its chapters, then the pronunciation lessons
  const nextGrammar = grammar.find((g) => !grammarDoneOf(input, state, data, g.slug));
  const nextIpa = ipa.find((x) => !rec(ipaCourse, x.slug)?.done);
  const baseHere = stage.baseDone ? null : nextGrammar ? `${baseCourse}/${nextGrammar.slug}` : nextIpa ? `${ipaCourse}/${nextIpa.slug}` : null;
  const grammarChapters: MapChapter[] = [];
  for (const g of grammar) {
    let ch = grammarChapters.find((c) => c.title === g.chapter);
    if (!ch) grammarChapters.push((ch = { title: g.chapter, lessons: [] }));
    const key = `${baseCourse}/${g.slug}`;
    const done = grammarDoneOf(input, state, data, g.slug);
    ch.lessons.push({ key, href: `/hoc/${key}`, title: g.title, mark: done ? "done" : key === baseHere ? "here" : "todo", review: false });
  }
  const ipaChapter: MapChapter = {
    title: "Phát âm IPA",
    lessons: ipa.map((x) => {
      const key = `${ipaCourse}/${x.slug}`;
      return { key, href: `/hoc/${key}`, title: x.title, minutes: x.minutes, mark: rec(ipaCourse, x.slug)?.done ? "done" : key === baseHere ? "here" : "todo", review: false };
    }),
  };

  const stages: MapStage[] = [
    {
      id: "chang-nen",
      badge: "Nền",
      name: "Chặng nền: ngữ pháp A1 và phát âm",
      goal: goals[baseCourse],
      use: STAGE_USE.base,
      chapters: [...grammarChapters, ipaChapter],
      gates: [
        { label: `Xong ${grammar.length} chủ điểm ngữ pháp A1`, done: stage.grammarDone === grammar.length, note: `${stage.grammarDone}/${grammar.length}` },
        { label: `Xong ${ipa.length} bài phát âm`, done: stage.ipaDone === ipa.length, note: `${stage.ipaDone}/${ipa.length}` },
      ],
      state: stage.baseDone ? "passed" : "current",
    },
    ...levels.map((l, i): MapStage => {
      const s = stage.statuses[i];
      const current = stage.baseDone && stage.current === i;
      const here = current && s.nextLesson ? `${l.slug}/${s.nextLesson.slug}` : null;
      const exam = OFFICIAL_CHECKS[l.level]?.exam ?? l.level;
      return {
        id: `chang-${l.level.toLowerCase()}`,
        badge: l.level,
        name: `${l.level}: ${l.title}`,
        goal: goals[l.slug],
        use: STAGE_USE[l.level],
        chapters: l.chapters
          .map((c) => ({
            title: c.title,
            lessons: c.lessons
              .filter((x) => x.kind !== "final")
              .map((x): MapLesson => {
                const key = `${l.slug}/${x.slug}`;
                const r = rec(l.slug, x.slug);
                const weak = !!r?.done && r.score != null && r.score < PLAN_FINAL_PASS;
                return {
                  key,
                  href: `/hoc/${key}`,
                  title: x.title,
                  note: x.lecture,
                  minutes: x.minutes,
                  mark: r?.done ? (weak ? "weak" : "done") : key === here ? "here" : "todo",
                  score: r?.done ? (r.score ?? undefined) : undefined,
                  review: x.kind === "review",
                };
              }),
          }))
          .filter((c) => c.lessons.length > 0),
        gates: [
          { label: "Học xong mọi bài", done: s.done === s.toStudy, note: `${s.done}/${s.toStudy}` },
          { label: `Bài kiểm tra cuối khóa từ ${PLAN_FINAL_PASS}%`, done: s.finalScore != null && s.finalScore >= PLAN_FINAL_PASS, note: s.finalScore != null ? `lần gần nhất ${s.finalScore}%` : undefined },
          { label: `Đạt đề mẫu chính thức ${exam}`, done: s.examPassed },
        ],
        state: s.passed ? "passed" : current ? "current" : "next",
      };
    }),
  ];

  // where the learner is: the next lesson, or the next gate of the current stage
  const all = stages.flatMap((s) => s.chapters.flatMap((c) => c.lessons.map((x) => ({ s, c, x }))));
  const hereAt = all.find((e) => e.x.mark === "here");
  const curStage = stages.find((s) => s.state === "current");
  const curGate = curStage?.gates.find((g) => !g.done);
  const doneCount = all.filter((e) => e.x.mark === "done" || e.x.mark === "weak").length;
  const stagesPassed = stages.filter((s) => s.state === "passed").length;
  const starting = doneCount === 0;

  // the calendar's last day, when the plan is followed from today
  const today = todayKey();
  const days = buildSchedule(parseDayKey(today < PLAN_START ? PLAN_START : today), { input, stage, state, data });
  const finish = days[days.length - 1].date;
  const finishVi = `${finish.slice(8, 10)}/${finish.slice(5, 7)}/${finish.slice(0, 4)}`;

  return (
    <div className="space-y-12">
      <header>
        <h1 className="font-display text-5xl font-extrabold leading-tight">Bản đồ lộ trình tới C1</h1>
        <p className="mt-4 max-w-3xl text-lg">
          Giống mục lục của một cuốn sách: {stages.length} chặng đi theo thứ tự, mỗi chặng chia thành chương và bài. Nhìn vào là biết học để được gì, mình
          đang ở đâu và phía trước còn gì.
        </p>
      </header>

      <section aria-labelledby="map-goal" className="rounded-[1.5rem] border-[2.5px] border-ink bg-grape-soft p-6 sm:p-8">
        <h2 id="map-goal" className="flex items-center gap-2 font-display text-2xl font-bold">
          <Trophy className="size-6" aria-hidden />
          Cuối cùng bạn được gì
        </h2>
        <p className="mt-2 text-lg">
          Đích là <strong>C1</strong>: dùng tiếng Anh thoải mái trong công việc lập trình. Nếu đi đúng lịch, bạn về đích khoảng <strong>{finishVi}</strong>.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {DESTINATION.map((d) => (
            <li key={d} className="flex gap-3 rounded-2xl border-2 border-ink bg-card p-4">
              <Check className="mt-0.5 size-5 shrink-0 text-leaf" strokeWidth={3} aria-hidden />
              {d}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="map-here" className="rounded-[1.5rem] border-[2.5px] border-ink bg-sun p-6 shadow-[0_6px_0_0_var(--color-ink)] sm:p-8">
        <h2 id="map-here" className="flex items-center gap-2 font-display text-2xl font-bold">
          <MapPin className="size-6" aria-hidden />
          {starting ? "Bắt đầu từ đây" : "Bạn đang ở đây"}
        </h2>
        <p className="mt-1">Mỗi ngày chỉ cần mở trang Hôm nay học gì: bài tiếp theo trên bản đồ này đã được xếp sẵn vào đó, cùng phần ôn và tự học.</p>
        {hereAt ? (
          <>
            <p className="mt-3 text-sm font-semibold uppercase tracking-wide">
              {hereAt.s.name} · {hereAt.c.title}
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-tight">{hereAt.x.title}</p>
            {hereAt.x.note && <p className="mt-1 text-lg">Ngữ pháp: {hereAt.x.note}</p>}
          </>
        ) : curStage && curGate ? (
          <>
            <p className="mt-3 text-sm font-semibold uppercase tracking-wide">{curStage.name}</p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-tight">Đã học hết bài. Bước tiếp: {curGate.label.toLowerCase()}</p>
          </>
        ) : (
          <p className="mt-3 font-display text-3xl font-extrabold leading-tight">Bạn đã đi hết lộ trình trên trang. Còn bước thi chứng chỉ C1.</p>
        )}
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border-2 border-ink bg-card p-4">
            <dt className="text-sm font-semibold text-ink-soft">Bài đã học</dt>
            <dd className="mt-1 font-display text-3xl font-extrabold">
              {doneCount}
              <span className="text-lg font-bold text-ink-soft">/{all.length} bài</span>
            </dd>
            <dd className="mt-2"><ProgressBar value={pct(doneCount, all.length)} label={`Đã học ${doneCount}/${all.length} bài`} /></dd>
          </div>
          <div className="rounded-2xl border-2 border-ink bg-card p-4">
            <dt className="text-sm font-semibold text-ink-soft">Chặng đã qua</dt>
            <dd className="mt-1 font-display text-3xl font-extrabold">
              {stagesPassed}
              <span className="text-lg font-bold text-ink-soft">/{stages.length} chặng</span>
            </dd>
            <dd className="mt-2"><ProgressBar value={pct(stagesPassed, stages.length)} label={`Đã qua ${stagesPassed}/${stages.length} chặng`} /></dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          {hereAt && (
            <Link href={hereAt.x.href} className="btn btn-primary">
              {starting ? "Bắt đầu bài này" : "Học tiếp bài này"}
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          )}
          {hereAt && <a href="#dang-o-day" className="btn btn-ghost">Xem trên bản đồ</a>}
          <Link href="/hom-nay" className="btn btn-ghost">Việc hôm nay</Link>
        </div>
      </section>

      <section aria-labelledby="map-path">
        <h2 id="map-path" className="font-display text-3xl font-extrabold">Mục lục lộ trình</h2>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Chú thích">
          {(["done", "here", "weak", "todo"] as Mark[]).map((m) => (
            <li key={m} className="flex items-center gap-2">
              <MarkIcon mark={m} />
              {MARK_LABEL[m].charAt(0).toUpperCase() + MARK_LABEL[m].slice(1)}
            </li>
          ))}
        </ul>

        <ol className="mt-8">
          {stages.map((s, i) => {
            const lessons = s.chapters.flatMap((c) => c.lessons);
            const done = lessons.filter((x) => x.mark === "done" || x.mark === "weak").length;
            let n = 0;
            return (
              <li key={s.id} id={s.id} className="relative scroll-mt-28 pb-6 sm:pb-8 sm:pl-16">
                {/* the path joining one stage to the next */}
                <span aria-hidden className={`absolute bottom-0 left-[1.55rem] top-12 hidden w-1 rounded-full sm:block ${s.state === "passed" ? "bg-leaf" : "bg-ink/15"}`} />
                <span
                  aria-hidden
                  className={`absolute left-0 top-0 hidden size-[3.25rem] place-items-center rounded-full border-[2.5px] border-ink font-display text-base font-extrabold sm:grid ${s.state === "passed" ? "bg-leaf text-card" : s.state === "current" ? "bg-sun" : "bg-card"}`}
                >
                  {s.state === "passed" ? <Check className="size-6" strokeWidth={3} /> : s.badge}
                </span>

                <details open={s.state === "current"} className={`clay group ${s.state === "current" ? "border-tangerine-deep" : ""}`}>
                  <summary className="flex cursor-pointer list-none flex-col gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink-soft">
                          <span className={`mr-2 inline-grid min-w-8 place-items-center rounded-full border-2 border-ink px-1.5 text-xs font-extrabold sm:hidden ${s.state === "passed" ? "bg-leaf text-card" : s.state === "current" ? "bg-sun" : "bg-card"}`} aria-hidden>
                            {s.state === "passed" ? "✓" : s.badge}
                          </span>
                          Chặng {i === 0 ? "nền" : i}
                        </p>
                        <h3 className="font-display text-xl font-bold leading-snug sm:text-2xl">{s.name}</h3>
                      </div>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className={`rounded-full border-2 border-ink px-2.5 py-0.5 text-sm font-semibold ${s.state === "passed" ? "bg-leaf-soft" : s.state === "current" ? "bg-sun" : "bg-card"}`}>
                          {s.state === "passed" ? "Đã qua" : s.state === "current" ? "Đang học" : "Sắp tới"}
                        </span>
                        <ChevronDown className="size-6 transition-transform group-open:rotate-180" aria-hidden />
                      </span>
                    </div>
                    {s.use && (
                      <p className="flex gap-2 text-ink">
                        <Briefcase className="mt-0.5 size-5 shrink-0 text-tangerine-deep" aria-hidden />
                        <span>
                          <span className="font-semibold">Để làm gì: </span>
                          {s.use.atWork[0]}
                        </span>
                      </p>
                    )}
                    <div>
                      <p className="text-sm">Đã học {done}/{lessons.length} bài · {s.chapters.length} chương</p>
                      <ProgressBar className="mt-1.5" value={pct(done, lessons.length)} label={`${s.name}: đã học ${done}/${lessons.length} bài`} />
                    </div>
                  </summary>

                  <div className="border-t-2 border-ink/15 px-3 pb-6 pt-5 sm:px-6">
                    <div className="grid gap-4 md:grid-cols-2">
                      {s.use && (
                        <div className="rounded-2xl bg-tangerine-soft p-4">
                          <p className="flex items-center gap-2 font-display text-lg font-bold">
                            <Briefcase className="size-5" aria-hidden />
                            Dùng ở chỗ làm
                          </p>
                          <ul className="mt-2 list-disc space-y-1 pl-5">
                            {s.use.atWork.map((o) => (
                              <li key={o}>{o}</li>
                            ))}
                          </ul>
                          <p className="mt-3 flex gap-2 rounded-xl border-2 border-ink bg-card p-3 text-sm">
                            <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
                            <span>
                              <strong>Thử ngay:</strong> {s.use.tryNow}
                            </span>
                          </p>
                        </div>
                      )}
                      {s.goal && s.goal.outcomes.length > 0 && (
                        <div className="rounded-2xl bg-sky p-4">
                          <p className="font-display text-lg font-bold">Học xong chặng này, bạn sẽ biết:</p>
                          <ul className="mt-2 list-disc space-y-1 pl-5">
                            {s.goal.outcomes.map((o) => (
                              <li key={o}>{o}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <ol className="mt-5 space-y-5">
                      {s.chapters.map((c, ci) => {
                        const cd = c.lessons.filter((x) => x.mark === "done" || x.mark === "weak").length;
                        return (
                          <li key={c.title}>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b-2 border-ink pb-1.5">
                              <h4 className="font-display text-lg font-bold">
                                Chương {ci + 1}. {c.title}
                              </h4>
                              <span className="text-sm font-semibold text-ink-soft">{cd}/{c.lessons.length} bài</span>
                            </div>
                            <ol className="mt-1">
                              {c.lessons.map((x) => {
                                if (!x.review) n++;
                                const here = x.mark === "here";
                                return (
                                  <li key={x.key} id={here ? "dang-o-day" : undefined} className="scroll-mt-32">
                                    <Link
                                      href={x.href}
                                      aria-current={here ? "step" : undefined}
                                      className={`flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 hover:bg-sun-soft ${here ? "bg-sun-soft ring-2 ring-ink" : ""}`}
                                    >
                                      <MarkIcon mark={x.mark} />
                                      <span className="min-w-0 flex-1">
                                        <span className={`block ${here ? "font-bold" : x.mark === "todo" ? "" : "font-semibold"}`}>
                                          <span className="text-ink-soft">{x.review ? "Ôn tập: " : `Bài ${n}. `}</span>
                                          {x.title}
                                        </span>
                                        {x.note && <span className="block text-sm text-ink-soft">{x.note}</span>}
                                        <span className="sr-only">, {MARK_LABEL[x.mark]}</span>
                                      </span>
                                      <span className="shrink-0 text-right text-sm font-semibold text-ink-soft">
                                        {here ? <span className="hidden rounded-full border-2 border-ink bg-sun px-2 py-0.5 text-ink sm:inline">Đang ở đây</span> : x.score != null ? `${x.score}%` : x.minutes ? `${x.minutes} phút` : ""}
                                      </span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ol>
                          </li>
                        );
                      })}
                    </ol>

                    <div className="mt-6 rounded-2xl border-2 border-dashed border-ink p-4">
                      <p className="flex items-center gap-2 font-display text-lg font-bold">
                        <Flag className="size-5" aria-hidden />
                        Cửa qua chặng
                      </p>
                      <ul className="mt-2 space-y-2">
                        {s.gates.map((g) => (
                          <li key={g.label} className="flex items-center gap-3">
                            <MarkIcon mark={g.done ? "done" : "todo"} />
                            <span className="flex-1">
                              {g.label}
                              <span className="sr-only">{g.done ? ", đã đạt" : ", chưa đạt"}</span>
                            </span>
                            {g.note && <span className="text-sm font-semibold text-ink-soft">{g.note}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </details>
              </li>
            );
          })}

          <li className="relative sm:pl-16">
            <span aria-hidden className={`absolute left-0 top-0 hidden size-[3.25rem] place-items-center rounded-full border-[2.5px] border-ink sm:grid ${stage.allDone ? "bg-sun" : "bg-grape-soft"}`}>
              <Trophy className="size-6" aria-hidden />
            </span>
            <div className="rounded-[1.5rem] border-[2.5px] border-ink bg-grape-soft p-5 sm:p-6">
              <p className="text-sm font-semibold text-ink-soft">Đích</p>
              <h3 className="font-display text-xl font-bold sm:text-2xl">Về đích C1</h3>
              <p className="mt-2">{OFFICIAL_EXAMS}</p>
              <Link href="/lo-trinh-cua-toi#c1" className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Xem cách chuẩn bị thi</Link>
            </div>
          </li>
        </ol>
      </section>
    </div>
  );
}
