"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, Minus, Plus, X } from "lucide-react";
import { CASINO, CASINO_GAMES, DICE_PAYS, HILO_MAX_STEPS, SLOT_SYMBOLS, SLOT_TWO_CHERRIES, SUITS, type SlotSymbol } from "@/content/casino";
import {
  cardMark,
  cardName,
  casinoLucky,
  colourOf,
  diceCall,
  diceReturn,
  drawCard,
  hiloDone,
  hiloStep,
  hiloWon,
  numberWord,
  payOf,
  rollDice,
  rouletteCall,
  rouletteReturn,
  slotsCall,
  slotsReturn,
  spinReel,
  spinSlots,
  spinWheel,
  stakeTop,
  type Card,
  type CasinoLucky,
  type DiceBet,
  type RouletteBet,
} from "@/lib/casino";
import { play } from "@/lib/farm-sfx";
import { speak } from "@/lib/speech";
import { SayButton } from "./farm-parts";

const rand = () => Math.random();
const CHIPS = [5, 10, 25, 50, 100];
const DIE = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
const slow = () => typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface CasinoProps {
  game: number;
  onGame: (i: number) => void;
  coins: number;
  /** today's winnings so far, net of what was staked */
  net: number;
  winCap: number;
  boosted: boolean;
  onBet: (stake: number) => boolean;
  onPay: (amount: number) => void;
  onQuiz?: (right: boolean) => void;
  onEarn: () => void;
}

/** what a round ended with, for the line under the table */
interface Outcome {
  call: string;
  vi?: string;
  paid: number;
  stake: number;
  capped: boolean;
  lucky: boolean;
}

/**
 * A table at the casino: the game, the stake, a lucky phrase that pays a tenth more, and what is left to win
 * today. Out of coins, it sends the learner to study (there is no loss limit: the coins come from learning).
 */
