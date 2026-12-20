"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, DoorOpen, X } from "lucide-react";
import { CASINO, CASINO_GAMES, DICE_PAYS, HILO_MAX_STEPS, SLOT_SYMBOLS, SLOT_TWO_CHERRIES, SUITS, type SlotSymbol } from "@/content/casino";
import type { Look } from "@/lib/farm";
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
  payOf,
  rollDice,
  rouletteCall,
  rouletteReturn,
  slotsCall,
  slotsReturn,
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
import { farmerFrames, onSheetArt, personFrames, sheetArt } from "./sheet-art";

const rand = () => Math.random();
const moving = () => typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const CHIPS = [5, 10, 25, 50, 100] as const;
const CHIP_COLOUR: Record<number, string> = { 5: "#c62828", 10: "#1e5bb8", 25: "#2e7d32", 50: "#2a2433", 100: "#6a1b9a" };
const RED = "#b52f2f";
const BLACK = "#22202b";
const GREEN = "#1f6e3a";
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export interface HallProps {
  game: number;
  onGame: (i: number) => void;
  coins: number;
  /** today's winnings so far, net of what was staked */
  net: number;
  winCap: number;
  boosted: boolean;
  look: Look;
  full: boolean;
  onBet: (stake: number) => boolean;
  onPay: (amount: number) => void;
  onQuiz?: (right: boolean) => void;
  onEarn: () => void;
  onLeave: () => void;
}

interface Outcome {
  paid: number;
  stake: number;
  capped: boolean;
  lucky: boolean;
}

/** what a table's game needs from the table round it */
interface GameProps {
  busy: boolean;
  setBusy: (b: boolean) => void;
  canPlay: boolean;
  stake: number;
  /** puts the stake down; false when it could not be */
  place: () => boolean;
  /** a round ended: the dealer's call, what it returns in stakes, the stake it was for, a gloss */
  settle: (call: string, returns: number, staked: number, vi?: string) => void;
  say: (line: string) => void;
  /** the learner's seat and chips, between the felt and the button */
  seat: ReactNode;
}

/**
 * Sitting at a casino table: the dealer across the felt, the learner's seat and chips in front, the game played on
 * the table itself (the wheel turns and the ball drops, cards are dealt, dice thrown, the lever pulled), every
 * result called in English. Out of coins, the seat sends the learner to study: the casino has no loss limit.
 */
