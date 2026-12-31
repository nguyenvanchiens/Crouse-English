"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { BookOpenText, Check, Eye, EyeOff, Mic, Play, RotateCcw, Snail, Square, Volume2 } from "lucide-react";
import { sceneIntro, sceneNote } from "@/content/pictures";
import type { Exercise, HelpWord } from "@/content/types";
import { SceneLines } from "@/components/listening/scene-lines";
import { SceneDrawing, SceneStage } from "@/components/listening/scene-stage";
import { canHear, useScenePlayer } from "@/components/listening/use-scene-player";
import { AskAi } from "@/components/ask-ai";
import { SlipList } from "@/components/slip-list";
import { AI_WRITING, askToCorrect } from "@/lib/ask-ai";
import { aloudLabel, messageNote, readAloud, sentencesOf, toldIn, wordsIn } from "@/lib/own-text";
import { isRetry, SPEAK_PASS, type GlossPiece, type PackOwn, type PackText } from "@/lib/practice";
import { takenFrom } from "@/lib/scene-credit";
import { matchSpeech } from "@/lib/scoring";
import { speak, stopSpeaking } from "@/lib/sound";
import { ExerciseTitle } from "./exercise-title";
import { Foot, type FootButton } from "./foot";
import { Bubble, ItemTitle, Options, Speaker, TextBox, type ViewOf } from "./item-ui";
import { playCut } from "./item-sound";
import { useMic } from "./use-mic";

/*
 * The screens of a lesson learned part by part: a conversation heard piece by piece and then seen, a text to read, and
 * the learner's own words, asked, written and said. Each puts its own buttons in the session's footer.
 */

const COLUMN = "mx-auto flex w-full max-w-xl flex-col gap-4 short:gap-2.5";

type Choice = Extract<Exercise, { kind: "multiple-choice" | "listen-choose" }>;
const isChoice = (x: Exercise): x is Choice => x.kind === "multiple-choice" || x.kind === "listen-choose";
/** The three answers of the exam to "is it so in the text?". */
const JUDGED: Record<string, string> = { True: "Đúng", False: "Sai", "They don't say": "Bài không nói tới" };

/** A question about what was heard or read; its options are not read aloud over it. */
function Question({ x, answer, graded, onAnswer }: Pick<ViewOf<"scene">, "answer" | "graded" | "onAnswer"> & { x: Exercise }) {
  if (!isChoice(x)) return null;
  const value = answer?.kind === "choice" ? answer.index : null;
  const prompt = x.kind === "multiple-choice" ? x.prompt : (x.question ?? x.audioText);
  const judged = x.options.every((o) => o in JUDGED);
  return (
    <>
      {judged ? (
        <>
          <ItemTitle>Theo bài, câu này đúng hay sai?</ItemTitle>
          <Bubble lang="en">{prompt}</Bubble>
        </>
      ) : (
        <ItemTitle>{prompt}</ItemTitle>
      )}
      <Options options={x.options} notes={judged ? x.options.map((o) => JUDGED[o]) : undefined} answerIndex={x.answer} value={value} graded={graded} onPick={(index) => onAnswer({ kind: "choice", index })} lang={judged ? "en" : undefined} />
    </>
  );
}

/** As high as the room between the session's bars: the stage gives way, the question keeps its place. Side by side where it is wide, or low. */
const SCENE =
  "mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col gap-3 lg:max-w-none lg:grid lg:grid-cols-[1.25fr_1fr] lg:grid-rows-[minmax(0,1fr)] lg:items-start lg:gap-x-8 short:min-[32rem]:max-w-none short:min-[32rem]:grid short:min-[32rem]:grid-cols-2 short:min-[32rem]:grid-rows-[minmax(0,1fr)] short:min-[32rem]:items-start short:gap-x-5";
/** Beside something heard the answers are a little lower than elsewhere, so that all of them stay in sight. */
const ANSWERS = "flex shrink-0 flex-col gap-3 pb-4 short:gap-2 short:pb-2 [&_ul_button]:min-h-13 [&_ul_button]:py-1.5 [&_ul_button]:leading-snug short:[&_ul_button]:min-h-12 short:min-[32rem]:[&_ul]:grid-cols-1";