export function CasinoTable({ game, onGame, coins, net, winCap, boosted, onBet, onPay, onQuiz, onEarn }: CasinoProps) {
  const id = CASINO_GAMES[game]?.id ?? "roulette";
  const [stake, setStake] = useState<number>(CASINO.minStake * 2);
  const [quiz, setQuiz] = useState<CasinoLucky>(() => casinoLucky(rand));
  const [answer, setAnswer] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<Outcome | null>(null);
  const lucky = answer !== null && answer === quiz.answer;
  const winLeft = Math.max(0, winCap - net);
  const full = winLeft <= 0;
  const top = stakeTop(coins, CASINO.maxStake);
  const broke = coins < CASINO.minStake;
  const bet = Math.max(CASINO.minStake, Math.min(stake, top));
  /** what was left to win and whether the lucky phrase was right, as they were when the stake went down */
  const atBet = useRef({ left: 0, lucky: false });

  /** puts the stake down; false when it could not be (too few coins, or the day's winnings are full) */
  const place = (): boolean => {
    if (busy || full || broke || bet > coins) return false;
    if (!onBet(bet)) return false;
    atBet.current = { left: winCap - net, lucky };
    play("coin");
    setOut(null);
    return true;
  };
  /** a round ended: pays what it won (with the lucky tenth, up to the day's cap), says the call, a new lucky phrase */
  const settle = (call: string, returns: number, staked: number, vi?: string) => {
    const { left, lucky: luck } = atBet.current;
    const paid = payOf(staked, returns, luck, left);
    if (paid > 0) {
      onPay(paid);
      play("right");
    } else play("wrong");
    const capped = returns > 0 && paid < Math.floor(staked * returns * (luck ? CASINO.lucky : 1));
    setOut({ call, vi, paid, stake: staked, capped, lucky: luck && paid > 0 });
    speak(call);
    setQuiz(casinoLucky(rand));
    setAnswer(null);
  };
  const pickAnswer = (k: number) => {
    if (answer !== null) return;
    setAnswer(k);
    const right = k === quiz.answer;
    play(right ? "right" : "wrong");
    onQuiz?.(right);
    speak(quiz.phrase.example.en);
  };

  return (
    <div className="space-y-3">
      {/* the tables, to change without walking */}
      <div role="tablist" aria-label="Bàn chơi" className="grid grid-cols-4 gap-1.5">
        {CASINO_GAMES.map((g, k) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={k === game}
            disabled={busy}
            onClick={() => {
              onGame(k);
              setOut(null);
            }}
            className="flex min-h-11 flex-col items-center justify-center rounded-xl border-2 border-ink px-1 py-1 text-xs font-bold leading-tight aria-selected:bg-sun aria-selected:shadow-[0_2px_0_0_var(--color-ink)] disabled:opacity-60 sm:flex-row sm:gap-1.5 sm:text-sm"
          >
            <span aria-hidden>{g.emoji}</span>
            <span lang="en" className="text-center">
              {g.en}
            </span>
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-soft">{CASINO_GAMES[game].how}</p>

      {/* the coins and the day */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="rounded-full border-2 border-ink bg-card px-2.5 py-0.5 font-extrabold">🪙 {coins} xu</span>
        {!broke && (
          <span className="text-ink-soft">
            {full ? (
              <>
                <span lang="en">Today&apos;s winnings are full</span> · hôm nay đã thắng đủ {winCap} xu
              </>
            ) : (
              <>
                <span lang="en">Can win today</span>: {winLeft} xu
                {boosted ? "" : " (học đủ mục tiêu ngày để ×2)"}
              </>
            )}
          </span>
        )}
      </div>

      {broke ? (
        <div className="rounded-2xl border-2 border-ink bg-sun-soft p-4 text-center">
          <p className="font-display text-lg font-extrabold">
            <span lang="en">Out of coins</span> · Hết xu rồi
          </p>
          <p className="mt-1 text-sm text-ink-soft">Xu chỉ đến từ việc học: học bài hoặc trả lời vài từ là có xu chơi tiếp.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Link href="/hom-nay" className="btn btn-primary">
              📚 <span lang="en">Study</span> · Học bài
            </Link>
            <button type="button" onClick={onEarn} className="btn btn-ghost">
              🪙 Kiếm xu nhanh
            </button>
          </div>
        </div>
      ) : (
        <StakePicker bet={bet} top={top} disabled={busy || full} onStake={setStake} />
      )}

      {!broke && id === "roulette" && <Roulette key="r" busy={busy} setBusy={setBusy} canPlay={!broke && !full} place={place} settle={(n, b) => settle(rouletteCall(n), rouletteReturn(b, n), bet)} />}
      {!broke && id === "hilo" && <HiLo key="h" busy={busy} setBusy={setBusy} canPlay={!broke && !full} place={place} stake={bet} settle={(call, mult, staked) => settle(call, mult, staked)} />}
      {!broke && id === "slots" && (
        <Slots key="s" busy={busy} setBusy={setBusy} canPlay={!broke && !full} place={place} settle={(r) => settle(slotsCall(r), slotsReturn(r), bet, r.map((s) => s.vi).join(" · "))} />
      )}
      {!broke && id === "dice" && <Dice key="d" busy={busy} setBusy={setBusy} canPlay={!broke && !full} place={place} settle={(d, b) => settle(diceCall(d), diceReturn(b, d), bet)} />}

      {out && (
        <div role="status" className={`rounded-xl border-2 border-ink px-3 py-2 ${out.paid > 0 ? "bg-leaf-soft" : "bg-card"}`}>
          <p className="flex items-center gap-2">
            <span lang="en" className="min-w-0 flex-1 font-display text-lg font-extrabold">
              “{out.call}”
            </span>
            <SayButton text={out.call} />
          </p>
          {out.vi && <p className="text-sm text-ink-soft">{out.vi}</p>}
          <p className="text-sm font-bold">
            {out.paid > 0 ? (
              <>
                <span lang="en">You win</span> +{out.paid} xu
                {out.lucky ? " 🍀 +10%" : ""}
                {out.capped ? " (chạm mức thắng hôm nay)" : ""}
              </>
            ) : (
              <>
                <span lang="en">No luck</span> · mất {out.stake} xu
              </>
            )}
          </p>
        </div>
      )}

      {/* the lucky phrase: optional, a tenth more on the next win */}
      {!broke && !full && (
        <div className="rounded-xl border-2 border-ink bg-[#e8f4ff] p-3">
          <p className="text-sm font-bold">
            🍀 <span lang="en">Lucky phrase</span> · đúng thì ván tới thắng thêm 10%
          </p>
          <div className="mt-1 flex items-center gap-2">
            <p lang="en" className="min-w-0 flex-1 font-display text-lg font-extrabold">
              “{quiz.phrase.en}”
            </p>
            <SayButton text={quiz.phrase.en} />
          </div>
          <div className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
            {quiz.choices.map((c, k) => {
              const shown = answer !== null;
              const right = k === quiz.answer;
              return (
                <button
                  key={c}
                  type="button"
                  disabled={shown || busy}
                  onClick={() => pickAnswer(k)}
                  className={`flex items-center gap-1.5 rounded-lg border-2 border-ink px-2.5 py-1.5 text-left text-sm font-semibold ${shown && right ? "bg-leaf-soft" : shown && k === answer ? "bg-[#ffd9d4]" : "bg-card enabled:hover:bg-sun-soft"} disabled:cursor-default`}
                >
                  <span className="flex-1">{c}</span>
                  {shown && right && <Check className="size-4 shrink-0" aria-label="Đúng" />}
                  {shown && !right && k === answer && <X className="size-4 shrink-0" aria-label="Sai" />}
                </button>
              );
            })}
          </div>
          {answer !== null && (
            <p className="mt-1.5 text-sm">
              <span className="font-bold">{lucky ? "✓ +10% ván tới. " : "Chưa đúng. "}</span>
              <span lang="en" className="italic">
                {quiz.phrase.example.en}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function StakePicker({ bet, top, disabled, onStake }: { bet: number; top: number; disabled: boolean; onStake: (n: number) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-bold">
        <span lang="en">Bet</span>
      </span>
      <button
        type="button"
        aria-label="Bớt 5 xu"
        disabled={disabled || bet <= CASINO.minStake}
        onClick={() => onStake(Math.max(CASINO.minStake, bet - 5))}
        className="grid size-9 place-items-center rounded-full border-2 border-ink bg-card disabled:opacity-40"
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <span className="min-w-14 text-center font-display text-lg font-extrabold" aria-live="polite">
        {bet} xu
      </span>
      <button
        type="button"
        aria-label="Thêm 5 xu"
        disabled={disabled || bet + 5 > top}
        onClick={() => onStake(Math.min(top, bet + 5))}
        className="grid size-9 place-items-center rounded-full border-2 border-ink bg-card disabled:opacity-40"
      >
        <Plus className="size-4" aria-hidden />
      </button>
      <div className="flex flex-wrap gap-1">
        {CHIPS.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={bet === n}
            disabled={disabled || n > top}
            onClick={() => onStake(n)}
            className="rounded-full border-2 border-ink px-2.5 py-0.5 text-sm font-bold aria-pressed:bg-sun disabled:opacity-40"
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

interface TableProps {
  busy: boolean;
  setBusy: (b: boolean) => void;
  canPlay: boolean;
  place: () => boolean;
}

/** timers that stop when the table goes */
function useTimers() {
  const list = useRef<number[]>([]);
  useEffect(() => () => list.current.forEach((t) => window.clearTimeout(t)), []);
  return (fn: () => void, ms: number) => list.current.push(window.setTimeout(fn, ms));
}

const PlayButton = ({ children, ...rest }: { children: ReactNode; disabled?: boolean; onClick: () => void }) => (
  <button type="button" {...rest} className="w-full rounded-2xl border-2 border-ink bg-sun px-4 py-2.5 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-50">
    {children}
  </button>
);

/* ---- roulette */

const ROULETTE_BETS: {
  bet: RouletteBet;
  en: string;
  vi: string;
  cls: string;
}[] = [
  { bet: { kind: "red" }, en: "Red", vi: "Đỏ", cls: "bg-[#b52f2f] text-white" },
  {
    bet: { kind: "black" },
    en: "Black",
    vi: "Đen",
    cls: "bg-[#2b2b38] text-white",
  },
  { bet: { kind: "odd" }, en: "Odd", vi: "Lẻ", cls: "bg-card" },
  { bet: { kind: "even" }, en: "Even", vi: "Chẵn", cls: "bg-card" },
  { bet: { kind: "low" }, en: "1–18", vi: "Nhỏ", cls: "bg-card" },
  { bet: { kind: "high" }, en: "19–36", vi: "Lớn", cls: "bg-card" },
];
const sameBet = (a: RouletteBet, b: RouletteBet) => a.kind === b.kind && (a.kind !== "number" || (b.kind === "number" && a.n === b.n));
const NUM_BG = {
  red: "bg-[#b52f2f] text-white",
  black: "bg-[#2b2b38] text-white",
  green: "bg-[#1f6e3a] text-white",
} as const;

function Roulette({ busy, setBusy, canPlay, place, settle }: TableProps & { settle: (n: number, bet: RouletteBet) => void }) {
  const [bet, setBet] = useState<RouletteBet>({ kind: "red" });
  const [shown, setShown] = useState<number | null>(null);
  const later = useTimers();
  const spin = () => {
    if (!place()) return;
    const n = spinWheel(rand);
    const chosen = bet;
    setBusy(true);
    const steps = slow() ? 14 : 1;
    for (let k = 0; k < steps; k++) later(() => setShown(k === steps - 1 ? n : spinWheel(rand)), 60 + k * k * 9);
    later(
      () => {
        setBusy(false);
        settle(n, chosen);
      },
      80 + steps * steps * 9,
    );
  };
  const c = shown === null ? null : colourOf(shown);
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-center gap-3">
        <div
          className={`grid size-20 place-items-center rounded-full border-[3px] border-ink font-display text-3xl font-extrabold shadow-[0_3px_0_0_var(--color-ink)] ${c ? NUM_BG[c] : "bg-card"}`}
          aria-hidden
        >
          {shown ?? "?"}
        </div>
        {shown !== null && !busy && (
          <p lang="en" className="font-bold">
            {numberWord(shown)}
          </p>
        )}
      </div>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {ROULETTE_BETS.map((b) => (
          <button
            key={b.en}
            type="button"
            aria-pressed={sameBet(bet, b.bet)}
            disabled={busy}
            onClick={() => setBet(b.bet)}
            className={`rounded-lg border-2 border-ink px-1 py-1 text-sm font-bold leading-tight aria-pressed:ring-4 aria-pressed:ring-sun ${b.cls}`}
          >
            <span lang="en">{b.en}</span>
            <span className="block text-[0.6875rem] font-semibold">{b.vi} · ×2</span>
          </button>
        ))}
      </div>
      <details className="rounded-lg border-2 border-ink/30 px-2 py-1">
        <summary className="cursor-pointer text-sm font-bold">
          <span lang="en">One number</span> · một số ×36
          {bet.kind === "number" ? `: ${bet.n}` : ""}
        </summary>
        <div className="mt-1.5 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-0.5">
          {Array.from({ length: 37 }, (_, n) => (
            <button
              key={n}
              type="button"
              aria-pressed={bet.kind === "number" && bet.n === n}
              aria-label={`Số ${n}`}
              disabled={busy}
              onClick={() => setBet({ kind: "number", n })}
              className={`aspect-square rounded border border-ink text-[0.6875rem] font-bold aria-pressed:ring-2 aria-pressed:ring-sun ${NUM_BG[colourOf(n)]}`}
            >
              {n}
            </button>
          ))}
        </div>
      </details>
      <PlayButton disabled={busy || !canPlay} onClick={spin}>
        🎡 <span lang="en">Spin</span> · Quay
      </PlayButton>
    </div>
  );
}

/* ---- higher or lower */

function CardFace({ card, small }: { card: Card | null; small?: boolean }) {
  const red = card ? SUITS[card.suit].red : false;
  return (
    <div
      className={`grid place-items-center rounded-xl border-[3px] border-ink bg-white font-display font-extrabold shadow-[0_3px_0_0_var(--color-ink)] ${small ? "h-16 w-11 text-lg opacity-70" : "h-24 w-16 text-2xl"} ${red ? "text-[#c62828]" : "text-ink"}`}
      aria-hidden
    >
      {card ? cardMark(card) : "🂠"}
    </div>
  );
}

function HiLo({
  busy,
  setBusy,
  canPlay,
  place,
  stake,
  settle,
}: TableProps & {
  stake: number;
  settle: (call: string, mult: number, staked: number) => void;
}) {
  const [card, setCard] = useState<Card | null>(null);
  const [prev, setPrev] = useState<Card | null>(null);
  const [run, setRun] = useState<{
    staked: number;
    mult: number;
    steps: number;
  } | null>(null);
  const deal = () => {
    if (!place()) return;
    const c = drawCard(rand);
    setCard(c);
    setPrev(null);
    setRun({ staked: stake, mult: 1, steps: 0 });
    setBusy(true);
    speak(cardName(c));
  };
  const guess = (up: boolean) => {
    if (!run || !card) return;
    const next = drawCard(rand);
    const step = hiloStep(card.rank, up);
    const won = hiloWon(card, next, up);
    setPrev(card);
    setCard(next);
    if (!won) {
      setRun(null);
      setBusy(false);
      settle(`${cap(cardName(next))}. ${up ? "Not higher" : "Not lower"}!`, 0, run.staked);
      return;
    }
    play("pop");
    const mult = Math.floor(run.mult * step * 100) / 100;
    const steps = run.steps + 1;
    if (hiloDone(steps)) {
      setRun(null);
      setBusy(false);
      settle(`${cap(cardName(next))}. ${steps} in a row!`, mult, run.staked);
      return;
    }
    setRun({ ...run, mult, steps });
    speak(`${cardName(next)}.`);
  };
  const cashOut = () => {
    if (!run || !card) return;
    setRun(null);
    setBusy(false);
    settle(`Cash out on ${cardName(card)}!`, run.mult, run.staked);
  };
  const up = card ? hiloStep(card.rank, true) : 0;
  const down = card ? hiloStep(card.rank, false) : 0;
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-center gap-4">
        <div className="flex items-center gap-1.5">
          {prev && (
            <>
              <CardFace card={prev} small />
              <span aria-hidden className="font-bold text-ink-soft">
                →
              </span>
            </>
          )}
          <CardFace card={card} />
        </div>
        <div className="text-sm">
          {card && (
            <p className="flex items-center gap-1 font-bold">
              <span lang="en">{cap(cardName(card))}</span>
              <SayButton text={cardName(card)} />
            </p>
          )}
          {run && (
            <p>
              <span lang="en">Pot</span>: <b>{Math.floor(run.staked * run.mult)} xu</b> · {run.steps}/{HILO_MAX_STEPS}
            </p>
          )}
        </div>
      </div>
      {run ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!up}
            onClick={() => guess(true)}
            className="rounded-2xl border-2 border-ink bg-card px-2 py-2 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] enabled:hover:bg-sun-soft disabled:opacity-40"
          >
            ▲ <span lang="en">Higher</span> <span className="text-sm">×{up || "—"}</span>
          </button>
          <button
            type="button"
            disabled={!down}
            onClick={() => guess(false)}
            className="rounded-2xl border-2 border-ink bg-card px-2 py-2 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] enabled:hover:bg-sun-soft disabled:opacity-40"
          >
            ▼ <span lang="en">Lower</span> <span className="text-sm">×{down || "—"}</span>
          </button>
          <button
            type="button"
            disabled={run.steps === 0}
            onClick={cashOut}
            className="col-span-2 rounded-2xl border-2 border-ink bg-sun px-4 py-2 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-50"
          >
            💰 <span lang="en">Cash out</span> · Lấy {Math.floor(run.staked * run.mult)} xu
          </button>
        </div>
      ) : (
        <PlayButton disabled={busy || !canPlay} onClick={deal}>
          🃏 <span lang="en">Deal</span> · Chia bài
        </PlayButton>
      )}
      <p className="text-xs text-ink-soft">Bằng nhau là thua. A lớn nhất, 2 nhỏ nhất.</p>
    </div>
  );
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/* ---- slots */

function Slots({ busy, setBusy, canPlay, place, settle }: TableProps & { settle: (r: [SlotSymbol, SlotSymbol, SlotSymbol]) => void }) {
  const [reels, setReels] = useState<SlotSymbol[]>(() => [SLOT_SYMBOLS[5], SLOT_SYMBOLS[5], SLOT_SYMBOLS[5]]);
  const [stopped, setStopped] = useState(3);
  const later = useTimers();
  const pull = () => {
    if (!place()) return;
    const result = spinSlots(rand);
    setBusy(true);
    setStopped(0);
    const anim = slow();
    const ticks = anim ? 16 : 1;
    for (let k = 0; k < ticks; k++)
      later(
        () => {
          const left = k < ticks - 1 ? Math.min(3, Math.floor((k / ticks) * 4)) : 3;
          setStopped(left);
          setReels((r) => r.map((s, j) => (j < left ? result[j] : spinReel(rand))));
        },
        70 + k * 80,
      );
    later(
      () => {
        setReels(result);
        setStopped(3);
        setBusy(false);
        settle(result);
      },
      120 + ticks * 80,
    );
  };
  return (
    <div className="space-y-2.5">
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2 rounded-2xl border-[3px] border-ink bg-[#3b1f4a] p-2 shadow-[0_3px_0_0_var(--color-ink)]">
        {reels.map((s, j) => (
          <div key={j} className={`grid aspect-square place-items-center rounded-xl border-2 border-ink bg-white text-4xl ${j < stopped ? "" : "opacity-80"}`} aria-hidden>
            {s.emoji}
          </div>
        ))}
      </div>
      {stopped === 3 && !busy && (
        <p lang="en" className="text-center text-sm font-semibold">
          {reels.map((s) => s.en).join(" · ")}
        </p>
      )}
      <PlayButton disabled={busy || !canPlay} onClick={pull}>
        🎰 <span lang="en">Pull</span> · Kéo cần
      </PlayButton>
      <details className="rounded-lg border-2 border-ink/30 px-2 py-1 text-sm">
        <summary className="cursor-pointer font-bold">
          <span lang="en">Pay table</span> · Bảng thưởng
        </summary>
        <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 sm:grid-cols-3">
          {SLOT_SYMBOLS.map((s) => (
            <li key={s.id}>
              {s.emoji}
              {s.emoji}
              {s.emoji} <span lang="en">{s.plural}</span> ×{s.pays}
            </li>
          ))}
          <li>
            🍒🍒 <span lang="en">two cherries</span> ×{SLOT_TWO_CHERRIES}
          </li>
        </ul>
      </details>
    </div>
  );
}

/* ---- dice */

const DICE_BETS: { bet: DiceBet; en: string; vi: string }[] = [
  { bet: "under", en: "Under 7", vi: "Dưới 7" },
  { bet: "seven", en: "Lucky 7", vi: "Đúng 7" },
  { bet: "over", en: "Over 7", vi: "Trên 7" },
];

function Dice({ busy, setBusy, canPlay, place, settle }: TableProps & { settle: (d: [number, number], bet: DiceBet) => void }) {
  const [bet, setBet] = useState<DiceBet>("over");
  const [dice, setDice] = useState<[number, number]>([6, 1]);
  const later = useTimers();
  const roll = () => {
    if (!place()) return;
    const d = rollDice(rand);
    const chosen = bet;
    setBusy(true);
    const ticks = slow() ? 10 : 1;
    for (let k = 0; k < ticks; k++) later(() => setDice(k === ticks - 1 ? d : rollDice(rand)), 60 + k * 70);
    later(
      () => {
        setBusy(false);
        settle(d, chosen);
      },
      100 + ticks * 70,
    );
  };
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-center gap-2 text-6xl leading-none" aria-hidden>
        <span>{DIE[dice[0]]}</span>
        <span>{DIE[dice[1]]}</span>
        <span className="ml-2 font-display text-2xl font-extrabold">= {dice[0] + dice[1]}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {DICE_BETS.map((b) => (
          <button
            key={b.bet}
            type="button"
            aria-pressed={bet === b.bet}
            disabled={busy}
            onClick={() => setBet(b.bet)}
            className="rounded-lg border-2 border-ink bg-card px-1 py-1 text-sm font-bold leading-tight aria-pressed:bg-sun"
          >
            <span lang="en">{b.en}</span>
            <span className="block text-[0.6875rem] font-semibold text-ink-soft">
              {b.vi} · ×{String(DICE_PAYS[b.bet]).replace(".", ",")}
            </span>
          </button>
        ))}
      </div>
      <PlayButton disabled={busy || !canPlay} onClick={roll}>
        🎲 <span lang="en">Roll</span> · Lắc
      </PlayButton>
    </div>
  );
}