export function CasinoHall({ game, onGame, coins, net, winCap, boosted, look, full, onBet, onPay, onQuiz, onEarn, onLeave }: HallProps) {
  const g = CASINO_GAMES[game] ?? CASINO_GAMES[0];
  const [stake, setStake] = useState(10);
  const [quiz, setQuiz] = useState<CasinoLucky>(() => casinoLucky(rand));
  const [answer, setAnswer] = useState<number | null>(null);
  const [luckyOpen, setLuckyOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<Outcome | null>(null);
  const [line, setLine] = useState<{ en: string; vi?: string }>({ en: "Place your bets, please." });
  const lucky = answer !== null && answer === quiz.answer;
  const winLeft = Math.max(0, winCap - net);
  const dayFull = winLeft <= 0;
  const top = stakeTop(coins, CASINO.maxStake);
  const broke = coins < CASINO.minStake;
  const bet = Math.max(CASINO.minStake, Math.min(stake, top));
  const atBet = useRef({ left: 0, lucky: false });
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => root.current?.focus({ preventScroll: true }), []);

  const say = (en: string) => setLine({ en });
  const place = (): boolean => {
    if (busy || dayFull || broke || bet > coins) return false;
    if (!onBet(bet)) return false;
    atBet.current = { left: winCap - net, lucky };
    play("coin");
    setOut(null);
    setLuckyOpen(false);
    return true;
  };
  const settle = (call: string, returns: number, staked: number, vi?: string) => {
    const { left, lucky: luck } = atBet.current;
    const paid = payOf(staked, returns, luck, left);
    if (paid > 0) {
      onPay(paid);
      play("right");
    } else play("wrong");
    const capped = returns > 0 && paid < Math.floor(staked * returns * (luck ? CASINO.lucky : 1));
    setOut({ paid, stake: staked, capped, lucky: luck && paid > 0 });
    setLine({ en: call, vi });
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
  const addChip = (n: number) => {
    if (busy) return;
    play("tap");
    setStake((s) => Math.min(top, Math.max(CASINO.minStake, Math.min(s, top)) + n));
  };

  const seat = (
    <div className="relative z-10 -mt-7 flex w-full flex-col items-center gap-2">
      <div className="flex items-end gap-3">
        <BetStack stake={bet} />
        <Sprite get={() => farmerFrames(look)?.up[0] ?? null} scale={2} label="Bạn đang ngồi ở bàn" />
        <div className="min-w-16 text-left text-sm font-bold text-[#f3e7b5]">
          {out ? (
            out.paid > 0 ? (
              <span className="card-in block rounded-full bg-leaf-soft px-2.5 py-0.5 text-ink">
                +{out.paid} xu{out.lucky ? " 🍀" : ""}
              </span>
            ) : (
              <span className="card-in block rounded-full bg-[#ffd9d4] px-2.5 py-0.5 text-ink">−{out.stake} xu</span>
            )
          ) : (
            <span lang="en">Your bet</span>
          )}
          {out?.capped && <span className="mt-0.5 block text-[0.6875rem] font-semibold">chạm mức thắng hôm nay</span>}
        </div>
      </div>
      {broke ? (
        <div className="w-full max-w-md rounded-2xl border-2 border-ink bg-sun-soft p-3 text-center">
          <p className="font-display text-lg font-extrabold">
            <span lang="en">Out of coins</span> · Hết xu rồi
          </p>
          <p className="text-sm text-ink-soft">Xu chỉ đến từ việc học: học bài hoặc trả lời vài từ là có xu chơi tiếp.</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <Link href="/hom-nay" className="btn btn-primary">
              📚 <span lang="en">Study</span> · Học bài
            </Link>
            <button type="button" onClick={onEarn} className="btn btn-ghost">
              🪙 Kiếm xu nhanh
            </button>
          </div>
        </div>
      ) : dayFull ? (
        <p className="rounded-full border-2 border-ink bg-sun-soft px-3 py-1 text-sm font-bold">
          <span lang="en">Today&apos;s winnings are full</span> · mai chơi tiếp nhé
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Chọn chip để cược">
          {CHIPS.map((n) => (
            <Chip key={n} value={n} disabled={busy || bet + n > top} onClick={() => addChip(n)} />
          ))}
          <button type="button" disabled={busy || bet <= CASINO.minStake} onClick={() => setStake(CASINO.minStake)} className="ml-1 rounded-full border-2 border-ink bg-card px-2.5 py-1 text-xs font-bold disabled:opacity-40">
            <span lang="en">Clear</span> · Xóa
          </button>
        </div>
      )}
    </div>
  );

  const props: GameProps = { busy, setBusy, canPlay: !broke && !dayFull, stake: bet, place, settle, say, seat };

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="region"
      aria-label={`Bàn ${g.en} trong casino`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !busy) {
          e.stopPropagation();
          onLeave();
        }
      }}
      className={`table-in absolute inset-0 z-30 flex flex-col overflow-hidden bg-[#1c0c0e] outline-none ${full ? "" : "rounded-[1.25rem] border-[2.5px] border-ink"}`}
    >
      <div aria-hidden className="absolute inset-0 bg-[url(/farm/casino-room.webp)] bg-cover bg-center opacity-30 blur-[3px]" />
      {/* the bar: coins, what is left today, the lucky phrase, other tables, standing up */}
      <div className="relative z-20 flex flex-wrap items-center gap-1.5 p-2">
        <span className="rounded-full border-2 border-ink bg-card px-2.5 py-1 text-sm font-extrabold">🪙 {coins}</span>
        {!broke && (
          <span className="hidden rounded-full bg-black/40 px-2.5 py-1 text-xs font-semibold text-[#f3e7b5] sm:inline">
            {dayFull ? (
              <span lang="en">Winnings full today</span>
            ) : (
              <>
                <span lang="en">Can win</span> {winLeft} xu{boosted ? "" : " · học đủ để ×2"}
              </>
            )}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <div role="tablist" aria-label="Bàn chơi" className="flex gap-1 rounded-full bg-black/40 p-1">
            {CASINO_GAMES.map((t, k) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={k === game}
                aria-label={`${t.en} · ${t.vi}`}
                title={`${t.en} · ${t.vi}`}
                disabled={busy}
                onClick={() => {
                  onGame(k);
                  setOut(null);
                  setLine({ en: "Place your bets, please." });
                }}
                className="grid size-9 place-items-center rounded-full text-lg aria-selected:bg-sun disabled:opacity-50"
              >
                <span aria-hidden>{t.emoji}</span>
              </button>
            ))}
          </div>
          {!broke && !dayFull && (
            <button
              type="button"
              aria-expanded={luckyOpen}
              onClick={() => setLuckyOpen((o) => !o)}
              className={`flex min-h-10 items-center gap-1 rounded-full border-2 border-ink px-2.5 text-sm font-bold ${lucky ? "bg-leaf-soft" : "bg-card"}`}
            >
              🍀 <span className="hidden sm:inline">{lucky ? "+10%" : "Lucky"}</span>
              {lucky && <span className="sm:hidden">+10%</span>}
            </button>
          )}
          <button type="button" disabled={busy} onClick={onLeave} className="flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink bg-sun px-3 text-sm font-bold disabled:opacity-50">
            <DoorOpen className="size-4" aria-hidden /> <span className="hidden sm:inline">Rời bàn</span>
            <span className="sr-only sm:hidden">Rời bàn</span>
          </button>
        </div>
      </div>

      {luckyOpen && (
        <div className="card-in absolute right-2 top-14 z-40 w-[min(24rem,calc(100%-1rem))] rounded-2xl border-2 border-ink bg-[#e8f4ff] p-3 shadow-[0_4px_0_0_var(--color-ink)]">
          <p className="text-sm font-bold">
            🍀 <span lang="en">Lucky phrase</span> · đúng thì ván tới thắng thêm 10%
          </p>
          <div className="mt-1 flex items-center gap-2">
            <p lang="en" className="min-w-0 flex-1 font-display text-lg font-extrabold">
              “{quiz.phrase.en}”
            </p>
            <SayButton text={quiz.phrase.en} />
          </div>
          <div className="mt-1.5 grid gap-1.5">
            {quiz.choices.map((c, k) => {
              const shown = answer !== null;
              const right = k === quiz.answer;
              return (
                <button
                  key={c}
                  type="button"
                  disabled={shown}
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

      {/* the table: the dealer across it, the game on the felt, the learner's seat in front */}
      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center gap-0 px-3 pb-3">
          <Dealer line={line} />
          {g.id === "roulette" && <Roulette key="roulette" {...props} />}
          {g.id === "hilo" && <HiLo key="hilo" {...props} />}
          {g.id === "slots" && <Slots key="slots" {...props} />}
          {g.id === "dice" && <Dice key="dice" {...props} />}
        </div>
      </div>
    </div>
  );
}

/* ---- the people and the chips */

/** a sprite from the drawn sheet, drawn big with its pixels kept square */
function Sprite({ get, scale, label }: { get: () => HTMLCanvasElement | null; scale: number; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(() => sheetArt() !== null);
  const [size, setSize] = useState({ w: 34, h: 43 });
  useEffect(() => onSheetArt(() => setReady(true)), []);
  useEffect(() => {
    const c = ref.current;
    const img = get();
    if (!c || !img) return;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    setSize({ w: img.width, h: img.height });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return <canvas ref={ref} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ width: size.w * scale, height: size.h * scale }} className="shrink-0 [image-rendering:pixelated]" />;
}

/** the dealer behind the table, and what they last said */
function Dealer({ line }: { line: { en: string; vi?: string } }) {
  return (
    <div className="relative z-0 -mb-4 flex items-end justify-center gap-2 self-stretch">
      <Sprite get={() => personFrames("suit")?.down[0] ?? null} scale={2.2} label="Người chia bài" />
      <div className="relative mb-10 max-w-[13rem] rounded-2xl border-2 border-ink bg-white px-3 py-1.5 shadow-[0_3px_0_0_var(--color-ink)] sm:max-w-xs">
        <span aria-hidden className="absolute -left-2 bottom-3 size-3 rotate-45 border-b-2 border-l-2 border-ink bg-white" />
        <p role="status" className="flex items-center gap-1.5">
          <span lang="en" className="font-display text-sm font-extrabold leading-snug sm:text-base">
            {line.en}
          </span>
          <SayButton text={line.en} className="size-7 shrink-0" />
        </p>
        {line.vi && <p className="text-xs text-ink-soft">{line.vi}</p>}
      </div>
    </div>
  );
}

function Chip({ value, disabled, onClick, small }: { value: number; disabled?: boolean; onClick?: () => void; small?: boolean }) {
  const face = (
    <span
      className={`grid place-items-center rounded-full border-[3px] border-dashed border-white/85 font-extrabold text-white shadow-[0_2px_0_0_rgba(0,0,0,0.55)] ring-2 ring-ink ${small ? "size-8 text-[0.625rem]" : "size-11 text-xs"}`}
      style={{ background: CHIP_COLOUR[value] }}
    >
      {value}
    </span>
  );
  if (!onClick) return face;
  return (
    <button type="button" aria-label={`Thêm chip ${value} xu`} disabled={disabled} onClick={onClick} className="rounded-full transition-transform enabled:hover:-translate-y-0.5 disabled:opacity-40">
      {face}
    </button>
  );
}

/** the stake as a stack of chips, biggest at the bottom */
function chipsOf(n: number): number[] {
  const out: number[] = [];
  for (const c of [...CHIPS].reverse())
    while (n >= c && out.length < 8) {
      out.push(c);
      n -= c;
    }
  return out;
}
function BetStack({ stake, compact }: { stake: number; compact?: boolean }) {
  const chips = chipsOf(stake);
  return (
    <span className="relative flex flex-col items-center" aria-label={`Cược ${stake} xu`}>
      <span className="relative" style={{ height: (compact ? 32 : 44) + (chips.length - 1) * 4, width: compact ? 32 : 44 }}>
        {chips.map((c, k) => (
          <span key={k} className="chip-drop absolute left-0" style={{ bottom: k * 4, animationDelay: `${k * 30}ms` }}>
            <Chip value={c} small={compact} />
          </span>
        ))}
      </span>
      {!compact && <span className="mt-0.5 rounded-full bg-black/50 px-2 text-xs font-extrabold text-[#f3e7b5]">{stake} xu</span>}
    </span>
  );
}

/** the green felt with its wooden rim */
function Felt({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative w-full rounded-[2rem] border-[10px] border-[#6b3a1f] bg-[radial-gradient(ellipse_at_center,#2f8a4c_0%,#1d6b37_62%,#13502a_100%)] p-3 pb-9 shadow-[inset_0_0_36px_rgba(0,0,0,0.45),0_6px_0_0_#3b1f10] outline outline-2 outline-ink ${className}`}
    >
      {children}
    </div>
  );
}

const PlayButton = ({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick: () => void }) => (
  <button type="button" disabled={disabled} onClick={onClick} className="mt-2 w-full max-w-md rounded-2xl border-2 border-ink bg-sun px-4 py-2.5 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-50">
    {children}
  </button>
);

/** timers that stop when the table goes */
function useTimers() {
  const list = useRef<number[]>([]);
  useEffect(() => () => list.current.forEach((t) => window.clearTimeout(t)), []);
  return (fn: () => void, ms: number) => list.current.push(window.setTimeout(fn, ms));
}

/* ---- roulette: a European wheel, the ball dropping into its pocket at the top */

const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const STEP = 360 / WHEEL.length;
const fill = (n: number) => (colourOf(n) === "red" ? RED : colourOf(n) === "black" ? BLACK : GREEN);
const polar = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
};
function wedge(k: number, r0: number, r1: number) {
  const a0 = (k - 0.5) * STEP;
  const a1 = (k + 0.5) * STEP;
  const [x0, y0] = polar(r1, a0);
  const [x1, y1] = polar(r1, a1);
  const [x2, y2] = polar(r0, a1);
  const [x3, y3] = polar(r0, a0);
  return `M${x0} ${y0}A${r1} ${r1} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z`;
}

function Wheel({ rot, ball, dur }: { rot: number; ball: number; dur: number }) {
  const ease = "cubic-bezier(0.12, 0.6, 0.12, 1)";
  return (
    <svg viewBox="-104 -104 208 208" className="size-36 shrink-0 drop-shadow-[0_4px_0_rgba(0,0,0,0.5)] sm:size-48" aria-hidden>
      <circle r="103" fill="#5a2f17" stroke="#1f1b2e" strokeWidth="3" />
      <circle r="97" fill="#8a4b22" />
      <g style={{ transform: `rotate(${rot}deg)`, transformOrigin: "0px 0px", transition: `transform ${dur}ms ${ease}` }}>
        {WHEEL.map((n, k) => (
          <g key={n}>
            <path d={wedge(k, 62, 94)} fill={fill(n)} stroke="#d9b45a" strokeWidth="0.8" />
            <text transform={`rotate(${k * STEP}) translate(0 -83)`} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize="8" fontWeight="800">
              {n}
            </text>
          </g>
        ))}
        <circle r="62" fill="#6b3a1f" stroke="#d9b45a" strokeWidth="1.5" />
        <circle r="44" fill="#8a4b22" />
        {[0, 90, 180, 270].map((a) => (
          <rect key={a} x="-3" y="-40" width="6" height="40" rx="3" fill="#d9b45a" transform={`rotate(${a})`} />
        ))}
        <circle r="10" fill="#d9b45a" stroke="#1f1b2e" strokeWidth="2" />
      </g>
      {/* the ball runs the other way round and drops into the pocket under the marker */}
      <g style={{ transform: `rotate(${ball}deg)`, transformOrigin: "0px 0px", transition: `transform ${dur}ms ${ease}` }}>
        <circle cx="0" cy="-70" r="4.5" fill="#fff" stroke="#1f1b2e" strokeWidth="1.2" />
      </g>
      <path d="M-7 -104 L7 -104 L0 -92 Z" fill="#ffd23f" stroke="#1f1b2e" strokeWidth="1.5" />
    </svg>
  );
}

const OUTSIDE: { bet: RouletteBet; en: string; vi: string; bg?: string }[] = [
  { bet: { kind: "low" }, en: "1–18", vi: "Nhỏ" },
  { bet: { kind: "even" }, en: "EVEN", vi: "Chẵn" },
  { bet: { kind: "red" }, en: "RED", vi: "Đỏ", bg: RED },
  { bet: { kind: "black" }, en: "BLACK", vi: "Đen", bg: BLACK },
  { bet: { kind: "odd" }, en: "ODD", vi: "Lẻ" },
  { bet: { kind: "high" }, en: "19–36", vi: "Lớn" },
];
const sameBet = (a: RouletteBet, b: RouletteBet) => a.kind === b.kind && (a.kind !== "number" || (b.kind === "number" && a.n === b.n));

function Roulette({ busy, setBusy, canPlay, stake, place, settle, say, seat }: GameProps) {
  const [bet, setBet] = useState<RouletteBet>({ kind: "red" });
  const [rot, setRot] = useState(0);
  const [ball, setBall] = useState(0);
  const [dur, setDur] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const later = useTimers();
  const spin = () => {
    if (!place()) return;
    const n = spinWheel(rand);
    const chosen = bet;
    const k = WHEEL.indexOf(n);
    const ms = moving() ? 4200 : 60;
    // forward, five turns and more, to the angle that brings the pocket under the marker
    const want = (((-k * STEP - rot) % 360) + 360) % 360;
    setDur(ms);
    setRot(rot + 360 * 5 + want);
    setBall(ball - 360 * 7);
    setBusy(true);
    setLast(null);
    say("No more bets!");
    later(() => {
      setBusy(false);
      setLast(n);
      settle(rouletteCall(n), rouletteReturn(chosen, n), stake);
    }, ms + 150);
  };
  const cell = (b: RouletteBet, label: ReactNode, bg: string, extra = "", aria = "") => (
    <button
      type="button"
      aria-pressed={sameBet(bet, b)}
      aria-label={aria}
      disabled={busy}
      onClick={() => setBet(b)}
      className={`relative grid min-h-7 place-items-center border border-[#f3e7b5]/60 text-[0.625rem] font-extrabold text-white sm:min-h-8 sm:text-xs ${extra} ${b.kind === "number" && last === b.n ? "ring-2 ring-inset ring-[#ffd23f]" : ""}`}
      style={{ background: bg }}
    >
      {label}
      {sameBet(bet, b) && (
        <span className="chip-drop pointer-events-none absolute right-0 top-0 z-10 origin-top-right scale-[0.45]">
          <Chip value={chipsOf(stake)[0] ?? 5} small />
        </span>
      )}
    </button>
  );
  return (
    <>
      <Felt>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
          <Wheel rot={rot} ball={ball} dur={dur} />
          <div className="w-full min-w-0 flex-1">
            <div className="grid grid-cols-[1.6rem_repeat(12,minmax(0,1fr))] grid-rows-3 overflow-hidden rounded-md border-2 border-[#f3e7b5]/80">
              {cell({ kind: "number", n: 0 }, "0", GREEN, "row-span-3", "Số 0")}
              {[3, 2, 1].flatMap((row) =>
                Array.from({ length: 12 }, (_, c) => {
                  const n = c * 3 + row;
                  return <span key={n} className="contents">{cell({ kind: "number", n }, n, fill(n), "", `Số ${n}`)}</span>;
                }),
              )}
            </div>
            <div className="mt-1 grid grid-cols-6 overflow-hidden rounded-md border-2 border-[#f3e7b5]/80">
              {OUTSIDE.map((o) => (
                <span key={o.en} className="contents">
                  {cell(o.bet, <span lang="en">{o.en}</span>, o.bg ?? "transparent", "", `${o.en} · ${o.vi} · ăn gấp 2`)}
                </span>
              ))}
            </div>
            <p className="mt-1 text-center text-[0.6875rem] font-semibold text-[#f3e7b5]">Chạm một ô để đặt chip · ô ngoài ×2 · một số ×36</p>
          </div>
        </div>
      </Felt>
      {seat}
      <PlayButton disabled={busy || !canPlay} onClick={spin}>
        🎡 <span lang="en">Spin</span> · Quay
      </PlayButton>
    </>
  );
}

/* ---- higher or lower: cards dealt from the shoe onto the felt */

function CardFace({ card, small }: { card: Card | null; small?: boolean }) {
  const red = card ? SUITS[card.suit].red : false;
  if (!card)
    return (
      <span className={`grid place-items-center rounded-lg border-2 border-ink bg-[repeating-linear-gradient(45deg,#b52f2f_0_4px,#8e1f22_4px_8px)] shadow-[0_2px_0_0_rgba(0,0,0,0.5)] ${small ? "h-14 w-10" : "h-24 w-16"}`} aria-hidden>
        <span className="size-5 rounded-full border-2 border-white/70" />
      </span>
    );
  return (
    <span className={`relative grid place-items-center rounded-lg border-2 border-ink bg-white font-display font-extrabold shadow-[0_2px_0_0_rgba(0,0,0,0.5)] ${small ? "h-14 w-10 text-base" : "h-24 w-16 text-2xl"} ${red ? "text-[#c62828]" : "text-ink"}`} aria-hidden>
      {cardMark(card)}
    </span>
  );
}

function HiLo({ busy, setBusy, canPlay, stake, place, settle, say, seat }: GameProps) {
  const [cards, setCards] = useState<Card[]>([]);
  const [run, setRun] = useState<{ staked: number; mult: number; steps: number } | null>(null);
  const card = cards[cards.length - 1] ?? null;
  const deal = () => {
    if (!place()) return;
    const c = drawCard(rand);
    setCards([c]);
    setRun({ staked: stake, mult: 1, steps: 0 });
    setBusy(true);
    say(`${cap(cardName(c))}. Higher or lower?`);
    speak(cardName(c));
  };
  const guess = (up: boolean) => {
    if (!run || !card) return;
    const next = drawCard(rand);
    const step = hiloStep(card.rank, up);
    const won = hiloWon(card, next, up);
    setCards((cs) => [...cs, next].slice(-6));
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
    say(`${cap(cardName(next))}. ${up ? "Higher" : "Lower"}, well done!`);
    speak(cardName(next));
  };
  const cashOut = () => {
    if (!run || !card) return;
    setRun(null);
    setBusy(false);
    settle(`Cash out on ${cardName(card)}!`, run.mult, run.staked);
  };
  const up = card ? hiloStep(card.rank, true) : 0;
  const down = card ? hiloStep(card.rank, false) : 0;
  const zone = "flex-1 rounded-xl border-2 border-dashed border-[#f3e7b5]/70 px-2 py-2 font-display text-base font-extrabold text-[#f3e7b5] enabled:hover:bg-white/10 disabled:opacity-40 sm:text-lg";
  return (
    <>
      <Felt>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-h-24 flex-1 items-end justify-center gap-1">
            {cards.slice(0, -1).map((c, k) => (
              <span key={k} className="opacity-75">
                <CardFace card={c} small />
              </span>
            ))}
            <span key={cards.length} className={card ? "card-deal" : ""}>
              <CardFace card={card} />
            </span>
          </div>
          {/* the shoe */}
          <span className="relative mr-1 mt-1 h-16 w-12 shrink-0" aria-hidden>
            {[0, 1, 2].map((k) => (
              <span key={k} className="absolute" style={{ top: k * 2, left: k * 2 }}>
                <CardFace card={null} small />
              </span>
            ))}
          </span>
        </div>
        {card && (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-sm font-bold text-[#f3e7b5]">
            <span lang="en">{cap(cardName(card))}</span>
            <SayButton text={cardName(card)} className="size-7" />
          </p>
        )}
        <div className="mt-2 flex gap-2">
          <button type="button" disabled={!run || !up} onClick={() => guess(true)} className={zone}>
            ▲ <span lang="en">HIGHER</span> <span className="text-sm">×{up ? up.toFixed(2) : "—"}</span>
          </button>
          <button type="button" disabled={!run || !down} onClick={() => guess(false)} className={zone}>
            ▼ <span lang="en">LOWER</span> <span className="text-sm">×{down ? down.toFixed(2) : "—"}</span>
          </button>
        </div>
        <p className="mt-1 text-center text-[0.6875rem] font-semibold text-[#f3e7b5]">
          {run ? (
            <>
              <span lang="en">Pot</span> {Math.floor(run.staked * run.mult)} xu · {run.steps}/{HILO_MAX_STEPS}
            </>
          ) : (
            "Bằng nhau là thua · A lớn nhất, 2 nhỏ nhất"
          )}
        </p>
      </Felt>
      {seat}
      {run ? (
        <PlayButton disabled={run.steps === 0} onClick={cashOut}>
          💰 <span lang="en">Cash out</span> · Lấy {Math.floor(run.staked * run.mult)} xu
        </PlayButton>
      ) : (
        <PlayButton disabled={busy || !canPlay} onClick={deal}>
          🃏 <span lang="en">Deal</span> · Chia bài
        </PlayButton>
      )}
    </>
  );
}

/* ---- slots: a machine on the table, its reels rolling down and stopping one by one */

const LOOPS = 9;
const CELL = 64;
const STRIP = Array.from({ length: LOOPS }, () => SLOT_SYMBOLS).flat();

function Slots({ busy, setBusy, canPlay, stake, place, settle, say, seat }: GameProps) {
  const [reels, setReels] = useState(() => [5, 5, 5].map((i) => ({ pos: i, dur: 0 })));
  const [pulls, setPulls] = useState(0);
  const later = useTimers();
  const pull = () => {
    if (busy || !place()) return;
    const result = spinSlots(rand);
    const idx = result.map((s) => SLOT_SYMBOLS.indexOf(s));
    const anim = moving();
    setPulls((p) => p + 1);
    setBusy(true);
    say("Good luck!");
    // back to the first loop without a move, then roll down to the last loops
    setReels((rs) => rs.map((r) => ({ pos: r.pos % SLOT_SYMBOLS.length, dur: 0 })));
    const ms = [1300, 1800, 2300].map((m) => (anim ? m : 40));
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setReels(idx.map((i, j) => ({ pos: (LOOPS - 2) * SLOT_SYMBOLS.length + i, dur: ms[j] })))),
    );
    ms.forEach((m) => later(() => play("tap"), m));
    later(() => {
      setBusy(false);
      settle(slotsCall(result), slotsReturn(result), stake, result.map((s: SlotSymbol) => `${s.en} · ${s.vi}`).join(", "));
    }, ms[2] + 150);
  };
  return (
    <>
      <div className="relative w-full max-w-sm">
        <div className="relative rounded-b-2xl rounded-t-[3rem] border-[4px] border-ink bg-gradient-to-b from-[#c4313a] to-[#6d1219] px-4 pb-10 pt-3 shadow-[0_6px_0_0_#3b1f10]">
          <div className="mb-2 flex justify-center gap-1.5" aria-hidden>
            {Array.from({ length: 9 }, (_, k) => (
              <span key={k} className={`size-2.5 rounded-full border border-ink ${busy ? (k % 2 ? "animate-pulse bg-[#ffd23f]" : "bg-white") : "bg-[#ffd23f]"}`} />
            ))}
          </div>
          <p lang="en" className="mb-2 text-center font-display text-lg font-extrabold tracking-wide text-[#ffd23f] [text-shadow:0_2px_0_#1f1b2e]">
            ★ LUCKY FARM ★
          </p>
          <div className="relative grid grid-cols-3 gap-2 rounded-xl border-[3px] border-ink bg-[#1f1b2e] p-2" aria-hidden>
            {reels.map((r, j) => (
              <div key={j} className="relative overflow-hidden rounded-lg bg-white" style={{ height: CELL + 40 }}>
                <div style={{ transform: `translateY(${20 - r.pos * CELL}px)`, transition: r.dur ? `transform ${r.dur}ms cubic-bezier(0.2, 0.7, 0.25, 1)` : "none" }}>
                  {STRIP.map((s, k) => (
                    <div key={k} className="grid place-items-center text-4xl" style={{ height: CELL }}>
                      {s.emoji}
                    </div>
                  ))}
                </div>
                <span className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-black/35 to-transparent" />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/35 to-transparent" />
              </div>
            ))}
            <span className="pointer-events-none absolute inset-x-1 top-1/2 h-0.5 -translate-y-1/2 bg-[#ff4d4d]/80" />
          </div>
          <p className="mt-2 text-center text-[0.6875rem] font-semibold text-[#ffe9a8]">3 hình giống nhau · 🍒🍒 ×{SLOT_TWO_CHERRIES} · 7️⃣7️⃣7️⃣ ×{SLOT_SYMBOLS[5].pays}</p>
        </div>
        {/* the lever: pulled, it plays */}
        <button
          type="button"
          aria-label="Kéo cần"
          disabled={busy || !canPlay}
          onClick={pull}
          className="absolute -right-3 top-16 h-28 w-8 origin-bottom disabled:opacity-60 sm:-right-5"
        >
          <span key={pulls} className={`absolute inset-x-0 bottom-0 top-0 origin-bottom ${pulls ? "lever-pull" : ""}`}>
            <span className="absolute bottom-0 left-1/2 h-24 w-2 -translate-x-1/2 rounded-full border-2 border-ink bg-[#c9c9d4]" />
            <span className="absolute left-1/2 top-0 size-7 -translate-x-1/2 rounded-full border-2 border-ink bg-[#e53935] shadow-[inset_-3px_-3px_0_rgba(0,0,0,0.25)]" />
          </span>
        </button>
      </div>
      {seat}
      <PlayButton disabled={busy || !canPlay} onClick={pull}>
        🎰 <span lang="en">Pull</span> · Kéo cần
      </PlayButton>
    </>
  );
}

/* ---- dice: thrown across the felt, onto under seven, seven or over seven */

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function Die({ face }: { face: number }) {
  return (
    <span className="grid size-14 grid-cols-3 grid-rows-3 gap-0.5 rounded-xl border-2 border-ink bg-white p-1.5 shadow-[0_3px_0_0_rgba(0,0,0,0.5)]" aria-hidden>
      {Array.from({ length: 9 }, (_, k) => (
        <span key={k} className={`place-self-center rounded-full ${PIPS[face].includes(k) ? "size-2.5 bg-ink" : ""}`} />
      ))}
    </span>
  );
}
const DICE_ZONES: { bet: DiceBet; en: string; vi: string }[] = [
  { bet: "under", en: "UNDER 7", vi: "Dưới 7" },
  { bet: "seven", en: "LUCKY 7", vi: "Đúng 7" },
  { bet: "over", en: "OVER 7", vi: "Trên 7" },
];

function Dice({ busy, setBusy, canPlay, stake, place, settle, say, seat }: GameProps) {
  const [bet, setBet] = useState<DiceBet>("over");
  const [dice, setDice] = useState<[number, number]>([6, 1]);
  const [throws, setThrows] = useState(0);
  const later = useTimers();
  const roll = () => {
    if (!place()) return;
    const d = rollDice(rand);
    const chosen = bet;
    const anim = moving();
    setThrows((n) => n + 1);
    setBusy(true);
    say("Dice are rolling!");
    const ticks = anim ? 8 : 1;
    for (let k = 0; k < ticks; k++) later(() => setDice(k === ticks - 1 ? d : rollDice(rand)), k * 105);
    later(() => {
      setBusy(false);
      settle(diceCall(d), diceReturn(chosen, d), stake);
    }, (anim ? 900 : 40) + 150);
  };
  return (
    <>
      <Felt>
        <div className="flex min-h-24 items-center justify-center gap-3">
          <span key={`a${throws}`} className={throws ? "dice-throw" : ""}>
            <Die face={dice[0]} />
          </span>
          <span key={`b${throws}`} className={throws ? "dice-throw" : ""} style={{ animationDelay: "60ms" }}>
            <Die face={dice[1]} />
          </span>
          {!busy && throws > 0 && <span className="font-display text-2xl font-extrabold text-[#f3e7b5]">= {dice[0] + dice[1]}</span>}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DICE_ZONES.map((z) => (
            <button
              key={z.bet}
              type="button"
              aria-pressed={bet === z.bet}
              disabled={busy}
              onClick={() => setBet(z.bet)}
              className="relative rounded-xl border-2 border-dashed border-[#f3e7b5]/70 px-1 py-2 text-[#f3e7b5] aria-pressed:border-solid aria-pressed:bg-white/15"
            >
              <span lang="en" className="block font-display text-sm font-extrabold sm:text-base">
                {z.en}
              </span>
              <span className="block text-[0.6875rem] font-semibold">
                {z.vi} · ×{String(DICE_PAYS[z.bet]).replace(".", ",")}
              </span>
              {bet === z.bet && (
                <span className="absolute -right-2 -top-3">
                  <BetStack stake={stake} compact />
                </span>
              )}
            </button>
          ))}
        </div>
      </Felt>
      {seat}
      <PlayButton disabled={busy || !canPlay} onClick={roll}>
        🎲 <span lang="en">Roll</span> · Lắc
      </PlayButton>
    </>
  );
}
