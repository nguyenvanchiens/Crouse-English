"use client";

import Link from "next/link";
import { memo, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode, type SyntheticEvent } from "react";
import { Check, ChevronDown, Plus, Volume2 } from "lucide-react";
import type { VocabWord, WordTopic } from "@/content/types";
import { SHORT } from "@/lib/part-text";
import { topicKey } from "@/lib/progress-core";
import { progress, useProgress } from "@/lib/progress";
import { NEW_PER_DAY } from "@/lib/review-queue";
import { speak, useSpeechSupport } from "@/lib/speech";
import { bankLevels, wordFinder } from "@/lib/word-search";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { SearchField } from "@/components/ui/search-field";

/** Words with their sound, meaning and example: a table from sm up, on a phone each word a small card. */
function Words({ words, tts }: { words: VocabWord[]; tts: boolean }) {
  return (
    <table className="w-full border-collapse text-left max-sm:block">
      <thead className="max-sm:sr-only">
        <tr className="border-b-2 border-ink">
          <th scope="col" className="py-2 pr-3 font-display">Từ</th>
          <th scope="col" className="py-2 pr-3 font-display">Phiên âm</th>
          <th scope="col" className="py-2 pr-3 font-display">Nghĩa</th>
          <th scope="col" className="py-2 font-display">Ví dụ</th>
        </tr>
      </thead>
      <tbody className="max-sm:block">
        {words.map((w) => (
          <tr key={w.word} className="border-b border-ink/15 align-top last:border-0 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-3 max-sm:py-2.5">
            <td className="py-1 pr-3 max-sm:p-0">
              <button
                type="button"
                onClick={() => speak(w.word)}
                disabled={!tts}
                className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 font-semibold hover:bg-sun-soft hover:text-tangerine-deep max-sm:font-display max-sm:text-lg"
              >
                <Volume2 className="size-4 shrink-0" aria-hidden />
                <span lang="en">{w.word}</span>
                <span className="sr-only">, bấm để nghe</span>
              </button>
            </td>
            <td className="py-3 pr-3 text-ink-soft max-sm:p-0">{w.ipa}</td>
            <td className="py-3 pr-3 max-sm:w-full max-sm:p-0 max-sm:font-medium">{w.meaning}</td>
            <td lang="en" className="py-3 text-ink-soft max-sm:w-full max-sm:p-0 max-sm:pt-0.5 max-sm:text-[0.9375rem]">{w.example}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A long topic above that shut as this one opened may have pulled it off the screen. */
const keepInSight = ({ currentTarget: topic }: SyntheticEvent<HTMLDetailsElement>) => {
  if (!topic.open) return;
  const { top } = topic.getBoundingClientRect();
  if (top < 80 || top > window.innerHeight - 150) topic.scrollIntoView({ behavior: "instant" });
};

interface TopicProps {
  courseSlug: string;
  topic: WordTopic;
  icon: ReactNode;
  /** the level's colour */
  tone: string;
  /** in the learner's review */
  on: boolean;
  ready: boolean;
  tts: boolean;
}

/** A topic as one row; its words, and the button that adds it to the review, unfold under it. */
const Topic = memo(function Topic({ courseSlug, topic, icon, tone, on, ready, tts }: TopicProps) {
  return (
    <details name="topics" onToggle={keepInSight} className="clay-soft group scroll-mt-24">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-[1.25rem] px-4 py-2.5 hover:bg-sun-soft sm:px-5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink ${tone}`}>
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <h2 id={`topic-${topic.id}`} className="scroll-mt-28 text-pretty font-display text-lg font-bold leading-tight">
            {topic.title}
          </h2>
          <span className="flex items-center gap-3 text-sm text-ink-soft">
            {topic.words.length} từ
            {on && (
              <span className="flex items-center gap-1 font-bold text-leaf-ink">
                <Check className="size-4" strokeWidth={3} aria-hidden />
                Đang ôn
              </span>
            )}
          </span>
        </span>
        <ChevronDown className="size-5 shrink-0 text-ink-soft transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="border-t-2 border-ink/10 px-4 py-4 sm:px-6">
        <button
          type="button"
          className={`max-sm:w-full ${on ? "btn btn-ghost" : "btn btn-primary"}`}
          onClick={() => progress.toggleTopic(topicKey(courseSlug, topic.id))}
          disabled={!ready}
          aria-pressed={on}
        >
          {on ? <Check className="size-5" aria-hidden /> : <Plus className="size-5" aria-hidden />}
          {on ? "Đã thêm vào lịch ôn" : "Thêm vào lịch ôn"}
        </button>
        <div className="mt-3">
          <Words words={topic.words} tts={tts} />
        </div>
      </div>
    </details>
  );
});

/** Opens a topic and brings it to the top of the screen, by its heading's id ("topic-gia-dinh"). */
function openTopic(id: string) {
  const topic = document.getElementById(id)?.closest("details");
  if (!topic) return;
  topic.open = true;
  topic.scrollIntoView({ behavior: "instant" });
  topic.querySelector("summary")?.focus({ preventScroll: true });
}

const still = () => () => undefined;
/** What another level's page was asked for, handed on in the address. */
const handedOn = () => new URLSearchParams(window.location.search).get("tim") ?? "";

/**
 * The topics of one level's words, one row each, and a field to look for a word in all of them. Each topic can be added to
 * (or taken out of) the spaced-repetition review. `icons`: each topic's picture, by its id, drawn with the page.
 */
export function WordBank({ courseSlug, topics, icons }: { courseSlug: string; topics: WordTopic[]; icons: Record<string, ReactNode> }) {
  const { state, ready } = useProgress();
  const { tts } = useSpeechSupport();
  const level = bankLevels.find((l) => l.slug === courseSlug)!.level;
  const added = topics.filter((t) => state.topics.includes(topicKey(courseSlug, t.id))).length;

  const asked = useSyncExternalStore(still, handedOn, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? asked;
  const searching = query.trim() !== "";
  const find = useMemo(() => wordFinder(topics), [topics]);
  const found = useMemo(() => find(query), [find, query]);
  const count = found.reduce((n, t) => n + t.words.length, 0);

  // a link to a topic, from another page or on this one
  useEffect(() => {
    const go = () => openTopic(window.location.hash.slice(1));
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  // from what was found to the whole topic: once the rows are back on the page
  const [goTo, setGoTo] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (goTo) openTopic(goTo.id);
  }, [goTo]);

  return (
    <div className="mt-6">
      <SearchField label="Tìm một từ" hint="Tìm một từ (Anh hoặc Việt)" value={query} onChange={setTyped} />
      <p role="status" className={searching ? "mt-5 text-lg font-semibold" : ""}>
        {searching && (count > 0 ? `Thấy ${count} từ.` : `Không thấy từ này trong ${level}.`)}
      </p>

      {searching && count === 0 && (
        <>
          <p className="mt-1 text-ink-soft">Đây là kho từ thêm: nhiều từ dạy trong bài học không nằm ở đây.</p>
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
            <button
              type="button"
              onClick={() => {
                setTyped("");
                setGoTo({ id: `topic-${t.id}` });
              }}
              className="min-h-11 shrink-0 font-semibold underline underline-offset-4 hover:text-tangerine-deep"
            >
              Mở chủ đề
            </button>
          </div>
          <Words words={t.words} tts={tts} />
        </section>
      ))}

      <div hidden={searching}>
        <p role="status" className={`mt-5 font-semibold ${ready ? "" : "invisible"}`}>
          {added > 0 ? `Đang ôn ${added}/${topics.length} chủ đề.` : "Mở một chủ đề để thêm vào lịch ôn."}
        </p>
        <p className="text-ink-soft">
          Thêm một chủ đề thì từ của chủ đề đó vào dần các lượt luyện {SHORT}, mỗi lượt vài từ. Muốn nhanh hơn, mở{" "}
          <Link href="/on-tap-tu-vung" className="font-semibold text-ink underline underline-offset-4">Ôn từ vựng</Link> và ôn bằng thẻ từ, mỗi ngày
          tối đa {NEW_PER_DAY} từ mới.
        </p>
        <div className="mt-5 space-y-2">
          {topics.map((t) => (
            <Topic key={t.id} courseSlug={courseSlug} topic={t} icon={icons[t.id]} tone={LEVEL_TONE[level].strong} on={ready && state.topics.includes(topicKey(courseSlug, t.id))} ready={ready} tts={tts} />
          ))}
        </div>
      </div>
    </div>
  );
}
