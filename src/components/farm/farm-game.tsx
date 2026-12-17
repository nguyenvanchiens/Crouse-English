"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Coins, LayoutGrid, Map as MapIcon, Shirt, Sparkles, Store, Warehouse } from "lucide-react";
import { ANIMALS, CROPS, DECOR, EARN_PER_RIGHT, EARN_ROUND, ITEMS, LOOK_OPTIONS, ORDER_WAIT_MINUTES, TALK_XP, WELCOME_POINTS, WATER_SPEEDUP, animalById, cropById, decorById } from "@/content/farm";
import {
  GREETINGS,
  NOTEBOOK,
  NPC_CONFUSED,
  NPC_THANKS,
  NPC_WAIT,
  REPLY_GIVE,
  REPLY_LATER,
  REPLY_WRONG,
  WRONG_GIVE,
  WRONG_LATER,
  notebookWord,
} from "@/content/farm-talk";
import type { Level } from "@/content/types";
import {
  addDecor,
  addTalkXp,
  askToWait,
  addPens,
  addPlots,
  canBuyAnimal,
  canBuyDecor,
  canDeliver,
  canFeed,
  canPlant,
  canWater,
  collect,
  deliver,
  discardOrder,
  feed,
  harvest,
  learnWords,
  levelOf,
  levelProgress,
  orderText,
  ownedWords,
  nextPenPrice,
  nextPlotPrice,
  penStage,
  placeAnimal,
  plant,
  plotStage,
  refreshOrders,
  water,
  waterMissed,
  type FarmState,
  type Look,
} from "@/lib/farm";
import { makeEarnRound, type EarnQuestion } from "@/lib/farm-earn";
import { phaseAt, rainWater, skyWord, weatherAt } from "@/lib/farm-sky";
import { SHELF_ITEMS, type Target } from "@/lib/farm-world";
import { speak } from "@/lib/speech";
import { updateFarm, useFarm } from "@/lib/farm-store";
import { POINTS, balance } from "@/lib/points";
import { todayKey } from "@/lib/progress-core";
import { progress, useProgress } from "@/lib/progress";
import { shuffled } from "@/lib/test-draw";
import { Modal, OrderCard, PenTile, PlotTile, SayButton, ShopRow, timeLeft } from "./farm-parts";
import { EarnPanel } from "./farm-earn";
import { NotebookPanel, TalkPanel, type Choice, type Talk } from "./farm-talk";
import { FarmWorld, type TargetInfo } from "./farm-world";

export interface QuizWord { w: string; m: string }

type Dialog =
  | { kind: "earn"; back: Dialog; need?: number }
  | { kind: "seed"; plot: number } | { kind: "animal"; pen: number } | { kind: "water"; plot: number } | { kind: "shop" } | { kind: "look" } | { kind: "orders" } | { kind: "talk" } | { kind: "notebook" } | null;
const LOOK_PARTS: [keyof Look, string][] = [
  ["hair", "Tóc"],
  ["skin", "Da"],
  ["shirt", "Áo"],
  ["pants", "Quần"],
];
type ShopTab = "animals" | "land" | "decor";
interface Quiz { word: QuizWord; options: string[]; picked: string | null }