/** A piece of a conversation and a question about it: read the question, listen, answer. The words come when asked for. */
export function SceneView({ item, answer, graded, onAnswer, desk }: ViewOf<"scene">) {
  const { scene, from, to } = item;
  const player = useScenePlayer(scene, desk.heard);
  const [shown, setShown] = useState(false);
  const silent = player.source === "none";
  const written = item.read === true || shown || (silent && !scene.sound);
  const begun = player.started || item.again === true || written;

  let side: FootButton | null = written ? { label: "Bỏ qua", onPress: desk.giveUp } : { label: "Không nghe được", onPress: desk.readInstead };
  let main: FootButton = {
    label: "Kiểm tra",
    onPress: () => {
      player.stop();
      desk.check();
    },
    disabled: answer === null,
  };
  if (silent && !written) {
    side = { label: "Đọc lời thay", onPress: desk.readInstead };
    main = { label: "Thử lại", onPress: player.retry };
  } else if (!begun) main = { label: "Nghe", onPress: () => player.play(from, to), disabled: !canHear(player), icon: <Play className="size-5 fill-ink" aria-hidden /> };
  else if (player.playing && answer === null) main = { label: "Dừng", onPress: player.stop, icon: <Square className="size-4 fill-ink" aria-hidden /> };

  const say = written ? (
    <p>Chạm câu nào, nghe câu đó.</p>
  ) : begun ? (
    <button type="button" onClick={() => setShown(true)} className="inline-flex min-h-11 items-center gap-1.5 text-left font-semibold text-ink underline underline-offset-4">
      <Eye className="size-5 shrink-0" aria-hidden />
      {graded ? "Xem lời vừa nghe" : "Khó quá, cho xem chữ"}
    </button>
  ) : (
    <p>Đọc câu hỏi trước, rồi bấm Nghe.</p>
  );

  return (
    <div className={SCENE}>
      <SceneStage
        scene={scene}
        from={from}
        to={to}
        player={player}
        intro={from === 0 && !item.again && !isRetry(item) ? sceneIntro(scene) : undefined}
        words={written && <SceneLines scene={scene} from={from} to={to} player={player} follow tight asked={shown} />}
        say={say}
        whole
      />
      <div className={ANSWERS}>
        <Question x={item.exercise} answer={answer} graded={graded} onAnswer={onAnswer} />
      </div>
      {graded === null && <Foot side={side} main={main} />}
    </div>
  );
}

