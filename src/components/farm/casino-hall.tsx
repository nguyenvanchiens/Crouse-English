"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { Check, DoorOpen, X } from "lucide-react";
import { BLACKJACK, CASINO, CASINO_GAMES, CUPS, DICE_PAYS, FLIGHT, SICBO, HILO_MAX_STEPS, SLOT_SYMBOLS, SLOT_TWO_CHERRIES, SUITS, type SlotSymbol } from "@/content/casino";
import type { Look } from "@/lib/farm";
import {
  blackjackEnd,
  canStand,
  cardMark,
  cardName,
  cashOutCall,
  casinoLucky,
  colourOf,
  cupPlace,
  cupsCall,
  cupsShuffle,
  dealerDraws,
  diceCall,
  diceReturn,
  drawCard,
  flewAwayCall,
  flightAt,
  flightCrash,
  flightMark,
  handTotal,
  hiloDone,
  hiloStep,
  hiloWon,
  isBust,
  isCharlie,
  natural,
  numberWord,
  payOfBets,
  rollDice,
  rollSicbo,
  sicboCall,
  sicboReturn,
  type SicboDice,
  rouletteCall,
  rouletteReturn,
  slotsCall,
  slotsReturn,
  spinSlots,
  spinWheel,
  type BlackjackEnd,
  type Card,
  type CasinoLucky,
  type DiceBet,
  type RouletteBet,
  type StakeOn,
} from "@/lib/casino";
import { play } from "@/lib/farm-sfx";
import { speak } from "@/lib/speech";
import { SayButton } from "./farm-parts";
import { farmerFrames, onSheetArt, personFrames, sheetArt } from "./sheet-art";

const rand = () => Math.random();
const moving = () => typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const CHIPS = [5, 10, 25, 50, 100, 500] as const;
const CHIP_COLOUR: Record<number, string> = { 5: "#c62828", 10: "#1e5bb8", 25: "#2e7d32", 50: "#2a2433", 100: "#6a1b9a", 500: "#b2440b" };
const RED = "#b52f2f";
const BLACK = "#22202b";
const GREEN = "#1f6e3a";
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export interface HallProps {
  game: number;
  coins: number;
  look: Look;
  onBet: (stake: number) => boolean;
  onPay: (amount: number) => void;
  onQuiz?: (right: boolean) => void;
  onEarn: () => void;
  onLeave: () => void;
}

interface Outcome {
  paid: number;
  stake: number;
  lucky: boolean;
}

/** chips on the table, by the spot they lie on */
type Bets = Record<string, number>;

/** what a table's game needs from the table round it */
interface GameProps {
  busy: boolean;
  setBusy: (b: boolean) => void;
  canPlay: boolean;
  /** the chips on the table, by spot; a game of one stake keeps them on "main" */
  bets: Bets;
  total: number;
  /** puts the chip in hand down on a spot */
  addTo: (spot: string) => void;
  /** puts the stakes down; false when they could not be */
  place: () => boolean;
  /** a round ended: the dealer's call, each stake with what it returns, a gloss */
  settle: (call: string, parts: StakeOn[], vi?: string) => void;
  say: (line: string, vi?: string) => void;
  /** the learner's seat and chips, between the felt and the button */
  seat: ReactNode;
}

/** games whose chips go on spots of the felt, as many spots as the learner likes */
const MANY_SPOTS = new Set(["roulette", "dice", "sicbo"]);
const sum = (b: Bets) => Object.values(b).reduce((s, n) => s + n, 0);

/**
 * Sitting at a casino table: the whole screen is the table, the dealer across the felt, the learner's seat and chips
 * in front, the game played on the table itself (the wheel turns and the ball drops, cards are dealt, dice thrown,
 * the lever pulled), every result called in English. The chip in hand goes down on a spot with each tap, on as many
 * spots as the learner likes. Out of coins, the seat sends the learner to study: the casino has no loss limit.
 */
