"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Volume2, X } from "lucide-react";
import type { IpaSound } from "@/content/ipa";
import { scrollToClear } from "@/lib/clear-of";
import { speak, useSpeechSupport } from "@/lib/speech";

const GROUPS: { key: string; title: string; note: string; filter: (s: IpaSound) => boolean }[] = [
  { key: "short", title: "Nguyên âm ngắn", note: "Đọc gọn, không kéo dài.", filter: (s) => s.group === "short" },
  { key: "long", title: "Nguyên âm dài", note: "Dấu ː nghĩa là kéo dài âm.", filter: (s) => s.group === "long" },
  { key: "diphthong", title: "Nguyên âm đôi", note: "Trượt từ âm đầu sang âm sau.", filter: (s) => s.group === "diphthong" },
  { key: "voiceless", title: "Phụ âm vô thanh", note: "Chỉ có hơi, cổ họng không rung.", filter: (s) => s.group === "consonant" && s.voiced === false },
  { key: "voiced", title: "Phụ âm hữu thanh", note: "Đặt tay lên cổ: cổ họng rung.", filter: (s) => s.group === "consonant" && s.voiced === true },
];

/** IPA glyphs are not in the display fonts; use a system face that has them. */
const IPA_FONT = { fontFamily: '"Segoe UI", "Noto Sans", "Lucida Sans Unicode", system-ui, sans-serif' };

const say = (word: string, rate = 0.8) => speak(word, { rate, accent: "GB" });

