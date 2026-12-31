"use client";

import { memo, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Languages, LoaderCircle, Pause, Play, RotateCcw, Snail } from "lucide-react";
import { AddWordButton } from "@/components/add-word-button";
import type { GlossPiece } from "@/lib/practice";
import { speak } from "@/lib/sound";
import type { StoryPageData } from "@/lib/story-page";
import { useStorySound, type StorySound } from "./use-story-sound";

/** After a scroll by hand, the text is left where it is for this long. */
const LEFT_ALONE_MS = 5000;

interface Tapped {
  para: number;
  at: number;
}

/** One paragraph: its words say what they mean when tapped, and it can be heard and translated by itself. */
const Paragraph = memo(function Paragraph({
  i,
  pieces,
  vi,
  said,
  shown,
  tapped,
  canHear,
  onWord,
  onPlay,
  onVi,
}: {
  i: number;
  pieces: GlossPiece[];
  vi: string;
  said: boolean;
  shown: boolean;
  tapped: number | null;
  canHear: boolean;
  onWord: (para: number, at: number) => void;
  onPlay: (para: number) => void;
  onVi: (para: number) => void;
}) {
  return (
    <div data-para={i} className={`-mx-2 scroll-mb-72 md:scroll-mb-48 scroll-mt-24 rounded-2xl px-2 py-1.5 transition-colors duration-200 sm:-mx-3 sm:px-3 ${said ? "bg-sun-soft" : ""}`}>
      <p lang="en" className="text-lg leading-relaxed sm:text-xl sm:leading-relaxed">
        {pieces.map((x, k) =>
          x.vi ? (
            // not a button to the page: a button does not break with its line
            <span
              key={k}
              role="button"
              tabIndex={x.hard ? 0 : -1}
              aria-pressed={tapped === k}
              onClick={() => onWord(i, k)}
              onKeyDown={(e: KeyboardEvent) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onWord(i, k);
              }}
              className={`cursor-pointer rounded-md box-decoration-clone ${x.hard ? "underline decoration-tangerine-deep decoration-dotted decoration-2 underline-offset-[5px]" : ""} ${tapped === k ? "bg-sun" : "hover:bg-sun-soft"}`}
            >
              {x.t}
            </span>
          ) : (
            <span key={k}>{x.t}</span>
          ),
        )}
      </p>
      {shown && <p className="mt-1 text-ink-soft">{vi}</p>}
      <div className="-ml-2 flex">
        <button type="button" onClick={() => onPlay(i)} disabled={!canHear} className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm font-semibold text-ink-soft hover:bg-card hover:text-ink disabled:opacity-40">
          <Play className="size-3.5 fill-current" aria-hidden />
          Nghe từ đây
        </button>
        <button type="button" onClick={() => onVi(i)} aria-pressed={shown} className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm font-semibold text-ink-soft hover:bg-card hover:text-ink">
          <Languages className="size-4" aria-hidden />
          {shown ? "Ẩn nghĩa" : "Dịch đoạn này"}
        </button>
      </div>
    </div>
  );
});

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The button, how far it is, and the snail; over them what the tapped word means. It stays in sight. */
function Player({ sound, word, example }: { sound: StorySound; word: GlossPiece | null; example?: string }) {
  const { source, playing, slow, second, seconds } = sound;
  const Icon = source === "loading" ? LoaderCircle : source === "none" ? RotateCcw : playing ? Pause : Play;
  const label = source === "loading" ? "Đang tải tiếng" : source === "none" ? "Tải lại tiếng" : playing ? "Dừng" : second > 0 ? "Nghe tiếp" : "Nghe truyện";
  return (
    <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 mt-6 md:bottom-4 rounded-[1.25rem] border-[2.5px] border-ink bg-card px-3 py-2 shadow-[0_4px_0_0_var(--color-ink)]">
      <div role="status" className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 leading-snug">
        {word?.vi ? (
          <>
            <p className="min-w-0 flex-1">
              <span lang="en" className="font-display text-lg font-extrabold">{word.t}</span>
              {word.w && (
                <span className="text-ink-soft">
                  {" "}
                  (từ gốc: <span lang="en">{word.w}</span>)
                </span>
              )}
              : <span className="font-semibold">{word.vi}</span>
            </p>
            <AddWordButton key={word.t} small word={{ word: word.w ?? word.t, meaning: word.vi, example }} />
          </>
        ) : (
          <p className="text-ink-soft">Chạm vào từ lạ để xem nghĩa.</p>
        )}
      </div>
      <div className="flex items-center gap-3 border-t-2 border-ink/15 pt-2">
        <button
          type="button"
          aria-label={label}
          disabled={source === "loading"}
          onClick={() => (source === "none" ? sound.retry() : playing ? sound.stop() : sound.play())}
          className="grid size-12 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-tangerine transition-transform active:translate-y-0.5"
        >
          <Icon className={`size-6 ${source === "loading" ? "animate-spin" : ""} ${Icon === Play || Icon === Pause ? "fill-ink" : ""}`} strokeWidth={2.5} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <div aria-hidden className="h-3 overflow-hidden rounded-full border-2 border-ink bg-card">
            <div className="h-full bg-tangerine" style={{ width: `${Math.min(100, (100 * second) / seconds)}%` }} />
          </div>
          <p className="mt-1 text-sm font-medium tabular-nums text-ink-soft">{source === "none" ? "Chưa tải được tiếng" : `${clock(second)} / ${clock(seconds)}`}</p>
        </div>
        <button
          type="button"
          onClick={sound.turnSlow}
          aria-pressed={slow}
          aria-label="Nghe chậm"
          title="Nghe chậm"
          className={`grid size-11 shrink-0 place-items-center rounded-xl border-2 border-ink ${slow ? "bg-sun" : "bg-card hover:bg-sky"}`}
        >
          <Snail className="size-6" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** The sentence of a paragraph a tapped word stands in, for its card. */
function sentenceOf(pieces: GlossPiece[], at: number): string | undefined {
  const text = pieces.map((p) => p.t).join("");
  const pos = pieces.slice(0, at).reduce((n, p) => n + p.t.length, 0);
  const start = Math.max(0, ...[...text.matchAll(/[.!?]["']?\s+/g)].map((m) => m.index + m[0].length).filter((e) => e <= pos));
  const rest = text.slice(start);
  const end = /[.!?]["']?(?=\s|$)/.exec(rest);
  const sentence = rest.slice(0, end ? end.index + end[0].length : undefined).trim();
  return sentence.length <= 160 ? sentence : undefined;
}

/** A story to read and hear at once: the paragraph being read is lit and kept in sight. */
export function StoryReader({ story, start, onPara }: { story: StoryPageData; start: number; onPara: (para: number) => void }) {
  const sound = useStorySound(story.sound, start, onPara);
  const [tapped, setTapped] = useState<Tapped | null>(null);
  const [shown, setShown] = useState<readonly number[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const byHand = useRef(0);
  const { playing, para } = sound;
  useEffect(() => {
    if (!playing || Date.now() - byHand.current < LEFT_ALONE_MS) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current?.querySelector(`[data-para="${para}"]`)?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }, [para, playing]);
  useEffect(() => {
    const touched = () => {
      byHand.current = Date.now();
    };
    window.addEventListener("wheel", touched, { passive: true });
    window.addEventListener("touchmove", touched, { passive: true });
    return () => {
      window.removeEventListener("wheel", touched);
      window.removeEventListener("touchmove", touched);
    };
  }, []);
  // the same function for every paragraph, whatever has changed since: the others are not drawn again
  const act = useRef({ play: sound.play });
  useEffect(() => {
    act.current = { play: sound.play };
  });
  const [does] = useState(() => ({
    word: (p: number, at: number) => {
      setTapped({ para: p, at });
      speak(story.paras[p].pieces[at].t);
    },
    play: (p: number) => {
      byHand.current = 0;
      act.current.play(p);
    },
    vi: (p: number) => setShown((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p])),
  }));
  const word = tapped ? story.paras[tapped.para].pieces[tapped.at] : null;
  const begun = playing || sound.second > 0;
  return (
    <div>
      <div ref={list} className="space-y-1">
        {story.paras.map(({ pieces, vi }, i) => (
          <Paragraph
            key={i}
            i={i}
            pieces={pieces}
            vi={vi}
            said={begun && i === para}
            shown={shown.includes(i)}
            tapped={tapped?.para === i ? tapped.at : null}
            canHear={sound.source === "ready"}
            onWord={does.word}
            onPlay={does.play}
            onVi={does.vi}
          />
        ))}
      </div>
      <Player sound={sound} word={word} example={tapped ? sentenceOf(story.paras[tapped.para].pieces, tapped.at) : undefined} />
    </div>
  );
}