export function CasinoHall({ game, coins, look, onBet, onPay, onQuiz, onEarn, onLeave }: HallProps) {
  const g = CASINO_GAMES[game] ?? CASINO_GAMES[0];
  const many = MANY_SPOTS.has(g.id);
  const [chip, setChip] = useState(10);
  const [bets, setBets] = useState<Bets>(() => (many ? ({} as Bets) : { main: 10 }));
  const [placed, setPlaced] = useState<{ spot: string; n: number }[]>(() => (many ? [] : [{ spot: "main", n: 10 }]));
  const [quiz, setQuiz] = useState<CasinoLucky>(() => casinoLucky(rand));
  const [answer, setAnswer] = useState<number | null>(null);
  const [luckyOpen, setLuckyOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<Outcome | null>(null);
  const [line, setLine] = useState<{ en: string; vi?: string }>({ en: "Place your bets, please." });
  const lucky = answer !== null && answer === quiz.answer;
  // no table limit and no cap on winning: a round is played for as much as the learner has
  const top = coins;
  const broke = coins < CASINO.minStake;
  const total = sum(bets);
  const atBet = useRef({ lucky: false, after: 0 });
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => root.current?.focus({ preventScroll: true }), []);
  // the table fills the screen; the page behind stays still
  useEffect(() => {
    const doc = document.documentElement;
    const was = doc.style.overflow;
    doc.style.overflow = "hidden";
    return () => {
      doc.style.overflow = was;
    };
  }, []);

  // on a big screen the table is drawn bigger, as a game is, to fill the screen: as wide as the screen and as tall as
  // the table needs; a phone keeps it at its own size and scrolls
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ zoom: 1, width: 0, height: 0 });
  const zoomNow = useRef(1);
  useLayoutEffect(() => {
    const b = box.current;
    const c = content.current;
    if (!b || !c) return;
    // the screen's size sets the zoom; the table changing in play (a card dealt, a result shown) only ever makes it
    // smaller, and only when the table would no longer fit: else the whole table would jump at each card
    // the first moment after sitting down, while the pictures and the letters load, the table settles freely
    const born = performance.now();
    const measure = (resized: boolean) => {
      const W = b.clientWidth;
      const H = b.clientHeight;
      let z = 1;
      // a laptop or a big screen (not a phone or a tablet held upright, which scroll): the table drawn to fill it, or a
      // little smaller on a short laptop screen so that it fits without scrolling
      if (W >= 900 && H >= 480) {
        // the table's own height, and the zoom it is drawn at on the screen now (not the one last asked for, which
        // may not be drawn yet: measuring against that sent the zoom back and forth)
        const tall = c.offsetHeight;
        if (!tall) return;
        const drawn = c.getBoundingClientRect().height / tall;
        // in play, only a table that no longer fits makes it smaller
        if (!resized && performance.now() - born > 1200 && tall * drawn <= H) return;
        // room to spare for what a round adds (a result, a line under the stake)
        z = Math.max(0.8, Math.min(2.6, (H * 0.93) / tall, W / 960));
      }
      if (Math.abs(z - zoomNow.current) < 0.02) return;
      zoomNow.current = z;
      setFit(z !== 1 ? { zoom: z, width: Math.min(W / z, 1500), height: Math.floor(H / z) - 1 } : { zoom: 1, width: 0, height: 0 });
    };
    measure(true);
    // a new screen size sets the zoom again; the bar above growing a few pixels with the zoom does not (else the
    // table would change size once more a moment after sitting down)
    let seen = { w: b.clientWidth, h: b.clientHeight };
    const screen = new ResizeObserver(() => {
      const w = b.clientWidth;
      const h = b.clientHeight;
      const moved = w !== seen.w || Math.abs(h - seen.h) >= 40;
      if (moved) seen = { w, h };
      measure(moved);
    });
    const table = new ResizeObserver(() => measure(false));
    screen.observe(b);
    table.observe(c);
    return () => {
      screen.disconnect();
      table.disconnect();
    };
  }, []);

  const say = (en: string, vi?: string) => setLine({ en, vi });
  const clear = () => {
    setBets({});
    setPlaced([]);
  };
  const addTo = (spot: string, n = chip) => {
    if (busy || broke) return;
    if (total + n > top) {
      play("wrong");
      say("That's all your coins.", `Bạn chỉ còn ${top} xu`);
      return;
    }
    play("tap");
    setOut(null);
    setBets((b) => ({ ...b, [spot]: (b[spot] ?? 0) + n }));
    setPlaced((p) => [...p, { spot, n }]);
  };
  const undo = () => {
    const last = placed[placed.length - 1];
    if (busy || !last) return;
    play("tap");
    setPlaced((p) => p.slice(0, -1));
    setBets((b) => {
      const left = (b[last.spot] ?? 0) - last.n;
      const next = { ...b };
      if (left > 0) next[last.spot] = left;
      else delete next[last.spot];
      return next;
    });
  };
  const place = (): boolean => {
    if (busy || broke || total < CASINO.minStake || total > coins) return false;
    if (!onBet(total)) return false;
    atBet.current = { lucky, after: coins - total };
    play("coin");
    setOut(null);
    setLuckyOpen(false);
    return true;
  };
  const settle = (call: string, parts: StakeOn[], vi?: string) => {
    const { lucky: luck, after } = atBet.current;
    const staked = parts.reduce((s, p) => s + p.stake, 0);
    const paid = payOfBets(parts, luck);
    if (paid > 0) {
      onPay(paid);
      play(paid >= staked ? "right" : "pop");
    } else play("wrong");
    setOut({ paid, stake: staked, lucky: luck && paid > 0 });
    setLine({ en: call, vi });
    speak(call);
    setQuiz(casinoLucky(rand));
    setAnswer(null);
    // the same chips stay down for the next round, unless what is left cannot cover them
    if (after + paid < staked) clear();
  };
  const pickAnswer = (k: number) => {
    if (answer !== null) return;
    setAnswer(k);
    const right = k === quiz.answer;
    play(right ? "right" : "wrong");
    onQuiz?.(right);
    speak(quiz.phrase.example.en);
  };
  const pickChip = (n: number) => {
    if (busy) return;
    if (many) {
      play("tap");
      setChip(n);
    } else addTo("main", n);
  };

  const result = out ? out.paid - out.stake : 0;
  const seat = (
    <div className="relative z-10 -mt-7 flex w-full flex-col items-center gap-2">
      {/* a fixed height, so a taller stack of chips or a line under the result does not move the table */}
      <div className="flex h-24 items-end gap-3">
        <BetStack stake={total} />
        <Sprite get={() => farmerFrames(look)?.up[0] ?? null} scale={2} label="Bạn đang ngồi ở bàn" />
        <div className="min-w-16 text-left text-sm font-bold text-[#f3e7b5]">
          {out ? (
            <span className={`card-in block rounded-full px-2.5 py-0.5 text-ink ${result > 0 ? "bg-leaf-soft" : result < 0 ? "bg-[#ffd9d4]" : "bg-card"}`}>
              {result > 0 ? `+${result}` : result < 0 ? `−${-result}` : "±0"} xu{out.lucky ? " 🍀" : ""}
            </span>
          ) : (
            <span lang="en">Your bet</span>
          )}
          {out && out.paid > 0 && result <= 0 && <span className="mt-0.5 block text-[0.6875rem] font-semibold">nhận lại {out.paid} xu</span>}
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
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label={many ? "Chọn chip để đặt lên bàn" : "Thêm chip vào tiền cược"}>
            {CHIPS.map((n) => (
              <Chip
                key={n}
                value={n}
                label={many ? `Cầm chip ${n} xu` : `Thêm chip ${n} xu`}
                pressed={many ? chip === n : undefined}
                disabled={busy || n > top || (!many && total + n > top)}
                onClick={() => pickChip(n)}
              />
            ))}
            <button type="button" disabled={busy || placed.length === 0} onClick={undo} className="ml-1 rounded-full border-2 border-ink bg-card px-2.5 py-1 text-xs font-bold disabled:opacity-40">
              <span lang="en">Undo</span> · Bỏ
            </button>
            {!many && (
              <button type="button" disabled={busy || total >= top} onClick={() => addTo("main", top - total)} className="rounded-full border-2 border-ink bg-sun px-2.5 py-1 text-xs font-bold disabled:opacity-40">
                <span lang="en">All in</span> · Tất tay
              </button>
            )}
            <button type="button" disabled={busy || total === 0} onClick={clear} className="rounded-full border-2 border-ink bg-card px-2.5 py-1 text-xs font-bold disabled:opacity-40">
              <span lang="en">Clear</span> · Xóa
            </button>
          </div>
          {/* a hint for a big screen: on a phone, upright or sideways, the table keeps the room */}
          <p className="text-center text-[0.6875rem] font-semibold text-[#f3e7b5] max-sm:hidden short:hidden">
            {many ? `Chạm ô để đặt chip ${chip}, chạm nữa là thêm · đặt bao nhiêu tùy bạn` : "Chạm chip để cộng thêm · đặt bao nhiêu tùy bạn"}
          </p>
        </>
      )}
    </div>
  );

  const props: GameProps = { busy, setBusy, canPlay: !broke && total >= CASINO.minStake && total <= coins, bets, total, addTo, place, settle, say, seat };

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`Bàn ${g.en} trong casino`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !busy) {
          e.stopPropagation();
          onLeave();
        }
      }}
      className="table-in safe-full fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#1c0c0e] pl-[var(--sl)] pr-[var(--sr)] outline-none"
    >
      <div aria-hidden className="absolute inset-0 scale-110 bg-[url(/farm/casino-room.webp)] bg-cover bg-center opacity-20 blur-[10px]" />
      {/* a light over this one table, the room dark round it */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(255,214,140,0.16)_0%,rgba(28,12,14,0)_45%,rgba(10,4,6,0.85)_100%)]" />
      {/* the bar: coins, the table's name, what is left today, the lucky phrase, standing up */}
      <div className="relative z-20 flex flex-wrap items-center gap-1.5 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]" style={fit.zoom > 1 ? { zoom: Math.min(fit.zoom, 1.5) } : undefined}>
        <span className="rounded-full border-2 border-ink bg-card px-2.5 py-1 text-sm font-extrabold">🪙 {coins}</span>
        <h2 className="flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 font-display text-base font-extrabold text-[#f3e7b5]">
          <span aria-hidden>{g.emoji}</span> <span lang="en">{g.en}</span>
          <span className="hidden text-sm font-semibold sm:inline">· {g.vi}</span>
        </h2>
        <div className="ml-auto flex items-center gap-1.5">
          {!broke && (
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
      <div ref={box} className={`relative z-10 min-h-0 flex-1 overflow-x-hidden overscroll-contain overflow-y-auto ${fit.zoom !== 1 ? "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : ""}`}>
        <div
          className="mx-auto flex min-h-full w-full max-w-5xl flex-col items-center justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          style={fit.zoom !== 1 ? { zoom: fit.zoom, width: fit.width, maxWidth: "none", minHeight: fit.height } : undefined}
        >
          <div ref={content} className="flex w-full flex-col items-center">
            <Dealer line={line} />
            {g.id === "roulette" && <Roulette {...props} />}
            {g.id === "hilo" && <HiLo {...props} />}
            {g.id === "slots" && <Slots {...props} />}
            {g.id === "dice" && <Dice {...props} />}
            {g.id === "blackjack" && <Blackjack {...props} />}
            {g.id === "cups" && <Cups {...props} />}
            {g.id === "sicbo" && <SicBo {...props} />}
            {g.id === "flight" && <Flight {...props} />}
          </div>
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
    // a fixed height and a fixed place: a longer line grows the bubble upward and to the right, the dealer and the table stay put
    <div className="relative z-0 -mb-4 flex h-[8.5rem] shrink-0 items-end justify-start gap-2 self-stretch pl-[max(0.5rem,calc(50%-9rem))]">
      <Sprite get={() => personFrames("suit")?.down[0] ?? null} scale={2.2} label="Người chia bài" />
      <div className="relative mb-10 max-w-[13rem] rounded-2xl border-2 border-ink bg-white px-3 py-1.5 shadow-[0_3px_0_0_var(--color-ink)] sm:max-w-xs">
        <span aria-hidden className="absolute -left-2 bottom-3 size-3 rotate-45 border-b-2 border-l-2 border-ink bg-white" />
        <p role="status" className="flex items-center gap-1.5">
          <span lang="en" className="font-display text-sm font-extrabold leading-snug sm:text-base">
            {line.en}
          </span>
          <SayButton text={line.en} className="size-7 shrink-0" />
        </p>
        {line.vi && <p className="line-clamp-2 text-xs text-ink-soft">{line.vi}</p>}
      </div>
    </div>
  );
}