/** The example words of a sound, each a button to hear it; `inRow`: as many beside each other as there is room for. */
function Examples({ sound, tts, inRow = false }: { sound: IpaSound; tts: boolean; inRow?: boolean }) {
  return (
    <ul className={inRow ? "mt-3 flex flex-wrap gap-2" : "mt-2 space-y-2"}>
      {sound.examples.map((e) => (
        <li key={e.word}>
          <button
            type="button"
            onClick={() => say(e.word)}
            disabled={!tts}
            className={`flex min-h-11 items-center rounded-xl border-2 border-ink bg-sky px-3 text-left hover:bg-sun-soft disabled:opacity-60 ${inRow ? "gap-2" : "w-full gap-3"}`}
          >
            <Volume2 className="size-5 shrink-0" aria-hidden />
            <span className="font-display text-lg font-bold" lang="en">
              {e.word}
            </span>
            <span className="ml-auto text-ink-soft" style={IPA_FONT}>
              {e.ipa}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The two words that tell a sound from the one it is often taken for. */
function PairWords({ words, tts }: { words: [string, string]; tts: boolean }) {
  return words.map((w) => (
    <button key={w} type="button" onClick={() => say(w, 0.7)} disabled={!tts} className="btn btn-ghost min-h-11 px-4 text-base">
      <Volume2 className="size-4" aria-hidden />
      <span lang="en">{w}</span>
    </button>
  ));
}

const PAIR_NOTE = "Nghe liền hai từ nhiều lần cho tới khi tai phân biệt được.";
const NO_VOICE = "Trình duyệt này chưa hỗ trợ đọc to. Hãy thử Chrome, Edge hoặc Safari.";

/**
 * The tapped sound on a phone or a tablet: it comes up above the tab bar, and the page scrolls so that the tile stays in
 * sight over it. Another tile shows its sound at once; a tap elsewhere, Escape and "Đóng" close it. For the keyboard it
 * stands between its tile and the next one.
 */
function SoundSheet({ sound, tap, tts, onClose }: { sound: IpaSound; tap: { tile: HTMLElement }; tts: boolean; onClose: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const { tile } = tap;
  const close = useCallback(() => {
    tile.focus({ preventScroll: true });
    onClose();
  }, [tile, onClose]);

  useEffect(() => {
    words.current!.scrollTop = 0;
    sheet.current!.focus({ preventScroll: true });
    const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    window.scrollBy({ top: scrollToClear(tap.tile.getBoundingClientRect(), header, sheet.current!.getBoundingClientRect().top) });
  }, [tap]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onClick = (e: MouseEvent) => {
      const at = e.target as Element;
      if (sheet.current?.contains(at) || at.closest("[data-sound]")) return;
      // the focus goes back to the tile, unless what was tapped has taken it
      const taken = document.activeElement !== document.body && !sheet.current?.contains(document.activeElement);
      (taken ? onClose : close)();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    // an iPhone sends a tap on plain text or on nothing as a click only where the pointer says it can be pressed
    document.body.style.cursor = "pointer";
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
      document.body.style.cursor = "";
    };
  }, [close, onClose]);

  const onTab = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const buttons = [...sheet.current!.querySelectorAll<HTMLElement>("button:enabled")];
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey ? at > 0 : at < buttons.length - 1) return;
    // from the tile the browser goes on to the next one; backwards it is the tile itself
    if (e.shiftKey) e.preventDefault();
    close();
  };

  return (
    <div
      ref={sheet}
      role="dialog"
      aria-labelledby="sound-name"
      aria-describedby="sound-tip"
      tabIndex={-1}
      onKeyDown={onTab}
      className="focus-quiet fixed inset-x-0 bottom-[calc(4rem+2.5px+env(safe-area-inset-bottom))] z-40 overflow-clip md:bottom-0 lg:hidden print:hidden"
    >
      <div
        ref={words}
        className="practice-sheet mx-auto max-h-[max(50dvh,calc(100dvh-17rem))] max-w-2xl overflow-y-auto overscroll-contain rounded-t-[1.5rem] border-[2.5px] border-b-0 border-ink bg-card px-4 pb-4 pt-3 sm:px-6"
      >
        <div className="flex items-center justify-between gap-3">
          <p id="sound-name" className="text-5xl leading-none" style={IPA_FONT}>
            <span className="sr-only">Âm </span>/{sound.symbol}/
          </p>
          <button type="button" onClick={close} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink px-4 font-semibold hover:bg-sun-soft">
            <X className="size-5" aria-hidden />
            Đóng
          </button>
        </div>
        <p id="sound-tip" className="mt-2">
          {sound.tip}
        </p>
        <Examples sound={sound} tts={tts} inRow />
        {sound.pair && (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-ink/10 pt-3">
              <p className="mr-1 font-semibold">
                Dễ nhầm với <span style={IPA_FONT}>/{sound.pair.symbol}/</span>
              </p>
              <PairWords words={sound.pair.words} tts={tts} />
            </div>
            <p className="mt-2 text-sm text-ink-soft">{PAIR_NOTE}</p>
          </>
        )}
        {!tts && <p className="mt-3 text-sm text-ink-soft">{NO_VOICE}</p>}
      </div>
    </div>
  );
}

export function IpaChart({ sounds }: { sounds: IpaSound[] }) {
  /** the sound tapped last; until then the panel beside the chart shows the first one */
  const [selected, setSelected] = useState<IpaSound | null>(null);
  /** the tile the panel came up from, a new one at each tap; null while there is no panel over the page */
  const [tap, setTap] = useState<{ tile: HTMLElement } | null>(null);
  const closeSheet = useCallback(() => setTap(null), []);
  const { tts } = useSpeechSupport();
  const shown = selected ?? sounds[0];

  const open = (sound: IpaSound, tile: HTMLElement) => {
    setSelected(sound);
    say(sound.examples[0].word);
    if (!window.matchMedia("(min-width: 64rem)").matches) setTap({ tile });
  };

  return (
    // the room below: the last tiles too can stand above the panel
    <div className="mt-10 grid gap-10 max-lg:pb-20 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="space-y-8">
        {GROUPS.map((g) => {
          const items = sounds.filter(g.filter);
          return (
            <section key={g.key} aria-labelledby={`ipa-${g.key}`}>
              <h2 id={`ipa-${g.key}`} className="font-display text-2xl font-extrabold">
                {g.title} <span className="text-lg font-bold text-ink-soft">({items.length})</span>
              </h2>
              <p className="text-ink-soft">{g.note}</p>
              <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
                {items.map((x) => {
                  const active = x === selected;
                  // beside the chart the first sound is shown before any was tapped
                  const first = selected === null && x === shown;
                  return (
                    <li key={x.symbol}>
                      <button
                        type="button"
                        data-sound
                        onClick={(e) => open(x, e.currentTarget)}
                        aria-pressed={active}
                        aria-label={`${x.symbol} ${x.examples[0].word}: xem âm này`}
                        className={`flex h-20 w-full flex-col items-center justify-center rounded-2xl border-[2.5px] border-ink transition-transform hover:-translate-y-0.5 ${
                          active ? "bg-ink text-card" : `bg-card hover:bg-sun-soft ${first ? "lg:bg-ink lg:text-card lg:hover:bg-ink" : ""}`
                        }`}
                      >
                        <span className="text-3xl leading-none" style={IPA_FONT}>
                          {x.symbol}
                        </span>
                        <span className={`mt-1 text-xs font-semibold ${active ? "text-card/80" : `text-ink-soft ${first ? "lg:text-card/80" : ""}`}`}>
                          {x.examples[0].word}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <div className="clay p-6">
          <p className="text-sm font-semibold text-ink-soft">Âm đang xem</p>
          <div aria-live="polite">
            <p className="mt-1 text-6xl leading-none" style={IPA_FONT}>
              /{shown.symbol}/
            </p>
            <p className="mt-4 leading-relaxed">{shown.tip}</p>
          </div>
          <h3 className="mt-6 font-display text-lg font-bold">Từ ví dụ</h3>
          <Examples sound={shown} tts={tts} />
          {shown.pair && (
            <>
              <h3 className="mt-6 font-display text-lg font-bold">
                Dễ nhầm với <span style={IPA_FONT}>/{shown.pair.symbol}/</span>
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <PairWords words={shown.pair.words} tts={tts} />
              </div>
              <p className="mt-2 text-sm text-ink-soft">{PAIR_NOTE}</p>
            </>
          )}
          {!tts && <p className="mt-4 text-sm text-ink-soft">{NO_VOICE}</p>}
        </div>
      </aside>

      {tap && selected && <SoundSheet sound={selected} tap={tap} tts={tts} onClose={closeSheet} />}
    </div>
  );
}