function Toggle({ on, onPress, children }: { on: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onPress} aria-pressed={on} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink px-2.5 font-semibold min-[22rem]:px-4 short:min-h-9 ${on ? "bg-sun" : "bg-card hover:bg-sky"}`}>
      {children}
    </button>
  );
}

/** The whole conversation once more, now with its words: it starts by itself, from the tap that led here. */
export function LinesView({ item, desk }: ViewOf<"lines">) {
  const { scene } = item;
  const all = scene.lines.length;
  /** how many lines were heard in their order, from the first */
  const [far, setFar] = useState(0);
  const player = useScenePlayer(
    scene,
    (line) => {
      desk.heard(line);
      setFar((n) => (n === line ? n + 1 : n));
    },
    !desk.reading,
  );
  const [showVi, setShowVi] = useState(false);
  const note = sceneNote(scene);
  const ready = canHear(player);
  const whole = far >= all;
  const again: FootButton = { label: "Nghe lại", onPress: () => player.play(), icon: <RotateCcw className="size-5" aria-hidden /> };
  const stop: FootButton = { label: "Dừng", onPress: player.stop, icon: <Square className="size-4 fill-ink" aria-hidden /> };
  const on: FootButton = { label: "Tiếp tục", onPress: desk.next };

  let side: FootButton | null = { label: "Bỏ qua", onPress: desk.next };
  let main: FootButton = { label: far > 0 || player.started ? "Nghe tiếp" : "Nghe", onPress: () => player.play(far), disabled: !ready, icon: <Play className="size-5 fill-ink" aria-hidden /> };
  if (whole || desk.reading || player.source === "none") {
    main = on;
    side = !ready ? null : player.playing ? stop : { ...again, label: whole ? "Nghe lại" : "Nghe" };
  } else if (player.playing) main = stop;

  return (
    <div className={COLUMN}>
      {scene.picture && (
        <div className="@container overflow-hidden rounded-[1.25rem] border-[2.5px] border-ink short:hidden">
          <SceneDrawing scene={scene} player={player} className="h-36 sm:h-52" />
        </div>
      )}
      <div>
        <ItemTitle>{ready ? "Nghe lại, nhìn lời" : "Đọc lại cả đoạn"}</ItemTitle>
        <p className="mt-1 text-ink-soft">Chạm vào một câu để nghe riêng câu đó và xem nghĩa.</p>
      </div>
      <div className="flex flex-wrap gap-2 min-[22rem]:gap-2.5">
        <Toggle on={showVi} onPress={() => setShowVi((v) => !v)}>
          {showVi ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          {showVi ? "Ẩn nghĩa" : "Hiện nghĩa"}
        </Toggle>
        {ready && (
          <Toggle on={player.slow} onPress={() => player.setSlow(!player.slow)}>
            <Snail className="size-5" aria-hidden />
            Nghe chậm
          </Toggle>
        )}
      </div>
      <SceneLines scene={scene} player={player} showVi={showVi} follow />
      {note && (
        <p className="rounded-2xl bg-sun-soft px-4 py-3">
          <strong>Để ý:</strong> {note}
        </p>
      )}
      {scene.real && <p className="text-sm text-ink-soft">{takenFrom(scene)}</p>}
      <Foot side={side} main={main} />
    </div>
  );
}

/**
 * A text whose words say what they mean when tapped (see GlossNote); the harder ones are underlined. They are not
 * buttons to the page: a button does not break with its line, and lets a full stop fall on the next one.
 */
export function Passage({ text, word, onWord }: { text: PackText; word: GlossPiece | null; onWord: (word: GlossPiece) => void }) {
  const tap = (x: GlossPiece) => {
    onWord(x);
    speak(x.t);
  };
  return (
    <div lang="en" className="space-y-3 text-lg leading-relaxed sm:text-xl sm:leading-relaxed">
      {text.glossed.map((pieces, i) => (
        <p key={i}>
          {pieces.map((x, k) =>
            x.vi ? (
              <span
                key={k}
                role="button"
                tabIndex={x.hard ? 0 : -1}
                aria-pressed={word === x}
                onClick={() => tap(x)}
                onKeyDown={(e: KeyboardEvent) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  e.stopPropagation();
                  tap(x);
                }}
                className={`cursor-pointer rounded-md box-decoration-clone ${x.hard ? "underline decoration-tangerine-deep decoration-dotted decoration-2 underline-offset-[5px]" : ""} ${word === x ? "bg-sun" : "hover:bg-sun-soft"}`}
              >
                {x.t}
              </span>
            ) : (
              <span key={k}>{x.t}</span>
            ),
          )}
        </p>
      ))}
    </div>
  );
}

/** What the tapped word of a text means, in a place of its own that keeps its height. */
export function GlossNote({ word }: { word: GlossPiece | null }) {
  return (
    <p className="flex min-h-11 items-center leading-snug">
      {word ? (
        <span>
          <span lang="en" className="font-display text-lg font-extrabold">{word.t}</span>
          {word.w && (
            <span className="text-ink-soft">
              {" "}
              (từ gốc: <span lang="en">{word.w}</span>)
            </span>
          )}
          : <span className="font-semibold">{word.vi}</span>
        </span>
      ) : (
        <span className="text-ink-soft">Gặp từ lạ? Chạm vào từ đó để nghe và xem nghĩa.</span>
      )}
    </p>
  );
}

export function TextView({ item, desk }: ViewOf<"text">) {
  const [word, setWord] = useState<GlossPiece | null>(null);
  return (
    <div className={COLUMN}>
      <ItemTitle>{item.text.title}</ItemTitle>
      <div className="rounded-[1.25rem] border-[2.5px] border-ink bg-card p-4 sm:p-6">
        <Passage text={item.text} word={word} onWord={setWord} />
      </div>
      <Foot
        note={<GlossNote word={word} />}
        main={{
          label: "Trả lời câu hỏi",
          onPress: () => {
            stopSpeaking();
            desk.next();
          },
        }}
      />
    </div>
  );
}

/** A question about the text, which can be opened again over it. `children`: a question that is not one of options. */
export function ReadingView({ item, answer, graded, onAnswer, children }: ViewOf<"reading"> & { children?: ReactNode }) {
  const [word, setWord] = useState<GlossPiece | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const open = () => {
    sheet.current?.showModal();
    close.current?.focus({ preventScroll: true });
  };
  return (
    <div className={COLUMN}>
      <button type="button" onClick={open} className="inline-flex min-h-11 items-center gap-1.5 self-end rounded-full border-2 border-ink bg-leaf-soft px-4 font-semibold hover:bg-sun-soft short:min-h-9">
        <BookOpenText className="size-5" aria-hidden />
        Xem lại bài
      </button>
      {children ?? <Question x={item.exercise} answer={answer} graded={graded} onAnswer={onAnswer} />}
      <dialog ref={sheet} aria-label="Bài đọc" className="m-auto w-[min(40rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.5rem] border-[2.5px] border-ink bg-card p-0 text-ink shadow-[0_6px_0_0_var(--color-ink)] backdrop:bg-ink/50">
        <div className="flex max-h-[88dvh] flex-col">
          <div className="min-h-0 overflow-y-auto px-5 pb-4 pt-5 sm:px-6">
            <h2 className="mb-3 font-display text-2xl font-extrabold leading-tight">{item.text.title}</h2>
            <Passage text={item.text} word={word} onWord={setWord} />
          </div>
          <div className="shrink-0 space-y-2 border-t-2 border-ink/15 px-5 pb-4 pt-2 sm:px-6">
            <div role="status">
              <GlossNote word={word} />
            </div>
            <button ref={close} type="button" onClick={() => sheet.current?.close()} className="btn btn-primary w-full">
              Quay lại câu hỏi
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

/** The button of the microphone, big enough to find without looking. */
export function MicButton({ listening, onPress, label = "Bấm rồi nói" }: { listening: boolean; onPress: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-pressed={listening}
      className={`mx-auto flex min-h-16 items-center gap-3 rounded-full border-[2.5px] border-ink px-7 font-display text-xl font-bold shadow-[0_4px_0_0_var(--color-ink)] active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)] short:min-h-12 ${
        listening ? "node-ring bg-tangerine" : "bg-sky-deep hover:bg-sky"
      }`}
    >
      <Mic className="size-7" aria-hidden />
      {listening ? "Đang nghe… nói đi" : label}
    </button>
  );
}

/** One side of a short exchange, on the side of who said it. */
function Turn({ mine = false, who, en, vi, onHear, children }: { mine?: boolean; who: string; en: string; vi: string; onHear?: () => void; children?: ReactNode }) {
  return (
    <div className={`practice-pop flex w-[92%] items-start gap-3 rounded-2xl border-[2.5px] border-ink px-4 py-3 ${mine ? "self-end bg-sun-soft" : "self-start bg-card"}`}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink-soft">{who}</p>
        <p lang="en" className="font-display text-xl font-bold leading-snug">{en}</p>
        <p className="text-ink-soft">{vi}</p>
        {children}
      </div>
      {onHear && (
        <button type="button" onClick={onHear} aria-label={`Nghe câu: ${en}`} className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-ink bg-sky-deep">
          <Volume2 className="size-5" aria-hidden />
        </button>
      )}
    </div>
  );
}

/** A card as the examiner hands it over: the learner asks, then sees how it is said well, and is answered. */
export function AskView({ item, desk, tts, stt }: ViewOf<"ask">) {
  const { card } = item;
  const [heard, setHeard] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const answer = () => {
    if (!(card.sound && playCut(card.sound)) && tts) speak(card.reply);
  };
  const reveal = () => {
    setAsked(true);
    if (!desk.reading) answer();
  };
  const mic = useMic((text) => {
    setHeard(text);
    if (text.trim()) desk.mark("said");
    reveal();
  });
  const right = heard !== null && card.en.some((en) => matchSpeech(en, heard).percent >= SPEAK_PASS);
  return (
    <div className={COLUMN}>
      <ItemTitle>Đổi vai: bạn hỏi</ItemTitle>
      <p className="text-lg">{card.cue}</p>
      {!asked ? (
        <>
          <p lang="en" className="mx-auto my-3 w-fit max-w-full -rotate-2 rounded-xl border-[2.5px] border-ink bg-sun px-8 py-7 text-center font-display text-3xl font-extrabold leading-tight shadow-[0_5px_0_0_var(--color-ink)] short:my-1 short:py-3">
            {card.card}
          </p>
          {stt ? (
            <>
              <MicButton listening={mic.listening} onPress={mic.start} />
              <p role="status" className="min-h-6 text-center font-semibold text-tangerine-ink">{mic.problem}</p>
            </>
          ) : (
            <p className="text-center text-ink-soft">Nói to câu hỏi của bạn, rồi bấm nút bên dưới.</p>
          )}
        </>
      ) : (
        <>
          <Turn mine who="Bạn hỏi" en={card.en[0]} vi={card.vi} onHear={tts ? () => speak(card.en[0]) : undefined}>
            {heard && (
              <p className={`mt-1.5 font-semibold ${right ? "text-leaf-ink" : ""}`}>
                {right ? "Bạn nói rõ lắm! " : ""}
                <span className="font-medium text-ink-soft">Máy nghe được: “{heard}”</span>
              </p>
            )}
          </Turn>
          <Turn who="Người kia đáp" en={card.reply} vi={card.replyVi} onHear={card.sound || tts ? answer : undefined} />
        </>
      )}
      {asked ? (
        <Foot
          side={{
            label: "Hỏi lại",
            onPress: () => {
              stopSpeaking();
              setAsked(false);
              setHeard(null);
            },
          }}
          main={{ label: "Tiếp tục", onPress: desk.next }}
        />
      ) : (
        <Foot side={{ label: "Bỏ qua", onPress: desk.next }} main={{ label: "Tôi hỏi rồi", onPress: reveal, disabled: mic.listening }} />
      )}
    </div>
  );
}

/** Words to write with, folded until they are needed. */
function HelpWords({ words, open = false, onPick }: { words: HelpWord[]; open?: boolean; onPick: (en: string) => void }) {
  if (words.length === 0) return null;
  return (
    <details open={open} className="rounded-2xl border-2 border-ink/15 bg-card">
      <summary className="min-h-11 cursor-pointer px-4 py-2.5 font-semibold">Từ cần dùng</summary>
      <ul className="flex flex-wrap gap-2 px-4 pb-4 pt-1">
        {words.map(([en, vi]) => (
          <li key={en}>
            <button type="button" onClick={() => onPick(en)} className="min-h-11 rounded-xl border-2 border-ink bg-sky px-3 py-1.5 text-left leading-tight hover:bg-sun-soft">
              <span lang="en" className="block font-bold">{en}</span>
              <span className="block text-sm text-ink-soft">{vi}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

const framesOf = (own: PackOwn) => ("frames" in own.write ? own.write.frames : []);

/** A sentence with its gap to write in. */
function GapSentence({ own, n, value, onChange, onEnter, autoFocus = false, small = false }: { own: PackOwn; n: number; value: string; onChange: (v: string) => void; onEnter?: () => void; autoFocus?: boolean; small?: boolean }) {
  const { before, after } = framesOf(own)[n];
  return (
    <p lang="en" className={`font-display font-bold ${small ? "text-lg leading-[2.6rem]" : "text-2xl leading-[3.2rem]"}`}>
      {before}{" "}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || !onEnter) return;
          e.preventDefault();
          onEnter();
        }}
        // a keyboard is ready to type; a phone opens its own only for a tap
        autoFocus={autoFocus && typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches}
        aria-label={`Phần của bạn trong câu: ${before} … ${after}`}
        lang="en"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="next"
        maxLength={60}
        style={{ width: `min(100%, ${Math.max(7, value.length + 2)}ch)` }}
        className="rounded-t-lg border-b-[3px] border-ink bg-sun-soft px-2 py-1 text-center leading-tight"
      />
      {after}
    </p>
  );
}

const useGaps = (own: PackOwn, desk: ViewOf<"frame">["desk"]) => {
  const gaps = framesOf(own).map((_, i) => desk.own.gaps?.[i] ?? "");
  return { gaps, put: (n: number, v: string) => desk.write({ ...desk.own, gaps: gaps.map((g, i) => (i === n ? v : g)) }) };
};

/** A sentence about oneself to finish. */
export function FrameView({ item, desk }: ViewOf<"frame">) {
  const { own, n, frame, only } = item;
  const { gaps, put } = useGaps(own, desk);
  const empty = gaps[n].trim() === "";
  const those = only ?? gaps.map((_, i) => i);
  const at = those.indexOf(n);
  // this one is among them: the button waits for it
  const toSay = those.filter((i) => i === n || gaps[i].trim() !== "").length;
  const label = at + 1 < those.length ? "Câu tiếp" : only ? aloudLabel(toSay) : "So với bài mẫu";
  return (
    <div className={COLUMN}>
      <div className="flex items-baseline justify-between gap-3">
        <ItemTitle>{own.title}</ItemTitle>
        <p className="shrink-0 font-bold tabular-nums text-ink-soft">
          Câu {at + 1}/{those.length}
        </p>
      </div>
      <div className="rounded-[1.25rem] border-[2.5px] border-ink bg-card px-5 py-4 short:py-2">
        <GapSentence own={own} n={n} value={gaps[n]} onChange={(v) => put(n, v)} onEnter={() => !empty && desk.next()} autoFocus />
        <p className="mt-1 text-ink-soft">{frame.vi}</p>
      </div>
      {/* on the first day most of these are new: a tap finishes the sentence */}
      <HelpWords words={frame.help} open={only !== undefined} onPick={(en) => put(n, en)} />
      {at === 0 && <p className="text-sm text-ink-soft">Những gì bạn viết chỉ lưu trên máy này.</p>}
      <Foot side={{ label: "Bỏ qua", onPress: desk.next }} main={{ label, onPress: desk.next, disabled: empty }} />
    </div>
  );
}

/** A short message to write. */
export function ComposeView({ item, desk }: ViewOf<"compose">) {
  const { own } = item;
  if ("frames" in own.write) return null;
  const { prompt, points, minWords } = own.write;
  const text = desk.own.text ?? "";
  const n = wordsIn(text);
  const write = (t: string) => desk.write({ ...desk.own, text: t });
  return (
    <div className={COLUMN}>
      <ItemTitle>{own.title}</ItemTitle>
      <p>{prompt}</p>
      <ol className="space-y-1.5 rounded-2xl bg-sun-soft px-4 py-3">
        {points.map((p, i) => (
          <li key={p} className="flex gap-2.5 font-medium">
            <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-card text-sm font-bold">{i + 1}</span>
            {p}
          </li>
        ))}
      </ol>
      <div>
        <TextBox value={text} onChange={write} onEnter={() => undefined} disabled={false} label="Bài viết của bạn" placeholder="Hi …" lines={6} tone="border-ink" />
        <p className={`mt-1.5 text-right font-semibold tabular-nums ${n >= minWords ? "text-leaf-ink" : "text-ink-soft"}`}>
          {n}/{minWords} từ
        </p>
      </div>
      <HelpWords words={own.write.help} onPick={(en) => write(`${text}${text && !/\s$/.test(text) ? " " : ""}${en} `)} />
      <p className="text-sm text-ink-soft">Những gì bạn viết chỉ lưu trên máy này.</p>
      <Foot side={{ label: "Bỏ qua", onPress: desk.next }} main={{ label: "So với bài mẫu", onPress: desk.next, disabled: n === 0 }} />
    </div>
  );
}

/** Enough written for somebody to say something about. */
const isLong = (text: string) => wordsIn(text) >= 5;

/** What was written, open to be changed, beside how it can be said. */
export function CompareView({ item, desk }: ViewOf<"compare">) {
  const { own } = item;
  const { gaps, put } = useGaps(own, desk);
  const [ticked, setTicked] = useState<readonly number[]>([]);
  const message = "frames" in own.write ? null : own.write;
  const note = message ? messageNote(desk.own.text ?? "", message.minWords) : messageNote(gaps.join(" "), 1);
  return (
    <div className={COLUMN}>
      <div>
        <ItemTitle>So bài của bạn với bài mẫu</ItemTitle>
        <p className="mt-1 text-ink-soft">{note}</p>
      </div>
      {message ? (
        <>
          <TextBox value={desk.own.text ?? ""} onChange={(text) => desk.write({ ...desk.own, text })} onEnter={() => undefined} disabled={false} label="Bài viết của bạn" lines={6} tone="border-ink" />
          <div className="rounded-2xl border-2 border-leaf bg-leaf-soft px-4 py-3">
            <p className="text-sm font-bold">Bài mẫu</p>
            <p lang="en" className="mt-1 whitespace-pre-line font-medium leading-relaxed">{message.model}</p>
          </div>
          <SlipList text={desk.own.text ?? ""} onFix={(text) => desk.write({ ...desk.own, text })} />
          {isLong(desk.own.text ?? "") && <AskAi {...AI_WRITING} text={askToCorrect(desk.own.text ?? "", [message.prompt, ...message.points].join(" "))} />}
        </>
      ) : (
        <ul className="space-y-3">
          {framesOf(own).map((f, n) => (
            <li key={n} className="rounded-2xl border-2 border-ink bg-card px-4 py-2.5">
              <GapSentence own={own} n={n} value={gaps[n]} onChange={(v) => put(n, v)} small />
              <p className="mt-1 text-ink-soft">
                Mẫu:{" "}
                <span lang="en" className="font-semibold text-leaf-ink">{`${f.before} ${f.sample}${f.after}`.trim()}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
      <fieldset>
        <legend className="font-semibold">Soát lại hai điều:</legend>
        {own.check.map((c, i) => (
          <label key={c} className="mt-2 flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border-2 border-ink/15 bg-card px-4 py-2.5">
            <input type="checkbox" checked={ticked.includes(i)} onChange={() => setTicked((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]))} className="mt-1 size-5 shrink-0 accent-leaf" />
            <span>{c}</span>
          </label>
        ))}
      </fieldset>
      <Foot main={{ label: "Tiếp tục", onPress: desk.next }} />
    </div>
  );
}

/** What was written, said aloud, a sentence at a time. At the end of a first session it is not yet the lesson's last part. */
export function TellView({ item, desk, tts, stt }: ViewOf<"tell">) {
  const { own, only } = item;
  const mine = toldIn(item, desk.own);
  const model = "frames" in own.write ? own.write.frames.map((f) => `${f.before} ${f.sample}${f.after}`.trim()) : sentencesOf(own.write.model);
  const sentences = mine.length > 0 ? mine : model;
  const [at, setAt] = useState(0);
  const [results, setResults] = useState<Record<number, { word: string; matched: boolean }[]>>({});
  const said = () => {
    if (!only) desk.mark("said");
  };
  const mic = useMic((text) => {
    if (!text.trim()) return;
    said();
    setResults((r) => ({ ...r, [at]: readAloud(sentences[at], text) }));
    setAt((i) => Math.min(i + 1, sentences.length - 1));
  });
  const read = () => {
    said();
    desk.next();
  };
  const over = sentences.every((_, i) => results[i] !== undefined);
  return (
    <div className={COLUMN}>
      <div>
        <ItemTitle>{mine.length > 0 ? "Đọc to bài của bạn" : "Đọc to bài mẫu"}</ItemTitle>
        <p className="mt-1 text-ink-soft">{stt ? "Bấm micro rồi đọc từng câu. Chữ xanh là máy nghe rõ." : "Đọc to từng câu, như đang kể cho một người bạn."}</p>
      </div>
      <ol className="space-y-2.5">
        {sentences.map((s, i) => (
          <li key={i} className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2 ${stt && i === at && !over ? "border-ink bg-sun-soft" : "border-ink/15 bg-card"}`}>
            <button type="button" onClick={() => setAt(i)} disabled={!stt || mic.listening} aria-current={i === at || undefined} className="min-h-11 min-w-0 flex-1 text-left font-display text-lg font-semibold leading-snug disabled:cursor-default">
              <span lang="en">
                {results[i]
                  ? results[i].map((w, k) => (
                      <span key={k} className={w.matched ? "text-leaf-ink" : "text-tangerine-ink underline decoration-wavy"}>
                        {w.word}{" "}
                      </span>
                    ))
                  : s}
              </span>
            </button>
            {results[i] && <Check className="size-5 shrink-0 text-leaf" strokeWidth={3} aria-label="đã đọc" />}
            {tts && (
              <button type="button" onClick={() => speak(s)} aria-label={`Nghe máy đọc câu ${i + 1}`} className="grid size-11 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-sky">
                <Volume2 className="size-5" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ol>
      <p role="status" className="min-h-6 text-center font-semibold text-tangerine-ink">{mic.problem}</p>
      {!stt ? (
        <Foot side={{ label: "Bỏ qua", onPress: desk.next }} main={{ label: "Tôi đọc rồi", onPress: read }} />
      ) : over ? (
        <Foot side={{ label: "Đọc lại", onPress: () => (setResults({}), setAt(0)) }} main={{ label: "Xong", onPress: desk.next }} />
      ) : (
        <Foot
          side={{ label: "Tôi đọc rồi", onPress: read, disabled: mic.listening }}
          main={{ label: mic.listening ? "Đang nghe…" : `Đọc câu ${at + 1}`, onPress: mic.start, icon: <Mic className="size-5" aria-hidden /> }}
        />
      )}
    </div>
  );
}