function Chip({ value, disabled, onClick, small, label, pressed }: { value: number; disabled?: boolean; onClick?: () => void; small?: boolean; label?: string; pressed?: boolean }) {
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
    <button
      type="button"
      aria-label={label ?? `Thêm chip ${value} xu`}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="rounded-full transition-transform enabled:hover:-translate-y-0.5 disabled:opacity-40 aria-pressed:-translate-y-1.5 aria-pressed:outline aria-pressed:outline-[3px] aria-pressed:outline-offset-2 aria-pressed:outline-[#ffd23f]"
    >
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
      <span className="relative" style={{ height: (compact ? 32 : 44) + Math.max(0, chips.length - 1) * 4, width: compact ? 32 : 44 }}>
        {chips.length === 0 && <span className="absolute inset-0 rounded-full border-2 border-dashed border-[#f3e7b5]/60" />}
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

/** the chips lying on one spot of the felt: one chip with the sum on it */
function SpotChip({ amount, className = "" }: { amount: number; className?: string }) {
  const c = chipsOf(amount)[0] ?? 5;
  return (
    <span
      key={amount}
      className={`chip-drop pointer-events-none grid place-items-center rounded-full border-2 border-dashed border-white/85 font-extrabold leading-none text-white shadow-[0_1px_0_0_rgba(0,0,0,0.6)] ring-1 ring-ink ${className}`}
      style={{ background: CHIP_COLOUR[c] }}
      aria-hidden
    >
      {amount}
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
    <svg viewBox="-104 -104 208 208" className="size-36 shrink-0 drop-shadow-[0_4px_0_rgba(0,0,0,0.5)] sm:size-48 lg:size-64" aria-hidden>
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
const spotOf = (b: RouletteBet) => (b.kind === "number" ? `n${b.n}` : b.kind);
const betOf = (spot: string): RouletteBet => (spot.startsWith("n") ? { kind: "number", n: Number(spot.slice(1)) } : ({ kind: spot } as RouletteBet));

function Roulette({ busy, setBusy, canPlay, bets, total, addTo, place, settle, say, seat }: GameProps) {
  const [rot, setRot] = useState(0);
  const [ball, setBall] = useState(0);
  const [dur, setDur] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const later = useTimers();
  const spin = () => {
    if (!place()) return;
    const n = spinWheel(rand);
    const chosen = Object.entries(bets);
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
      settle(
        rouletteCall(n),
        chosen.map(([spot, stake]) => ({ stake, returns: rouletteReturn(betOf(spot), n) })),
      );
    }, ms + 150);
  };
  const cell = (b: RouletteBet, label: ReactNode, bg: string, extra = "", aria = "") => {
    const spot = spotOf(b);
    const on = bets[spot] ?? 0;
    const won = last !== null && on > 0 && rouletteReturn(b, last) > 0;
    return (
      <button
        type="button"
        aria-label={on ? `${aria}, đã đặt ${on} xu` : aria}
        disabled={busy}
        onClick={() => addTo(spot)}
        className={`relative grid min-h-7 place-items-center border border-[#f3e7b5]/60 text-[0.625rem] font-extrabold text-white enabled:hover:brightness-125 sm:min-h-9 sm:text-xs lg:min-h-11 lg:text-sm ${extra} ${(b.kind === "number" && last === b.n) || won ? "ring-2 ring-inset ring-[#ffd23f]" : ""}`}
        style={{ background: bg }}
      >
        {label}
        {on > 0 && <SpotChip amount={on} className="absolute -right-0.5 -top-0.5 z-10 size-[1.15rem] text-[0.5rem] sm:size-6 sm:text-[0.625rem]" />}
      </button>
    );
  };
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
            <p className="mt-1 text-center text-[0.6875rem] font-semibold text-[#f3e7b5] max-sm:hidden short:hidden">Đặt bao nhiêu ô cũng được · ô ngoài ×2 · một số ×36</p>
          </div>
        </div>
      </Felt>
      {seat}
      <PlayButton disabled={busy || !canPlay} onClick={spin}>
        {total > 0 ? (
          <>
            🎡 <span lang="en">Spin</span> · Quay {total} xu
          </>
        ) : (
          <>
            <span lang="en">Place a chip</span> · Đặt chip lên bàn
          </>
        )}
      </PlayButton>
    </>
  );
}

/* ---- higher or lower: cards dealt from the shoe onto the felt */

function CardFace({ card, small, big }: { card: Card | null; small?: boolean; big?: boolean }) {
  const size = small ? "h-14 w-10" : big ? "h-28 w-20 sm:h-32 sm:w-[5.5rem]" : "h-24 w-16";
  const red = card ? SUITS[card.suit].red : false;
  if (!card)
    return (
      <span className={`grid place-items-center rounded-lg border-2 border-ink bg-[repeating-linear-gradient(45deg,#b52f2f_0_4px,#8e1f22_4px_8px)] shadow-[0_2px_0_0_rgba(0,0,0,0.5)] ${size}`} aria-hidden>
        <span className="size-5 rounded-full border-2 border-white/70" />
      </span>
    );
  return (
    <span className={`relative grid place-items-center rounded-lg border-2 border-ink bg-white font-display font-extrabold shadow-[0_2px_0_0_rgba(0,0,0,0.5)] ${size} ${small ? "text-base" : big ? "text-3xl sm:text-4xl" : "text-2xl"} ${red ? "text-[#c62828]" : "text-ink"}`} aria-hidden>
      {cardMark(card)}
    </span>
  );
}

function HiLo({ busy, setBusy, canPlay, total, place, settle, say, seat }: GameProps) {
  const [cards, setCards] = useState<Card[]>([]);
  const [run, setRun] = useState<{ staked: number; mult: number; steps: number } | null>(null);
  const card = cards[cards.length - 1] ?? null;
  const deal = () => {
    if (!place()) return;
    const c = drawCard(rand);
    setCards([c]);
    setRun({ staked: total, mult: 1, steps: 0 });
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
      settle(`${cap(cardName(next))}. ${up ? "Not higher" : "Not lower"}!`, [{ stake: run.staked, returns: 0 }]);
      return;
    }
    play("pop");
    const mult = Math.floor(run.mult * step * 100) / 100;
    const steps = run.steps + 1;
    if (hiloDone(steps)) {
      setRun(null);
      setBusy(false);
      settle(`${cap(cardName(next))}. ${steps} in a row!`, [{ stake: run.staked, returns: mult }]);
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
    settle(`Cash out on ${cardName(card)}!`, [{ stake: run.staked, returns: run.mult }]);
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
        {/* always its line's height, with or without a card, so the table does not move when one is dealt */}
        <p className="mt-2 flex min-h-9 items-center justify-center gap-1.5 text-sm font-bold text-[#f3e7b5]">
          {card && (
            <>
              <span lang="en">{cap(cardName(card))}</span>
              <SayButton text={cardName(card)} className="size-7" />
            </>
          )}
        </p>
        <div className="mt-2 flex gap-2">
          <button type="button" disabled={!run || !up} onClick={() => guess(true)} className={zone}>
            ▲ <span lang="en">HIGHER</span> <span className="text-sm">×{up ? up.toFixed(2) : "—"}</span>
          </button>
          <button type="button" disabled={!run || !down} onClick={() => guess(false)} className={zone}>
            ▼ <span lang="en">LOWER</span> <span className="text-sm">×{down ? down.toFixed(2) : "—"}</span>
          </button>
        </div>
        <p className="mt-1 min-h-8 text-center text-[0.6875rem] font-semibold text-[#f3e7b5]">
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
          🃏 <span lang="en">Deal</span> · Chia bài · {total} xu
        </PlayButton>
      )}
    </>
  );
}

