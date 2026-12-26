"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Check, ChevronRight, Zap } from "lucide-react";
import type { Course } from "@/content/types";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { SearchField } from "@/components/ui/search-field";
import { WordTable } from "@/components/word-table";
import { topicsIn } from "@/lib/bank";
import { bankMet, BUNCH } from "@/lib/bunch";
import { metLine } from "@/lib/bunch-text";
import { bunchHref, topicHref } from "@/lib/next-step";
import { useProgress } from "@/lib/progress";
import { topicKey } from "@/lib/progress-core";
import type { PackWord } from "@/lib/practice";
import { loadOne } from "@/lib/review-data";
import type { CourseWords } from "@/lib/word-book";
import { bankLevels, wordFinder } from "@/lib/word-search";

/** What the search finds among the words that the lessons teach. */
const IN_LESSONS = "lessons";
const still = () => () => undefined;
/** What another level's page was asked for, handed on in the address. */
const handedOn = () => new URLSearchParams(window.location.search).get("tim") ?? "";

/**
 * The topics of one level's words in the order they are learned, each a link to its page with how many of its words were
 * met; the next eight to learn; and a field to look for a word in all of them and in the lessons, whose words are fetched once something is
 * typed. `icons`: each topic's picture, by its id, drawn with the page.
 */
export function WordBank({ course, words: file, icons }: { course: Course; words: string; icons: Record<string, ReactNode> }) {
  const { state, ready } = useProgress();
  const router = useRouter();
  const { level, slug } = course;
  const topics = topicsIn(course);
  const left = topics.map((t) => ({ ...t, ...bankMet(course, [t], state), off: state.bunch.off.includes(topicKey(slug, t.id)) }));
  const next = left.find((t) => !t.off && t.met < t.total);

  const asked = useSyncExternalStore(still, handedOn, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? asked;
  const searching = query.trim() !== "";
  const [all, setAll] = useState<CourseWords | "failed" | null>(null);
  useEffect(() => {
    if (!searching || (all !== null && all !== "failed")) return;
    let live = true;
    void loadOne<CourseWords>(file).then((f) => {
      if (live) setAll(f ?? "failed");
    });
    return () => {
      live = false;
    };
    // asked for again with each letter while it did not come
  }, [searching, query, file, all]);
  const find = useMemo(
    () => {
      if (all === null || all === "failed") return null;
      const listed = (words: PackWord[]) => words.map((w) => ({ word: w.w, ipa: w.ipa, meaning: w.vi }));
      const taught = { id: IN_LESSONS, title: "Từ dạy trong bài học", words: listed(Object.values(all.lessons).flat()) };
      return wordFinder([...(all.bank ?? []).map(({ id, title }) => ({ id, title, words: listed(all.topics[id]) })), taught]);
    },
    [all],
  );
  const found = useMemo(() => (find && searching ? find(query) : []), [find, searching, query]);
  const count = found.reduce((n, t) => n + t.words.length, 0);

  // a link of before to a topic on this page ("#topic-gia-dinh"): it has a page of its own now
  useEffect(() => {
    const id = window.location.hash.replace(/^#topic-/, "");
    if (topics.some((t) => t.id === id)) router.replace(topicHref(slug, id));
  }, [router, slug, topics]);

  return (
    <div className="mt-6">
      <SearchField label="Tìm một từ" hint="Tìm một từ (Anh hoặc Việt)" value={query} onChange={setTyped} />
      <p role="status" className={searching ? "mt-5 text-lg font-semibold" : ""}>
        {searching && (find ? (count > 0 ? `Thấy ${count} từ.` : `Không thấy từ này trong ${level}.`) : all === "failed" ? "Chưa tải được danh sách từ. Kiểm tra mạng rồi gõ lại nhé." : "Đang tìm…")}
      </p>

      {searching && find && count === 0 && (
        <>
          <p className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 max-sm:w-full">Tìm ở cấp khác:</span>
            {bankLevels
              .filter((l) => l.level !== level)
              .map((l) => (
                <Link
                  key={l.slug}
                  href={`/tu-vung/${l.slug}?tim=${encodeURIComponent(query.trim())}`}
                  className="inline-flex min-h-11 min-w-12 items-center justify-center rounded-full border-[2.5px] border-ink bg-card px-4 font-semibold hover:bg-sun-soft"
                >
                  {l.level}
                </Link>
              ))}
          </p>
        </>
      )}
      {found.map((t) => (
        <section key={t.id} aria-labelledby={`found-${t.id}`} className="clay-soft mt-3 px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id={`found-${t.id}`} className="min-w-0 font-display text-lg font-bold leading-tight">
              {t.title}
            </h2>
            {t.id !== IN_LESSONS && (
              <Link href={topicHref(slug, t.id)} className="inline-flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-4 hover:text-tangerine-deep">
                Mở chủ đề
              </Link>
            )}
          </div>
          <WordTable words={t.words} />
        </section>
      ))}

      <div hidden={searching}>
        <div className={`mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 ${ready ? "" : "invisible"}`}>
          {next && (
            <Link href={bunchHref(slug, next.id)} className="btn btn-primary max-sm:w-full">
              <Zap className="size-5 fill-sun" aria-hidden />
              Học {Math.min(BUNCH, next.total - next.met)} từ mới
            </Link>
          )}
          <p className="font-semibold">{metLine({ course, ...bankMet(course, topics, state) })}</p>
        </div>
        <ul className="mt-5 grid gap-2 lg:grid-cols-2">
          {left.map((t) => (
            <li key={t.id}>
              <Link href={topicHref(slug, t.id)} className="clay-soft flex min-h-16 items-center gap-3 px-4 py-2.5 hover:bg-sun-soft sm:px-5">
                <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink ${LEVEL_TONE[level].strong}`}>
                  {icons[t.id]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-pretty font-display text-lg font-bold leading-tight">{t.title}</span>
                  <span className="flex items-center gap-1.5 text-sm text-ink-soft">
                    {ready && t.met === t.total && <Check className="size-4 text-leaf" strokeWidth={3} aria-hidden />}
                    {ready && t.off ? `${t.words.length} từ, đã bỏ khỏi lịch học` : ready && t.met > 0 ? `Đã gặp ${t.met}/${t.total} từ` : `${t.words.length} từ`}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