/** Something said to the learner, with three things to answer; in writing for who cannot listen. */
export function SaidView({ item, answer, graded, onAnswer, tts, onHear }: ViewOf<"exercise"> & { onHear: (slow: boolean) => void }) {
  const x = item.exercise;
  if (x.kind !== "listen-choose") return null;
  const silent = item.read === true || (!item.sound && !tts);
  return (
    <div className={COLUMN}>
      <ExerciseTitle>{x.question}</ExerciseTitle>
      {silent || graded ? (
        // in the place of the two buttons: the options hardly move when the words come out
        <div className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-card px-4 py-3 [min-height:6.25rem] short:min-h-0 short:py-2">
          {!silent && <Speaker text={x.audioText} label="Nghe lại" onPlay={() => onHear(false)} />}
          <div className="min-w-0 flex-1">
            <p lang="en" className="font-display text-xl font-bold leading-snug short:text-lg">{x.audioText}</p>
            {graded && x.meaning && <p className="mt-1 text-ink-soft">{x.meaning.vi}</p>}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-4 short:justify-start">
          <Speaker text={x.audioText} label="Nghe lại" big onPlay={() => onHear(false)} />
          <Speaker text={x.audioText} label="Nghe chậm" slow onPlay={() => onHear(true)} />
        </div>
      )}
      <Options options={x.options} answerIndex={x.answer} value={answer?.kind === "choice" ? answer.index : null} graded={graded} onPick={(index) => onAnswer({ kind: "choice", index })} lang={item.of === "reply" ? "en" : undefined} />
    </div>
  );
}