/* ---- slots: a machine on the table, its reels rolling down and stopping one by one */

const LOOPS = 9;
const CELL = 64;
const STRIP = Array.from({ length: LOOPS }, () => SLOT_SYMBOLS).flat();

function Slots({ busy, setBusy, canPlay, total, place, settle, say, seat }: GameProps) {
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
      settle(slotsCall(result), [{ stake: total, returns: slotsReturn(result) }], result.map((s: SlotSymbol) => `${s.en} · ${s.vi}`).join(", "));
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
        🎰 <span lang="en">Pull</span> · Kéo cần · {total} xu
      </PlayButton>
    </>
  );
}

/* ---- dice: thrown across the felt, onto under seven, seven or over seven */

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** a die: its size given by the table; at sic bo the one and the four are red, as on the dice of the east */
function Die({ face, sic, className = "size-14 gap-0.5 rounded-xl border-2 p-1.5 shadow-[0_3px_0_0_rgba(0,0,0,0.5)]", pip = "size-2.5" }: { face: number; sic?: boolean; className?: string; pip?: string }) {
  const red = sic && (face === 1 || face === 4);
  return (
    <span className={`grid grid-cols-3 grid-rows-3 border-ink bg-white ${className}`} aria-hidden>
      {Array.from({ length: 9 }, (_, k) => (
        <span key={k} className={`place-self-center rounded-full ${PIPS[face].includes(k) ? `${pip} ${red ? "bg-[#c62828]" : "bg-ink"}` : ""}`} />
      ))}
    </span>
  );
}
const DICE_ZONES: { bet: DiceBet; en: string; vi: string }[] = [
  { bet: "under", en: "UNDER 7", vi: "Dưới 7" },
  { bet: "seven", en: "LUCKY 7", vi: "Đúng 7" },
  { bet: "over", en: "OVER 7", vi: "Trên 7" },
];

