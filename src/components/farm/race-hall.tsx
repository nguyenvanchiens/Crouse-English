"use client";

import { useEffect, useRef, useState } from "react";
import { Check, DoorOpen, Maximize, Minimize, Minus, Plus, Timer, X } from "lucide-react";
import { RACE, RUNNERS } from "@/content/race";
import { play, useSoundOn } from "@/lib/farm-sfx";
import { closedWhy, commentary, lineup, luckyQuestion, makeRace, maxStake, payout, positionAt, seeded, type Call, type Entry, type Lucky, type Race } from "@/lib/race";
import { speak } from "@/lib/speech";
import { SayButton } from "./farm-parts";
import { LANE_COLOURS, TRACK_H, TRACK_W, drawTrack, loadRaceArt, trackGeo } from "./race-art";

/** the dice of the handlers and of a fresh lineup (never while rendering a frame) */
const rand = () => Math.random();
const newSeed = () => Math.floor(rand() * 2 ** 31);

/* ---- what is kept between visits: the length of a race, and a bet whose race was not seen to its end */

const STORE = "ce:race:v1";
export interface Ticket {
  lane: number;
  stake: number;
  /** what it pays back: 0 when its runner lost (the race is worked out when the bet is placed) */
  pay: number;
}
interface Saved {
  secs: number;
  ticket: Ticket | null;
}
function readSaved(): Saved {
  try {
    const v = JSON.parse(window.localStorage.getItem(STORE) ?? "null") as Partial<Saved> | null;
    const secs = typeof v?.secs === "number" && v.secs >= RACE.durations[0] && v.secs <= 600 ? Math.round(v.secs) : RACE.durations[0];
    const t = v?.ticket;
    const ticket = t && typeof t.lane === "number" && RUNNERS[t.lane] && typeof t.stake === "number" && typeof t.pay === "number" && t.pay >= 0 ? { lane: t.lane, stake: t.stake, pay: Math.floor(t.pay) } : null;
    return { secs, ticket };
  } catch {
    return { secs: RACE.durations[0], ticket: null };
  }
}
function writeSaved(s: Saved) {
  try {
    window.localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    // kept for this visit only
  }
}
/** a bet left from a race not seen to its end (the page was closed): taken off the books, for the caller to pay */
export function takeTicket(): Ticket | null {
  const s = readSaved();
  if (s.ticket) writeSaved({ ...s, ticket: null });
  return s.ticket;
}

const runnerLabel = (k: number) => `${RUNNERS[k].name} the ${RUNNERS[k].animal}`;

type Phase = "bet" | "run" | "done";

/**
 * The race track: six animals, a short race, a bet on the winner. The odds are shown before the bet, the race is
 * worked out when the bet is placed, the commentator calls it in English, and the stake comes back with the
 * winnings when the runner wins. A lucky question (a racing phrase that is also work English) makes the race pay
 * a tenth more.
 */
