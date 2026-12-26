"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import type { Course } from "@/content/types";
import { Mascot } from "@/components/ui/mascot";
import { KNOWN, type Bunch, type NewWord } from "@/lib/bunch";
import { bunchData, type BunchData } from "@/lib/bunch-data";
import { bunchText, chosen, metLine } from "@/lib/bunch-text";
import { stepHref, studyStep } from "@/lib/learn-path";
import { useProgress } from "@/lib/progress";
import { todayKey, topicKey, type ProgressState } from "@/lib/progress-core";
import type { ReviewIndex } from "@/lib/review-source";
import { BUNCH_SESSION, loadSession, type BunchPick } from "@/lib/session-store";
import { speakIfEnglish } from "@/lib/sound";
import { stepLink } from "@/lib/step-text";
import { Preparing, SessionRun } from "./practice-session";

interface Props {
  files: ReviewIndex;
  /** the open courses' outlines */
  courses: Course[];
}

/**
 * A session of new words from a level's word bank (see lib/bunch): the learner looks at the eight to come, taps those
 * they know already, which others then take the place of, and learns the rest. Left in the middle, it is there again
 * until the end of the day, without the choosing.
 */
export function BunchSession(props: Props) {
  const { state, ready } = useProgress();
  const query = useSearchParams();
  const [course, topic] = [query.get("khoa"), query.get("chu-de")];
  const wanted = course && topic ? topicKey(course, topic) : null;
  const [run, setRun] = useState(0);
  if (!ready) return <Preparing />;
  return <Loader key={`${wanted}/${run}`} {...props} state={state} wanted={wanted} onAgain={() => setRun(run + 1)} />;
}

function Loader({ files, courses, state, wanted, onAgain }: Props & { state: ProgressState; wanted: string | null; onAgain: () => void }) {
  const [initial] = useState(state);
  const [data, setData] = useState<BunchData | null | "loading">("loading");
  const [pick, setPick] = useState<BunchPick | null>(() => loadSession(BUNCH_SESSION, todayKey())?.bunch ?? null);
  useEffect(() => {
    let live = true;
    void bunchData(files, initial, todayKey(), courses, wanted).then((d) => {
      if (live) setData(d);
    });
    return () => {
      live = false;
    };
  }, [files, courses, initial, wanted]);
  if (data === "loading") return <Preparing />;
  if (!data?.bunch) return <NoWords missing={data === null} courses={courses} state={initial} onRetry={onAgain} />;
  if (!pick) return <Choose bunch={data.bunch} onStart={setPick} />;
  return <SessionRun pack={null} part={null} files={files} courses={courses} data={data} initial={initial} bunch={{ pick, from: data.bunch }} onAgain={onAgain} />;
}

const topicsOf = (words: readonly NewWord[]) => [...new Set(words.map((x) => topicKey(x.course, x.topic)))];