function Dice({ busy, setBusy, canPlay, bets, total, addTo, place, settle, say, seat }: GameProps) {
  const [dice, setDice] = useState<[number, number]>([6, 1]);
  const [throws, setThrows] = useState(0);
  const later = useTimers();
  const roll = () => {
    if (!place()) return;
    const d = rollDice(rand);
    const chosen = Object.entries(bets);
    const anim = moving();
    setThrows((n) => n + 1);
    setBusy(true);
    say("Dice are rolling!");
    const ticks = anim ? 8 : 1;
    for (let k = 0; k < ticks; k++) later(() => setDice(k === ticks - 1 ? d : rollDice(rand)), k * 105);
    later(() => {
      setBusy(false);
      settle(
        diceCall(d),
        chosen.map(([spot, stake]) => ({ stake, returns: diceReturn(spot as DiceBet, d) })),
      );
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
          {DICE_ZONES.map((z) => {
            const on = bets[z.bet] ?? 0;
            return (
            <button
              key={z.bet}
              type="button"
              aria-label={`${z.en} · ${z.vi} · ăn gấp ${String(DICE_PAYS[z.bet]).replace(".", ",")}${on ? `, đã đặt ${on} xu` : ""}`}
              disabled={busy}
              onClick={() => addTo(z.bet)}
              className={`relative rounded-xl border-2 px-1 py-2 text-[#f3e7b5] enabled:hover:bg-white/10 sm:py-4 ${on ? "border-solid bg-white/15" : "border-dashed"} border-[#f3e7b5]/70`}
            >
              <span lang="en" className="block font-display text-sm font-extrabold sm:text-base">
                {z.en}
              </span>
              <span className="block text-[0.6875rem] font-semibold">
                {z.vi} · ×{String(DICE_PAYS[z.bet]).replace(".", ",")}
              </span>
              {on > 0 && (
                <span className="absolute -right-2 -top-3">
                  <BetStack stake={on} compact />
                </span>
              )}
            </button>
            );
          })}
        </div>
      </Felt>
      {seat}
      <PlayButton disabled={busy || !canPlay} onClick={roll}>
        {total > 0 ? (
          <>
            🎲 <span lang="en">Roll</span> · Lắc {total} xu
          </>
        ) : (
          <>
            <span lang="en">Place a chip</span> · Đặt chip lên ô
          </>
        )}
      </PlayButton>
    </>
  );
}

/* ---- blackjack, played as xì dách: the dealer deals from the shoe, each card flying to its place */

const FLY = 460;
/** a card dealt onto the felt: it flies in from the shoe, and turns over when a face-down card is shown */
function DealtCard({ card, down, shoe }: { card: Card; down: boolean; shoe: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLSpanElement>(null);
  const face = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const from = shoe.current;
    if (!el || !from || !moving()) return;
    // measured where it lies, not where a flight already begun has it
    el.getAnimations().forEach((x) => x.cancel());
    const a = el.getBoundingClientRect();
    const b = from.getBoundingClientRect();
    // the table may be drawn bigger than its own size: the move is in the card's own pixels
    const k = el.offsetWidth ? a.width / el.offsetWidth : 1;
    const dx = (b.left + b.width / 2 - (a.left + a.width / 2)) / k;
    const dy = (b.top + b.height / 2 - (a.top + a.height / 2)) / k;
    el.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(-35deg) scale(0.55)` }, { transform: "translate(0, 0) rotate(0deg) scale(1)" }], {
      duration: FLY,
      easing: "cubic-bezier(0.2, 0.75, 0.3, 1)",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const was = useRef(down);
  useEffect(() => {
    if (was.current && !down && moving()) face.current?.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 280, easing: "ease-out" });
    was.current = down;
  }, [down]);
  return (
    <span ref={ref} className="inline-block [&:not(:first-child)]:-ml-4 sm:[&:not(:first-child)]:ml-1.5">
      <span ref={face} className="inline-block">
        <CardFace card={down ? null : card} big />
      </span>
    </span>
  );
}

const BJ_END: Record<BlackjackEnd, { en: string; vi: string; win: boolean | null }> = {
  aces: { en: "Two aces", vi: "Xì bàn", win: true },
  blackjack: { en: "Blackjack", vi: "Xì dách", win: true },
  charlie: { en: "Five-card Charlie", vi: "Ngũ linh", win: true },
  "dealer-bust": { en: "Dealer busts", vi: "Nhà cái quắc", win: true },
  higher: { en: "You win", vi: "Bạn cao hơn", win: true },
  push: { en: "Push", vi: "Hòa", win: null },
  "both-natural": { en: "Push", vi: "Hòa", win: null },
  bust: { en: "Bust", vi: "Quắc, quá 21", win: false },
  lower: { en: "Dealer wins", vi: "Nhà cái cao hơn", win: false },
  "dealer-aces": { en: "Dealer: two aces", vi: "Nhà cái xì bàn", win: false },
  "dealer-blackjack": { en: "Dealer: blackjack", vi: "Nhà cái xì dách", win: false },
};

function HandBadge({ who, total, hidden }: { who: string; total: number | null; hidden?: boolean }) {
  return (
    <span className="flex min-h-7 items-center gap-1.5 text-sm font-bold text-[#f3e7b5]">
      <span lang="en">{who}</span>
      {total !== null && (
        <span key={`${total}${hidden ? "?" : ""}`} className="card-in rounded-full bg-black/45 px-2 font-display text-base font-extrabold">
          {total}
          {hidden ? " + ?" : ""}
        </span>
      )}
    </span>
  );
}

function Blackjack({ busy, setBusy, canPlay, total, place, settle, say, seat }: GameProps) {
  const [mine, setMine] = useState<Card[]>([]);
  const [theirs, setTheirs] = useState<Card[]>([]);
  const [seen, setSeen] = useState({ p: 0, d: 0 });
  const [hole, setHole] = useState(true);
  const [phase, setPhase] = useState<"idle" | "deal" | "you" | "dealer">("idle");
  const [end, setEnd] = useState<BlackjackEnd | null>(null);
  const hand = useRef<{ p: Card[]; d: Card[] }>({ p: [], d: [] });
  const staked = useRef(0);
  const shoe = useRef<HTMLSpanElement>(null);
  const later = useTimers();
  const anim = moving();
  const fly = anim ? FLY : 0;
  const gap = anim ? 560 : 30;

  /** one card from the shoe to a hand: on the felt at once, its points counted when it lands */
  const give = (who: "p" | "d", c: Card, at: number) => {
    later(() => {
      (who === "p" ? setMine : setTheirs)((h) => [...h, c]);
      play("tap");
    }, at);
    later(() => setSeen((s) => ({ ...s, [who]: s[who] + 1 })), at + fly);
  };
  /** the dealer's card turned over, then the hand called */
  const finish = (p: Card[], d: Card[]) => {
    setHole(false);
    later(() => {
      const r = blackjackEnd(p, d);
      setEnd(r.end);
      setPhase("idle");
      setBusy(false);
      settle(r.call, [{ stake: staked.current, returns: r.returns }], `${BJ_END[r.end].vi} · bạn ${handTotal(p)}, nhà cái ${handTotal(d)}`);
    }, anim ? 650 : 40);
  };
  const deal = () => {
    if (!place()) return;
    staked.current = total;
    const p = [drawCard(rand), drawCard(rand)];
    const d = [drawCard(rand), drawCard(rand)];
    hand.current = { p, d };
    setMine([]);
    setTheirs([]);
    setSeen({ p: 0, d: 0 });
    setHole(true);
    setEnd(null);
    setPhase("deal");
    setBusy(true);
    say("Cards are coming!");
    give("p", p[0], 0);
    give("d", d[0], gap);
    give("p", p[1], gap * 2);
    give("d", d[1], gap * 3);
    later(() => {
      if (natural(p) || natural(d)) return finish(p, d);
      setPhase("you");
      const line = `You have ${numberWord(handTotal(p))}. Hit or stand?`;
      say(line);
      speak(line);
    }, gap * 3 + fly + 150);
  };
  const hit = () => {
    if (phase !== "you") return;
    const c = drawCard(rand);
    const p = [...hand.current.p, c];
    hand.current.p = p;
    setPhase("deal");
    give("p", c, 0);
    later(() => {
      if (isBust(p) || isCharlie(p)) return finish(p, hand.current.d);
      setPhase("you");
      const line = `${cap(cardName(c))}. ${cap(numberWord(handTotal(p)))}.`;
      say(`${line} Hit or stand?`);
      speak(line);
    }, fly + 150);
  };
  const stand = () => {
    if (phase !== "you" || !canStand(hand.current.p)) return;
    setPhase("dealer");
    setHole(false);
    say("Dealer's turn.");
    const d = [...hand.current.d];
    const drawn: Card[] = [];
    while (dealerDraws(d)) {
      const c = drawCard(rand);
      d.push(c);
      drawn.push(c);
    }
    hand.current.d = d;
    drawn.forEach((c, k) => give("d", c, (anim ? 700 : 30) + k * gap));
    later(() => finish(hand.current.p, d), (anim ? 700 : 30) + drawn.length * gap + fly + 150);
  };

  const mineSeen = mine.slice(0, seen.p);
  const theirsSeen = theirs.slice(0, seen.d);
  const myTotal = mineSeen.length ? handTotal(mineSeen) : null;
  const theirTotal = theirsSeen.length ? handTotal(hole ? theirsSeen.slice(0, 1) : theirsSeen) : null;
  const result = end ? BJ_END[end] : null;
  const can = canStand(mine);
  return (
    <>
      <Felt>
        <div className="relative flex flex-col items-center gap-2">
          {/* the shoe the cards come from */}
          <span ref={shoe} className="absolute right-1 top-0 h-16 w-12" aria-hidden>
            {[0, 1, 2].map((k) => (
              <span key={k} className="absolute" style={{ top: k * 2, left: k * 2 }}>
                <CardFace card={null} small />
              </span>
            ))}
          </span>
          <HandBadge who="Dealer" total={theirTotal} hidden={hole && theirsSeen.length > 1} />
          <div role="group" className="flex min-h-28 items-center justify-center sm:min-h-32" aria-label={theirs.length ? `Bài nhà cái: ${theirs.map((c, k) => (k === 1 && hole ? "một lá úp" : cardName(c))).join(", ")}` : undefined}>
            {theirs.map((c, k) => (
              <DealtCard key={k} card={c} down={k === 1 && hole} shoe={shoe} />
            ))}
          </div>
          <p className="my-1 rounded-full border border-[#f3e7b5]/50 px-3 py-0.5 text-center text-[0.6875rem] font-semibold text-[#f3e7b5]">
            <span lang="en">Dealer stands on {BLACKJACK.dealer}</span> · đủ {BLACKJACK.stand} mới dằn · xì bàn ×{BLACKJACK.pays.aces} · xì dách, ngũ linh ×
            {String(BLACKJACK.pays.blackjack).replace(".", ",")}
          </p>
          <div role="group" className="flex min-h-28 items-center justify-center sm:min-h-32" aria-label={mine.length ? `Bài của bạn: ${mine.map(cardName).join(", ")}` : undefined}>
            {mine.map((c, k) => (
              <DealtCard key={k} card={c} down={false} shoe={shoe} />
            ))}
          </div>
          <div className="flex min-h-7 items-center gap-2">
            <HandBadge who="You" total={myTotal} />
            {result && (
              <span className={`card-in rounded-full px-2.5 py-0.5 text-sm font-extrabold text-ink ${result.win ? "bg-leaf-soft" : result.win === false ? "bg-[#ffd9d4]" : "bg-card"}`}>
                <span lang="en">{result.en}</span> · {result.vi}
              </span>
            )}
          </div>
        </div>
      </Felt>
      {seat}
      {phase === "you" || phase === "deal" || phase === "dealer" ? (
        <div className="mt-2 grid w-full max-w-md grid-cols-2 gap-2">
          <button type="button" disabled={phase !== "you"} onClick={hit} className="rounded-2xl border-2 border-ink bg-sun px-4 py-2.5 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-50">
            <span lang="en">Hit</span> · Rút
          </button>
          <button type="button" disabled={phase !== "you" || !can} onClick={stand} className="relative rounded-2xl border-2 border-ink bg-card px-4 py-2.5 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-50">
            <span lang="en">Stand</span> · Dằn
            {/* a tag on its corner, not a line under it: the buttons keep the height of the deal button */}
            {phase === "you" && !can && (
              <span className="absolute -top-2.5 right-2 rounded-full border-2 border-ink bg-sun-soft px-1.5 text-[0.6875rem] font-bold leading-4">chưa đủ {BLACKJACK.stand}</span>
            )}
          </button>
        </div>
      ) : (
        <PlayButton disabled={busy || !canPlay} onClick={deal}>
          ♠️ <span lang="en">Deal</span> · Chia bài · {total} xu
        </PlayButton>
      )}
    </>
  );
}

/* ---- cups and ball: the ball shown under a cup, the cups swapped faster and faster, one of them picked */

const CUP_X = [17, 50, 83];
/** the wooden cup, drawn: its pixels kept square, two and a half times its size on a bigger screen */
const CupShape = () => <span aria-hidden className="block h-[5.75rem] w-[5.5rem] bg-[url(/farm/casino-cup.png)] bg-contain bg-no-repeat drop-shadow-[0_3px_0_rgba(0,0,0,0.45)] [image-rendering:pixelated] sm:h-[8.6rem] sm:w-[8.2rem]" />;

function Cups({ busy, setBusy, canPlay, total, place, settle, say, seat }: GameProps) {
  /** the place each cup stands in, and how long its move there takes */
  const [at, setAt] = useState([0, 1, 2]);
  const [dur, setDur] = useState(0);
  const [ball, setBall] = useState(1);
  const [up, setUp] = useState<number[]>([]);
  const [phase, setPhase] = useState<"idle" | "show" | "shuffle" | "pick" | "reveal">("idle");
  const [picked, setPicked] = useState<number | null>(null);
  const [won, setWon] = useState<boolean | null>(null);
  const cups = useRef<(HTMLDivElement | null)[]>([]);
  const atNow = useRef([0, 1, 2]);
  const staked = useRef(0);
  const later = useTimers();
  const anim = moving();

  /** one cup arcs over, the other ducks under, as hands move them */
  const arc = (c: number, lift: number, d: number) =>
    cups.current[c]?.animate(
      [
        { transform: "translate(-50%, 0) scale(1)" },
        { transform: `translate(-50%, ${lift}px) scale(${lift < 0 ? 1.06 : 0.95})` },
        { transform: "translate(-50%, 0) scale(1)" },
      ],
      { duration: d, easing: "ease-in-out" },
    );
  const swap = (p: number, q: number, d: number) => {
    const a = atNow.current;
    const c1 = a.indexOf(p);
    const c2 = a.indexOf(q);
    const next = [...a];
    next[c1] = q;
    next[c2] = p;
    atNow.current = next;
    setDur(d);
    setAt(next);
    if (d) {
      arc(c1, -28, d);
      arc(c2, 12, d);
    }
  };
  const deal = () => {
    if (!place()) return;
    staked.current = total;
    const b = Math.min(2, Math.floor(rand() * 3));
    setBall(b);
    setPicked(null);
    setWon(null);
    setBusy(true);
    setPhase("show");
    setUp([b]);
    say("Keep your eye on the ball!");
    speak("Keep your eye on the ball!");
    let t = anim ? 1300 : 30;
    later(() => setUp([]), t);
    t += anim ? 450 : 10;
    later(() => setPhase("shuffle"), t);
    const swaps = cupsShuffle(rand, CUPS.swaps);
    swaps.forEach(([p, q], k) => {
      const d = anim ? Math.round(CUPS.slow - ((CUPS.slow - CUPS.fast) * k) / (swaps.length - 1)) : 0;
      later(() => swap(p, q, d), t);
      t += d + (anim ? 40 : 1);
    });
    later(() => {
      setPhase("pick");
      say("Which cup is the ball under?");
      speak("Which cup is the ball under?");
    }, t + 120);
  };
  const choose = (c: number) => {
    if (phase !== "pick") return;
    const right = c === ball;
    setPicked(c);
    setPhase("reveal");
    setUp([c]);
    play("pop");
    if (!right) later(() => setUp([c, ball]), anim ? 650 : 10);
    later(() => {
      setWon(right);
      setPhase("idle");
      setBusy(false);
      const where = atNow.current[ball];
      settle(cupsCall(right, where), [{ stake: staked.current, returns: right ? CUPS.pays : 0 }], right ? "Đúng cốc có bi!" : `Bi ở cốc ${cupPlace(where).vi}`);
    }, anim ? 1250 : 20);
  };

  const picking = phase === "pick";
  return (
    <>
      <Felt>
        <div className="relative mx-auto h-48 w-full max-w-3xl sm:h-[17rem]">
          {[0, 1, 2].map((c) => {
            const lifted = up.includes(c);
            return (
              <div
                key={c}
                ref={(el) => {
                  cups.current[c] = el;
                }}
                className="absolute bottom-4 flex flex-col items-center"
                style={{ left: `${CUP_X[at[c]]}%`, transform: "translate(-50%, 0)", transition: dur ? `left ${dur}ms ease-in-out` : "none", zIndex: picked === c ? 2 : 1 }}
              >
                {/* the ball lies under its cup, seen only when the cup is lifted: a cup at rest never moves up, not even on hover (it glows and
                    grows from its rim instead, which stays on the felt) */}
                {c === ball && <span className="absolute bottom-1 size-8 bg-[url(/farm/casino-ball.png)] bg-contain bg-no-repeat [image-rendering:pixelated] sm:size-12" aria-hidden />}
                <button
                  type="button"
                  disabled={!picking}
                  onClick={() => choose(c)}
                  aria-label={`Cốc ${cupPlace(at[c]).vi}`}
                  className={`relative block transition-transform duration-300 ease-out ${lifted ? "-translate-y-16 sm:-translate-y-28" : picking ? "origin-bottom enabled:hover:scale-105 enabled:hover:brightness-110 enabled:hover:drop-shadow-[0_0_10px_rgba(255,210,63,0.85)] focus-visible:drop-shadow-[0_0_10px_rgba(255,210,63,0.85)]" : ""} ${picking ? "cursor-pointer" : "cursor-default"}`}
                >
                  <CupShape />
                </button>
              </div>
            );
          })}
        </div>
        <p className="min-h-8 text-center text-[0.6875rem] font-semibold text-[#f3e7b5]">
          {won === true ? (
            <span className="font-display text-base font-extrabold">✓ Đúng cốc!</span>
          ) : won === false ? (
            <span className="font-display text-base font-extrabold">✗ Trượt rồi</span>
          ) : (
            <>
              <span lang="en">Keep your eye on the ball</span> · nhìn theo viên bi · đúng ăn ×{String(CUPS.pays).replace(".", ",")}
            </>
          )}
        </p>
      </Felt>
      {seat}
      <PlayButton disabled={busy || !canPlay} onClick={deal}>
        {picking ? (
          <>
            👆 <span lang="en">Pick a cup</span> · Chọn một cốc
          </>
        ) : busy ? (
          <>
            👀 <span lang="en">Watch the ball</span> · Nhìn bi
          </>
        ) : (
          <>
            🥤 <span lang="en">Play</span> · Chơi · {total} xu
          </>
        )}
      </PlayButton>
    </>
  );
}

/* ---- sic bo: three dice shaken under a golden lid on a plate, chips on as many spots of the board as the learner likes */

/** the dice on the plate: the lid comes down, the plate is shaken, the lid comes off */
function Shaker({ dice, open, shaking }: { dice: SicboDice; open: boolean; shaking: boolean }) {
  return (
    <div className="relative h-44 w-44 shrink-0 sm:h-52 sm:w-48 lg:h-[17rem] lg:w-60" aria-hidden>
      <div className={`absolute inset-0 ${shaking ? "sicbo-shake" : ""}`}>
        <span className="absolute bottom-0 left-1/2 h-[68px] w-[125px] -translate-x-1/2 bg-[url(/farm/casino-plate.png)] bg-contain bg-no-repeat drop-shadow-[0_3px_0_rgba(0,0,0,0.4)] [image-rendering:pixelated] sm:h-[81px] sm:w-[150px] lg:h-[108px] lg:w-[200px]" />
        {/* under the lid the dice are not seen at all; they show as it comes off */}
        <span className={`absolute bottom-[20px] left-1/2 flex -translate-x-1/2 items-end gap-1 transition-opacity duration-200 sm:bottom-[24px] lg:bottom-[34px] lg:gap-1.5 ${open ? "opacity-100" : "opacity-0"}`}>
          {dice.map((f, k) => (
            <span key={k} style={{ transform: `translateY(${[0, -6, 1][k]}px) rotate(${[-9, 4, 12][k]}deg)` }}>
              <Die face={f} sic className="size-7 gap-px rounded-md border-2 p-1 shadow-[0_2px_0_0_rgba(0,0,0,0.5)] sm:size-8 lg:size-11 lg:gap-0.5 lg:p-1.5" pip="size-1 lg:size-1.5" />
            </span>
          ))}
        </span>
        <span
          className="absolute bottom-[14px] left-1/2 h-[105px] w-[120px] bg-[url(/farm/casino-lid.png)] bg-contain bg-no-repeat drop-shadow-[0_3px_0_rgba(0,0,0,0.4)] [image-rendering:pixelated] sm:bottom-[17px] sm:h-[126px] sm:w-[144px] lg:bottom-[23px] lg:h-[168px] lg:w-[192px]"
          style={{ transform: open ? "translate(-50%, -36%) rotate(-10deg)" : "translate(-50%, 0)", transition: "transform 380ms ease-in-out" }}
        />
      </div>
    </div>
  );
}

/** a small die drawn on a spot of the board */
const MiniDie = ({ face }: { face: number }) => (
  <Die face={face} sic className="size-4 rounded-[3px] border p-px lg:size-5" pip="size-[3px] lg:size-1" />
);
const pays = (n: number) => `×${n}`;
const SICBO_OUTSIDE: { spot: string; en: string; vi: string }[] = [
  { spot: "small", en: "SMALL", vi: "Xỉu 4–10" },
  { spot: "odd", en: "ODD", vi: "Lẻ" },
  { spot: "any", en: "ANY TRIPLE", vi: "Bộ ba" },
  { spot: "even", en: "EVEN", vi: "Chẵn" },
  { spot: "big", en: "BIG", vi: "Tài 11–17" },
];
const FACES = [1, 2, 3, 4, 5, 6];
const PAIRS = FACES.flatMap((a) => FACES.filter((b) => b > a).map((b) => [a, b] as const));

function SicBo({ busy, setBusy, canPlay, bets, total, addTo, place, settle, say, seat }: GameProps) {
  const [dice, setDice] = useState<SicboDice>([1, 2, 3]);
  const [open, setOpen] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [last, setLast] = useState<SicboDice | null>(null);
  const later = useTimers();
  const roll = () => {
    if (!place()) return;
    const d = rollSicbo(rand);
    const chosen = Object.entries(bets);
    const anim = moving();
    setBusy(true);
    setLast(null);
    setOpen(false);
    say("No more bets!");
    // the lid comes down first, then the plate is shaken with the new throw under it, then the lid comes off
    const down = anim && open ? 400 : 0;
    const off = down + (anim ? SICBO.shake : 0);
    later(() => {
      setDice(d);
      setShaking(anim);
    }, down);
    later(() => {
      setShaking(false);
      setOpen(true);
    }, off);
    later(() => {
      setBusy(false);
      setLast(d);
      const c = sicboCall(d);
      settle(
        c.en,
        chosen.map(([spot, stake]) => ({ stake, returns: sicboReturn(spot, d) })),
        c.vi,
      );
    }, off + (anim ? SICBO.lift : 60) + 100);
  };
  const cell = (spot: string, body: ReactNode, aria: string, extra = "") => {
    const on = bets[spot] ?? 0;
    const hit = last !== null && sicboReturn(spot, last) > 0;
    return (
      <button
        key={spot}
        type="button"
        aria-label={on ? `${aria}, đã đặt ${on} xu` : aria}
        disabled={busy}
        onClick={() => addTo(spot)}
        className={`relative flex min-h-9 flex-col items-center justify-center gap-0.5 rounded-md border px-0.5 py-1 leading-none text-[#f3e7b5] enabled:hover:bg-white/20 ${on ? "border-[#f3e7b5] bg-white/15" : "border-[#f3e7b5]/50 bg-black/20"} ${hit ? "ring-2 ring-[#ffd23f]" : ""} ${extra}`}
      >
        {body}
        {on > 0 && <SpotChip amount={on} className="absolute -right-1.5 -top-1.5 z-10 size-[1.15rem] text-[0.5rem] sm:size-6 sm:text-[0.625rem]" />}
      </button>
    );
  };
  const pay = (n: number | string) => <span className="text-[0.625rem] font-bold">{typeof n === "number" ? pays(n) : n}</span>;
  return (
    <>
      <Felt>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Shaker dice={dice} open={open} shaking={shaking} />
            {/* the total, in a space kept for it */}
            <p className="absolute inset-x-0 top-0 h-7 text-center font-display text-xl font-extrabold text-[#f3e7b5]" aria-hidden>
              {last && `= ${last[0] + last[1] + last[2]}`}
            </p>
          </div>
          <div className="w-full min-w-0 flex-1 space-y-1">
            <div className="grid grid-cols-5 gap-1">
              {SICBO_OUTSIDE.map((o) =>
                cell(
                  o.spot,
                  <>
                    <span lang="en" className="text-center font-display text-[0.6875rem] font-extrabold sm:text-sm">
                      {o.en}
                    </span>
                    <span className="text-center text-[0.625rem] font-semibold">
                      {o.vi} · {pays(o.spot === "any" ? SICBO.anyTriple : SICBO.even)}
                    </span>
                  </>,
                  `${o.en} · ${o.vi} · ăn gấp ${o.spot === "any" ? SICBO.anyTriple : SICBO.even}`,
                  "min-h-11",
                ),
              )}
            </div>
            <div className="grid grid-cols-6 gap-1 md:grid-cols-12">
              {FACES.map((n) =>
                cell(
                  `d${n}`,
                  <>
                    <span className="flex gap-0.5">
                      <MiniDie face={n} />
                      <MiniDie face={n} />
                    </span>
                    {pay(SICBO.double)}
                  </>,
                  `Đôi ${n} · ăn gấp ${SICBO.double}`,
                ),
              )}
              {FACES.map((n) =>
                cell(
                  `t${n}`,
                  <>
                    <span className="flex flex-col items-center gap-px">
                      <MiniDie face={n} />
                      <span className="flex gap-0.5">
                        <MiniDie face={n} />
                        <MiniDie face={n} />
                      </span>
                    </span>
                    {pay(SICBO.triple)}
                  </>,
                  `Bộ ba ${n} · ăn gấp ${SICBO.triple}`,
                ),
              )}
            </div>
            <div className="grid grid-cols-7 gap-1 md:grid-cols-14">
              {Array.from({ length: 14 }, (_, k) => k + 4).map((s) =>
                cell(
                  `s${s}`,
                  <>
                    <span className="font-display text-sm font-extrabold">{s}</span>
                    {pay(SICBO.total[s])}
                  </>,
                  `Tổng ${s} · ăn gấp ${SICBO.total[s]}`,
                ),
              )}
            </div>
            <div className="grid grid-cols-5 gap-1 md:grid-cols-15">
              {PAIRS.map(([a, b]) =>
                cell(
                  `c${a}${b}`,
                  <>
                    <span className="flex gap-0.5 md:flex-col">
                      <MiniDie face={a} />
                      <MiniDie face={b} />
                    </span>
                    {pay(SICBO.combo)}
                  </>,
                  `Cặp ${a} và ${b} · ăn gấp ${SICBO.combo}`,
                ),
              )}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {FACES.map((n) =>
                cell(
                  `n${n}`,
                  <>
                    <MiniDie face={n} />
                    {pay(`×${SICBO.single[0]}–${SICBO.single[2]}`)}
                  </>,
                  `Mặt ${n} · ra 1, 2, 3 viên ăn gấp ${SICBO.single.join(", ")}`,
                ),
              )}
            </div>
            <p className="text-center text-[0.6875rem] font-semibold text-[#f3e7b5] max-sm:hidden short:hidden">Đặt bao nhiêu ô cũng được · ra bộ ba thì Tài/Xỉu, Chẵn/Lẻ thua</p>
          </div>
        </div>
      </Felt>
      {seat}
      <PlayButton disabled={busy || !canPlay} onClick={roll}>
        {total > 0 ? (
          <>
            🎲 <span lang="en">Shake</span> · Lắc {total} xu
          </>
        ) : (
          <>
            <span lang="en">Place a chip</span> · Đặt chip lên ô
          </>
        )}
      </PlayButton>
    </>
  );
}

/* ---- the flight game: the plane climbs over the sky, the stake growing with it, until it flies away */

/** where on the sky the plane is after so many seconds, in percent of its width and height: the axes stretch as it climbs */
function skyAt(s: number, sMax: number, mMax: number) {
  return { x: 7 + (86 * s) / sMax, y: 88 - (74 * (Math.exp(FLIGHT.growth * s) - 1)) / (mMax - 1) };
}
const PAST_COLOUR = (m: number) => (m >= 10 ? "bg-[#ffd23f] text-ink" : m >= 2 ? "bg-[#7b4bc4] text-white" : "bg-[#1e5bb8] text-white");

function Flight({ busy, setBusy, canPlay, total, place, settle, say, seat }: GameProps) {
  const [phase, setPhase] = useState<"idle" | "fly" | "gone">("idle");
  const [m, setM] = useState(1);
  const [cashed, setCashed] = useState<number | null>(null);
  const [auto, setAuto] = useState(0);
  const [past, setPast] = useState<number[]>([]);
  const crash = useRef(1);
  const t0 = useRef(0);
  const now = useRef(1);
  const frame = useRef(0);
  const cashedAt = useRef<number | null>(null);
  const staked = useRef(0);
  const later = useTimers();
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const cashOut = (at: number) => {
    if (cashedAt.current !== null) return;
    cashedAt.current = at;
    setCashed(at);
    const c = cashOutCall(at);
    settle(c.en, [{ stake: staked.current, returns: at }], c.vi);
  };
  const flewAway = () => {
    const c = crash.current;
    now.current = c;
    setM(c);
    setPhase("gone");
    setPast((p) => [c, ...p].slice(0, FLIGHT.history));
    const call = flewAwayCall(c, cashedAt.current);
    if (cashedAt.current === null) settle(call.en, [{ stake: staked.current, returns: 0 }], call.vi);
    else say(call.en, call.vi);
    // the plane is seen going off the sky before the next round
    later(() => setBusy(false), 900);
  };
  const takeOff = () => {
    if (!place()) return;
    staked.current = total;
    crash.current = flightCrash(rand);
    cashedAt.current = null;
    now.current = 1;
    setCashed(null);
    setM(1);
    setPhase("fly");
    setBusy(true);
    say("Take off!", "Cất cánh!");
    const target = auto;
    t0.current = performance.now();
    const tick = (t: number) => {
      const at = flightAt(Math.max(0, t - t0.current));
      if (at >= crash.current) return flewAway();
      if (target && at >= target) cashOut(target);
      now.current = at;
      setM(at);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  // the sky: the time flown, the axes stretched ahead of the plane, the curve behind it
  const s = Math.log(m) / FLIGHT.growth;
  const sMax = Math.max(8, s * 1.15);
  const mMax = Math.max(2, m * 1.2);
  const points = Array.from({ length: 33 }, (_, k) => skyAt((s * k) / 32, sMax, mMax));
  const tip = points[points.length - 1];
  const line = points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
  const flying = phase === "fly";
  const gone = phase === "gone";
  // the chips stay put through a flight: what is on the seat is what flies
  const win = cashed !== null ? Math.floor(total * cashed) : 0;
  return (
    <>
      {/* the last flights, in a row of its own height */}
      <div className="mb-1 flex h-6 w-full items-center gap-1 overflow-hidden" aria-label="Các chuyến bay trước">
        {past.length === 0 ? (
          <span className="text-[0.6875rem] font-semibold text-[#f3e7b5] max-sm:hidden short:hidden">Chưa có chuyến bay nào</span>
        ) : (
          past.map((p, k) => (
            <span key={`${past.length}-${k}`} className={`shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-extrabold tabular-nums ${PAST_COLOUR(p)}`}>
              {flightMark(p)}
            </span>
          ))
        )}
      </div>
      <div className="relative h-56 w-full overflow-hidden rounded-[1.5rem] border-[8px] border-[#6b3a1f] bg-[#5aa6ec] bg-[url(/farm/casino-sky.webp)] bg-cover bg-bottom shadow-[0_6px_0_0_#3b1f10] outline outline-2 outline-ink sm:h-72 lg:h-80">
        {/* clouds drift past while the plane is up */}
        {[
          ["top-[8%] h-[34px] w-[60px] sm:h-[51px] sm:w-[90px] bg-[url(/farm/casino-cloud-3.png)]", "0s"],
          ["top-[34%] h-[18px] w-[36px] sm:h-[27px] sm:w-[54px] bg-[url(/farm/casino-cloud-1.png)]", "-4s"],
          ["top-[52%] h-[27px] w-[48px] sm:h-[40px] sm:w-[72px] bg-[url(/farm/casino-cloud-2.png)]", "-7s"],
        ].map(([look, delay], k) => (
          <span
            key={k}
            aria-hidden
            className={`flight-cloud absolute bg-contain bg-no-repeat [image-rendering:pixelated] ${look}`}
            style={{ animationDelay: delay, animationPlayState: flying ? "running" : "paused" }}
          />
        ))}
        {/* the curve the plane has drawn, and the stake growing under it */}
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          {phase !== "idle" && (
            <>
              <polygon points={`${line} ${tip.x.toFixed(2)},88 7,88`} fill="rgba(255,138,40,0.28)" />
              <polyline points={line} fill="none" stroke="#ff8a28" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </>
          )}
        </svg>
        {/* the plane at the head of the curve; gone, it flies off the top right */}
        <span
          aria-hidden
          className={`absolute h-[57px] w-[96px] bg-[url(/farm/casino-plane.png)] bg-contain bg-no-repeat [image-rendering:pixelated] sm:h-[76px] sm:w-[128px] ${flying ? "flight-bob" : ""}`}
          style={{
            left: gone ? "115%" : `${tip.x}%`,
            top: gone ? "-30%" : `${tip.y}%`,
            transform: `translate(-55%, -70%) rotate(${phase === "idle" ? -4 : -14}deg)`,
            transition: gone ? "left 900ms ease-in, top 900ms ease-in" : "none",
          }}
        />
        {/* the multiplier, in the middle of the sky, at one width */}
        <div className="pointer-events-none absolute inset-x-0 top-[18%] text-center">
          <p className={`h-5 text-sm font-extrabold ${gone ? "text-[#ffe0dc]" : "text-white"}`} lang="en">
            {gone ? "Flew away!" : flying ? (cashed !== null ? `✓ ${flightMark(cashed)} · +${win} xu` : "") : "Place your bet"}
          </p>
          <p
            className={`font-display text-5xl font-extrabold tabular-nums drop-shadow-[0_3px_0_rgba(0,0,0,0.45)] sm:text-6xl ${gone ? "text-[#ff6b5e]" : "text-white"}`}
            aria-live="off"
          >
            {flightMark(m)}
          </p>
        </div>
      </div>
      {seat}
      {/* a cash-out set before take-off, paid there without a tap */}
      <div className="mt-1 flex h-8 items-center gap-1" role="group" aria-label="Tự chốt ở hệ số">
        <span className="mr-1 text-xs font-bold text-[#f3e7b5]" lang="en">
          Auto
        </span>
        {FLIGHT.autos.map((a) => (
          <button
            key={a}
            type="button"
            disabled={busy}
            aria-pressed={auto === a}
            onClick={() => setAuto(a)}
            className={`rounded-full border-2 px-2 py-0.5 text-xs font-extrabold disabled:opacity-60 ${auto === a ? "border-ink bg-sun text-ink" : "border-[#f3e7b5]/70 text-[#f3e7b5] enabled:hover:bg-white/10"}`}
          >
            {a ? `${a}×` : "Off"}
          </button>
        ))}
      </div>
      {flying ? (
        <button
          type="button"
          disabled={cashed !== null}
          onClick={() => cashOut(now.current)}
          className="mt-2 w-full max-w-md rounded-2xl border-2 border-ink bg-[#3fbf5f] px-4 py-2.5 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-60"
        >
          {cashed !== null ? (
            <>
              ✓ Đã chốt {flightMark(cashed)} · {win} xu
            </>
          ) : (
            <>
              💰 <span lang="en">Cash out</span> · Chốt {Math.floor(total * m)} xu
            </>
          )}
        </button>
      ) : (
        <PlayButton disabled={busy || !canPlay} onClick={takeOff}>
          ✈️ <span lang="en">Take off</span> · Bay {total} xu
        </PlayButton>
      )}
    </>
  );
}