export function RaceHall({
  full,
  onFull,
  coins,
  net,
  winCap,
  boosted,
  onBet,
  onPay,
  onLeave,
  onQuiz,
}: {
  /** the lucky question answered (counted in the day's practice) */
  onQuiz?: (right: boolean, phrase: string) => void;
  full: boolean;
  onFull?: () => void;
  /** the learner's coins */
  coins: number;
  /** what betting has brought today: paid back less staked */
  net: number;
  /** what may be won a day, net */
  winCap: number;
  /** the day's study goal is met (the day's winnings are higher) */
  boosted: boolean;
  /** stakes coins; false when there are not enough */
  onBet: (stake: number) => boolean;
  onPay: (amount: number) => void;
  /** back to the farm, with a word for a bet paid on the way out */
  onLeave: (note?: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState({ cssW: 0, cssH: 0, devW: 0, devH: 0 });
  const [secs, setSecs] = useState(() => readSaved().secs);
  const [field, setField] = useState<Entry[]>(() => lineup(seeded(newSeed())));
  const [quiz, setQuiz] = useState<Lucky>(() => luckyQuestion(rand));
  const [answer, setAnswer] = useState<number | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [stake, setStake] = useState(10);
  const [phase, setPhase] = useState<Phase>("bet");
  const [race, setRace] = useState<Race | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [left, setLeft] = useState(0);
  const sound = useSoundOn();
  /** when the race on the track began (performance.now) */
  const startAt = useRef(0);
  /** the bet not yet paid back, for leaving midway */
  const unpaid = useRef<Ticket | null>(null);
  const live = useRef({ onPay, sound, ticket });
  useEffect(() => {
    live.current = { onPay, sound, ticket };
  });

  const lucky = answer !== null && answer === quiz.answer;
  const room = { balance: coins, net, winCap };
  const closed = closedWhy(room);
  const limitOf = (lane: number) => maxStake(room, field[lane].odds, lucky);
  const top = pick === null ? Math.min(RACE.maxStake, Math.max(coins, RACE.minStake)) : limitOf(pick);
  const bet = Math.max(RACE.minStake, Math.min(stake, top));
  const canBet = phase === "bet" && !closed && pick !== null && top >= RACE.minStake && coins >= bet;

  // ---- the drawn track and runners, loaded the first time the track is opened
  useEffect(() => loadRaceArt(), []);

  // ---- the canvas's size in real screen pixels
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const next = { cssW: el.clientWidth, cssH: el.clientHeight, devW: Math.round(el.clientWidth * dpr), devH: Math.round(el.clientHeight * dpr) };
      setView((v) => (v.cssW === next.cssW && v.cssH === next.cssH && v.devW === next.devW && v.devH === next.devH ? v : next));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ---- a bet left unpaid when the track is left midway is paid on the way out
  useEffect(
    () => () => {
      const t = unpaid.current;
      if (!t) return;
      unpaid.current = null;
      if (t.pay) live.current.onPay(t.pay);
      writeSaved({ ...readSaved(), ticket: null });
    },
    [],
  );

  /** the race is over: the bet paid back if it won */
  const finish = () => {
    const t = unpaid.current;
    unpaid.current = null;
    setPhase("done");
    if (!t) return;
    writeSaved({ secs, ticket: null });
    if (t.pay) {
      onPay(t.pay);
      play("coin");
    } else play("wrong");
  };

  // ---- the drawing loop: the runners at their place in the race, the commentator's calls as they come
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !view.devW) return;
    canvas.width = view.devW;
    canvas.height = view.devH;
    const ctx = canvas.getContext("2d")!;
    const fitScale = Math.min(view.devW / TRACK_W, view.devH / TRACK_H);
    const calls = race ? commentary(race) : [];
    let next = 0;
    // calls already past (the effect ran again mid-race, after a resize): skip them
    const start = startAt.current;
    if (race && phase !== "bet") {
      const now = (performance.now() - start) / 1000;
      while (next < calls.length && calls[next].at <= now) next++;
    }
    let raf = 0;
    let lastLeft = -1;
    const frame = (ms: number) => {
      const t = race && phase !== "bet" ? (ms - start) / 1000 : 0;
      // the drawn track (a smooth picture) fills the screen; the one drawn in code is scaled by whole pixels
      const g = trackGeo();
      const scale = g.smooth || fitScale < 1 ? fitScale : Math.floor(fitScale);
      const ox = Math.round((view.devW - TRACK_W * scale) / 2);
      const oy = Math.round((view.devH - TRACK_H * scale) / 2);
      // sky over the stand, grass below the track, where the screen is taller than the track
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#86cf62";
      ctx.fillRect(0, 0, view.devW, view.devH);
      ctx.fillStyle = "#a9dcff";
      ctx.fillRect(0, 0, view.devW, oy);
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      const runners = RUNNERS.map((_, k) => {
        if (!race || phase === "bet") return { x: g.startX - 2, running: false };
        const end = race.finish[k];
        const after = Math.max(0, t - end);
        // past the line it slows to a stop a little way on
        const on = Math.min(g.stop, after * 14 - after * after * 4);
        return { x: g.startX + positionAt(race, k, t) * (g.finishX - g.startX) + Math.max(0, on), running: t < end + 1.6 };
      });
      const won = !!race && pick !== null && race.order[0] === live.current.ticket?.lane;
      const places = RUNNERS.map((_, k) => (race && phase !== "bet" && race.finish[k] <= t ? race.order.indexOf(k) + 1 : null));
      const runT = race ? Math.min(1, t / race.secs) : 0;
      drawTrack(ctx, {
        t: ms,
        cheer: phase === "bet" ? 0.08 : phase === "done" ? (won ? 1 : 0.35) : 0.25 + 0.75 * runT * runT,
        open: phase !== "bet",
        runners,
        pick: phase === "bet" ? pick : (live.current.ticket?.lane ?? null),
        places,
        confetti: phase === "done" && won,
      });
      if (race && phase === "run") {
        while (next < calls.length && calls[next].at <= t) {
          const c = calls[next++];
          setCall(c);
          if (live.current.sound) speak(c.en, { rate: 1.05 });
        }
        const l = Math.max(0, Math.ceil(race.secs - t));
        if (l !== lastLeft) {
          lastLeft = l;
          setLeft(l);
        }
        if (t >= race.secs) {
          finish();
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // finish is the latest render's (it reads only refs and setters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, race, phase, pick]);

  /** places the bet and opens the gates */
  const start = () => {
    if (!canBet || pick === null) return;
    if (!onBet(bet)) return;
    const r = makeRace(newSeed(), secs, field);
    const pay = r.order[0] === pick ? payout(bet, field[pick].odds, lucky) : 0;
    const t = { lane: pick, stake: bet, pay };
    writeSaved({ secs, ticket: t });
    unpaid.current = t;
    startAt.current = performance.now();
    setTicket(t);
    setRace(r);
    setCall(null);
    setLeft(r.secs);
    setPhase("run");
    play("tap");
  };

  /** a new lineup and a new question, the bet and the length kept */
  const again = () => {
    setField(lineup(seeded(newSeed())));
    setQuiz(luckyQuestion(rand));
    setAnswer(null);
    setRace(null);
    setTicket(null);
    setCall(null);
    setPhase("bet");
  };

  const leave = () => {
    const t = unpaid.current;
    if (t) {
      unpaid.current = null;
      writeSaved({ secs, ticket: null });
      if (t.pay) onPay(t.pay);
      onLeave(t.pay ? `🏁 Bạn rời trường đua giữa chừng: ${runnerLabel(t.lane)} vẫn thắng, nhận ${t.pay} xu.` : `🏁 Bạn rời trường đua giữa chừng: ${runnerLabel(t.lane)} không về nhất, mất ${t.stake} xu.`);
      return;
    }
    onLeave();
  };

  const chooseSecs = (s: number) => {
    setSecs(s);
    writeSaved({ ...readSaved(), secs: s });
  };

  const pickAnswer = (k: number) => {
    if (answer !== null) return;
    setAnswer(k);
    play(k === quiz.answer ? "right" : "wrong");
    onQuiz?.(k === quiz.answer, quiz.phrase.en);
    if (sound) speak(quiz.phrase.example.en);
  };

  const winLeft = Math.max(0, winCap - net);
  const won = phase === "done" && !!race && !!ticket && race.order[0] === ticket.lane;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[inherit] bg-[#86cf62] md:flex-row">
      {/* the track */}
      <div ref={wrapRef} className={`relative shrink-0 md:h-auto md:min-w-0 md:flex-1 ${phase === "bet" ? "h-[42%]" : "h-[60%]"}`}>
        <canvas ref={canvasRef} className="absolute inset-0 size-full [image-rendering:pixelated]" aria-label="Đường đua: sáu con thú chạy trên sáu làn" role="img" />
        <div className="pointer-events-none absolute inset-x-2 top-2 z-10 flex items-start justify-between gap-2">
          <p className="rounded-full border-2 border-ink bg-card px-3 py-1.5 text-sm font-extrabold shadow-[0_2px_0_0_var(--color-ink)]">
            🏁 Trường đua <span className="ml-1 font-bold text-ink-soft">· 🪙 {coins}</span>
          </p>
          <div className="pointer-events-auto flex gap-1.5">
            {onFull && (
              <button type="button" onClick={onFull} aria-label={full ? "Thoát toàn màn hình" : "Toàn màn hình"} className="grid size-10 place-items-center rounded-full border-2 border-ink bg-card shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft">
                {full ? <Minimize className="size-5" aria-hidden /> : <Maximize className="size-5" aria-hidden />}
              </button>
            )}
            <button type="button" onClick={leave} aria-label="Về nông trại" className="flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink bg-sun px-3 text-sm font-bold shadow-[0_2px_0_0_var(--color-ink)]">
              <DoorOpen className="size-4" aria-hidden /> <span className="hidden sm:inline">Về nông trại</span>
            </button>
          </div>
        </div>
        {/* the commentator */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 flex justify-center" role="status" aria-live="polite">
          {call && phase !== "bet" && (
            <div key={call.en} className="card-in max-w-[34rem] rounded-2xl border-2 border-ink bg-card/95 px-3 py-1.5 text-center shadow-[0_2px_0_0_var(--color-ink)]">
              <p lang="en" className="text-sm font-extrabold sm:text-base">
                🎙️ {call.en}
              </p>
              <p className="text-xs text-ink-soft sm:text-sm">{call.vi}</p>
            </div>
          )}
        </div>
      </div>

      {/* the bets */}
      <div className="min-h-0 flex-1 overflow-y-auto border-t-2 border-ink bg-card p-3 md:w-[22rem] md:flex-none md:border-l-2 md:border-t-0">
        {phase === "bet" && (
          <div className="space-y-3">
            <p className="text-sm text-ink-soft">
              Chọn con bạn đoán sẽ về nhất và đặt xu. Thắng thì nhận lại xu cược nhân với tỉ lệ.
            </p>
            <p className="rounded-xl border-2 border-ink bg-sun-soft px-3 py-2 text-sm font-semibold" data-testid="race-room">
              {closed === "won"
                ? `Hôm nay bạn đã thắng đủ ${winCap} xu ở trường đua. Mai quay lại nhé!`
                : closed === "lost"
                  ? `Hôm nay bạn đã thua ${-net} xu, trường đua dừng nhận cược của bạn tới mai để giữ xu cho việc học.`
                  : `Hôm nay còn thắng được tối đa ${winLeft} xu${net < 0 ? ` (đang lỗ ${-net} xu)` : net > 0 ? ` (đã lãi ${net} xu)` : ""}.${boosted ? "" : ` Học đủ mục tiêu ngày thì mức này nhân đôi.`}`}
            </p>

            <fieldset>
              <legend className="mb-1.5 text-sm font-bold">1. Chọn con về nhất</legend>
              <ul className="space-y-1.5">
                {RUNNERS.map((r, k) => {
                  const e = field[k];
                  const max = limitOf(k);
                  const off = max < RACE.minStake;
                  const on = pick === k;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        disabled={!!closed}
                        onClick={() => setPick(k)}
                        className={`flex w-full items-center gap-2 rounded-xl border-2 border-ink px-2 py-1.5 text-left disabled:opacity-60 ${on ? "bg-sun shadow-[0_2px_0_0_var(--color-ink)]" : "bg-card hover:bg-sun-soft"}`}
                      >
                        <span className="grid size-6 shrink-0 place-items-center rounded-md border-2 border-ink text-xs font-extrabold text-white [text-shadow:0_1px_0_#1f1b2e]" style={{ background: LANE_COLOURS[k] }}>
                          {k + 1}
                        </span>
                        <span className="text-xl" aria-hidden>
                          {r.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span lang="en" className="block truncate text-sm font-bold">
                            {runnerLabel(k)}
                          </span>
                          <span className="block truncate text-xs text-ink-soft">
                            <span lang="en">{r.trait}</span> · {r.traitVi}
                            {off && !closed ? " · vượt mức thắng hôm nay" : ""}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full border-2 border-ink bg-card px-2 py-0.5 text-sm font-extrabold" title={`Thắng thì nhận ${e.odds} lần xu cược`}>
                          ×{e.odds}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </fieldset>

            <div>
              <p className="mb-1.5 text-sm font-bold">2. Đặt bao nhiêu xu</p>
              <div className="flex items-center gap-2">
                <button type="button" aria-label="Bớt 5 xu" onClick={() => setStake(Math.max(RACE.minStake, bet - 5))} disabled={bet <= RACE.minStake} className="grid size-10 place-items-center rounded-full border-2 border-ink bg-card disabled:opacity-40">
                  <Minus className="size-4" aria-hidden />
                </button>
                <p className="min-w-20 flex-1 text-center font-display text-2xl font-extrabold" aria-live="polite">
                  {bet} <span className="text-base">xu</span>
                </p>
                <button type="button" aria-label="Thêm 5 xu" onClick={() => setStake(Math.min(top, bet + 5))} disabled={bet + 5 > top} className="grid size-10 place-items-center rounded-full border-2 border-ink bg-card disabled:opacity-40">
                  <Plus className="size-4" aria-hidden />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[5, 10, 20, 30, 50].map((n) => (
                  <button key={n} type="button" onClick={() => setStake(n)} disabled={n > top} aria-pressed={bet === n} className="rounded-full border-2 border-ink px-3 py-1 text-sm font-bold aria-pressed:bg-sun disabled:opacity-40">
                    {n}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-ink-soft">
                Mỗi ván {RACE.minStake} đến {RACE.maxStake} xu{pick !== null && top < RACE.maxStake && top >= RACE.minStake ? `, con này tối đa ${top} xu (theo xu bạn có và mức thắng còn lại)` : ""}.
              </p>
            </div>

            {/* the lucky question */}
            <div className="rounded-xl border-2 border-ink bg-[#e8f4ff] p-3">
              <p className="text-sm font-bold">🍀 Câu hỏi may mắn: đúng thì ván này trả thêm 10%</p>
              <div className="mt-1.5 flex items-center gap-2">
                <p lang="en" className="min-w-0 flex-1 font-display text-lg font-extrabold">
                  “{quiz.phrase.en}”
                </p>
                <SayButton text={quiz.phrase.en} />
              </div>
              <div className="mt-2 grid gap-1.5">
                {quiz.choices.map((c, k) => {
                  const shown = answer !== null;
                  const right = k === quiz.answer;
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={shown}
                      onClick={() => pickAnswer(k)}
                      className={`flex items-center gap-2 rounded-lg border-2 border-ink px-2.5 py-1.5 text-left text-sm font-semibold ${shown && right ? "bg-leaf-soft" : shown && k === answer ? "bg-[#ffd9d4]" : "bg-card hover:bg-sun-soft"} disabled:cursor-default`}
                    >
                      <span className="flex-1">{c}</span>
                      {shown && right && <Check className="size-4" aria-label="Đúng" />}
                      {shown && !right && k === answer && <X className="size-4" aria-label="Sai" />}
                    </button>
                  );
                })}
              </div>
              {answer !== null && (
                <div className="mt-2 text-sm">
                  <p className="font-bold">{lucky ? "Đúng rồi! Ván này trả thêm 10%." : "Chưa đúng, ván sau thử lại nhé."}</p>
                  <p lang="en" className="mt-1 italic">
                    {quiz.phrase.example.en}
                  </p>
                  <p className="text-ink-soft">{quiz.phrase.example.vi}</p>
                </div>
              )}
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold">
                <Timer className="size-4" aria-hidden /> Mỗi ván đua dài
              </p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Thời gian mỗi ván đua">
                {RACE.durations.map((s) => (
                  <button key={s} type="button" aria-pressed={secs === s} onClick={() => chooseSecs(s)} className="rounded-full border-2 border-ink px-3 py-1 text-sm font-bold aria-pressed:bg-sun">
                    {s} giây
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={start}
              disabled={!canBet}
              className="w-full rounded-2xl border-2 border-ink bg-sun px-4 py-3 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-50"
            >
              {closed ? "Hết lượt cược hôm nay" : pick === null ? "Chọn một con để đặt cược" : coins < RACE.minStake ? `Cần ít nhất ${RACE.minStake} xu` : top < RACE.minStake ? "Con này vượt mức thắng hôm nay" : `🏁 Đặt ${bet} xu cho ${RUNNERS[pick].name}`}
            </button>
            {pick !== null && canBet && (
              <p className="-mt-1 text-center text-sm text-ink-soft">
                Nếu {RUNNERS[pick].name} về nhất: nhận {payout(bet, field[pick].odds, lucky)} xu{lucky ? " (đã cộng 10% may mắn)" : ""}.
              </p>
            )}
          </div>
        )}

        {phase === "run" && ticket && (
          <div className="space-y-3">
            <p className="font-display text-xl font-extrabold">🏁 Đang đua… còn {left} giây</p>
            <TicketCard ticket={ticket} odds={field[ticket.lane].odds} lucky={lucky} />
            <p className="text-sm text-ink-soft">Nghe bình luận viên đọc tiếng Anh, chữ dịch hiện ở dưới đường đua.</p>
          </div>
        )}

        {phase === "done" && race && ticket && (
          <div className="space-y-3">
            <p className={`rounded-2xl border-2 border-ink px-3 py-2 font-display text-xl font-extrabold ${won ? "bg-leaf-soft" : "bg-[#ffe3df]"}`} role="status">
              {won ? `🎉 Thắng rồi! +${ticket.pay} xu` : `😢 ${RUNNERS[ticket.lane].name} về thứ ${race.order.indexOf(ticket.lane) + 1}. Mất ${ticket.stake} xu.`}
            </p>
            <ol className="space-y-1">
              {race.order.slice(0, 3).map((k, place) => (
                <li key={k} className="flex items-center gap-2 rounded-xl border-2 border-ink bg-card px-2 py-1.5 text-sm">
                  <span className="text-lg" aria-hidden>
                    {["🥇", "🥈", "🥉"][place]}
                  </span>
                  <span lang="en" className="flex-1 font-bold">
                    {runnerLabel(k)}
                  </span>
                  <span className="font-extrabold">×{race.entries[k].odds}</span>
                </li>
              ))}
            </ol>
            <button type="button" onClick={again} className="w-full rounded-2xl border-2 border-ink bg-sun px-4 py-3 font-display text-lg font-extrabold shadow-[0_3px_0_0_var(--color-ink)]">
              Ván tiếp theo
            </button>
            <button type="button" onClick={leave} className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-2.5 font-bold">
              Về nông trại
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function TicketCard({ ticket, odds, lucky }: { ticket: Ticket; odds: number; lucky: boolean }) {
  const r = RUNNERS[ticket.lane];
  return (
    <div className="rounded-2xl border-2 border-dashed border-ink bg-sun-soft p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">Vé cược của bạn</p>
      <p className="mt-1 flex items-center gap-2">
        <span className="grid size-6 place-items-center rounded-md border-2 border-ink text-xs font-extrabold text-white [text-shadow:0_1px_0_#1f1b2e]" style={{ background: LANE_COLOURS[ticket.lane] }}>
          {ticket.lane + 1}
        </span>
        <span className="text-xl" aria-hidden>
          {r.emoji}
        </span>
        <span lang="en" className="font-bold">
          {runnerLabel(ticket.lane)}
        </span>
      </p>
      <p className="mt-1 text-sm">
        Cược {ticket.stake} xu · tỉ lệ ×{odds}
        {lucky ? " · +10% may mắn" : ""} · thắng nhận {payout(ticket.stake, odds, lucky)} xu
      </p>
    </div>
  );
}