/** what a farm level opens, for the level-up message */
function unlocksAt(level: number): string[] {
  return [...CROPS.filter((c) => c.unlock === level).map((c) => c.vi), ...ANIMALS.filter((a) => a.unlock === level).map((a) => a.vi), ...DECOR.filter((d) => d.unlock === level).map((d) => d.vi)];
}

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => clock());
  useEffect(() => {
    const id = window.setInterval(() => setNow(clock()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];
/** the clock and dice of the event handlers (never called while rendering) */
const clock = () => Date.now();
const rand = () => Math.random();
const pickOne = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

/** The farm: grow crops, keep animals and fill English orders with the points earned by studying. */
export function FarmGame({ words }: { words: Partial<Record<Level, QuizWord[]>> }) {
  const farm = useFarm();
  const { state, ready } = useProgress();
  const now = useNow();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [tab, setTab] = useState<ShopTab>("animals");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [mode, setMode] = useState<"world" | "grid">("world");
  const [talk, setTalk] = useState<Talk | null>(null);
  const [earnFirst, setEarnFirst] = useState<EarnQuestion[]>([]);

  const coins = balance(state.points);
  const today = todayKey();
  const farmToday = Math.min(POINTS.farmDailyCap, state.points.farmToday.day === today ? state.points.farmToday.n : 0);
  const gameLeft = Math.max(0, POINTS.gameDailyCap - (state.points.gameToday.day === today ? state.points.gameToday.n : 0));
  const lp = levelProgress(farm.xp);
  // quiz words of the learner's level: the placement result, else A1
  const quizLevel: Level = ready && state.placement && LEVELS.includes(state.placement.startLevel) ? state.placement.startLevel : "A1";
  const pool = useMemo(() => words[quizLevel] ?? words.A1 ?? [], [words, quizLevel]);

  const toast = useCallback((text: string) => {
    const id = clock() + rand();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  // the welcome gift, once
  useEffect(() => {
    if (!ready || farm.welcomed) return;
    progress.farmWelcome(WELCOME_POINTS);
    updateFarm((f) => ({ ...f, welcomed: true }));
  }, [ready, farm.welcomed]);

  // orders arrive when their wait is over
  useEffect(() => {
    if (ready) updateFarm((f) => refreshOrders(f, now, rand));
  }, [ready, now]);

  /** puts words in the notebook; returns how the new ones should be announced (nothing when none are new) */
  const learn = (ids: string[]): string | null => {
    let added: string[] = [];
    updateFarm((f) => {
      const r = learnWords(f, ids, clock());
      added = r.added;
      return r.farm;
    });
    if (added.length === 1) {
      const w = notebookWord(added[0])!;
      return `📖 Từ mới vào sổ tay: ${w.emoji} ${w.en} · ${w.vi}`;
    }
    return added.length > 1 ? `📖 ${added.length} từ mới vào sổ tay` : null;
  };

  // the rain waters what grows; the notebook takes the goods, animals and decorations the farm has, and the sky
  useEffect(() => {
    if (!ready) return;
    const weather = weatherAt(now);
    const news: string[] = [];
    if (weather === "rainy") {
      let watered = 0;
      updateFarm((f) => {
        const r = rainWater(f, now);
        watered = r.watered.length;
        return r.farm;
      });
      if (watered) news.push(`🌧️ It's rainy: trời mưa nên ${watered} ô đất được tưới, cây chín sớm hơn.`);
    }
    let added: string[] = [];
    updateFarm((f) => {
      const r = learnWords(f, [...ownedWords(f), `sky:${skyWord(weather, phaseAt(new Date(now)))}`, `sky:${phaseAt(new Date(now))}`], now);
      added = r.added;
      return r.farm;
    });
    if (added.length === 1) {
      const w = notebookWord(added[0])!;
      news.push(`📖 Từ mới vào sổ tay: ${w.emoji} ${w.en} · ${w.vi}`);
    } else if (added.length > 1) news.push(`📖 ${added.length} từ mới vào sổ tay`);
    // said once the effect is over; not cancelled, since the farm it changed runs this effect again at once
    if (news.length) window.setTimeout(() => news.forEach(toast), 0);
  }, [ready, now, farm, toast]);

  /** applies a change and announces a new level */
  const change = (fn: (f: FarmState) => FarmState) => {
    const before = levelOf(farm.xp);
    const next = updateFarm(fn);
    const after = levelOf(next.xp);
    if (after > before) {
      const opened = unlocksAt(after);
      toast(`🎉 Nông trại lên cấp ${after}!${opened.length ? ` Mở khóa: ${opened.join(", ")}.` : ""}`);
    }
    return next;
  };

  /** "Kiếm xu nhanh": a round of words, opened over what the learner was doing and back to it after */
  const openEarn = (need?: number) => {
    const qs = makeEarnRound(pool, EARN_ROUND, rand);
    if (!qs.length) return toast("Chưa có từ để đố. Học một bài để kiếm xu nhé!");
    setEarnFirst(qs);
    setDialog({ kind: "earn", back: dialog?.kind === "earn" ? dialog.back : dialog, need });
    speak(qs[0].word);
  };
  const leaveEarn = () => setDialog(dialog?.kind === "earn" ? dialog.back : null);
  /** for a shop row the learner cannot afford: how much is missing, and the way to earn it */
  const earnFor = (cost: number, buyable = true) => (buyable && coins < cost ? { short: cost - coins, onEarn: () => openEarn(cost) } : {});

  const pay = (cost: number) => {
    if (progress.farmSpend(cost)) return true;
    toast(`Chưa đủ xu: cần ${cost} xu, bạn có ${coins}. Học thêm một bài để kiếm xu nhé!`);
    return false;
  };

  /* ---- actions */

  const tapPlot = (i: number) => {
    const p = farm.plots[i];
    const stage = plotStage(p, clock());
    if (stage === "empty") setDialog({ kind: "seed", plot: i });
    if (stage === "growing" && !p.watered) startWater(i);
    if (stage === "ready") {
      const r = harvest(farm, i, clock());
      if (!r) return;
      change(() => r.farm);
      toast(`+${r.qty} ${ITEMS[r.item].emoji} ${ITEMS[r.item].en} · +${r.xp} XP`);
    }
  };

  const sow = (i: number, cropId: string) => {
    const c = cropById(cropId)!;
    if (!canPlant(farm, i, cropId) || !pay(c.seedCost)) return;
    change((f) => plant(f, i, cropId, clock()));
    setDialog(null);
  };

  const startWater = (i: number) => {
    if (!canWater(farm, i, clock())) return;
    if (pool.length < 4) {
      change((f) => water(f, i, clock()));
      return;
    }
    const word = pool[Math.floor(rand() * pool.length)];
    const others = shuffled(
      pool.filter((x) => x.m !== word.m),
      rand,
    )
      .slice(0, 3)
      .map((x) => x.m);
    setQuiz({ word, options: shuffled([word.m, ...others], rand), picked: null });
    setDialog({ kind: "water", plot: i });
  };

  const answer = (option: string) => {
    if (!quiz || quiz.picked || dialog?.kind !== "water") return;
    const right = option === quiz.word.m;
    setQuiz({ ...quiz, picked: option });
    const i = dialog.plot;
    change((f) => (right ? water(f, i, clock()) : waterMissed(f, i, clock())));
  };

  const tapPen = (i: number) => {
    const p = farm.pens[i];
    const stage = penStage(p, clock());
    if (stage === "empty") setDialog({ kind: "animal", pen: i });
    if (stage === "hungry" && canFeed(farm, i, clock())) change((f) => feed(f, i, clock()));
    if (stage === "ready") {
      const r = collect(farm, i, clock());
      if (!r) return;
      change(() => r.farm);
      toast(`+1 ${ITEMS[r.item].emoji} ${ITEMS[r.item].en} · +${r.xp} XP`);
    }
  };

  const buyAnimal = (id: string, pen?: number) => {
    const target = pen ?? farm.pens.findIndex((p) => !p.animal);
    const a = animalById(id)!;
    if (target < 0) return toast("Hết chuồng trống. Mở thêm chuồng ở mục Đất & chuồng.");
    if (!canBuyAnimal(farm, target, id) || !pay(a.cost)) return;
    change((f) => placeAnimal(f, target, id));
    toast(`${a.emoji} Chào mừng ${a.en} (${a.vi}) đến nông trại! Nhớ cho ăn ${ITEMS[a.eats].vi}.`);
    setDialog(null);
  };

  /** hands an order over; a fitting reply to its customer adds a little XP */
  const sendOrder = (slot: number, talked = false) => {
    if (!canDeliver(farm, slot)) return;
    const r = deliver(farm, slot, clock());
    if (!r) return;
    change(() => (talked ? addTalkXp(r.farm) : r.farm));
    const xp = r.xp + (talked ? TALK_XP.give : 0);
    const paid = progress.farmEarn(r.coins);
    toast(
      paid === r.coins
        ? `Đã giao hàng: +${paid} xu · +${xp} XP`
        : paid > 0
          ? `Đã giao hàng: +${paid} xu (chạm mức ${POINTS.farmDailyCap} xu hôm nay) · +${xp} XP`
          : `Đã giao hàng: +${xp} XP. Hôm nay đã nhận đủ ${POINTS.farmDailyCap} xu từ nông trại, mai nhận tiếp nhé.`,
    );
  };

  /** walks up to an order's customer: they say what they want, and the learner picks a reply */
  const startTalk = (slot: number) => {
    const o = farm.slots[slot]?.order;
    if (!o) return;
    const text = orderText(o);
    const canGive = canDeliver(farm, slot);
    const give = pickOne(REPLY_GIVE);
    const later = pickOne(REPLY_LATER);
    const choices: Choice[] = shuffled(
      [
        canGive ? { ...give, ok: true, act: "give" as const } : { ...give, ok: false, act: null, why: WRONG_GIVE },
        canGive ? { ...later, ok: false, act: null, why: WRONG_LATER } : { ...later, ok: true, act: "later" as const },
        { ...pickOne(REPLY_WRONG), ok: false, act: null },
      ],
      rand,
    );
    const greeting = pickOne(GREETINGS);
    setTalk({ slot, orderId: o.id, from: text.from, greeting, order: { en: text.en, vi: text.vi }, lines: o.lines, choices, tried: [], answer: null, done: false });
    setDialog({ kind: "talk" });
    speak(`${greeting.en} ${text.en}`);
  };

  const pickReply = (k: number) => {
    if (!talk || talk.done || talk.tried.includes(k)) return;
    const c = talk.choices[k];
    const tried = [...talk.tried, k];
    // the order may have gone meanwhile (handed over from the board)
    const still = farm.slots[talk.slot]?.order?.id === talk.orderId;
    let answer = pickOne(NPC_CONFUSED);
    let done = false;
    if (c.ok && still && c.act === "give") {
      sendOrder(talk.slot, true);
      answer = pickOne(NPC_THANKS);
      done = true;
    } else if (c.ok && c.act === "later") {
      const r = askToWait(farm, talk.slot);
      if (r.xp) {
        change(() => r.farm);
        toast(`Trả lời khéo: +${r.xp} XP`);
      }
      answer = pickOne(NPC_WAIT);
      done = true;
    }
    setTalk({ ...talk, tried, answer, done });
    speak(answer.en);
  };

  const buyLand = () => {
    const price = nextPlotPrice(farm);
    if (price === null || !pay(price)) return;
    change(addPlots);
    toast("Đã mở thêm 3 ô đất.");
  };
  const buyPens = () => {
    const price = nextPenPrice(farm);
    if (price === null || !pay(price)) return;
    change(addPens);
    toast("Đã dựng thêm 2 chuồng.");
  };
  const buyDecor = (id: string) => {
    const d = decorById(id)!;
    if (!canBuyDecor(farm, id) || !pay(d.cost)) return;
    change((f) => addDecor(f, id));
    toast(`${d.emoji} Đã thêm ${d.vi} vào nông trại.`);
  };

  /** what using a thing on the map does */
  const act = (t: Target) => {
    if (t.kind === "plot") tapPlot(t.i);
    else if (t.kind === "pen") tapPen(t.i);
    else if (t.kind === "shop") setDialog({ kind: "shop" });
    else if (t.kind === "home") setDialog({ kind: "look" });
    else if (t.kind === "board") setDialog({ kind: "orders" });
    else if (t.kind === "npc") startTalk(t.i);
    else if (t.kind === "shelf") {
      // a good on its shelf: hear its English name, in the form an order would count it
      const item = ITEMS[SHELF_ITEMS[t.i]];
      const n = farm.barn[item.id] ?? 0;
      speak(n === 1 ? `one ${item.en}` : n > 1 ? `${n} ${item.plural}` : item.en);
    }
  };

  /** what a thing on the map is, and what using it would do now */
  const describe = (t: Target): TargetInfo => {
    const at = clock();
    if (t.kind === "plot") {
      const p = farm.plots[t.i];
      const stage = plotStage(p, at);
      if (stage === "empty") return { title: "Ô đất trống", action: "Gieo hạt" };
      const c = cropById(p.crop!)!;
      if (stage === "ready") return { title: `${c.emoji} ${c.en} · ${c.vi}: đã chín`, action: "Thu hoạch" };
      return { title: `${c.emoji} ${c.en} · ${c.vi}: còn ${timeLeft(p.readyAt - at)}${p.watered ? " (đã tưới)" : ""}`, action: p.watered ? null : "Tưới cây 💧" };
    }
    if (t.kind === "pen") {
      const p = farm.pens[t.i];
      const stage = penStage(p, at);
      if (stage === "empty") return { title: "Chuồng trống", action: "Mua vật nuôi" };
      const a = animalById(p.animal!)!;
      const food = ITEMS[a.eats];
      const product = ITEMS[a.gives];
      if (stage === "hungry")
        return (farm.barn[a.eats] ?? 0) > 0
          ? { title: `${a.emoji} ${a.en} · ${a.vi}: đang đói`, action: `Cho ăn 1 ${food.emoji}` }
          : { title: `${a.emoji} ${a.en} đang đói, cần ${food.emoji} ${food.vi}: hãy trồng thêm`, action: null };
      if (stage === "producing") return { title: `${a.emoji} ${a.en}: ${product.emoji} còn ${timeLeft(p.readyAt! - at)}`, action: null };
      return { title: `${product.emoji} ${product.en} · ${product.vi}: đã sẵn sàng`, action: `Thu ${product.vi}` };
    }
    if (t.kind === "board") return { title: `📋 Bảng đơn hàng: ${farm.slots.filter((s) => s.order).length} đơn đang chờ`, action: "Xem đơn hàng" };
    if (t.kind === "barn") return { title: "🏚️ Nhà kho", action: "Vào kho" };
    if (t.kind === "door") return { title: "🚪 Cửa nhà kho", action: "Ra ngoài" };
    if (t.kind === "npc") {
      const o = farm.slots[t.i]?.order;
      if (!o) return { title: "Khách đang đi", action: null };
      return {
        title: canDeliver(farm, t.i) ? `💬 ${orderText(o).from}: hàng đã đủ, giao luôn được` : `💬 ${orderText(o).from} đang chờ đơn hàng`,
        action: "Nói chuyện",
      };
    }
    if (t.kind === "shelf") {
      const item = ITEMS[SHELF_ITEMS[t.i]];
      const n = farm.barn[item.id] ?? 0;
      // what the good is for: the animal that eats it and the orders that ask for it
      const eater = ANIMALS.find((a) => a.eats === item.id);
      const wanted = farm.slots.flatMap((s) => (s.order ? s.order.lines.filter((l) => l.item === item.id).map((l) => `${orderText(s.order!).from} cần ${l.qty}`) : []));
      const uses = [eater ? `${eater.emoji} ${eater.vi} ăn món này` : null, ...wanted].filter(Boolean).join(" · ");
      const name = `${item.emoji} ${n === 1 ? item.en : item.plural} · ${item.vi}`;
      return {
        title: `${name}: ${n > 0 ? `có ${n}` : "chưa có"}${uses ? `. ${uses}` : ""}`,
        action: "🔊 Nghe",
      };
    }
    if (t.kind === "shop") return { title: "🏪 Cửa hàng", action: "Mở cửa hàng" };
    return { title: "🏠 Nhà của bạn", action: "Thay đồ" };
  };

  if (!ready) return <div className="clay h-[32rem] animate-pulse bg-card" aria-hidden />;

  const orderList = (
    <ul className="mt-4 space-y-3">
      {farm.slots.map((s, i) => (
        <OrderCard
          key={s.order?.id ?? `empty-${i}`}
          slot={s}
          now={now}
          barn={farm.barn}
          onDeliver={() => sendOrder(i)}
          onDiscard={() => change((f) => discardOrder(f, i, clock()))}
        />
      ))}
    </ul>
  );

  const barnItems = Object.entries(farm.barn).filter(([, n]) => n > 0);
  const emptyPen = farm.pens.findIndex((p) => !p.animal);
  const fresh = farm.xp === 0 && barnItems.length === 0 && farm.plots.every((p) => !p.crop);

  return (
    <div className="space-y-6">
      {/* sky, the farm's name, level and purse */}
      <header className="relative overflow-hidden rounded-[1.75rem] border-[2.5px] border-ink bg-gradient-to-b from-sky-deep to-sky p-5 shadow-[0_6px_0_0_var(--color-ink)] sm:p-7">
        <span aria-hidden className="pointer-events-none absolute -right-6 -top-8 size-28 rounded-full bg-sun/90 blur-[1px]" />
        <span aria-hidden className="pointer-events-none absolute left-[38%] top-4 h-8 w-24 rounded-full bg-card/80" />
        <span aria-hidden className="pointer-events-none absolute left-[44%] top-1 h-9 w-12 rounded-full bg-card/80" />
        <span aria-hidden className="pointer-events-none absolute right-[22%] top-14 hidden h-6 w-20 rounded-full bg-card/70 sm:block" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-ink-soft">Trò chơi</p>
            <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Nông trại Từ Vựng</h1>
            <p className="mt-1 max-w-xl text-ink-soft">Học để kiếm xu, trồng cây, nuôi con, rồi đọc đơn hàng tiếng Anh để giao hàng.</p>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <div className="rounded-2xl border-2 border-ink bg-card px-4 py-2">
              <p className="flex items-center gap-2 text-sm font-bold">
                <Sparkles className="size-4 text-grape" aria-hidden /> Cấp {lp.level}
              </p>
              <span className="mt-1 block h-2.5 w-full overflow-hidden sm:w-32 rounded-full border-2 border-ink bg-card" role="progressbar" aria-label="Kinh nghiệm nông trại" aria-valuenow={lp.into} aria-valuemin={0} aria-valuemax={lp.need || lp.into}>
                <span className="block h-full bg-grape" style={{ width: `${lp.need ? Math.round((lp.into / lp.need) * 100) : 100}%` }} />
              </span>
              <p className="mt-0.5 text-xs text-ink-soft">{lp.need ? `${lp.into}/${lp.need} XP` : "Cấp cao nhất"}</p>
            </div>
            <div className="rounded-2xl border-2 border-ink bg-card px-4 py-2">
              <p className="flex items-center gap-2 font-display text-2xl font-extrabold">
                <Coins className="size-6 text-tangerine-deep" aria-hidden />
                <span className="tabular-nums">{coins.toLocaleString("vi-VN")}</span>
                <span className="sr-only">xu</span>
              </p>
              <p className="text-xs text-ink-soft">
                Hôm nay từ nông trại: {farmToday}/{POINTS.farmDailyCap} xu
              </p>
              <button type="button" onClick={() => openEarn()} className="mt-1 min-h-8 text-sm font-bold underline underline-offset-4">
                + Kiếm xu nhanh
              </button>
            </div>
            <button type="button" onClick={() => setDialog({ kind: "shop" })} className="btn btn-primary whitespace-nowrap px-3">
              <Store className="size-5" aria-hidden /> Cửa hàng
            </button>
            <button type="button" onClick={() => setDialog({ kind: "look" })} className="btn btn-ghost whitespace-nowrap bg-card px-3">
              <Shirt className="size-5" aria-hidden /> Thay đồ
            </button>
            <button type="button" onClick={() => setDialog({ kind: "notebook" })} className="btn btn-ghost col-span-2 whitespace-nowrap bg-card px-3">
              <BookOpen className="size-5" aria-hidden /> Sổ tay {Object.keys(farm.words).length}/{NOTEBOOK.length}
            </button>
          </div>
        </div>
        {mode === "grid" && farm.decor.length > 0 && (
          <ul className="relative mt-4 flex flex-wrap gap-2" aria-label="Đồ trang trí">
            {farm.decor.map((id) => {
              const d = decorById(id)!;
              return (
                <li key={id} title={`${d.en} · ${d.vi}`} className="grid size-12 place-items-center rounded-2xl border-2 border-ink bg-card/80 text-2xl">
                  <span aria-hidden>{d.emoji}</span>
                  <span className="sr-only">{d.vi}</span>
                </li>
              );
            })}
          </ul>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold">{mode === "world" ? "Đi lại trên nông trại để làm việc." : "Bấm từng ô để làm việc."}</p>
            <div role="group" aria-label="Cách hiển thị" className="flex rounded-full border-2 border-ink bg-card p-1">
              <button type="button" aria-pressed={mode === "world"} onClick={() => setMode("world")} className="flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold aria-pressed:bg-sun">
                <MapIcon className="size-4" aria-hidden /> Bản đồ 2D
              </button>
              <button type="button" aria-pressed={mode === "grid"} onClick={() => setMode("grid")} className="flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold aria-pressed:bg-sun">
                <LayoutGrid className="size-4" aria-hidden /> Dạng ô
              </button>
            </div>
          </div>
          {mode === "world" && fresh && (
            <p className="rounded-2xl border-2 border-ink bg-sun px-4 py-2.5 font-semibold">
              👋 Bắt đầu: đi tới một ô đất nâu và gieo <span lang="en">wheat</span> (lúa mì): 1 xu, chín sau 2 phút. Rồi tới bảng đơn hàng xem khách cần gì.
            </p>
          )}
          {mode === "world" && <FarmWorld farm={farm} now={now} onAct={act} describe={describe} onNear={(t) => {
                const said = t && learn([`place:${t.kind}`]);
                if (said) toast(said);
              }} />}
          {mode === "world" && (nextPlotPrice(farm) !== null || nextPenPrice(farm) !== null) && (
            <div className="flex flex-wrap gap-3">
              {nextPlotPrice(farm) !== null && (
                <button type="button" onClick={buyLand} className="min-h-11 flex-1 rounded-2xl border-2 border-dashed border-ink bg-card/70 px-4 font-semibold hover:bg-card">
                  + Mở thêm 3 ô đất · {nextPlotPrice(farm)} xu
                </button>
              )}
              {nextPenPrice(farm) !== null && (
                <button type="button" onClick={buyPens} className="min-h-11 flex-1 rounded-2xl border-2 border-dashed border-ink bg-card/70 px-4 font-semibold hover:bg-card">
                  + Dựng thêm 2 chuồng · {nextPenPrice(farm)} xu
                </button>
              )}
            </div>
          )}
          {mode === "grid" && (
          <>
          <section aria-labelledby="farm-field" className="rounded-[1.5rem] border-[2.5px] border-ink bg-[#bfe39a] p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="farm-field" className="font-display text-2xl font-bold">🌾 Cánh đồng</h2>
              <p className="text-sm font-semibold">Bấm 💧 để tưới: đúng một từ, cây chín sớm hơn {Math.round(WATER_SPEEDUP * 100)}%</p>
            </div>
            {fresh && (
              <p className="mt-3 rounded-2xl border-2 border-ink bg-sun px-4 py-2.5 font-semibold">👋 Bắt đầu: bấm một ô đất và gieo <span lang="en">wheat</span> (lúa mì): 1 xu, chín sau 2 phút. Rồi xem đơn hàng bên cạnh cần gì.</p>
            )}
            <ul className="mt-4 grid grid-cols-3 gap-3 sm:gap-4 md:grid-cols-6">
              {farm.plots.map((p, i) => (
                <li key={i}>
                  <PlotTile plot={p} now={now} onTap={() => tapPlot(i)} onWater={() => startWater(i)} />
                </li>
              ))}
            </ul>
            {nextPlotPrice(farm) !== null && (
              <button type="button" onClick={buyLand} className="mt-4 min-h-11 w-full rounded-2xl border-2 border-dashed border-ink bg-card/60 font-semibold hover:bg-card">
                + Mở thêm 3 ô đất · {nextPlotPrice(farm)} xu
              </button>
            )}
          </section>

          <section aria-labelledby="farm-pens" className="rounded-[1.5rem] border-[2.5px] border-ink bg-[#f4e7c9] p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="farm-pens" className="font-display text-2xl font-bold">🐾 Chuồng trại</h2>
              <p className="text-sm font-semibold">Cho ăn bằng nông sản, rồi thu sản phẩm</p>
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
              {farm.pens.map((p, i) => (
                <li key={i}>
                  <PenTile pen={p} now={now} barn={farm.barn} onTap={() => tapPen(i)} />
                </li>
              ))}
            </ul>
            {nextPenPrice(farm) !== null && (
              <button type="button" onClick={buyPens} className="mt-4 min-h-11 w-full rounded-2xl border-2 border-dashed border-ink bg-card/60 font-semibold hover:bg-card">
                + Dựng thêm 2 chuồng · {nextPenPrice(farm)} xu
              </button>
            )}
          </section>
          </>
          )}
        </div>

        <div className="space-y-6">
          <section aria-labelledby="farm-orders" className="rounded-[1.5rem] border-[2.5px] border-ink bg-sun-soft p-4 sm:p-5">
            <h2 id="farm-orders" className="font-display text-2xl font-bold">📋 Đơn hàng</h2>
            <p className="mt-1 text-sm text-ink-soft">Đọc đơn bằng tiếng Anh, gom đủ hàng rồi giao. Bỏ đơn thì {ORDER_WAIT_MINUTES} phút sau có đơn mới.</p>
            {orderList}
          </section>

          <section aria-labelledby="farm-barn" className="clay p-4 sm:p-5">
            <h2 id="farm-barn" className="flex items-center gap-2 font-display text-2xl font-bold">
              <Warehouse className="size-6" aria-hidden /> Kho
            </h2>
            {barnItems.length ? (
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {barnItems.map(([id, n]) => (
                  <li key={id} className="flex items-center gap-2 rounded-xl border-2 border-ink bg-card px-2.5 py-1.5">
                    <span className="text-xl" aria-hidden>{ITEMS[id].emoji}</span>
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block font-bold" lang="en">{ITEMS[id].plural}</span>
                      <span className="block text-ink-soft">{ITEMS[id].vi}</span>
                    </span>
                    <span className="font-display text-lg font-extrabold tabular-nums">{n}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-ink-soft">Kho đang trống. Gieo hạt rồi thu hoạch để có hàng.</p>
            )}
          </section>
        </div>
      </div>

      <details className="clay-soft group">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
          Cách chơi và kiếm xu
          <span aria-hidden className="text-2xl transition-transform group-open:rotate-45">+</span>
        </summary>
        <div className="space-y-2 px-5 pb-5">
          <p>
            <strong>Xu đến từ việc học:</strong> học xong bài, ôn từ vựng, chơi các trò khác đều được xu (xem{" "}
            <Link href="/doi-qua" className="font-semibold underline underline-offset-4">cách tích xu</Link>). Lần đầu vào nông trại được tặng {WELCOME_POINTS} xu.
          </p>
          <p><strong>Trồng trọt:</strong> bấm ô đất để gieo hạt, cây lớn theo thời gian thật. Bấm 💧 và chọn đúng nghĩa của từ để cây chín sớm hơn.</p>
          <p><strong>Chăn nuôi:</strong> mua vật nuôi, cho ăn bằng nông sản (gà ăn lúa mì, cừu ăn cà rốt, bò ăn ngô, ong ăn hướng dương), rồi thu sản phẩm.</p>
          <p>
            <strong>Đơn hàng:</strong> đọc đơn tiếng Anh (bấm loa để nghe), giao đủ hàng để nhận xu và XP. Mỗi ngày nhận tối đa {POINTS.farmDailyCap} xu từ nông trại,
            để nông trại là phần thưởng thêm chứ không thay việc học.
          </p>
          <p><strong>Lên cấp:</strong> thu hoạch, thu sản phẩm và giao đơn đều cho XP. Cấp cao mở khóa cây, con và đồ trang trí mới.</p>
        </div>
      </details>

      {/* seed packets for an empty plot */}
      <Modal open={dialog?.kind === "seed"} onClose={() => setDialog(null)} title="Chọn hạt giống">
        <ul className="space-y-2">
          {CROPS.map((c) => (
            <ShopRow
              key={c.id}
              emoji={c.emoji}
              en={c.en}
              vi={c.vi}
              detail={`Chín sau ${timeLeft(c.growMinutes * 60_000)} · thu ${c.yield} ${ITEMS[c.item].vi}`}
              cost={c.seedCost}
              locked={c.unlock > lp.level ? c.unlock : undefined}
              disabled={coins < c.seedCost}
              {...earnFor(c.seedCost)}
              action="Gieo"
              onBuy={() => dialog?.kind === "seed" && sow(dialog.plot, c.id)}
            />
          ))}
        </ul>
      </Modal>

      {/* an animal for an empty pen */}
      <Modal open={dialog?.kind === "animal"} onClose={() => setDialog(null)} title="Chọn vật nuôi">
        <ul className="space-y-2">
          {ANIMALS.map((a) => (
            <ShopRow
              key={a.id}
              emoji={a.emoji}
              en={a.en}
              vi={a.vi}
              detail={`Ăn ${ITEMS[a.eats].emoji} ${ITEMS[a.eats].vi} · cho ${ITEMS[a.gives].emoji} ${ITEMS[a.gives].vi} sau ${timeLeft(a.produceMinutes * 60_000)}`}
              cost={a.cost}
              locked={a.unlock > lp.level ? a.unlock : undefined}
              disabled={coins < a.cost}
              {...earnFor(a.cost)}
              action="Mua"
              onBuy={() => dialog?.kind === "animal" && buyAnimal(a.id, dialog.pen)}
            />
          ))}
        </ul>
      </Modal>

      {/* the watering question */}
      <Modal
        open={dialog?.kind === "water"}
        onClose={() => {
          setDialog(null);
          setQuiz(null);
        }}
        title="💧 Tưới cây"
      >
        {quiz && (
          <div>
            <p className="text-ink-soft">Chọn đúng nghĩa của từ để cây chín sớm hơn {Math.round(WATER_SPEEDUP * 100)}%.</p>
            <div className="mt-4 flex items-center justify-center gap-3 rounded-2xl border-2 border-ink bg-sky p-5">
              <p lang="en" className="font-display text-3xl font-extrabold">{quiz.word.w}</p>
              <SayButton text={quiz.word.w} />
            </div>
            <ul className="mt-4 grid gap-2">
              {quiz.options.map((o) => {
                const isRight = o === quiz.word.m;
                const tone = quiz.picked ? (isRight ? "bg-leaf-soft border-leaf" : o === quiz.picked ? "bg-tangerine-soft border-tangerine-deep" : "opacity-60") : "hover:bg-sun-soft";
                return (
                  <li key={o}>
                    <button type="button" onClick={() => answer(o)} disabled={!!quiz.picked} className={`min-h-12 w-full rounded-xl border-2 border-ink bg-card px-4 py-2 text-left font-semibold ${tone}`}>
                      {o}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div role="status" aria-live="polite" className="mt-4">
              {quiz.picked && (
                <p className="font-semibold">
                  {quiz.picked === quiz.word.m ? "✅ Chính xác! Cây đã được tưới và sẽ chín sớm hơn." : `Chưa đúng: “${quiz.word.w}” nghĩa là “${quiz.word.m}”. Cây vẫn lớn bình thường.`}
                </p>
              )}
            </div>
            {quiz.picked && (
              <button
                type="button"
                className="btn btn-primary mt-4 w-full"
                onClick={() => {
                  setDialog(null);
                  setQuiz(null);
                }}
              >
                Xong
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* "Kiếm xu nhanh" */}
      <Modal open={dialog?.kind === "earn"} onClose={leaveEarn} title="🪙 Kiếm xu nhanh">
        {dialog?.kind === "earn" && (
          <EarnPanel
            key={earnFirst.map((q) => q.word).join("|")}
            first={earnFirst}
            pool={pool}
            coins={coins}
            need={dialog.need}
            gameLeft={gameLeft}
            cap={POINTS.gameDailyCap}
            onRight={() => progress.gameEarn(EARN_PER_RIGHT)}
            onBack={leaveEarn}
            backLabel={
              dialog.back?.kind === "seed" ? "Quay lại chọn hạt" : dialog.back?.kind === "animal" ? "Quay lại chọn vật nuôi" : dialog.back?.kind === "shop" ? "Quay lại cửa hàng" : "Xong"
            }
          />
        )}
      </Modal>

      {/* a customer, in person */}
      <Modal open={dialog?.kind === "talk"} onClose={() => setDialog(null)} title={talk ? `💬 ${talk.from}` : "Khách hàng"}>
        {talk && <TalkPanel key={`${talk.orderId}-${talk.greeting.en}`} talk={talk} barn={farm.barn} onPick={pickReply} onClose={() => setDialog(null)} />}
      </Modal>

      {/* the notebook */}
      <Modal open={dialog?.kind === "notebook"} onClose={() => setDialog(null)} title="📖 Sổ tay từ vựng">
        <NotebookPanel words={farm.words} />
      </Modal>

      {/* the order board, read where it stands */}
      <Modal open={dialog?.kind === "orders"} onClose={() => setDialog(null)} title="📋 Bảng đơn hàng">
        <p className="text-sm text-ink-soft">Đọc đơn bằng tiếng Anh, gom đủ hàng rồi giao. Bỏ đơn thì {ORDER_WAIT_MINUTES} phút sau có đơn mới.</p>
        {orderList}
      </Modal>

      {/* the farmer's clothes */}
      <Modal open={dialog?.kind === "look"} onClose={() => setDialog(null)} title="Thay đồ cho nhân vật">
        <div className="space-y-4">
          {LOOK_PARTS.map(([part, name]) => (
            <fieldset key={part}>
              <legend className="font-display text-lg font-bold">{name}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {LOOK_OPTIONS[part].map(([label, color], k) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={farm.look[part] === k}
                    aria-label={`${name}: ${label}`}
                    title={label}
                    onClick={() => updateFarm((f) => ({ ...f, look: { ...f.look, [part]: k } }))}
                    className="grid size-11 place-items-center rounded-full border-2 border-ink aria-pressed:ring-4 aria-pressed:ring-sun"
                    style={{ background: color }}
                  >
                    {farm.look[part] === k && <span className="size-2.5 rounded-full border-2 border-ink bg-card" aria-hidden />}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
          <p className="text-sm text-ink-soft">Đồ mới được lưu ngay. Nhân vật trên bản đồ đổi theo.</p>
        </div>
      </Modal>

      {/* the shop */}
      <Modal open={dialog?.kind === "shop"} onClose={() => setDialog(null)} title="Cửa hàng nông trại">
        <p className="flex items-center gap-2 font-semibold">
          <Coins className="size-5 text-tangerine-deep" aria-hidden /> Bạn có {coins.toLocaleString("vi-VN")} xu
        </p>
        <div role="tablist" aria-label="Loại hàng" className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ["animals", "Vật nuôi"],
              ["land", "Đất & chuồng"],
              ["decor", "Trang trí"],
            ] as [ShopTab, string][]
          ).map(([id, name]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className="min-h-10 rounded-full border-2 border-ink px-4 font-semibold aria-selected:bg-sun"
            >
              {name}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="mt-4">
          {tab === "animals" && (
            <>
              {emptyPen < 0 && <p className="mb-2 text-sm font-semibold text-ink-soft">Hết chuồng trống: dựng thêm chuồng ở mục Đất & chuồng.</p>}
              <ul className="space-y-2">
                {ANIMALS.map((a) => (
                  <ShopRow
                    key={a.id}
                    emoji={a.emoji}
                    en={a.en}
                    vi={a.vi}
                    detail={`Ăn ${ITEMS[a.eats].vi} · cho ${ITEMS[a.gives].vi}`}
                    cost={a.cost}
                    locked={a.unlock > lp.level ? a.unlock : undefined}
                    disabled={coins < a.cost || emptyPen < 0}
                    {...earnFor(a.cost, emptyPen >= 0)}
                    action="Mua"
                    onBuy={() => buyAnimal(a.id)}
                  />
                ))}
              </ul>
            </>
          )}
          {tab === "land" && (
            <ul className="space-y-2">
              <ShopRow
                emoji="🟫"
                en="field"
                vi="3 ô đất"
                detail={nextPlotPrice(farm) === null ? "Đã mở hết đất" : `Hiện có ${farm.plots.length} ô`}
                cost={nextPlotPrice(farm) ?? 0}
                disabled={nextPlotPrice(farm) === null || coins < (nextPlotPrice(farm) ?? 0)}
                {...earnFor(nextPlotPrice(farm) ?? 0, nextPlotPrice(farm) !== null)}
                action="Mở"
                onBuy={buyLand}
              />
              <ShopRow
                emoji="🏠"
                en="barn"
                vi="2 chuồng"
                detail={nextPenPrice(farm) === null ? "Đã dựng hết chuồng" : `Hiện có ${farm.pens.length} chuồng`}
                cost={nextPenPrice(farm) ?? 0}
                disabled={nextPenPrice(farm) === null || coins < (nextPenPrice(farm) ?? 0)}
                {...earnFor(nextPenPrice(farm) ?? 0, nextPenPrice(farm) !== null)}
                action="Dựng"
                onBuy={buyPens}
              />
            </ul>
          )}
          {tab === "decor" && (
            <ul className="space-y-2">
              {DECOR.map((d) => (
                <ShopRow
                  key={d.id}
                  emoji={d.emoji}
                  en={d.en}
                  vi={d.vi}
                  detail={farm.decor.includes(d.id) ? "Đã có" : undefined}
                  cost={d.cost}
                  locked={d.unlock > lp.level ? d.unlock : undefined}
                  disabled={farm.decor.includes(d.id) || coins < d.cost}
                  {...earnFor(d.cost, !farm.decor.includes(d.id))}
                  action={farm.decor.includes(d.id) ? "Đã có" : "Mua"}
                  onBuy={() => buyDecor(d.id)}
                />
              ))}
            </ul>
          )}
        </div>
      </Modal>

      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {toasts.map((t) => (
          <p key={t.id} className="max-w-md rounded-2xl border-2 border-ink bg-card px-4 py-2.5 text-center font-semibold shadow-[0_4px_0_0_var(--color-ink)]">
            {t.text}
          </p>
        ))}
      </div>
    </div>
  );
}