/** The eight words to come: those the learner knows already are tapped away. */
function Choose({ bunch, onStart }: { bunch: Bunch; onStart: (pick: BunchPick) => void }) {
  const [known, setKnown] = useState<string[]>([]);
  const places = chosen(bunch.words, known);
  const fresh = places.flatMap((x) => x ?? []);
  const said = known.flatMap((k) => bunch.words.find((x) => x.key === k) ?? []);
  const full = known.length >= KNOWN;
  const { kicker, title } = bunchText(bunch);
  const start = () => onStart({ topics: topicsOf([...fresh, ...said]), fresh: fresh.map((x) => x.key), known });
  return (
    <div className="learning flex h-dvh flex-col bg-sky">
      <header className="mx-auto flex w-full max-w-4xl shrink-0 items-center gap-3 px-4 pt-3 sm:px-6 sm:pt-5 short:pt-1.5">
        <Link href="/" className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-card hover:text-ink" aria-label="Về trang học">
          <X className="size-7" strokeWidth={2.5} aria-hidden />
        </Link>
        <p className="font-bold">{kicker}</p>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-xl px-4 pb-6 pt-2 sm:pt-6 short:pt-0">
          <h1 className="text-balance font-display text-2xl font-extrabold leading-tight sm:text-3xl short:text-xl">{title}</h1>
          <p className="mt-1.5 text-pretty leading-snug">Từ nào bạn biết rồi thì chạm vào, một từ khác sẽ thế chỗ.</p>
          <ul className="mt-5 grid grid-cols-2 gap-3 short:mt-3 short:grid-cols-4 short:gap-2">
            {places.map(
              (x, i) =>
                x && (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={full}
                      onClick={() => {
                        speakIfEnglish(x.w);
                        setKnown([...known, x.key]);
                      }}
                      className="btn btn-ghost min-h-14 w-full px-2 text-lg min-[360px]:text-xl short:min-h-12 short:text-base"
                    >
                      <span key={x.key} lang="en" className="practice-in min-w-0 [overflow-wrap:anywhere]">
                        {x.w}
                      </span>
                      <span className="sr-only">: đã biết</span>
                    </button>
                  </li>
                ),
            )}
          </ul>
          <div role="status" className="mt-6 short:mt-3">
            {said.length > 0 && (
              <>
                <p className="font-semibold">Đã biết {said.length} từ, chỉ hỏi lại một lần:</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {said.map((x) => (
                    <li key={x.key}>
                      <button type="button" onClick={() => setKnown(known.filter((k) => k !== x.key))} className="flex min-h-11 items-center gap-1 rounded-full border-2 border-leaf bg-leaf-soft px-3 font-semibold">
                        <Check className="size-4 text-leaf" strokeWidth={3} aria-hidden />
                        <span lang="en">{x.w}</span>
                        <span className="sr-only">: chưa biết, học lại từ này</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm text-ink-soft">{full ? "Đủ cho một lượt rồi. " : ""}Chạm nhầm thì chạm lại để trả về.</p>
              </>
            )}
          </div>
        </div>
      </main>
      <footer className="shrink-0 border-t-2 border-ink/15 bg-card">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6 short:flex-row short:items-center short:justify-between short:py-2">
          <p className="text-center text-sm font-semibold text-ink-soft sm:text-base">{metLine(bunch)}</p>
          <button type="button" onClick={start} className="btn btn-primary min-h-14 w-full text-lg sm:w-auto sm:min-w-56 short:min-h-12 short:w-auto">
            {fresh.length > 0 ? `Học ${fresh.length} từ này` : `Kiểm lại ${known.length} từ`}
          </button>
        </div>
      </footer>
    </div>
  );
}

/** No new words to show: they did not load, or every one was met. */
function NoWords({ missing, courses, state, onRetry }: { missing: boolean; courses: Course[]; state: ProgressState; onRetry: () => void }) {
  const step = studyStep(courses, state);
  const study = step?.kind === "done" ? null : step;
  return (
    <main className="grid min-h-dvh place-items-center bg-sky p-6 text-center">
      <div className="w-full max-w-md">
        <Mascot pose={missing ? "puzzled" : "cheer"} className="mx-auto h-40 short:h-24" />
        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight">{missing ? "Chưa tải được từ mới" : "Bạn đã gặp hết từ rồi!"}</h1>
        <p className="mt-2 text-lg text-ink-soft">
          {missing ? "Mạng đang yếu hoặc bị ngắt. Tiến độ của bạn vẫn còn nguyên trên máy này." : "Không còn từ nào chưa học tới cấp bạn đang học. Giờ chỉ cần ôn cho nhớ lâu."}
        </p>
        <div className="mt-6 grid gap-3">
          {missing && (
            <button type="button" onClick={onRetry} className="btn btn-primary min-h-14 w-full text-lg">
              Thử lại
            </button>
          )}
          {study && (
            <Link href={stepHref(study)} className={`btn min-h-14 w-full text-lg ${missing ? "btn-ghost" : "btn-primary"}`}>
              {stepLink(study, null)}
            </Link>
          )}
          <Link href="/" className="mx-auto min-h-11 py-2.5 font-semibold underline underline-offset-4">
            Về trang học
          </Link>
        </div>
      </div>
    </main>
  );
}
