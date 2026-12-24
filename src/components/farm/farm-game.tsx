"use client";

import Link from "next/link";
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Coins, LayoutGrid, Map as MapIcon, Warehouse } from "lucide-react";
import {
  ANIMALS,
  CROPS,
  DECOR,
  EARN_PER_RIGHT,
  EARN_ROUND,
  ITEMS,
  LOOK_OPTIONS,
  ORDER_WAIT_MINUTES,
  QUEST_TEXT,
  TALK_XP,
  WELCOME_POINTS,
  WATER_SPEEDUP,
  FRUITS,
  HOUSES,
  ORCHARD_HOUSES,
  STREET_HOUSES,
  GARDEN_HOUSES,
  DEBRIS,
  GARDEN,
  GARDENER_LINES,
  JOB_LINES,
  LEVEL_TITLES,
  NIGHT_LINES,
  NIGHT_WORDS,
  NUMBERS_EN,
  titleOf,
  PICKER_LINES,
  VILLAGE_SPARE,
  sellPrice,
  TREE_COUNT,
  VILLAGERS,
  VILLAGER_ASK,
  VILLAGER_WATER_ASK,
  fruitOfTree,
  animalById,
  cropById,
  decorById,
  type Fish,
  type QuestKind,
} from "@/content/farm";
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
  addPonds,
  addPlots,
  canBuyAnimal,
  canBuyDecor,
  canDeliver,
  canFeed,
  canPlant,
  canWater,
  collect,
  debrisKind,
  debrisOn,
  hitDebris,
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
  nextPondPrice,
  pondCount,
  nextPlotPrice,
  penStage,
  penTimeLeft,
  canAddPenTime,
  addPenTime,
  tickPens,
  ANIMAL_TIME,
  pickTree,
  placeAnimal,
  sellGoods,
  wantedGoods,
  plant,
  plotStage,
  refreshOrders,
  treeStage,
  water,
  waterMissed,
  type FarmState,
  type Look,
} from "@/lib/farm";
import { makeEarnRound, type EarnQuestion } from "@/lib/farm-earn";
import { emitFx, type FxEvent } from "@/lib/farm-fx";
import { nextStep } from "@/lib/farm-hint";
import { chestReady, claimQuest, landFish, makeCast, openChest, questTick, rollFish, withQuests } from "@/lib/farm-quests";
import { claimMilestone, milestonesReady, practiced, type Skill } from "@/lib/farm-log";
import { useStudyTimer } from "@/lib/use-study-timer";
import { CAST_MS, FIGHT_MS, HOOK_MS, REEL_MS, fishSize, planCast, type FishTrip } from "@/lib/farm-fishing";
import { play, setMuted, startMusic, stopMusic, useSoundOn, type Sound } from "@/lib/farm-sfx";
import { NIGHT, darkness, phaseAt, rainWater, skyWord, weatherAt } from "@/lib/farm-sky";
import { DEBRIS_SPOTS, ORCHARD_TREES, SHELF_ITEMS, penRect, plotRect, weedSpots, type Target } from "@/lib/farm-world";
import { growGarden } from "@/lib/farm-garden";
import { askLate, buildHouse, canAskLate, dayTime, doWork, houseOffer, isBuilt, jobOf, jobsFor, lateUntil, nextHouse, nextWork, onDuty, outOfSeedMoney, setJob, type Work } from "@/lib/farm-village";
import { speak } from "@/lib/speech";
import { updateFarm, useFarm } from "@/lib/farm-store";
import { POINTS, balance, raceDay } from "@/lib/points";
import { displayStreak, farmCapOf, goalMet, huntCapOf, raceCapOf, todayKey, woodCapOf } from "@/lib/progress-core";
import { BOSS_CAMPS } from "@/content/hunt";
import { FORGE, MONSTERS, POTIONS, armorById, ringById, tierStars, weaponName, type ArmorId, type PotionId, type RingId, type SkillId, type Tier, type WeaponId } from "@/content/battle";
import { addArmor, addPotion, addRing, addWeapon, canAddPotion, choose, levelUp as raiseSkill, startKit, wearArmor, wearRing, type Kit } from "@/lib/battle-gear";
import { countKill, readKit, saveKit } from "@/lib/battle-store";
import { hunterLevel, mobXp, shopLevel, shopPrice } from "@/lib/farm-hunt";
import { STYLE } from "@/content/hunt";
import { bossesDown } from "@/lib/farm-wild";
import { nextCost } from "../battle/battle-skills";
import { MATS, type MatId } from "@/content/forge";
import { addMats, salvage, strike as strikeAnvil, type Strike, type StrikeWith } from "@/lib/forge-plus";
import { ArmoryPanel, type ArmoryTab } from "./farm-armory";
import { HeroPanel, type HeroActions, type HeroTab } from "./farm-hero";
import { BAG_MAX, CHEST, POINTS_PER_LEVEL, RARITY, RESET_COST, SLOT_INFO } from "@/content/hero-gear";
import { addAttr, addPiece, bagFull, equip as equipPiece, freshCount, heroBonus, pieceName, points as statPoints, resetAttrs, rollPiece, salvage as salvagePieces, salvageValue, seeAll, sortBag, toggleLock, unequip as unequipPiece, wearBest } from "@/lib/hero-gear";
import { FORGE_T } from "./forge-scene";
import type { HuntNews } from "./farm-world";
import { RACE } from "@/content/race";
import { CASINO_GAMES } from "@/content/casino";
import { progress, useProgress } from "@/lib/progress";
import { MailLetter, useMail } from "./farm-mail";
import { answerMail, mailOn, mailWaiting, openMail } from "@/lib/farm-mail";
import { MAIL } from "@/content/mail";
import { KitchenPanel } from "./farm-kitchen";
import { addPot, answerPot, cook, dishesReady, potPrice, takeDish } from "@/lib/farm-kitchen";
import { recipeById } from "@/content/kitchen";
import { GiftCard } from "./farm-festival";
import { answerGift, dayOf, festivalOn, giftWord, giftsOn, giftsOpened, openGift } from "@/lib/farm-festival";
import { FESTIVAL } from "@/content/festival";
import { TreasureChip, TreasureMap } from "./farm-treasure";
import { clueOf, digTreasure, huntOn, openBottle, seeMapVi } from "@/lib/farm-treasure";
import { clueById } from "@/content/treasure";
import { placeClear } from "@/lib/farm-world";
import { fromFindTarget, findsLeft, pickFind } from "@/lib/farm-regions";
import { PLACES, placeOf } from "@/content/regions";
import { MountShop } from "./farm-mounts";
import { buyMount, pickMount, toggleRide } from "@/lib/farm-mounts";
import { FLY, RIDE, mountById } from "@/content/mounts";
import { shuffled } from "@/lib/test-draw";
import { Modal, OrderCard, PenTile, PlotTile, SayButton, ShopRow, timeLeft } from "./farm-parts";
import { EarnPanel } from "./farm-earn";
import { FishCard, FishingPanel, QuestPanel } from "./farm-fun";
import { StatsPanel } from "./farm-stats";
import { BattleWorld, type BattleResult } from "../battle/battle-world";
import { FarmHud } from "./farm-hud";
import { NotebookPanel, TalkPanel, type Choice, type Talk } from "./farm-talk";
import { FarmerPreview, FarmWorld, type TargetInfo, type VillageHooks } from "./farm-world";
import { AskChip, BuildPanel, SeedMoneyChip, VillagerPanel, wordsOf, type Duty, type JobOption, type VillagerTalk } from "./farm-village";
import { SellPanel } from "./farm-sell";
import { RaceHall, takeTicket } from "./race-hall";
import { CasinoHall } from "./casino-hall";
import { PetShopPanel, PetTalkPanel, TimeBar, TimeQuiz } from "./pet-shop";
import { WeedPanel } from "./farm-weeds-panel";
import { WEEDS, dueWeeds, missWord, pullWeed } from "@/lib/farm-weeds";
import { OfficePanel } from "./farm-office";
import { answerListen, answerOffice, answerSpeak, answerStand, listenItems, meetingLeft, officeLeft, sayStand, standLeft, withOffice } from "@/lib/farm-office";
import type { PetShow } from "./farm-world";
import { PETS, petById, PET_LOVE, PET_TIME, type PetTrick } from "@/content/pets";
import { addPetTime, bringBack, buyPet, canBringBack, canBuyPet, doTrick, heartsOf, petTimeLeft, setPetOut, tickPets } from "@/lib/farm-pets";

export interface QuizWord { w: string; m: string }

type Dialog =
  | { kind: "earn"; back: Dialog; need?: number }
  | { kind: "seed"; plot: number }
  | { kind: "animal"; pen: number }
  | { kind: "water"; plot: number }
  | { kind: "shop" }
  | { kind: "look" }
  | { kind: "orders" }
  | { kind: "mail" }
  | { kind: "kitchen" }
  | { kind: "gift"; k: number; day: string }
  | { kind: "treasure" }
  | { kind: "talk" }
  | { kind: "notebook" }
  | { kind: "quests" }
  | { kind: "fish" }
  | { kind: "house"; i: number }
  | { kind: "villager" }
  | { kind: "game"; i: number }
  | { kind: "petshop" }
  | { kind: "office" }
  | { kind: "pet"; i: number }
  | { kind: "pen"; i: number }
  | { kind: "weed"; word: string; spot: number; box: number }
  | { kind: "armory"; smithy: boolean; tab?: ArmoryTab }
  | { kind: "hero"; tab?: HeroTab }
  | null;
const LOOK_PARTS: [keyof Look, string][] = [
  ["hair", "Tóc"],
  ["skin", "Da"],
  ["shirt", "Áo"],
  ["pants", "Quần"],
];
/** the dialogs where the learner works in English: their time counts towards the day's study goal */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ENGLISH_DIALOGS = new Set<string>(["earn", "water", "talk", "fish", "office", "pet", "pen", "weed", "kitchen"]);
type ShopTab = "sell" | "animals" | "land" | "decor";
interface Quiz { word: QuizWord; options: string[]; picked: string | null }

/** what a farm level opens, for the level-up message */
function unlocksAt(level: number): string[] {
  return [
    ...CROPS.filter((c) => c.unlock === level).map((c) => c.vi),
    ...ANIMALS.filter((a) => a.unlock === level).map((a) => a.vi),
    ...DECOR.filter((d) => d.unlock === level).map((d) => d.vi),
    ...FRUITS.filter((x) => x.unlock === level && x.unlock > 1).map((x) => x.vi),
    ...HOUSES.flatMap((h, i) => (h.unlock === level ? [`${ROW_NAME[h.row]} cho ${VILLAGERS[i].name}`] : [])),
    // a new title on the ladder of work titles
    ...LEVEL_TITLES.filter((t) => t.from === level && level > 1).map((t) => `danh hiệu ${t.en} (${t.vi})`),
  ];
}

/** what each row of houses is called */
const ROW_NAME = { street: "nhà dân", orchard: "nhà vườn", garden: "nhà người làm vườn" } as const;
const ROW_EN = { street: "Build a house", orchard: "Build an orchard house", garden: "Build a gardener's house" } as const;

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
  /** the mailbox by the farmhouse: one letter a day */
  const [mail, setMail] = useMail();
  const [questTab, setQuestTab] = useState<"quests" | "stats">("quests");
  /** the office's tasks with a wrong reply tried today: they pay the lower rate */
  const [officeMissed, setOfficeMissed] = useState<{ day: string; ids: string[] }>({ day: "", ids: [] });
  const [tab, setTab] = useState<ShopTab>("animals");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  /** the walking pet's trick (or puzzled look) of the moment, for the map */
  const [petShow, setPetShow] = useState<PetShow | null>(null);
  const [mode, setMode] = useState<"world" | "grid">("world");
  /** on the farm, in the Monster Wood past the sign at the east end of the road, or at the race track by it */
  const [place, setPlace] = useState<"farm" | "wood" | "race">("farm");
  /** where the farmer comes back out: at the wood's gate or the track's door, not by the house */
  const [back, setBack] = useState<"wood" | "race" | null>(null);
  const [talk, setTalk] = useState<Talk | null>(null);
  const [earnFirst, setEarnFirst] = useState<EarnQuestion[]>([]);
  const [levelUp, setLevelUp] = useState<{ level: number; opened: string[] } | null>(null);
  /** a talk with a villager, and the plots whose watering word a villager brought to the learner */
  const [vtalk, setVtalk] = useState<VillagerTalk | null>(null);
  const [asks, setAsks] = useState<{ plot: number; who: number }[]>([]);
  /** the villager whose question the watering quiz is, if it is one */
  const [waterWho, setWaterWho] = useState<number | null>(null);
  const soundOn = useSoundOn();

  // ---- playing on the whole screen: the map laid over the page, and the browser's own full screen where it has
  // one (not on an iPhone, where the map still fills the window)
  const [full, setFull] = useState(false);
  const toggleFull = () => {
    if (full) {
      setFull(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      return;
    }
    setFull(true);
    document.documentElement.requestFullscreen?.({ navigationUI: "hide" })?.catch(() => {});
  };
  useEffect(() => {
    if (!full) return;
    // leaving the browser's full screen (Esc, F11) leaves ours too
    const left = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    // Esc leaves it too where the browser has no full screen of its own (and no dialog is open to close first)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement && !document.querySelector("dialog[open]")) setFull(false);
    };
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    document.addEventListener("fullscreenchange", left);
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = overflow;
      document.removeEventListener("fullscreenchange", left);
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);
  // a phone turned sideways is too short for the page round the map (the map would be cut off, the stick under the
  // fold): the map takes the whole screen by itself, as a game held sideways does, and gives it back when the phone
  // is turned upright again (unless the learner chose the full screen themselves)
  const sideways = useRef(false);
  useEffect(() => {
    if (mode !== "world") return;
    const q = window.matchMedia("(orientation: landscape) and (max-height: 520px) and (pointer: coarse)");
    const turn = () => {
      if (q.matches) {
        sideways.current = true;
        setFull(true);
      } else if (sideways.current) {
        sideways.current = false;
        setFull(false);
      }
    };
    turn();
    q.addEventListener("change", turn);
    return () => q.removeEventListener("change", turn);
  }, [mode]);

  const coins = balance(state.points);
  const today = todayKey();
  // the farm's and the wood's pay a day, doubled on a day the study goal is met
  const boosted = goalMet(state);
  const farmCap = farmCapOf(state);
  const woodCap = woodCapOf(state);
  const farmToday = Math.min(farmCap, state.points.farmToday.day === today ? state.points.farmToday.n : 0);
  const woodLeft = Math.max(0, woodCap - (state.points.woodToday.day === today ? state.points.woodToday.n : 0));
  const raceCap = raceCapOf(state);
  const raceToday = raceDay(state.points, today);
  const gameLeft = Math.max(0, POINTS.gameDailyCap - (state.points.gameToday.day === today ? state.points.gameToday.n : 0));
  const lp = levelProgress(farm.xp);
  // quiz words of the learner's level: the placement result, else A1
  const quizLevel: Level = ready && state.placement && LEVELS.includes(state.placement.startLevel) ? state.placement.startLevel : "A1";
  const pool = useMemo(() => words[quizLevel] ?? words.A1 ?? [], [words, quizLevel]);
  // every word with its meaning, whatever its level: a word got wrong comes back as a weed only when its meaning is known
  const meanings = useMemo(() => new Map(Object.values(words).flatMap((list) => (list ?? []).map((q) => [q.w.trim().toLowerCase(), q] as const))), [words]);

  const toast = useCallback((text: string) => {
    const id = clock() + rand();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    // a short line goes quickly, a longer one stays long enough to be read
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), Math.min(6000, 3000 + text.length * 25));
  }, []);

  /** what just happened, seen on the map and heard */
  const fx = (e: FxEvent, sound?: Sound) => {
    emitFx(e);
    if (sound) play(sound);
  };

  // the music: from the first tap on the page (browsers allow no sound before), brighter by day, off in another tab
  const mood = darkness(new Date(now)) > NIGHT * 0.5 ? "night" : "day";
  useEffect(() => {
    if (!soundOn) return;
    const go = () => {
      if (document.visibilityState === "visible") startMusic(mood);
      else stopMusic();
    };
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
    document.addEventListener("visibilitychange", go);
    // already tapped before (the sound was just turned back on, or the mood changed): carry on
    if (navigator.userActivation?.hasBeenActive) go();
    return () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
      document.removeEventListener("visibilitychange", go);
    };
  }, [soundOn, mood]);
  useEffect(() => () => stopMusic(), []);

  // today's tasks, made on the first visit of the day
  useEffect(() => {
    if (!ready) return;
    const before = farm.quests?.day;
    const next = updateFarm((f) => withQuests(f, today));
    // the first visit of the day: a greeting, and the day's tasks
    if (before !== next.quests?.day && farm.welcomed) {
      const hello = { morning: "🌅 Chào buổi sáng!", afternoon: "🌤️ Chào buổi chiều!", evening: "🌇 Chào buổi tối!", night: "🌙 Khuya rồi, chăm chỉ quá!" }[phaseAt(new Date())];
      window.setTimeout(() => toast(`${hello} 3 nhiệm vụ mới hôm nay 🎁`), 600);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once a day, not on every change of the farm
  }, [ready, today]);

  /** counts something done towards today's tasks, and says so when one is finished */
  const tick = (kind: QuestKind) => {
    let done: { kind: QuestKind; goal: number }[] = [];
    updateFarm((f) => {
      const r = questTick(f, kind, todayKey());
      done = r.done;
      return r.farm;
    });
    if (done.length) {
      play("quest");
      toast(`✅ ${QUEST_TEXT[kind].say(done[0].goal)} · nhận thưởng ở Quests`);
    }
  };

  // back on the farm: what grew and what can be done while the learner was away, said once a visit
  // on a phone the map fills the room between the site's header and its tab bar: the page comes to rest on it once,
  // when it opens at the top (the title and the view switch are a short scroll up)
  const mapBox = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  useEffect(() => {
    const el = mapBox.current;
    if (!ready || mode !== "world" || full || settled.current || !el) return;
    settled.current = true;
    if (!window.matchMedia("(max-width: 767px)").matches || window.scrollY > 8) return;
    const head = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - head - 8, behavior: "instant" });
  }, [ready, mode, full]);
  const greeted = useRef(false);
  useEffect(() => {
    if (!ready || greeted.current || !farm.welcomed) return;
    greeted.current = true;
    const at = clock();
    const ripe = farm.plots.filter((p) => plotStage(p, at) === "ready").length;
    const goods = farm.pens.filter((p) => penStage(p, at) === "ready").length;
    const orders = farm.slots.filter((_, i) => canDeliver(farm, i)).length;
    const news = [ripe && `🌾 ${ripe} ô đã chín`, goods && `🧺 ${goods} sản phẩm chờ thu`, orders && `📦 ${orders} đơn giao được`].filter(Boolean);
    if (news.length) window.setTimeout(() => toast(`Chào mừng trở lại! ${news.join(" · ")}`), 900);
  }, [ready, farm, toast]);

  // the welcome gift, once
  useEffect(() => {
    if (!ready || farm.welcomed) return;
    progress.farmWelcome(WELCOME_POINTS);
    updateFarm((f) => ({ ...f, welcomed: true }));
  }, [ready, farm.welcomed]);

  // a bet whose race was not seen to its end (the page was closed midway) is settled on the next visit
  const ticketChecked = useRef(false);
  useEffect(() => {
    if (!ready || ticketChecked.current) return;
    ticketChecked.current = true;
    const t = takeTicket();
    if (!t) return;
    if (t.pay) progress.racePay(t.pay);
    // (told once the page has settled)
    window.setTimeout(() => toast(t.pay ? `🏁 Vé cược ván trước đã thắng: +${t.pay} xu.` : `🏁 Vé cược ván trước không thắng (mất ${t.stake} xu).`), 0);
  }, [ready, toast]);

  // orders arrive when their wait is over, and the garden grows
  useEffect(() => {
    if (ready) updateFarm((f) => growGarden(refreshOrders(f, now, rand), now, rand));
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
      const r = learnWords(f, [...ownedWords(f), `sky:${skyWord(weather, phaseAt(new Date(now)), festivalOn(dayOf(now)))}`, `sky:${phaseAt(new Date(now))}`], now);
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
      setLevelUp({ level: after, opened });
      window.setTimeout(() => setLevelUp((l) => (l?.level === after ? null : l)), 4200);
      fx({ kind: "level" }, "level");
    }
    return next;
  };

  /** an answer given in English: counted in the day's practice, and a right one keeps the streak of study days */
  const practice = (skill: Skill, right: boolean, word?: string) => {
    // a word got wrong comes back later as a weed on the farm, to be remembered
    const miss = !right && word && meanings.has(word.trim().toLowerCase());
    updateFarm((f) => {
      const g = practiced(f, skill, right, todayKey(), word);
      return miss ? missWord(g, word, clock()) : g;
    });
    if (right) progress.practice();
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

  /* ---- the hunt in the lands: the gear (the Monster Wood's kit), its shop in the hunters' tent, and what a fight brings */
  // read on the device (what shows it, the camp and the fight, is only ever drawn there); again after the wood, which changes it too
  const [kit, setKit] = useState<Kit>(() => (typeof window === "undefined" ? startKit() : readKit()));
  const updateKit = (fn: (k: Kit) => Kit) => {
    const k = fn(readKit());
    saveKit(k);
    setKit(k);
    return k;
  };
  const huntCap = huntCapOf(state);
  /** the coins picked up today out hunting were all the day allows: said once */
  const huntFull = useRef("");
  const armory = {
    /** a strike at the anvil: made and paid for, the outcome back for the anvil to show */
    onStrike: (id: WeaponId, tier: Tier, w: StrikeWith): Strike | null => {
      const r = strikeAnvil(readKit(), id, tier, w, coins, Math.random);
      if (!r) return null;
      // paid and kept as the first blow lands: the whole game redraws for it, and a frame it costs is lost in the
      // blow's shake and flash, not seen as a stutter at the press (nothing else changes the kit meanwhile: the
      // anvil's other buttons wait for the hammer)
      window.setTimeout(() => {
        if (r.coins > 0 && !pay(r.coins)) return;
        saveKit(r.kit);
        startTransition(() => setKit(r.kit));
      }, FORGE_T.blows[0]);
      // a high level reached: the whole farm hears of it (after the hammer has fallen)
      if (r.ok && r.to >= 7) window.setTimeout(() => toast(`🔥 ${weaponName(id, tier).en} +${r.to}! Vũ khí phát sáng rồi!`), FORGE_T.reveal + 300);
      return r;
    },
    onBuyMat: (id: MatId, n: number) => {
      if (!pay(MATS[id].price * n)) return;
      updateKit((k) => addMats(k, id, n));
      play("buy");
    },
    onSalvage: (id: WeaponId, tier: Tier) => {
      const before = readKit();
      const k = updateKit((x) => salvage(x, id, tier));
      if (k.mats.stone > before.mats.stone) {
        play("chop");
        toast(`♻️ Phân giải ${weaponName(id, tier).en} ${tierStars(tier)}: +${k.mats.stone - before.mats.stone} 💎`);
      }
    },
    onChoose: (id: WeaponId, tier: Tier) => {
      updateKit((k) => choose(k, id, tier));
      play("tap");
      speak(weaponName(id, tier).en);
    },
    onBuyTier: (id: WeaponId, tier: Tier) => {
      const lv = hunterLevel(farm.hunt.xp).lv;
      const need = shopLevel(tier);
      if (lv < need) {
        toast(`🔒 ${weaponName(id, tier).en} ${tierStars(tier)} mở ở cấp thợ săn ${need} (bạn đang cấp ${lv}). Săn quái để lên cấp!`);
        return;
      }
      if (!pay(shopPrice(FORGE.buy[id], tier))) return;
      updateKit((k) => choose(addWeapon(k, id, tier), id, tier));
      fx({ kind: "buy" }, "buy");
      speak(`A ${weaponName(id, tier).en}!`);
      toast(`${STYLE[id].ranged ? "🏹" : "⚔️"} Đã mua và cầm ${weaponName(id, tier).en} · ${weaponName(id, tier).vi} ${tierStars(tier)} · ${STYLE[id].vi}`);
    },
    onPotion: (id: PotionId) => {
      if (!canAddPotion(readKit(), id) || !pay(POTIONS[id].price)) return;
      updateKit((k) => addPotion(k, id));
      play("buy");
    },
    onBuyArmor: (id: ArmorId) => {
      if (readKit().armors.includes(id) || !pay(armorById(id).price)) return;
      updateKit((k) => wearArmor(addArmor(k, id), id));
      fx({ kind: "buy" }, "buy");
      speak(armorById(id).en);
    },
    onBuyRing: (id: RingId) => {
      if (readKit().rings.includes(id) || !pay(ringById(id).price)) return;
      updateKit((k) => wearRing(addRing(k, id), id));
      fx({ kind: "buy" }, "buy");
      speak(ringById(id).en);
    },
    onWearArmor: (id: ArmorId | null) => updateKit((k) => wearArmor(k, id)),
    onWearRing: (id: RingId | null) => updateKit((k) => wearRing(k, id)),
    onLevel: (id: SkillId) => {
      const cost = nextCost(readKit(), id);
      if (cost === null || !pay(cost)) return;
      updateKit((k) => raiseSkill(k, id));
      play("level");
    },
  };
  /** the character sheet: the hunter's own gear put on and off, broken down, the stat points, the gear chest */
  const hunterLv = hunterLevel(farm.hunt.xp).lv;
  const hero: HeroActions = {
    onEquip: (id) => {
      const k = updateKit((x) => equipPiece(x, id));
      const p = k.bag.find((q) => q.id === id);
      play(p && p.rarity >= 2 ? "level" : "buy");
      if (p) speak(pieceName(p).en);
    },
    onUnequip: (slot) => {
      updateKit((x) => unequipPiece(x, slot));
      play("tap");
    },
    onLock: (id) => {
      updateKit((x) => toggleLock(x, id));
      play("tap");
    },
    onSalvage: (ids) => {
      const r = salvagePieces(readKit(), ids);
      if (!r.n) return;
      saveKit(r.kit);
      setKit(r.kit);
      play("chop");
      toast(`♻️ Phân giải ${r.n} món: +${r.stones} 💎 đá cường hoá (dùng ở đe rèn 🔨)`);
    },
    onWearBest: () => {
      const before = readKit().worn;
      const k = updateKit(wearBest);
      const changed = Object.keys(k.worn).filter((s) => k.worn[s as keyof typeof k.worn] !== before[s as keyof typeof before]).length;
      play(changed ? "level" : "tap");
      toast(changed ? `✨ Đã thay ${changed} món tốt hơn` : "Đồ đang mặc đã là tốt nhất 👍");
    },
    onSort: () => {
      updateKit(sortBag);
      play("tap");
    },
    onAttr: (id, n) => {
      updateKit((x) => addAttr(x, id, n, hunterLv));
      play(n > 0 ? "pop" : "tap");
    },
    onResetAttrs: () => {
      if (!statPoints(readKit(), hunterLv).spent || !pay(RESET_COST)) return;
      updateKit(resetAttrs);
      play("water");
      toast(`↺ Đã tẩy điểm: cộng lại ${statPoints(readKit(), hunterLv).total} điểm nhé`);
    },
    onChest: () => {
      if (bagFull(readKit()) || !pay(CHEST.price)) return null;
      const loot = rollPiece(hunterLv, "chest", Math.random);
      const k = updateKit((x) => addPiece(x, loot));
      const p = k.bag[k.bag.length - 1];
      const r = RARITY[loot.rarity];
      if (loot.rarity >= 2) {
        fx({ kind: "level" }, "quest");
        speak(`${r.en}!`);
      } else play("buy");
      toast(`🎁 ${r.en} · ${r.vi}: ${pieceName(loot).en} · ${pieceName(loot).vi}!`);
      return p;
    },
    onChoose: (id, t) => {
      updateKit((k) => choose(k, id, t));
      play("tap");
      speak(weaponName(id, t).en);
    },
    onWearArmor: (id) => {
      updateKit((k) => wearArmor(k, id));
      play("tap");
    },
    onWearRing: (id) => {
      updateKit((k) => wearRing(k, id));
      play("tap");
    },
    onBuyPotion: (id) => {
      if (!canAddPotion(readKit(), id) || !pay(POTIONS[id].price)) return;
      updateKit((k) => addPotion(k, id));
      play("buy");
    },
    onOutfit: () => setDialog({ kind: "look" }),
    onSeen: (id) => updateKit((x) => ({ ...x, bag: x.bag.map((p) => (p.id === id ? { ...p, fresh: false } : p)) })),
  };
  const openHero = (tab?: HeroTab) => setDialog({ kind: "hero", tab: tab ?? (statPoints(kit, hunterLv).free && !freshCount(kit) ? "stats" : "gear") });
  /** closing the sheet: every new piece counts as seen */
  const closeHero = () => {
    if (freshCount(readKit())) updateKit(seeAll);
    setDialog(null);
  };

  /** what happened in a fight: experience and the book for a monster felled, a boss's prize, what was picked up */
  const onHunt = (e: HuntNews) => {
    const day = dayOf(clock());
    if (e.kind === "kill") {
      const m = e.mob;
      const before = hunterLevel(farm.hunt.xp).lv;
      // the gear's and sets' "XP gain"
      const gain = Math.round(mobXp(m) * (1 + (heroBonus(readKit(), before).xp ?? 0) / 100));
      const next = updateFarm((f) => {
        const h = f.hunt.day === day ? f.hunt : { xp: f.hunt.xp, day, bosses: [] };
        const id = m.boss ? m.key.replace(/^boss:/, "") : "";
        return { ...f, hunt: { xp: h.xp + gain, day, bosses: id && !h.bosses.includes(id) ? [...h.bosses, id] : h.bosses } };
      });
      if (!m.add) countKill(m.kind);
      const after = hunterLevel(next.hunt.xp).lv;
      play(m.boss ? "level" : "pop");
      if (m.boss) {
        const id = m.key.replace(/^boss:/, "");
        const camp = Object.values(BOSS_CAMPS).flat().find((b) => b.id === id);
        const prize = camp?.prize ?? 30;
        progress.farmPrize(`hunt:boss:${id}:${day}`, prize, `Hạ trùm ${MONSTERS[m.kind].en}`);
        fx({ kind: "level" }, "coin");
        speak(`You beat the ${MONSTERS[m.kind].en}!`);
        toast(`👑 Hạ trùm ${MONSTERS[m.kind].en} · ${MONSTERS[m.kind].vi}! +${prize} xu · +${gain} XP · mai nó quay lại`);
      }
      if (after > before) {
        window.setTimeout(() => play("quest"), 200);
        speak("Level up!");
        toast(`⚔️ Hunter level ${after} · Lên cấp thợ săn ${after}! +${(after - before) * POINTS_PER_LEVEL} điểm chỉ số, mở Nhân vật để cộng`);
      }
    } else if (e.kind === "pick") {
      const d = e.drop;
      if (d.kind === "coin") {
        // the map has already chinked for each pile; the piles of one pick-up come here added up
        const paid = progress.huntEarn(d.n);
        if (paid <= 0 && huntFull.current !== day) {
          huntFull.current = day;
          toast(`🪙 Hôm nay đã nhặt đủ ${huntCap} xu khi săn quái${boosted ? "" : ` · học đủ mục tiêu để nâng lên ${huntCap * POINTS.studyBoost}`}. Vẫn được XP và đồ rơi!`);
        }
      } else if (d.kind === "stone" || d.kind === "blessed") {
        // the map has already popped for each stone; the stones of one pick-up come here added up
        updateKit((k) => addMats(k, d.kind as MatId, d.n));
        if (d.kind === "blessed") play("pop");
        if (d.kind === "blessed") toast("✨ Blessed Stone · Đá thần! Đập chắc chắn thành công tới +7 ở đe rèn 🔨");
      } else if (d.kind === "hp" || d.kind === "mp") {
        const id: PotionId = d.kind;
        if (canAddPotion(readKit(), id)) {
          updateKit((k) => addPotion(k, id));
          play("pop");
        }
      } else if (d.kind === "piece" && d.piece) {
        const loot = d.piece;
        const name = pieceName(loot);
        const r = RARITY[loot.rarity];
        if (bagFull(readKit())) {
          // no room: broken down where it lies
          const st = salvageValue(loot);
          updateKit((k) => addMats(k, "stone", st));
          toast(`🎒 Bag full · Túi đầy (${BAG_MAX}): ${name.en} → +${st} 💎. Phân giải bớt ở Nhân vật nhé`);
        } else {
          updateKit((k) => addPiece(k, loot));
          if (loot.rarity >= 2) {
            fx({ kind: "level" }, "quest");
            speak(`${r.en}! ${name.en}!`);
          } else play("pop");
          toast(`${SLOT_INFO[loot.slot].emoji} ${r.en} · ${r.vi}: ${name.en} · ${name.vi} (Lv ${loot.lv})! Mặc ở Nhân vật ⚔️`);
        }
      } else if (d.weapon) {
        const w = d.weapon;
        const t = d.tier ?? 1;
        updateKit((k) => addWeapon(k, w, t));
        fx({ kind: "level" }, "quest");
        speak(`A ${weaponName(w, t).en}!`);
        toast(`🎁 Nhặt được ${weaponName(w, t).en} · ${weaponName(w, t).vi}! Đổi vũ khí ở lều thợ săn ⛺`);
      }
    } else if (e.kind === "potion") {
      updateKit((k) => ({ ...k, potions: { ...k.potions, [e.id]: Math.max(0, k.potions[e.id] - 1) } }));
      play("water");
    } else if (e.kind === "down") {
      play("wrong");
      speak("Ouch!");
      toast("💫 Bạn bị hạ gục! Về lối vào để hồi sức. Mua giáp, bình máu ở lều ⛺ hoặc săn quái dễ hơn trước nhé");
    }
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
      fx({ kind: "harvest", at: { kind: "plot", i }, amount: r.qty, icon: r.item, xp: r.xp }, "pop");
      change(() => r.farm);
      tick("harvest");
    }
  };

  /** picks a ripe tree of the orchard by hand, and says what was picked in English */
  const tapTree = (i: number) => {
    const r = pickTree(farm, i, clock());
    if (!r) return;
    fx({ kind: "harvest", at: { kind: "tree", i }, amount: r.qty, icon: r.item, xp: r.xp }, "pop");
    change(() => r.farm);
    tick("harvest");
    speak(`${NUMBERS_EN[r.qty] ?? r.qty} ${r.qty === 1 ? ITEMS[r.item].en : ITEMS[r.item].plural}`);
  };

  /** a tap on a thing in the garden: one pull, chop or blow; once it gives way, what came of it and its verb in English */
  const tapDebris = (spot: number) => {
    const r = hitDebris(farm, spot, clock());
    if (!r) return;
    const info = DEBRIS[r.kind];
    if (!r.done) {
      fx({ kind: "chop", at: { kind: "debris", i: spot } }, "chop");
      change(() => r.farm);
      return;
    }
    fx({ kind: "chop", at: { kind: "debris", i: spot }, amount: r.qty || undefined, icon: r.item, xp: r.xp }, r.kind === "tree" ? "timber" : "chop");
    change(() => r.farm);
    const got = r.item ? ` +${r.qty} ${ITEMS[r.item].emoji}` : "";
    toast(`${info.emoji} ${info.verb.en} · ${info.verb.vi}: ${info.done.en}${got}`);
    speak(info.done.en);
    const news = learn([`garden:${r.kind}`]);
    if (news) window.setTimeout(() => toast(news), 600);
  };

  /** a word weed answered: remembered, it is pulled for a few coins and XP; forgotten, it grows back in a few hours */
  const weedAnswer = (word: string, spot: number, right: boolean) => {
    const r = pullWeed(farm, word, right, clock());
    if (r.farm === farm) return;
    updateFarm((f) => practiced(pullWeed(f, word, right, clock()).farm, "words", right, todayKey(), word));
    if (right) progress.practice();
    if (!right) return play("wrong");
    const paid = progress.gameEarn(WEEDS.coins);
    fx({ kind: "chop", at: { kind: "weed", i: spot }, amount: paid || undefined, icon: paid ? "coin" : undefined, xp: WEEDS.xp }, "chop");
    play("right");
    speak(word);
  };

  const sow = (i: number, cropId: string) => {
    const c = cropById(cropId)!;
    if (!canPlant(farm, i, cropId) || !pay(c.seedCost)) return;
    change((f) => plant(f, i, cropId, clock()));
    fx({ kind: "plant", at: { kind: "plot", i } }, "plant");
    tick("plant");
    setDialog(null);
  };

  const startWater = (i: number, who: number | null = null) => {
    if (!canWater(farm, i, clock())) return;
    setWaterWho(who);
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
    setAsks((a) => a.filter((x) => x.plot !== i));
    practice("words", right, quiz.word.w);
    if (right) {
      play("right");
      fx({ kind: "water", at: { kind: "plot", i } }, "water");
      tick("water");
    } else play("wrong");
  };

  const tapPen = (i: number) => {
    const p = farm.pens[i];
    const stage = penStage(p, clock());
    if (stage === "empty") setDialog({ kind: "animal", pen: i });
    if (stage === "producing" || (stage === "hungry" && !canFeed(farm, i, clock()))) setDialog({ kind: "pen", i });
    if (stage === "hungry" && canFeed(farm, i, clock())) {
      change((f) => feed(f, i, clock()));
      fx({ kind: "feed", at: { kind: "pen", i } }, "plant");
      tick("feed");
    }
    if (stage === "ready") {
      const r = collect(farm, i, clock());
      if (!r) return;
      fx({ kind: "collect", at: { kind: "pen", i }, amount: 1, icon: r.item, xp: r.xp }, "pop");
      change(() => r.farm);
      tick("harvest");
    }
  };

  const buyAnimal = (id: string, pen?: number) => {
    const a = animalById(id)!;
    const target = pen ?? farm.pens.findIndex((p) => !p.animal && !!p.water === !!a.water);
    if (target < 0) return toast(a.water ? "Hết ao trống. Đào thêm ao ở mục Đất & chuồng." : "Hết chuồng trống. Mở thêm chuồng ở mục Đất & chuồng.");
    if (!canBuyAnimal(farm, target, id) || !pay(a.cost)) return;
    change((f) => placeAnimal(f, target, id, clock()));
    fx({ kind: "buy", at: { kind: "pen", i: target } }, "buy");
    toast(
      a.water
        ? `${a.emoji} Đã thả ${a.en} (${a.vi}) xuống ao! Nhớ cho ăn ${ITEMS[a.eats].vi}. Cá ở 1 ngày: bấm vào ao, trả lời tiếng Anh để thêm giờ.`
        : `${a.emoji} Chào mừng ${a.en} (${a.vi}) đến nông trại! Nhớ cho ăn ${ITEMS[a.eats].vi}. ${a.en} ở 1 ngày: bấm vào chuồng, trả lời tiếng Anh để thêm giờ.`,
    );
    setDialog(null);
  };

  /** the market stall: the shop, open on selling */
  const openStall = () => {
    setTab("sell");
    setDialog({ kind: "shop" });
  };
  /** sells goods at the stall, no more than today's farm pay still allows, and says what went in English */
  const sellItem = (item: string, n: number) => {
    const room = farmCap - farmToday;
    if (room <= 0) return;
    const q = Math.min(n, Math.max(1, Math.floor(room / sellPrice(item))));
    const r = sellGoods(farm, item, q);
    if (!r) return;
    change(() => r.farm);
    const paid = progress.farmEarn(r.coins, "Bán nông sản ở nông trại");
    fx({ kind: "deliver", at: { kind: "shop", i: 0 }, amount: paid || undefined, icon: "coin" }, "coin");
    speak(`${NUMBERS_EN[r.qty] ?? r.qty} ${r.qty === 1 ? ITEMS[item].en : ITEMS[item].plural}`);
    toast(`🏪 Đã bán ${r.qty} ${ITEMS[item].vi}: +${paid} xu`);
  };

  /** hands an order over; a fitting reply to its customer adds a little XP */
  const sendOrder = (slot: number, talked = false) => {
    if (!canDeliver(farm, slot)) return;
    const r = deliver(farm, slot, clock());
    if (!r) return;
    change(() => (talked ? addTalkXp(r.farm) : r.farm));
    const xp = r.xp + (talked ? TALK_XP.give : 0);
    const paid = progress.farmEarn(r.coins);
    fx({ kind: "deliver", at: { kind: "npc", i: slot }, amount: paid || undefined, icon: "coin", xp }, "coin");
    tick("deliver");
    toast(
      paid === r.coins
        ? `Đã giao hàng: +${paid} xu · +${xp} XP`
        : paid > 0
          ? `Đã giao hàng: +${paid} xu (chạm mức ${farmCap} xu hôm nay) · +${xp} XP`
          : `Đã giao hàng: +${xp} XP. Hôm nay đã nhận đủ ${farmCap} xu từ nông trại${boosted ? ", mai nhận tiếp nhé." : `. Học đủ mục tiêu hôm nay để nâng lên ${farmCap * POINTS.studyBoost} xu.`}`,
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
    // a greeting first, unless the order already starts with one ("Hello! We're planning…")
    const greeting = /^(hi|hello|hey|good (morning|afternoon|evening))\b/i.test(text.en) ? { en: "", vi: "" } : pickOne(GREETINGS);
    setTalk({ slot, orderId: o.id, from: text.from, greeting, order: { en: text.en, vi: text.vi }, lines: o.lines, choices, tried: [], answer: null, done: false });
    setDialog({ kind: "talk" });
    speak(`${greeting.en} ${text.en}`.trim());
  };

  const pickReply = (k: number) => {
    if (!talk || talk.done || talk.tried.includes(k)) return;
    const c = talk.choices[k];
    const tried = [...talk.tried, k];
    // the order may have gone meanwhile (handed over from the board)
    const still = farm.slots[talk.slot]?.order?.id === talk.orderId;
    let answer = pickOne(NPC_CONFUSED);
    let done = false;
    play(c.ok ? "right" : "wrong");
    practice("work", c.ok);
    if (c.ok && still && c.act === "give") {
      tick("talk");
      sendOrder(talk.slot, true);
      answer = pickOne(NPC_THANKS);
      done = true;
    } else if (c.ok && c.act === "later") {
      const r = askToWait(farm, talk.slot);
      if (r.xp) {
        tick("talk");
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
    fx({ kind: "buy" }, "buy");
    toast("Đã mở thêm 3 ô đất.");
  };
  const buyPens = () => {
    const price = nextPenPrice(farm);
    if (price === null || !pay(price)) return;
    change(addPens);
    fx({ kind: "buy" }, "buy");
    toast("Đã dựng thêm 2 chuồng.");
  };
  const buyPonds = () => {
    const price = nextPondPrice(farm);
    if (price === null || !pay(price)) return;
    change(addPonds);
    fx({ kind: "buy" }, "buy");
    toast("Đã đào thêm 2 ao cá. Thả cá giống vào ao để nuôi.");
  };
  /* ---- the village */

  /**
   * talks to a villager: a farm villager asks if there is something special to do (or says hello on moving in), an
   * orchard villager says how the picking goes; then a way to send them to work, or home, is offered in English
   */
  const openVillager = (i: number, hello = false) => {
    const who = VILLAGERS[i];
    if (!who || (!isBuilt(farm, i) && !hello)) return;
    const row = HOUSES[i].row;
    const orchard = row === "orchard";
    const ripe = Array.from({ length: TREE_COUNT }, (_, k) => treeStage(farm, k, clock())).includes("ready");
    const home = jobOf(farm, i) === "rest";
    const at = clock();
    // at night a villager at work has gone to bed: asked kindly, they work one more hour
    const night = !hello && !home && !dayTime(at);
    const ask = night && canAskLate(farm, i, at);
    const line = night
      ? NIGHT_LINES[ask ? "asleep" : lateUntil(farm, i, at) > at ? "late" : "tired"]
      : hello
      ? who.hello
      : home
        ? pickOne(VILLAGER_ASK.rest)
        : orchard
          ? PICKER_LINES[ripe ? "busy" : "wait"]
          : row === "garden"
            ? GARDENER_LINES[farm.debris.length ? "busy" : "wait"]
            : pickOne(VILLAGER_ASK.work);
    // work and home, each said one way or another: the learner reads which is which
    const options = shuffled<JobOption>(
      ask
        ? (["overtime", "night"] as const).map((job) => ({ job, ...pickOne(NIGHT_WORDS[job].say) }))
        : jobsFor(i).map((job) => ({ job, ...pickOne(JOB_LINES[job].say) })),
      rand,
    );
    setVtalk({ i, line, options, picked: null });
    setDialog({ kind: "villager" });
    speak(line.en);
  };
  /** where villager i is in their day, now */
  const dutyOf = (i: number): Duty => (dayTime(now) ? "day" : onDuty(farm, i, now) ? "late" : "asleep");
  const pickJob = (k: number) => {
    if (!vtalk) return;
    const o = vtalk.options[k];
    const job = o.job;
    if (job === "overtime") change((f) => askLate(f, vtalk.i, clock()));
    else if (job !== "night") change((f) => setJob(f, vtalk.i, job));
    setVtalk({ ...vtalk, picked: k });
    play("right");
    speak(wordsOf(job).reply.en);
  };
  const build = (i: number) => {
    const h = houseOffer(farm, i);
    if (!h || !h.open || !pay(h.price)) return;
    change((f) => buildHouse(f, h.i));
    fx({ kind: "buy", at: { kind: "house", i: h.i } }, "buy");
    const name = VILLAGERS[h.i].name;
    toast(
      h.row === "orchard"
        ? `🏡 Đã xây nhà vườn cho ${name}! ${name} sẽ hái quả chín trong vườn.`
        : h.row === "garden"
          ? `🏡 Đã xây nhà cho ${name}! ${name} sẽ nhổ cỏ, dọn đá và chặt cây mọc hoang, gỗ đá xếp cạnh nhà.`
          : `🏡 Đã xây nhà cho ${name}! ${name} sẽ tự làm mọi việc ở nông trại.`,
    );
    openVillager(h.i, true);
  };
  /** the villagers cannot buy seeds: the learner is told to earn some coins */
  const seedBroke = outOfSeedMoney(farm, coins, now);
  /** the oldest question still waiting: its villager asks the watering word */
  const liveAsks = asks.filter((a) => canWater(farm, a.plot, now));
  const answerAsk = () => {
    const a = liveAsks[0];
    if (a) startWater(a.plot, a.who);
  };
  /** what the map's villagers do: plan the next piece of work, and do it on arrival (the latest of these, made after
   * each render and read through a ref, behind hooks that stay the same object) */
  const villageRef = useRef<VillageHooks | null>(null);
  useEffect(() => {
    villageRef.current = {
      plan: (i, taken, at) => {
        const job = jobOf(farm, i);
        // at home when told, and at night (unless asked for an hour more)
        if (!isBuilt(farm, i) || job === "rest" || !onDuty(farm, i, clock())) return null;
        const spot = (w: Work) => {
          if (w.kind === "pick") return Math.hypot(ORCHARD_TREES[w.tree].x - at.x, ORCHARD_TREES[w.tree].y - at.y);
          if (w.kind === "clear") return Math.hypot((DEBRIS_SPOTS[w.spot]?.x ?? 0) - at.x, (DEBRIS_SPOTS[w.spot]?.y ?? 0) - at.y);
          const r = "plot" in w ? plotRect(w.plot) : penRect(farm.pens, w.pen);
          return Math.hypot(r.x + r.w / 2 - at.x, r.y + r.h / 2 - at.y);
        };
        return nextWork(farm, job, clock(), { taken, coins, near: spot });
      },
      work: (i, w) => {
        const at = clock();
        if (w.kind === "water") {
          // the word is the learner's to answer: the villager brings it, and goes on with other work
          if (canWater(farm, w.plot, at) && !liveAsks.some((a) => a.plot === w.plot)) setAsks((a) => [...a.filter((x) => x.plot !== w.plot), { plot: w.plot, who: i }]);
          return;
        }
        const r = doWork(farm, w, at, coins);
        if (!r) return;
        if (r.cost && !progress.farmSpend(r.cost)) return;
        change((f) => doWork(f, w, at, Infinity)?.farm ?? f);
        if (w.kind === "harvest") fx({ kind: "harvest", at: { kind: "plot", i: w.plot }, amount: r.qty, icon: r.item });
        else if (w.kind === "plant") fx({ kind: "plant", at: { kind: "plot", i: w.plot } });
        else if (w.kind === "pick") fx({ kind: "harvest", at: { kind: "tree", i: w.tree }, amount: r.qty, icon: r.item });
        else if (w.kind === "clear") fx({ kind: "chop", at: { kind: "debris", i: w.spot }, amount: r.qty || undefined, icon: r.item });
        else if (w.kind === "collect") fx({ kind: "collect", at: { kind: "pen", i: w.pen }, amount: 1, icon: r.item });
        else if (w.kind === "buy") {
          const a = animalById(w.animal)!;
          const name = VILLAGERS[i].name;
          fx({ kind: "buy", at: { kind: "pen", i: w.pen } }, "buy");
          toast(`${a.emoji} ${name} đã mua một con ${a.vi} (-${a.cost} xu): ${name} bought a ${a.en}.`);
          speak(`${name} bought a ${a.en}.`);
        }
        else fx({ kind: "feed", at: { kind: "pen", i: w.pen } });
      },
    };
  });
  const villageHooks = useMemo<VillageHooks>(() => ({ plan: (...a) => villageRef.current?.plan(...a) ?? null, work: (...a) => villageRef.current?.work(...a) }), []);
  const askPlots = liveAsks.map((a) => a.plot);

  const buyDecor = (id: string) => {
    const d = decorById(id)!;
    if (!canBuyDecor(farm, id) || !pay(d.cost)) return;
    change((f) => addDecor(f, id));
    fx({ kind: "buy" }, "buy");
    toast(`${d.emoji} Đã thêm ${d.vi} vào nông trại.`);
  };

  /** back from the Monster Wood: farm XP for the waves cleared, and a word on the coins */
  const leaveWood = (r: BattleResult) => {
    setPlace("farm");
    setKit(readKit());
    setBack("wood");
    if (r.waves > 0) change((f) => ({ ...f, xp: f.xp + r.waves * 2 }));
    const short = r.picked > r.coins ? ` (hôm nay đã nhận đủ ${woodCap} xu từ rừng${boosted ? "" : `, học đủ mục tiêu để nâng lên ${woodCap * POINTS.studyBoost}`})` : "";
    if (r.picked > 0 || r.waves > 0)
      toast(`⚔️ Về từ Rừng Quái Vật: +${r.coins} xu${short} · qua ${r.waves} đợt${r.waves ? ` · +${r.waves * 2} XP` : ""}`);
  };

  /** back from the race track, with a word on a bet paid on the way out */
  const leaveRace = (note?: string) => {
    setPlace("farm");
    setBack("race");
    if (note) toast(note);
  };
  /** builds the race track by the road */
  /* ---- the pet shop */
  const buyPetNow = (kind: string, name: string) => {
    const p = petById(kind);
    if (!p || !canBuyPet(farm, kind) || !pay(p.price)) return;
    change((f) => buyPet(f, kind, name, clock()));
    fx({ kind: "buy" }, "buy");
    setDialog(null);
    speak(`Hello, ${name}!`);
    const said = learn([`pet:${kind}`]);
    toast(`${p.emoji} Chào mừng ${name}! Ở với bạn 1 ngày · mỗi câu tiếng Anh đúng +${PET_TIME.add / 60_000} phút`);
    if (said) window.setTimeout(() => toast(said), 400);
  };
  /** a pet whose time ran out, brought home again for its price, its name and hearts kept */
  const bringBackNow = (i: number) => {
    const pet = farm.pets[i];
    const p = pet && petById(pet.kind);
    if (!p || !canBringBack(farm, i) || !pay(p.price)) return;
    change((f) => bringBack(f, i, clock()));
    fx({ kind: "buy" }, "buy");
    setDialog(null);
    speak(`Welcome back, ${pet.name}!`);
    toast(`${p.emoji} ${pet.name} đã về nhà! +1 ngày bên bạn`);
  };
  /** an English answer while playing with a pet: a right one gives it ten more minutes */
  const petTime = (i: number, word: string, right: boolean) => {
    practice("words", right, word);
    if (!right) return play("wrong");
    updateFarm((f) => addPetTime(f, i, clock()));
    play("right");
  };
  /** an English answer at a pen: a right one keeps the animal ten more minutes */
  const penTime = (i: number, word: string, right: boolean) => {
    practice("words", right, word);
    if (!right) return play("wrong");
    updateFarm((f) => addPenTime(f, i, clock()));
    play("right");
  };
  // the animals' and pets' clocks: started for those from before; one whose day is over leaves
  const petWarned = useRef(new Set<string>());
  useEffect(() => {
    if (!ready) return;
    const r = tickPets(farm, now);
    const pens = tickPens(r.farm, now);
    if (pens.farm !== farm) updateFarm((f) => tickPens(tickPets(f, now).farm, now).farm);
    // at most two lines, after the welcome back: who has left, and who is in their last two hours
    const left: string[] = [];
    if (pens.gone.length) {
      const names = pens.gone.map((g) => { const a = animalById(g.animal); return a ? `${a.emoji} ${a.en}` : g.animal; }).join(", ");
      const kept = pens.gone.filter((g) => g.item).map((g) => ITEMS[g.item!]?.emoji ?? "").join("");
      left.push(`👋 ${names} đã rời trại (hết 1 ngày) · mua lại ở Shop${kept ? ` · ${kept} vào kho` : ""}`);
    }
    for (const p of r.gone) left.push(`😢 ${p.name} đã về Pet shop · đón về ${petById(p.kind)?.price ?? 0} xu`);
    const low: string[] = [];
    const out = r.farm.pets[r.farm.petOut];
    if (out && !petWarned.current.has(`pet:${out.kind}:${out.until}`) && petTimeLeft(out, now) < PET_TIME.warn) {
      petWarned.current.add(`pet:${out.kind}:${out.until}`);
      low.push(out.name);
    }
    const lowPens = pens.farm.pens.map((p, i) => ({ p, i })).filter(({ p, i }) => p.animal && !petWarned.current.has(`pen:${i}:${p.until}`) && penTimeLeft(p, now) < ANIMAL_TIME.warn);
    for (const { p, i } of lowPens) petWarned.current.add(`pen:${i}:${p.until}`);
    if (lowPens.length === 1) low.push(`${animalById(lowPens[0].p.animal!)?.emoji ?? ""} ${animalById(lowPens[0].p.animal!)?.en ?? ""}`);
    else if (lowPens.length) low.push(`${lowPens.length} vật nuôi`);
    // the weeds come up: said once a visit, when there are some
    const weeds = dueWeeds(farm, now).length;
    if (weeds && !petWarned.current.has("weeds")) {
      petWarned.current.add("weeds");
      left.push(`🌿 ${weeds} cỏ từ vựng mọc lên · nhớ đúng nghĩa để nhổ (+${WEEDS.coins} xu)`);
    }
    const lines = [left.join(" · "), low.length ? `⏳ ${low.join(", ")} sắp đi (dưới ${PET_TIME.warn / 3600_000} giờ) · bấm vào, trả lời đúng +${PET_TIME.add / 60_000} phút` : ""].filter(Boolean);
    lines.forEach((line, k) => window.setTimeout(() => toast(line), 1500 + k * 400));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on the clock, not on every change of the farm
  }, [ready, now]);
  /** a pet to play with: it comes out for a walk, so the trick is seen on the map */
  const playPet = (i: number) => {
    if (!farm.pets[i]) return;
    if (farm.petOut !== i) change((f) => setPetOut(f, i));
    setDialog({ kind: "pet", i });
  };
  const petRight = (i: number, trick: PetTrick) => {
    const pet = farm.pets[i];
    const kind = pet && petById(pet.kind);
    if (!kind) return;
    const r = doTrick(farm, i, todayKey());
    change(() => addPetTime(r.farm, i, clock()));
    setDialog(null);
    setPetShow({ at: performance.now(), move: trick.move, hearts: r.rewarded });
    play("right");
    speak(`${trick.en} ... ${kind.praise}`);
    toast(`${kind.emoji} "${trick.en}" ${pet.name} làm ngay! ${kind.praise}${r.rewarded ? ` +${PET_LOVE.trick} ❤️ · +${r.xp} XP` : ""} · +${PET_TIME.add / 60_000} phút ⏳`);
  };
  const petWrong = () => {
    play("wrong");
    setPetShow({ at: performance.now(), move: null, hearts: false });
  };


  /** a fish landed at the lake: counted, into the notebook, towards the day's tasks */
  const landCatch = (fish: Fish, size?: number) => {
    change((f) => landFish(f, fish, size));
    const said = learn([`fish:${fish.id}`]);
    if (said) toast(said);
    tick("fish");
  };
  const catchFish = (fish: Fish) => {
    landCatch(fish);
    fx({ kind: "fish", at: { kind: "lake", i: 0 }, amount: 1, xp: fish.xp });
  };

  /* ---- a trip to the jetty on the map: cast, wait, strike, then the word lands the fish */
  const [trip, setTrip] = useState<FishTrip | null>(null);
  // the clock of study runs while English is on screen (a word to water, a customer, the office, a fish on the
  // line...), not while farming
  useStudyTimer((!!dialog && ENGLISH_DIALOGS.has(dialog.kind)) || trip?.phase === "hooked");
  const tripRef = useRef<FishTrip | null>(null);
  const tripTimers = useRef<number[]>([]);
  const tripId = useRef(0);
  useEffect(() => () => tripTimers.current.forEach((k) => window.clearTimeout(k)), []);
  const putTrip = (next: FishTrip | null) => {
    tripRef.current = next;
    setTrip(next);
  };
  const later = (ms: number, f: () => void) => {
    tripTimers.current.push(window.setTimeout(f, ms));
  };
  /** whether the trip is still the one a timer was set for (and in the phase it expects) */
  const still = (id: number, phase?: FishTrip["phase"]) => tripRef.current?.id === id && (!phase || tripRef.current.phase === phase);
  const stopTrip = () => {
    tripTimers.current.forEach((k) => window.clearTimeout(k));
    tripTimers.current = [];
    if (tripRef.current) putTrip(null);
  };
  const startCast = () => {
    if (!makeCast(pool, rand)) return toast("Cần thêm từ để câu cá: học thêm vài từ trước nhé.");
    stopTrip();
    const id = ++tripId.current;
    const t0 = performance.now();
    const plan = planCast(rand, t0);
    putTrip({ id, phase: "cast", since: t0, ...plan });
    play("tap");
    later(CAST_MS, () => {
      if (!still(id, "cast")) return;
      play("splash");
      putTrip({ ...tripRef.current!, phase: "wait", since: performance.now() });
    });
    later(plan.biteAt - t0, () => {
      if (!still(id, "wait")) return;
      play("bite");
      putTrip({ ...tripRef.current!, phase: "bite", since: performance.now() });
    });
    later(plan.biteAt - t0 + HOOK_MS, () => {
      if (!still(id, "bite")) return;
      putTrip({ ...tripRef.current!, phase: "lost", why: "slow", since: performance.now() });
    });
  };
  /** the float went under and the player struck: the fish is on, and the word is said */
  const strike = () => {
    const tr = tripRef.current;
    if (!tr || tr.phase !== "bite") return;
    const c = makeCast(pool, rand);
    if (!c) return stopTrip();
    const t0 = performance.now();
    putTrip({ ...tr, phase: "hooked", since: t0, cast: c, ends: t0 + FIGHT_MS });
    play("pop");
    speak(c.word);
    later(FIGHT_MS, () => {
      if (!still(tr.id, "hooked")) return;
      play("wrong");
      speak(c.word);
      putTrip({ ...tripRef.current!, phase: "lost", why: "time", since: performance.now() });
      fx({ kind: "miss", at: { kind: "lake", i: 0 } });
    });
  };
  const pickWord = (o: string) => {
    const tr = tripRef.current;
    if (!tr || tr.phase !== "hooked" || !tr.cast) return;
    const t0 = performance.now();
    if (o.toLowerCase() === tr.cast.word.toLowerCase()) {
      const fish = rollFish(rand);
      const size = fishSize(fish, ((tr.ends ?? t0) - t0) / FIGHT_MS, rand);
      const best = farm.fishBest[fish.id] ?? 0;
      putTrip({ ...tr, phase: "reel", since: t0, fish, size, record: best > 0 && size > best, first: !farm.fish[fish.id] });
      play("right");
      practice("listen", true, tr.cast.word);
      landCatch(fish, size);
      later(REEL_MS, () => {
        fx({ kind: "fish", at: { kind: "lake", i: 0 }, amount: 1, xp: fish.xp });
        if (still(tr.id, "reel")) putTrip({ ...tripRef.current!, phase: "show", since: performance.now() });
      });
    } else {
      play("wrong");
      practice("listen", false, tr.cast.word);
      speak(tr.cast.word);
      putTrip({ ...tr, phase: "lost", why: "wrong", picked: o, since: t0 });
      fx({ kind: "miss", at: { kind: "lake", i: 0 } });
    }
  };

  const claim = (i: number) => {
    const r = claimQuest(farm, i, todayKey());
    if (!r) return;
    change(() => r.farm);
    play("coin");
    emitFx({ kind: "buy", xp: r.xp });
  };
  /** an office message answered right: farm XP, coins as points (within the office's daily pot), the day's task */
  const answerOfficeNow = (id: string, first: boolean) => {
    const r = answerOffice(farm, todayKey(), id, first);
    if (!r) return;
    practice("work", true);
    play("right");
    change(() => r.farm);
    const paid = progress.officeEarn(r.coins);
    tick("office");
    emitFx({ kind: "buy", xp: r.xp });
    toast(`💼 ${first ? "Trả lời chuẩn!" : "Đã xong việc."} ${paid ? `+${paid} xu · ` : ""}+${r.xp} XP`);
  };
  /** a line heard or said in the meeting room: like an office answer, counted towards the day's meeting task */
  const payMeeting = (r: { farm: FarmState; coins: number; xp: number }, say: string) => {
    play("right");
    change(() => r.farm);
    const paid = progress.officeEarn(r.coins);
    tick("meeting");
    emitFx({ kind: "buy", xp: r.xp });
    toast(`${say} ${paid ? `+${paid} xu · ` : ""}+${r.xp} XP`);
  };
  const chest = () => {
    const r = openChest(farm, todayKey());
    if (!r) return;
    change(() => r.farm);
    const paid = progress.farmEarn(r.points);
    play("level");
    emitFx({ kind: "level" });
    toast(`🎁 Mở rương: ${paid ? `+${paid} xu · ` : ""}+${r.xp} XP`);
  };

  /** a milestone claimed: its coins once, or a streak freeze (coins when the learner holds the most freezes) */
  const claimGoal = (id: string) => {
    const r = claimMilestone(farm, id);
    if (!r) return;
    updateFarm(() => r.farm);
    const freeze = progress.farmPrize(`milestone:${id}`, r.m.reward.coins, `Thành tích: ${r.m.en}`, r.m.reward.freeze);
    play("level");
    emitFx({ kind: "level" });
    toast(freeze ? `${r.m.emoji} ${r.m.en}: +1 🧊 thẻ giữ chuỗi` : `${r.m.emoji} ${r.m.en}: +${r.m.reward.coins} xu`);
  };

  /** the day's letter opened: its gift paid the first time */
  const openLetter = () => {
    const day = todayKey();
    const next = openMail(mail, day);
    if (next !== mail) setMail(next);
    if (!mailOn(mail, day).opened) {
      progress.farmPrize(`mail:${day}`, MAIL.gift, "Mailbox letter");
      play("coin");
    }
    setDialog({ kind: "mail" });
  };
  /** the letter's question answered: a right first answer pays a little more */
  const answerLetter = (pick: number) => {
    const day = todayKey();
    const next = answerMail(mail, day, pick);
    if (next === mail || next.answered === null) return;
    setMail(next);
    if (next.answered) {
      progress.farmPrize(`mail:${day}:a`, MAIL.answer, "Mailbox question");
      play("right");
    } else play("wrong");
  };

  /** a dish put on the stove, its goods taken from the barn */
  const cookNow = (id: string) => {
    const r = recipeById(id);
    const next = r && cook(farm, id, lp.level, clock());
    if (!r || !next) return;
    change(() => next);
    play("plant");
    const w = ITEMS[r.dish].dish!;
    speak(`Let's make ${w.en}!`);
    toast(`🍳 ${ITEMS[r.dish].emoji} ${cap(w.en)} đang nấu · xong sau ${r.minutes} phút`);
  };
  /** the cook's helper answered: a right verb, the dish done sooner */
  const answerPotNow = (i: number, word: string) => {
    const p = farm.kitchen.pots[i];
    const r = p && recipeById(p.recipe);
    if (!r) return;
    const right = word === r.gap.word;
    const next = answerPot(farm, i, right, clock());
    if (!next) return;
    updateFarm(() => next);
    practice("words", right, right ? undefined : r.gap.word.toLowerCase());
    play(right ? "right" : "wrong");
    speak(r.steps[r.gap.step].en);
  };
  /** a done dish taken off the stove into the barn */
  const takeDishNow = (i: number) => {
    const r = takeDish(farm, i, clock());
    if (!r) return;
    change(() => r.farm);
    fx({ kind: "level" }, "pop");
    const d = ITEMS[r.dish];
    speak(d.dish!.en);
    toast(`${d.emoji} +1 ${cap(d.dish!.en)} vào kho · +${r.xp} XP · bán hoặc giao đơn được ${d.value} xu`);
  };
  const buyPotNow = () => {
    const price = potPrice(farm);
    if (price === null || !pay(price)) return;
    change((f) => addPot(f) ?? f);
    fx({ kind: "buy" }, "buy");
    toast("🍲 Thêm một nồi trên bếp!");
  };

  /** a festival gift opened: its coins, and the word in it said */
  const openGiftNow = (k: number) => {
    const day = dayOf(clock());
    const next = openGift(farm, day, k);
    if (!next) return;
    updateFarm(() => next);
    progress.farmPrize(`gift:${day}:${k}`, FESTIVAL.open, "Festival gift");
    fx({ kind: "level" }, "coin");
    speak(giftWord(day, k).en);
    if (giftsOpened(next, day) === FESTIVAL.gifts) {
      progress.farmPrize(`gift:${day}:all`, FESTIVAL.all, "Festival gifts: all found");
      window.setTimeout(() => toast(`🎁 All gifts found! +${FESTIVAL.all} xu · Tìm đủ ${FESTIVAL.gifts} hộp quà hôm nay`), 300);
    }
    setDialog({ kind: "gift", k, day });
  };
  /** a gift's question answered: a right first answer pays a little more */
  const answerGiftNow = (k: number, day: string, pick: string) => {
    const r = answerGift(farm, day, k, pick);
    if (!r) return;
    updateFarm(() => r.farm);
    practice("words", r.right);
    if (r.right) {
      progress.farmPrize(`gift:${day}:${k}:a`, FESTIVAL.right, "Festival gift question");
      play("right");
    } else play("wrong");
  };

  /** the bottle on the shore opened: the day's treasure map, its clue on a place that can be dug today */
  const openBottleNow = () => {
    const day = dayOf(clock());
    const clue = clueOf(day, (c) => placeClear(farm, c.place));
    const next = openBottle(farm, day, clue.id);
    if (!next) return;
    updateFarm(() => next);
    play("splash");
    setDialog({ kind: "treasure" });
  };
  /** the treasure dug up where the map said */
  const digNow = () => {
    const day = dayOf(clock());
    const r = digTreasure(farm, day);
    if (!r) return;
    change(() => r.farm);
    progress.farmPrize(`treasure:${day}`, r.coins, "Treasure hunt");
    fx({ kind: "level" }, "chop");
    window.setTimeout(() => play("coin"), 250);
    speak("You found the treasure!");
    toast(`💰 Treasure! +${r.coins} xu · +${r.xp} XP${r.english ? " · đọc bản đồ bằng tiếng Anh 👏" : ""}`);
    setDialog({ kind: "treasure" });
  };

  /** a find picked up in one of the lands: into the barn, a little XP */
  const forageNow = (i: number) => {
    const { id, spot } = fromFindTarget(i);
    const day = dayOf(clock());
    const r = pickFind(farm, id, spot, day);
    if (!r) return;
    change(() => r.farm);
    const it = ITEMS[r.item];
    fx({ kind: "collect", at: { kind: "forage", i }, amount: 1, icon: r.item, xp: 1 }, "pop");
    speak(`A ${it.en}!`);
    const left = findsLeft(r.farm, id, day).length;
    toast(`${it.emoji} ${it.en} · ${it.vi} → kho${left ? ` · còn ${left} món ở ${placeOf(id).vi}` : ` · đã nhặt hết hôm nay ở ${placeOf(id).vi}, mai quay lại nhé`}`);
  };

  /** a mount bought at the pet shop: the farmer gets on at once */
  const buyMountNow = (id: string) => {
    const m = mountById(id);
    if (!m || !buyMount(farm, id, lp.level) || !pay(m.price)) return;
    change((f) => buyMount(f, id, lp.level) ?? f);
    fx({ kind: "buy" }, "buy");
    speak(`A ${m.en}! ${(m.fly ? FLY : RIDE).on.en}`);
    toast(
      m.fly
        ? `${m.emoji} Bạn có ${m.en} · ${m.vi}! Bay nhanh x${m.speed}, qua hồ và mái nhà · nút ${m.emoji} (phím R) để cất/hạ cánh`
        : `${m.emoji} Bạn có ${m.en} · ${m.vi}! Đi nhanh x${m.speed} · nút ${m.emoji} cạnh bản đồ (phím R) để lên/xuống`,
    );
  };
  /** on or off the mount: "Giddy up!" and "Whoa!" */
  const rideNow = () => {
    if (!farm.stable.pick) return;
    const on = !farm.stable.riding;
    const say = mountById(farm.stable.pick)?.fly ? FLY : RIDE;
    updateFarm(toggleRide);
    play(on ? "pop" : "tap");
    speak(on ? say.on.en : say.off.en);
  };
  const pickMountNow = (id: string) => {
    const next = pickMount(farm, id);
    if (!next) return;
    updateFarm(() => next);
    speak((mountById(id)?.fly ? FLY : RIDE).on.en);
  };

  /** what using a thing on the map does */
  const act = (t: Target) => {
    if (t.kind === "plot") tapPlot(t.i);
    else if (t.kind === "pen") tapPen(t.i);
    else if (t.kind === "shop") openStall();
    else if (t.kind === "home") setDialog({ kind: "kitchen" });
    else if (t.kind === "gift") openGiftNow(t.i);
    else if (t.kind === "bottle") openBottleNow();
    else if (t.kind === "dig") digNow();
    else if (t.kind === "forage") forageNow(t.i);
    else if (t.kind === "armory") {
      setKit(readKit());
      setDialog({ kind: "armory", smithy: t.i >= 1, tab: t.i === 2 ? "anvil" : "weapons" });
      speak(t.i === 2 ? "Strike while the iron is hot!" : t.i === 1 ? "Welcome to the smithy!" : "Welcome, hunter!");
    }
    else if (t.kind === "board") setDialog({ kind: "orders" });
    else if (t.kind === "mail") openLetter();
    else if (t.kind === "npc") startTalk(t.i);
    else if (t.kind === "villager") openVillager(t.i);
    else if (t.kind === "house") {
      if (isBuilt(farm, t.i)) openVillager(t.i);
      else setDialog({ kind: "house", i: t.i });
    }
    else if (t.kind === "tree") tapTree(t.i);
    else if (t.kind === "debris") tapDebris(t.i);
    else if (t.kind === "weed") {
      const w = weedSpots(farm, clock()).find((x) => x.spot === t.i);
      if (w && meanings.has(w.word)) setDialog({ kind: "weed", word: w.word, spot: t.i, box: farm.weeds.cards[w.word]?.box ?? 0 });
    }
    else if (t.kind === "petshop") setDialog({ kind: "petshop" });
    else if (t.kind === "office") {
      change((f) => withOffice(f, todayKey()));
      setDialog({ kind: "office" });
    }
    else if (t.kind === "gate") {
      stopTrip();
      setPlace("wood");
    } else if (t.kind === "track") {
      stopTrip();
      setPlace("race");
    } else if (t.kind === "game") {
      setDialog({ kind: "game", i: t.i });
    } else if (t.kind === "lake") {
      // on the map: cast, or strike when the float goes under
      const tr = tripRef.current;
      if (!tr || tr.phase === "show" || tr.phase === "lost") startCast();
      else if (tr.phase === "bite") strike();
    }
    else if (t.kind === "land" || t.kind === "pens" || t.kind === "ponds") {
      setTab("land");
      setDialog({ kind: "shop" });
    }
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
      if (stage === "empty") return { title: "Empty plot · Ô đất trống", action: "Sow · Gieo hạt" };
      const c = cropById(p.crop!)!;
      if (stage === "ready") return { title: `${c.emoji} ${c.en} · ${c.vi}: ready!`, action: "Harvest · Thu hoạch" };
      return { title: `${c.emoji} ${c.en} · ${c.vi}: ⏳ ${timeLeft(p.readyAt - at)}${p.watered ? " · watered 💧" : ""}`, action: p.watered ? null : "Water 💧 · Tưới" };
    }
    if (t.kind === "pen") {
      const p = farm.pens[t.i];
      const stage = penStage(p, at);
      if (stage === "empty") return p.water ? { title: "Empty pond · Ao cá trống", action: "Stock fish · Thả cá" } : { title: "Empty pen · Chuồng trống", action: "Buy animals · Mua" };
      const a = animalById(p.animal!)!;
      const food = ITEMS[a.eats];
      const product = ITEMS[a.gives];
      const life = penTimeLeft(p, at);
      const lowLife = life < ANIMAL_TIME.warn ? ` · leaves 👋 ${timeLeft(life)}` : "";
      if (stage === "hungry")
        return (farm.barn[a.eats] ?? 0) > 0
          ? { title: `${a.emoji} ${a.en} · ${a.vi}: hungry · đói${lowLife}`, action: `Feed 1 ${food.emoji} · Cho ăn` }
          : { title: `${a.emoji} ${a.en} is hungry: grow ${food.emoji} ${food.en} · cần ${food.vi}${lowLife}`, action: "More time ⌛ · Thêm giờ" };
      if (stage === "producing") return { title: `${a.emoji} ${a.en}: ${product.emoji} ⏳ ${timeLeft(p.readyAt! - at)}${lowLife}`, action: "More time ⌛ · Thêm giờ" };
      return p.water
        ? { title: `${product.emoji} ${product.en} · ${product.vi}: grown!`, action: "Pull the net · Kéo lưới" }
        : { title: `${product.emoji} ${product.en} · ${product.vi}: ready!`, action: "Collect · Thu" };
    }
    if (t.kind === "bottle") return { title: "🍾 A bottle on the shore · Chai thư dạt vào bờ", action: "Open · Mở chai" };
    if (t.kind === "dig") return { title: "⛏️ The ground looks soft here · Đất ở đây hơi xốp", action: "Dig · Đào" };
    if (t.kind === "forage") {
      const { id, spot } = fromFindTarget(t.i);
      const x = findsLeft(farm, id, dayOf(clock())).find((k) => k.spot === spot);
      const it = x && ITEMS[x.item];
      return { title: it ? `${it.emoji} ${it.en} · ${it.vi}` : "✨ Something here · Có gì đó", action: "Pick up · Nhặt" };
    }
    if (t.kind === "armory" && t.i === 2) return { title: "🔨 Anvil · Đe rèn", action: "Enhance · Đập đồ" };
    if (t.kind === "armory") return t.i === 1 ? { title: "⚔️ Smithy · Tiệm vũ khí", action: "Buy weapons · Mua vũ khí" } : { title: "⛺ Hunters' camp · Trại thợ săn", action: "Gear up · Mua trang bị" };
    if (t.kind === "exit") {
      const to = PLACES[t.i] ?? placeOf("farm");
      return { title: `${to.emoji} To ${to.en} · Đến ${to.vi}`, action: "Go · Đi" };
    }
    if (t.kind === "gift") return { title: "🎁 A gift · Một hộp quà Giáng sinh", action: "Open · Mở quà" };
    if (t.kind === "mail") return mailWaiting(mail, today) ? { title: "📬 Mailbox · Hộp thư: a new letter!", action: "Open · Mở thư" } : { title: "📭 Mailbox · Hộp thư: read today", action: "Read again · Đọc lại" };
    if (t.kind === "board") return { title: `📋 Order board · Bảng đơn hàng: ${farm.slots.filter((s) => s.order).length} waiting`, action: "Orders · Xem đơn" };
    if (t.kind === "barn") return { title: "🏚️ Barn · Nhà kho", action: "Go in · Vào kho" };
    if (t.kind === "door") return { title: "🚪 Door · Cửa ra", action: "Go out · Ra ngoài" };
    if (t.kind === "game") {
      const g = CASINO_GAMES[t.i];
      return { title: g ? `${g.emoji} ${g.en} · ${g.vi}` : "Casino", action: "Play · Chơi" };
    }
    if (t.kind === "casino") {
      return { title: "🎰 Casino: cards, dice, slots, a plane and more", action: "Go in · Vào" };
    }
    if (t.kind === "npc") {
      const o = farm.slots[t.i]?.order;
      if (!o) return { title: "Customer leaving · Khách đang đi", action: null };
      return {
        title: canDeliver(farm, t.i) ? `💬 ${orderText(o).from}: order ready, hand it over · giao được` : `💬 ${orderText(o).from} is waiting · đang chờ hàng`,
        action: "Talk · Nói chuyện",
      };
    }
    if (t.kind === "shelf") {
      const item = ITEMS[SHELF_ITEMS[t.i]];
      const n = farm.barn[item.id] ?? 0;
      // what the good is for: the animal that eats it and the orders that ask for it
      const eater = ANIMALS.find((a) => a.eats === item.id);
      const wanted = farm.slots.flatMap((s) => (s.order ? s.order.lines.filter((l) => l.item === item.id).map((l) => `${orderText(s.order!).from} needs ${l.qty}`) : []));
      const uses = [eater ? `${eater.emoji} ${eater.en} eats this` : null, ...wanted].filter(Boolean).join(" · ");
      const name = `${item.emoji} ${n === 1 ? item.en : item.plural} · ${item.vi}`;
      return {
        title: `${name}: ${n > 0 ? `${n} in stock` : "none yet · chưa có"}${uses ? `. ${uses}` : ""}`,
        action: "🔊 Listen · Nghe",
      };
    }
    if (t.kind === "tree") {
      const fruit = fruitOfTree(t.i);
      const stage = treeStage(farm, t.i, at);
      const name = `${fruit.emoji} ${fruit.en} · ${fruit.vi}`;
      if (stage === "locked") return { title: `${name}: fruit from level ${fruit.unlock} · từ cấp ${fruit.unlock}`, action: null };
      if (stage === "growing") return { title: `${name}: still green · ⏳ ${timeLeft(farm.trees[t.i] - at)}`, action: null };
      return { title: `${name}: ripe!`, action: `Pick ${fruit.yield} · Hái quả` };
    }
    if (t.kind === "weed") {
      const w = weedSpots(farm, at).find((x) => x.spot === t.i);
      return w ? { title: `🌿 Word weed · Cỏ từ vựng: "${w.word}"`, action: "Remember · Nhớ nghĩa" } : { title: "All clear · Đã dọn sạch", action: null };
    }
    if (t.kind === "debris") {
      const d = debrisOn(farm, t.i);
      if (!d) return { title: "All clear · Đã dọn sạch", action: null };
      const info = DEBRIS[debrisKind(d, at)];
      const grows = d.kind === "sapling" && info.id === "sapling" ? ` · a big tree in ⏳ ${timeLeft(d.at + GARDEN.treeHours * 3_600_000 - at)}` : "";
      const gives = info.item ? ` · gives ${info.qty} ${ITEMS[info.item].emoji}` : "";
      const left = info.hits > 1 ? ` (${info.hits - d.hits} hits)` : "";
      return { title: `${info.emoji} ${info.en} · ${info.vi}${gives}${grows}`, action: `${info.verb.en}${left}` };
    }
    if (t.kind === "villager" || (t.kind === "house" && isBuilt(farm, t.i))) {
      const who = VILLAGERS[t.i];
      const told = jobOf(farm, t.i);
      const job = JOB_LINES[told];
      const ask = liveAsks.find((a) => a.who === t.i);
      const at = clock();
      const state = told === "rest" ? `${job.emoji} ${job.label}` : !dayTime(at) ? (onDuty(farm, t.i, at) ? "⏰ working late · làm thêm giờ" : "💤 asleep · đang ngủ") : `${job.emoji} ${job.label}`;
      return { title: `${t.kind === "house" ? "🏡 Home of" : "🧑‍🌾"} ${who.name} · ${state}${ask ? " · waiting for your word · chờ bạn trả lời" : ""}`, action: "Talk · Nói chuyện" };
    }
    if (t.kind === "house") {
      const h = houseOffer(farm, t.i);
      if (!h) return { title: "🏡 The village is full · Xóm đã đủ nhà", action: null };
      const why = !h.open ? ` · needs level ${h.unlock}` : coins < h.price ? ` (${h.price - coins} xu short)` : "";
      const what =
        h.row === "orchard"
          ? `an orchard house: ${VILLAGERS[h.i].name} will pick fruit · nhà vườn`
          : h.row === "garden"
            ? `a gardener's house: ${VILLAGERS[h.i].name} will clear weeds · nhà làm vườn`
            : `a cottage: ${VILLAGERS[h.i].name} will help out · nhà dân`;
      return { title: `🪧 Build ${what} · ${h.price} xu${why}`, action: "See · Xem nhà" };
    }
    if (t.kind === "shop") return { title: "🏪 Market · Sạp chợ: sell crops, buy animals, land and decor", action: "Go in · Vào sạp" };
    if (t.kind === "track") {
      return { title: "🏁 Race track · Trường đua: bet on the winner, 20 s a race", action: "Go in · Vào" };
    }
    if (t.kind === "petshop") {
      const out = farm.pets[farm.petOut];
      return { title: `🐾 Pet shop · Thú cưng: choose, name and walk a pet${out ? ` · ${out.name} is with you` : ""}`, action: "Go in · Vào" };
    }
    if (t.kind === "office") {
      const n = standLeft(farm, todayKey()) + officeLeft(farm, todayKey()) + meetingLeft(farm, todayKey());
      return { title: `💼 Dev Office · Văn phòng: stand-up, messages, listening and speaking${n ? ` · ${n} to do` : " · all done today"}`, action: "Go in · Vào" };
    }
    if (t.kind === "gate") return { title: "⚔️ Monster Wood · Rừng Quái Vật: fight with skills, win coins", action: "Enter · Vào rừng" };
    if (t.kind === "lake") {
      const p = trip?.phase;
      if (p === "cast" || p === "wait") return { title: "🎣 Wait for a bite… watch the float · chờ cá cắn", action: null };
      if (p === "bite") return { title: "❗ A bite! Strike now! · Giật cần ngay!", action: "Strike! · Giật!" };
      if (p === "hooked") return { title: "🐟 Hooked! Listen and pick the word · nghe và chọn từ", action: null };
      if (p === "reel") return { title: "🎉 Reeling in… · kéo lên nào", action: null };
      if (p === "show" && trip?.fish) return { title: `🎉 You caught a ${trip.fish.en} · ${trip.fish.vi} · ${trip.size} cm`, action: "Cast again · Câu tiếp" };
      if (p === "lost") return { title: "💨 It got away · Cá sổng mất rồi", action: "Cast again · Câu lại" };
      return { title: "🎣 Fishing pier · Cầu câu: cast, strike when the float sinks, then listen", action: "Cast · Thả câu" };
    }
    if (t.kind === "land") {
      const price = nextPlotPrice(farm) ?? 0;
      return { title: `🪧 Land for sale · Đất bán: 3 plots · ${price} xu${coins < price ? ` (${price - coins} xu short)` : ""}`, action: "See · Xem đất" };
    }
    if (t.kind === "pens") {
      const price = nextPenPrice(farm) ?? 0;
      return { title: `🪧 Room for pens · Chỗ dựng chuồng: 2 pens · ${price} xu${coins < price ? ` (${price - coins} xu short)` : ""}`, action: "See · Xem" };
    }
    if (t.kind === "ponds") {
      const price = nextPondPrice(farm) ?? 0;
      return { title: `🪧 Room for ponds · Chỗ đào ao: 2 fish ponds · ${price} xu${coins < price ? ` (${price - coins} xu short)` : ""}`, action: "See · Xem" };
    }
    const cooked = dishesReady(farm, at);
    return {
      title: cooked ? `🏠 Your house · Nhà của bạn: 🍳 ${cooked} dish${cooked > 1 ? "es" : ""} ready!` : "🏠 Your house · Nhà của bạn: kitchen",
      action: cooked ? "Take · Lấy món" : "Kitchen · Vào bếp",
    };
  };

  if (!ready) return <div className="clay h-[32rem] animate-pulse bg-card" aria-hidden />;

  // under the map (a screen too narrow for the side column) the orders sit side by side; in a column or a dialog, one under another
  const orderList = (wide = false) => (
    <ul className={`mt-4 grid gap-3 ${wide ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1" : ""}`}>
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

  const hint = nextStep(farm, now, coins, mailWaiting(mail, today));
  const house = nextHouse(farm, "street");
  const grove = nextHouse(farm, "orchard");
  const shed = nextHouse(farm, "garden");
  const building = dialog?.kind === "house" ? houseOffer(farm, dialog.i) : null;
  const q = farm.quests?.day === today ? farm.quests : null;
  const questsReady = q ? q.list.filter((x) => x.n >= x.goal && !x.claimed).length + (chestReady(farm, today) ? 1 : 0) : 0;
  const hud = (
    <FarmHud
      level={lp.level}
      title={titleOf(lp.level)}
      into={lp.into}
      need={lp.need}
      coins={coins}
      bump={coins}
      farmToday={farmToday}
      cap={farmCap}
      onEarn={() => openEarn()}
      quests={{
        done: q ? q.list.filter((x) => x.n >= x.goal).length : 0,
        total: q ? q.list.length : 3,
        claimable: questsReady + milestonesReady(farm),
      }}
      onQuests={() => setDialog({ kind: "quests" })}
      words={`${Object.keys(farm.words).length}/${NOTEBOOK.length}`}
      onNotebook={() => setDialog({ kind: "notebook" })}
      onShop={() => setDialog({ kind: "shop" })}
      onLook={() => setDialog({ kind: "look" })}
      soundOn={soundOn}
      onSound={() => setMuted(soundOn)}
      full={full}
      onFull={mode === "world" ? toggleFull : undefined}
      hero={{ lv: hunterLv, badge: freshCount(kit) + statPoints(kit, hunterLv).free }}
      onHero={() => openHero()}
    />
  );
  const toastList = toasts.map((t) => (
    <p key={t.id} className="card-in max-w-md rounded-xl border-2 border-ink bg-card/95 px-3 py-1.5 text-center text-[0.8125rem] font-semibold leading-snug shadow-[0_2px_0_0_var(--color-ink)] sm:text-sm">
      {t.text}
    </p>
  ));
  const barnItems = Object.entries(farm.barn).filter(([, n]) => n > 0);
  const emptyPen = farm.pens.findIndex((p) => !p.animal && !p.water);
  const emptyPond = farm.pens.findIndex((p) => !p.animal && p.water);
  const choosingFish = dialog?.kind === "animal" && !!farm.pens[dialog.pen]?.water;
  const fresh = farm.xp === 0 && barnItems.length === 0 && farm.plots.every((p) => !p.crop);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="font-display text-xl font-extrabold leading-tight sm:text-3xl">Nông trại Từ Vựng</h1>
          <p className="hidden text-sm text-ink-soft md:block">Học để kiếm xu, trồng trọt, câu cá và giao đơn hàng tiếng Anh.</p>
        </div>
        <div role="group" aria-label="Cách hiển thị" className="flex shrink-0 rounded-full border-2 border-ink bg-card p-1">
          <button type="button" aria-pressed={mode === "world"} aria-label="Bản đồ 2D" onClick={() => setMode("world")} className="flex min-h-9 min-w-9 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-semibold aria-pressed:bg-sun sm:px-3">
            <MapIcon className="size-4" aria-hidden /> <span className="hidden sm:inline">Bản đồ 2D</span>
          </button>
          <button type="button" aria-pressed={mode === "grid"} aria-label="Dạng ô" onClick={() => {
            stopTrip();
            setMode("grid");
          }} className="flex min-h-9 min-w-9 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-semibold aria-pressed:bg-sun sm:px-3">
            <LayoutGrid className="size-4" aria-hidden /> <span className="hidden sm:inline">Dạng ô</span>
          </button>
        </div>
      </div>

      {/* on the map the side column waits for a wide screen (the map needs the room first); the tiles take it sooner */}
      <div className={`grid gap-5 ${mode === "world" ? "xl:grid-cols-[1fr_22rem]" : "lg:grid-cols-[1fr_20rem]"}`}>
        <div className="min-w-0 space-y-5">
          {mode === "world" && (
            <div ref={mapBox} className={full ? "fixed inset-0 z-[60] bg-[#86cf62]" : "relative h-[calc(100dvh-9.5rem-env(safe-area-inset-bottom))] max-h-[56rem] min-h-[24rem] md:h-[calc(100dvh-10.5rem)]"}>
              {place === "race" ? (
                <RaceHall
                  full={full}
                  onFull={toggleFull}
                  coins={coins}
                  net={raceToday.paid - raceToday.staked}
                  winCap={raceCap}
                  boosted={boosted}
                  onBet={(n) => progress.raceBet(n)}
                  onPay={(n) => progress.racePay(n)}
                  onLeave={leaveRace}
                  onQuiz={(right) => practice("work", right)}
                />
              ) : place === "wood" ? (
                <BattleWorld
                  pet={farm.pets[farm.petOut] ? { kind: farm.pets[farm.petOut].kind, name: farm.pets[farm.petOut].name, hearts: heartsOf(farm.pets[farm.petOut]) } : null}
                  coins={coins} spend={(n) => progress.farmSpend(n)} look={farm.look} full={full} onFull={toggleFull} pay={{ left: woodLeft, cap: woodCap, boosted }} onEarn={(n) => progress.woodEarn(n)} prize={(key, n, reason) => progress.farmPrize(key, n, reason)} hunter={hunterLevel(farm.hunt.xp).lv} onLeave={leaveWood} />
              ) : (
              <FarmWorld
                mail={mailWaiting(mail, today)}
                onRide={rideNow}
                back={back}
                petShow={petShow}
                onPet={() => farm.petOut >= 0 && playPet(farm.petOut)}
                village={villageHooks}
                asks={askPlots}
                full={full}
                farm={farm}
                now={now}
                onAct={act}
                describe={describe}
                hint={hint}
                hud={hud}
                toasts={toastList}
                fishing={trip}
                onFishStop={stopTrip}
                kit={kit}
                hunterXp={farm.hunt.xp}
                onHero={() => openHero()}
                bossesDown={bossesDown(farm.hunt, today)}
                onHunt={onHunt}
                overlay={
                  trip ? (
                    <FishCard trip={trip} kinds={Object.keys(farm.fish).length} onPick={pickWord} onAgain={startCast} onClose={stopTrip} />
                  ) : (
                    dialog === null &&
                    (liveAsks.length > 0 || seedBroke || huntOn(farm, today)) && (
                      <div className="flex flex-col items-center gap-2">
                        {huntOn(farm, today) && <TreasureChip onOpen={() => setDialog({ kind: "treasure" })} />}
                        {liveAsks.length > 0 && <AskChip who={liveAsks[0].who} count={liveAsks.length} onAnswer={answerAsk} />}
                        {seedBroke && <SeedMoneyChip onEarn={() => openEarn()} onSell={Object.values(farm.barn).some((n) => n > 0) ? openStall : undefined} />}
                      </div>
                    )
                  )
                }
                onNear={(t) => {
                  const said = t && learn([`place:${t.kind}`]);
                  if (said) toast(said);
                }}
              />
              )}
              {/* sitting at a casino table: the table fills the screen, the farmer still standing by it in the room behind */}
              {dialog?.kind === "game" && place === "farm" && (
                <CasinoHall
                  key={dialog.i}
                  game={dialog.i}
                  coins={coins}
                  look={farm.look}
                  onBet={(n) => progress.casinoBet(n)}
                  onPay={(n) => progress.casinoPay(n)}
                  onQuiz={(right) => practice("work", right)}
                  onEarn={() => openEarn()}
                  onLeave={() => {
                    setDialog(null);
                    requestAnimationFrame(() => mapBox.current?.querySelector("canvas")?.focus({ preventScroll: true }));
                  }}
                />
              )}
            </div>
          )}
          {mode === "grid" && (
            <>
            {hud}
            {festivalOn(today) && (
              <button
                type="button"
                disabled={giftsOpened(farm, today) >= FESTIVAL.gifts}
                onClick={() => openGiftNow([0, 1, 2].find((k) => !giftsOn(farm, today).got[k]) ?? 0)}
                className="flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-ink bg-[#e8f1ff] px-4 py-2 text-left font-semibold shadow-[0_3px_0_0_var(--color-ink)] disabled:opacity-70"
              >
                <span aria-hidden className="text-2xl">🎁</span>
                <span className="flex-1">
                  <span lang="en">Winter Festival</span> · Lễ hội mùa đông{" "}
                  <span className="text-sm text-ink-soft">
                    : {giftsOpened(farm, today)}/{FESTIVAL.gifts} <span lang="en">gifts</span> · quà hôm nay
                  </span>
                </span>
              </button>
            )}
            <button type="button" onClick={() => setDialog({ kind: "kitchen" })} className="flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-ink bg-card px-4 py-2 text-left font-semibold shadow-[0_3px_0_0_var(--color-ink)]">
              <span aria-hidden className="text-2xl">🍳</span>
              <span className="flex-1">
                <span lang="en">Kitchen</span> · Bếp{" "}
                <span className="text-sm text-ink-soft">
                  {dishesReady(farm, now) > 0 ? <>: <span lang="en">dish ready!</span> · có món xong</> : farm.kitchen.pots.some(Boolean) ? ": đang nấu" : ": nấu nông sản thành món ăn"}
                </span>
              </span>
            </button>
            <button type="button" onClick={openLetter} className="flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-ink bg-card px-4 py-2 text-left font-semibold shadow-[0_3px_0_0_var(--color-ink)]">
              <span aria-hidden className="text-2xl">{mailWaiting(mail, today) ? "📬" : "📭"}</span>
              <span className="flex-1">
                <span lang="en">Mailbox</span> · Hộp thư{" "}
                <span className="text-sm text-ink-soft">{mailWaiting(mail, today) ? <>: <span lang="en">a new letter!</span> (+{MAIL.gift} xu)</> : ": đã đọc hôm nay"}</span>
              </span>
            </button>
            {farm.decor.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Đồ trang trí">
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
            </>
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
              <h2 id="farm-pens" className="font-display text-2xl font-bold">🐾 Chuồng trại và ao cá</h2>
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
            {nextPondPrice(farm) !== null && (
              <button type="button" onClick={buyPonds} className="mt-2 min-h-11 w-full rounded-2xl border-2 border-dashed border-ink bg-[#cdeaf8]/70 font-semibold hover:bg-[#cdeaf8]">
                + Đào thêm 2 ao nuôi cá · {nextPondPrice(farm)} xu
              </button>
            )}
          </section>

          <section aria-labelledby="farm-lake" className="flex flex-wrap items-center gap-4 rounded-[1.5rem] border-[2.5px] border-ink bg-[#bfe3f7] p-4 sm:p-5">
            <div className="min-w-0 flex-1 basis-56">
              <h2 id="farm-lake" className="font-display text-2xl font-bold">🎣 Hồ câu</h2>
              <p className="text-sm font-semibold">Nghe từ tiếng Anh rồi chọn đúng chữ để câu cá. Đã có {Object.keys(farm.fish).length}/10 loài.</p>
            </div>
            <button type="button" onClick={() => setDialog({ kind: "fish" })} className="btn btn-primary">
              Câu cá
            </button>
          </section>
          </>
          )}
        </div>

        <div tabIndex={mode === "world" ? 0 : undefined} role={mode === "world" ? "region" : undefined} aria-label={mode === "world" ? "Đơn hàng và nhật ký nông trại" : undefined} className={`space-y-5 outline-offset-2 ${mode === "world" ? "xl:h-[calc(100dvh-10.5rem)] xl:max-h-[56rem] xl:min-h-[26rem] xl:overflow-y-auto xl:pr-1" : ""}`}>
          <section aria-labelledby="farm-orders" className="rounded-[1.5rem] border-[2.5px] border-ink bg-sun-soft p-4 sm:p-5">
            <h2 id="farm-orders" className="font-display text-2xl font-bold">📋 Đơn hàng</h2>
            <p className="mt-1 text-sm text-ink-soft">Đọc đơn bằng tiếng Anh, gom đủ hàng rồi giao. Bỏ đơn thì {ORDER_WAIT_MINUTES} phút sau có đơn mới.</p>
            {orderList(mode === "world")}
          </section>

          <section aria-labelledby="farm-barn" className="clay p-4 sm:p-5">
            <h2 id="farm-barn" className="flex items-center gap-2 font-display text-2xl font-bold">
              <Warehouse className="size-6" aria-hidden /> Kho
            </h2>
            {barnItems.length ? (
              <ul className={`mt-3 grid grid-cols-2 gap-2 ${mode === "world" ? "md:grid-cols-4 xl:grid-cols-2" : ""}`}>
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
            <strong>Ao nuôi cá:</strong> đào ao dưới dãy chuồng, thả cá giống (cá rô phi ăn lúa mì, cá hồi ăn ngô, tôm hùm ăn cá rô phi), cho ăn rồi kéo lưới. Để ý tiếng Anh: nhiều loài cá
            số nhiều không đổi (one salmon, three salmon), còn tôm hùm thì có -s (three lobsters).
          </p>
          <p>
            <strong>Đơn hàng và sạp chợ:</strong> đọc đơn tiếng Anh (bấm loa để nghe), giao đủ hàng để nhận xu và XP. Hàng nào không có khách đặt thì mang ra sạp chợ bán
            với nửa giá trị. Mỗi ngày nhận tối đa {POINTS.farmDailyCap} xu từ nông trại (đơn hàng và bán hàng cộng chung) và {POINTS.woodDailyCap} xu từ Rừng Quái Vật; ngày nào học đủ mục tiêu thì cả hai mức nhân đôi, để chơi là phần thưởng của việc học chứ không thay nó.
          </p>
          <p><strong>Rừng Quái Vật:</strong> đi hết con đường về phía đông tới tấm biển ⚔️. Đánh quái qua 10 đợt bằng kỹ năng (phím 1–4, phím cách để lướt), nhặt xu chúng rơi ra; giữa các đợt chọn ngọc là một tính từ tiếng Anh và đoán nghĩa của nó.</p>
          <p>
            <strong>Trường đua thú:</strong> có sẵn bên đường, giữa nông trại và cổng rừng. Mỗi ván sáu con thú chạy trong
            {" "}{RACE.durations[0]} giây (hoặc lâu hơn nếu bạn chọn); đặt {RACE.minStake}–{RACE.maxStake} xu vào con bạn đoán về nhất, thắng thì nhận lại xu cược nhân tỉ lệ. Trả lời
            đúng câu hỏi may mắn (một cụm từ tiếng Anh) thì ván đó trả thêm 10%. Tỉ lệ đã trừ phần của nhà cái nên về lâu dài cược sẽ hụt một chút; mỗi ngày thắng tối đa {RACE.winCap} xu
            (học đủ mục tiêu thì gấp đôi) và thua tối đa {RACE.lossCap} xu.
          </p>
          <p>
            <strong>Dọn vườn:</strong> cứ khoảng {GARDEN.everyMin[0]}–{GARDEN.everyMin[1]} phút lại có cỏ dại, cành khô, tảng đá hoặc cây non mọc trên bãi cỏ (tối đa {GARDEN.max}); cây non để
            quá {GARDEN.treeHours} giờ sẽ thành cây to. Đi tới và bấm để dọn: nhổ cỏ (pull up the weeds), nhặt cành (pick up the branch), đập đá (break up the rock, 2 nhát), chặt cây
            (chop down the tree, 3 nhát). Cành và cây cho gỗ 🪵, đá cho đá 🪨, xếp ở đống gỗ cạnh nhà người làm vườn và bán ở sạp. Từ cấp {HOUSES[GARDEN_HOUSES[0]].unlock}, xây nhà cho{" "}
            {VILLAGERS[GARDEN_HOUSES[0]].name} ({HOUSES[GARDEN_HOUSES[0]].price} xu) ở bãi cỏ phía bắc: {VILLAGERS[GARDEN_HOUSES[0]].name} tự đi dọn hết.
          </p>
          <p>
            <strong>Thú cưng:</strong> cửa hàng thú cưng bên đường (giữa sạp chợ và trường đua) có {PETS.length} loài, từ {Math.min(...PETS.map((p) => p.price))} xu. Mua và đặt tên,
            thú cưng sẽ đi theo bạn. Bấm vào nó để ra lệnh bằng tiếng Anh (Sit!, Roll over!, Come here!…): chọn đúng câu thì nó làm trò, thân với bạn hơn (+{PET_LOVE.trick} ❤️) và
            trang trại được +{PET_LOVE.xp} XP, {PET_LOVE.perDay} lần mỗi ngày cho mỗi con.
          </p>
          <p><strong>Câu cá:</strong> ra cầu gỗ ở hồ phía dưới bản đồ, nghe một từ tiếng Anh rồi chọn đúng chữ để kéo cá lên. Có 10 loài để sưu tầm, mỗi loài là một từ mới trong sổ tay.</p>
          <p>
            <strong>Nhà dân:</strong> từ cấp {HOUSES[0].unlock}, xây nhà trên các lô đất bên đường phía tây. Mỗi nhà có một người dân dọn đến và tự làm mọi việc: thu hoạch, gieo đủ
            loại cây (ưu tiên thứ đơn hàng và vật nuôi đang cần; hạt trả bằng xu của bạn), cho vật nuôi ăn, thu sản phẩm, và mua thêm vật nuôi cho chuồng trống khi còn dư xu (luôn chừa
            {VILLAGE_SPARE} xu mua hạt). Hết xu mua hạt thì có thông báo để bạn đi kiếm xu. Muốn ai nghỉ hay đi làm lại, đến nói chuyện và chọn câu tiếng Anh. Khi cây cần tưới, người
            dân mang câu hỏi từ vựng về để bạn trả lời.
          </p>
          <p>
            <strong>Vườn cây ăn quả:</strong> phía tây nông trại, mỗi hàng một loại: táo, cam (cấp 3), chanh vàng (cấp 4), đào (cấp 6). Quả chín thì đến gần cây bấm E để hái. Xây nhà vườn
            ở cuối vườn (từ cấp {HOUSES[3].unlock}) thì người dân ở đó tự đi hái. Quả vào nhà kho và khách sẽ đặt mua. Người dân chỉ làm việc khi bạn đang mở bản đồ nông trại.
          </p>
          <p><strong>Nhiệm vụ hằng ngày:</strong> mỗi ngày 3 việc, luôn có một việc luyện tiếng Anh. Xong cả 3 thì mở rương và giữ chuỗi ngày.</p>
          <p><strong>Lên cấp:</strong> thu hoạch, thu sản phẩm, giao đơn, câu cá và nhiệm vụ đều cho XP. Cấp cao mở khóa cây, con và đồ trang trí mới. Đất và chuồng chưa mua có biển giá ngay trên bản đồ.</p>
        </div>
      </details>

      {/* seed packets for an empty plot */}
      <Modal wide open={dialog?.kind === "seed"} onClose={() => setDialog(null)} title="🌱 Choose seeds · Chọn hạt giống">
        <ul className="grid gap-2 md:grid-cols-2">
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
      <Modal open={dialog?.kind === "weed"} onClose={() => setDialog(null)} title="🌿 Word weed · Cỏ từ vựng">
        {dialog?.kind === "weed" && meanings.get(dialog.word) && (
          <WeedPanel
            key={dialog.word}
            word={meanings.get(dialog.word)!.w}
            meaning={meanings.get(dialog.word)!.m}
            box={dialog.box}
            pool={pool.length >= 4 ? pool : [...meanings.values()]}
            rand={rand}
            onAnswer={(right) => weedAnswer(dialog.word, dialog.spot, right)}
            onClose={() => setDialog(null)}
          />
        )}
      </Modal>
      <Modal
        open={dialog?.kind === "pen" && !!farm.pens[dialog.i]?.animal}
        onClose={() => setDialog(null)}
        title={(() => {
          const a = dialog?.kind === "pen" ? animalById(farm.pens[dialog.i]?.animal ?? "") : undefined;
          return a ? `${a.emoji} ${cap(a.en)} · ${a.vi}` : "Vật nuôi";
        })()}
      >
        {dialog?.kind === "pen" && farm.pens[dialog.i]?.animal && (() => {
          const p = farm.pens[dialog.i];
          const a = animalById(p.animal!)!;
          return (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-ink bg-card px-4 py-3">
                <TimeBar left={penTimeLeft(p, now)} name={cap(a.en)} />
                <p className="mt-1 text-sm text-ink-soft">Vật nuôi ở 1 ngày rồi rời trang trại, hết giờ phải mua con mới.</p>
              </div>
              <TimeQuiz key={dialog.i} full={!canAddPenTime(p, now)} pool={pool} rand={rand} onTime={(word, right) => penTime(dialog.i, word, right)} name={cap(a.en)} />
            </div>
          );
        })()}
      </Modal>
      <Modal wide open={dialog?.kind === "animal"} onClose={() => setDialog(null)} title={choosingFish ? "🐟 Choose fish · Chọn cá giống" : "🐄 Choose animals · Chọn vật nuôi"}>
        <ul className="grid gap-2 md:grid-cols-2">
          {ANIMALS.filter((a) => !!a.water === choosingFish).map((a) => (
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
        title="💧 Water · Tưới cây"
      >
        {quiz && (
          <div>
            {waterWho !== null && VILLAGERS[waterWho] && (
              <div className="mb-3 rounded-xl border-2 border-ink bg-card p-3">
                <div className="flex items-start gap-2">
                  <p className="min-w-0 flex-1 font-semibold">
                    {VILLAGERS[waterWho].name}: <span lang="en">{VILLAGER_WATER_ASK.en}</span>
                  </p>
                  <SayButton text={VILLAGER_WATER_ASK.en} />
                </div>
                <p className="mt-1 text-sm text-ink-soft">{VILLAGER_WATER_ASK.vi}</p>
              </div>
            )}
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

      {/* the next house in the village */}
      <Modal open={dialog?.kind === "house"} onClose={() => setDialog(null)} title={`🏡 ${ROW_EN[building?.row ?? "street"]} · Xây ${ROW_NAME[building?.row ?? "street"]}`}>
        {building ? (
          <BuildPanel i={building.i} level={lp.level} coins={coins} onBuild={() => build(building.i)} onEarn={() => openEarn(building.price)} />
        ) : (
          <p>Đã xây hết nhà ở đây.</p>
        )}
      </Modal>

      <Modal open={dialog?.kind === "office" && !!farm.office} onClose={() => setDialog(null)} title="💼 Dev Office · Văn phòng">
        {farm.office && (
          <OfficePanel
            office={farm.office}
            missed={officeMissed.day === farm.office.day ? officeMissed.ids : []}
            onMiss={(id) => {
              play("wrong");
              practice("work", false);
              const day = farm.office!.day;
              setOfficeMissed((m) => ({ day, ids: m.day === day ? [...new Set([...m.ids, id])] : [id] }));
            }}
            onAnswer={answerOfficeNow}
            onListen={(key, first) => {
              const r = answerListen(farm, todayKey(), key, first);
              if (!r) return;
              practice("listen", true, listenItems(todayKey()).find((x) => x.key === key)?.answer);
              payMeeting(r, first ? "🎧 Nghe chuẩn!" : "🎧 Đúng rồi.");
            }}
            onSpeak={(key, self) => {
              const r = answerSpeak(farm, todayKey(), key, self);
              if (!r) return;
              practice("speak", true);
              payMeeting(r, self ? "🎤 Đã đọc to." : "🎤 Nói rõ lắm!");
            }}
            onMeetMiss={(skill) => practice(skill, false)}
            onStandPick={(part, first) => {
              const r = answerStand(farm, todayKey(), part, first);
              if (!r) return;
              practice("work", true);
              play("right");
              change(() => r.farm);
              const paid = progress.officeEarn(r.coins);
              tick("office");
              emitFx({ kind: "buy", xp: r.xp });
              toast(`🧍 ${first ? "Chuẩn!" : "Đúng rồi."} ${paid ? `+${paid} xu · ` : ""}+${r.xp} XP`);
            }}
            onStandMiss={() => {
              play("wrong");
              practice("work", false);
            }}
            onStandSay={(part, self) => {
              const r = sayStand(farm, todayKey(), part, self);
              if (!r) return;
              practice("speak", true);
              payMeeting(r, self ? "🎤 Đã đọc to." : "🎤 Nói rõ lắm!");
            }}
            onStandSayMiss={() => practice("speak", false)}
          />
        )}
      </Modal>

      {/* the race track's lot */}
      <Modal wide open={dialog?.kind === "petshop"} onClose={() => setDialog(null)} title="🐾 Pet shop · Cửa hàng thú cưng">
        <PetShopPanel
          farm={farm}
          coins={coins}
          level={lp.level}
          onBuy={buyPetNow}
          onBringBack={bringBackNow}
          now={now}
          onWalk={(i) => change((f) => setPetOut(f, i))}
          onPlay={playPet}
          onEarn={(need) => openEarn(need)}
        />
        <MountShop farm={farm} coins={coins} level={lp.level} onBuy={buyMountNow} onPick={pickMountNow} onRide={rideNow} />
      </Modal>
      <Modal
        open={dialog?.kind === "pet" && !!farm.pets[dialog.i]}
        onClose={() => setDialog(null)}
        title={dialog?.kind === "pet" && farm.pets[dialog.i] ? `${petById(farm.pets[dialog.i].kind)?.emoji ?? "🐾"} Play with ${farm.pets[dialog.i].name} · Chơi cùng thú cưng` : "Thú cưng"}
      >
        {dialog?.kind === "pet" && farm.pets[dialog.i] && (
          <PetTalkPanel
            key={dialog.i}
            pet={farm.pets[dialog.i]}
            today={todayKey()}
            rand={rand}
            now={now}
            pool={pool}
            onTime={(word, right) => petTime(dialog.i, word, right)}
            onRight={(trick) => {
              practice("listen", true, trick.en);
              petRight(dialog.i, trick);
            }}
            onWrong={() => {
              practice("listen", false);
              petWrong();
            }}
          />
        )}
      </Modal>
      {/* telling a villager their job */}
      <Modal open={dialog?.kind === "villager"} onClose={() => setDialog(null)} title={vtalk ? `🧑‍🌾 ${VILLAGERS[vtalk.i].name}` : "Người dân"}>
        {vtalk && <VillagerPanel key={`${vtalk.i}-${vtalk.line.en}`} talk={vtalk} job={jobOf(farm, vtalk.i)} duty={dutyOf(vtalk.i)} onPick={pickJob} onClose={() => setDialog(null)} />}
      </Modal>

      {/* "Kiếm xu nhanh" */}
      <Modal open={dialog?.kind === "earn"} onClose={leaveEarn} title="🪙 Earn coins · Kiếm xu nhanh">
        {dialog?.kind === "earn" && (
          <EarnPanel
            key={earnFirst.map((q) => q.word).join("|")}
            first={earnFirst}
            pool={pool}
            coins={coins}
            need={dialog.need}
            gameLeft={gameLeft}
            cap={POINTS.gameDailyCap}
            onRight={(word) => {
              practice("words", true, word);
              return progress.gameEarn(EARN_PER_RIGHT);
            }}
            onWrong={(word) => practice("words", false, word)}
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

      {/* the day's tasks */}
      <Modal open={dialog?.kind === "quests"} onClose={() => setDialog(null)} title="📜 Today · Hôm nay">
        <div className="mb-4 flex gap-2 border-b-2 border-ink/15 pb-3" role="group" aria-label="Hôm nay">
          {(
            [
              ["quests", "📜 Quests", "Nhiệm vụ", questsReady],
              ["stats", "📊 Stats", "Thống kê", milestonesReady(farm)],
            ] as const
          ).map(([id, label, vi, n]) => (
            <button
              key={id}
              type="button"
              aria-pressed={questTab === id}
              onClick={() => setQuestTab(id)}
              className={`min-h-11 flex-1 rounded-full border-2 border-ink px-3 text-sm font-bold ${questTab === id ? "bg-ink text-card" : "bg-card hover:bg-sun-soft"}`}
            >
              {label}
              <span className="hidden sm:inline"> · {vi}</span>
              {n > 0 && (
                <span className="ml-1.5 inline-grid min-w-5 place-items-center rounded-full bg-tangerine px-1 text-xs text-ink">
                  {n}
                  <span className="sr-only"> phần thưởng chờ nhận</span>
                </span>
              )}
            </button>
          ))}
        </div>
        {questTab === "stats" ? (
          <StatsPanel farm={farm} state={state} today={today} onClaim={claimGoal} />
        ) : (
          q && <QuestPanel quests={q} streak={displayStreak(state.streak, today, state.rewards.freezes)} chestReady={chestReady(farm, today)} onClaim={claim} onChest={chest} />
        )}
      </Modal>

      {/* fishing at the lake */}
      <Modal open={dialog?.kind === "fish"} onClose={() => setDialog(null)} title="🎣 Fishing by ear · Câu cá bằng tai">
        <FishingPanel pool={pool} caught={farm.fish} best={farm.fishBest} onCatch={(fish, word) => {
            practice("listen", true, word);
            catchFish(fish);
          }}
          onMiss={(word) => {
            practice("listen", false, word);
            fx({ kind: "miss", at: { kind: "lake", i: 0 } });
          }}
        />
      </Modal>

      {/* the notebook */}
      <Modal wide open={dialog?.kind === "notebook"} onClose={() => setDialog(null)} title="📖 Word notebook · Sổ tay từ vựng">
        <NotebookPanel words={farm.words} />
      </Modal>

      {/* the order board, read where it stands */}
      <Modal wide open={dialog?.kind === "kitchen"} onClose={() => setDialog(null)} title="🍳 Kitchen · Bếp">
        <KitchenPanel
          farm={farm}
          now={now}
          level={lp.level}
          coins={coins}
          onCook={cookNow}
          onAnswer={answerPotNow}
          onTake={takeDishNow}
          onBuyPot={buyPotNow}
          onOutfit={() => setDialog({ kind: "look" })}
        />
      </Modal>
      <Modal open={dialog?.kind === "treasure" && !!farm.treasure} onClose={() => setDialog(null)} title="🍾 Message in a bottle · Thư trong chai">
        {farm.treasure && clueById(farm.treasure.clue) && (
          <TreasureMap key={farm.treasure.day} clue={clueById(farm.treasure.clue)!} day={farm.treasure} onVi={() => updateFarm(seeMapVi)} />
        )}
      </Modal>
      <Modal open={dialog?.kind === "gift"} onClose={() => setDialog(null)} title="🎁 Winter Festival · Quà lễ hội">
        {dialog?.kind === "gift" && (
          <GiftCard key={`${dialog.day}:${dialog.k}`} day={dialog.day} k={dialog.k} gifts={giftsOn(farm, dialog.day)} onAnswer={(pick) => answerGiftNow(dialog.k, dialog.day, pick)} />
        )}
      </Modal>
      <Modal open={dialog?.kind === "armory"} onClose={() => setDialog(null)} title={dialog?.kind === "armory" && dialog.smithy ? "⚔️ Smithy · Tiệm vũ khí" : "⛺ Hunters' camp · Trại thợ săn"} wide>
        <p className="mb-2 text-sm text-ink-soft">
          🪙 {coins} xu · <span lang="en">Monsters drop coins</span> (tối đa {huntCap} xu/ngày), bình thuốc và đôi khi vũ khí. Đồ dùng chung với Rừng Quái Vật.
        </p>
        <ArmoryPanel key={dialog?.kind === "armory" ? (dialog.tab ?? "weapons") : "shut"} start={dialog?.kind === "armory" ? dialog.tab : undefined} kit={kit} coins={coins} xp={farm.hunt.xp} {...armory} onHero={() => openHero()} />
      </Modal>
      <Modal open={dialog?.kind === "hero"} onClose={closeHero} title="⚔️ Hero · Nhân vật" wide>
        <HeroPanel key={dialog?.kind === "hero" ? (dialog.tab ?? "gear") : "shut"} start={dialog?.kind === "hero" ? dialog.tab : undefined} kit={kit} coins={coins} xp={farm.hunt.xp} look={farm.look} {...hero} />
      </Modal>
      <Modal open={dialog?.kind === "mail"} onClose={() => setDialog(null)} title="📬 Mailbox · Hộp thư">
        <MailLetter key={mailOn(mail, today).day} mail={mailOn(mail, today)} onAnswer={answerLetter} />
      </Modal>
      <Modal open={dialog?.kind === "orders"} onClose={() => setDialog(null)} title="📋 Order board · Bảng đơn hàng">
        <p className="text-sm text-ink-soft">Đọc đơn bằng tiếng Anh, gom đủ hàng rồi giao. Bỏ đơn thì {ORDER_WAIT_MINUTES} phút sau có đơn mới.</p>
        {orderList()}
      </Modal>

      {/* the farmer's clothes */}
      <Modal open={dialog?.kind === "look"} onClose={() => setDialog(null)} title="👕 Outfit · Thay đồ">
        <div className="space-y-4">
          <div className="grid place-items-center rounded-2xl border-2 border-ink bg-[#86cf62] py-3">
            <FarmerPreview look={farm.look} />
          </div>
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
      <Modal wide open={dialog?.kind === "shop"} onClose={() => setDialog(null)} title="🏪 Farm shop · Cửa hàng">
        <p className="flex items-center gap-2 font-semibold">
          <Coins className="size-5 text-tangerine-deep" aria-hidden /> Bạn có {coins.toLocaleString("vi-VN")} xu
        </p>
        <div role="tablist" aria-label="Loại hàng" className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ["sell", "Bán nông sản"],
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
          {tab === "sell" && <SellPanel barn={farm.barn} wanted={wantedGoods(farm)} room={farmCap - farmToday} cap={farmCap} onSell={sellItem} />}
          {tab === "animals" && (
            <>
              {emptyPen < 0 && <p className="mb-2 text-sm font-semibold text-ink-soft">Hết chuồng trống: dựng thêm chuồng ở mục Đất & chuồng.</p>}
              <p className="mb-2 text-sm text-ink-soft">
                ⏳ Mỗi con ở <strong>1 ngày</strong> rồi rời trại. Bấm vào chuồng, mỗi câu tiếng Anh đúng <strong>+{ANIMAL_TIME.add / 60_000} phút</strong>.
              </p>
              <p className="mb-2 text-sm text-ink-soft">
                Muốn nuôi chó, mèo hay thỏ đi theo mình?{" "}
                <button type="button" onClick={() => setDialog({ kind: "petshop" })} className="font-semibold text-ink underline underline-offset-4">
                  Ghé cửa hàng thú cưng 🐾
                </button>
              </p>
              <ul className="grid gap-2 md:grid-cols-2">
                {ANIMALS.filter((a) => !a.water).map((a) => (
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
              <h3 className="mb-2 mt-4 font-display text-lg font-bold">🐟 Cá giống cho ao</h3>
              {emptyPond < 0 && (
                <p className="mb-2 text-sm font-semibold text-ink-soft">{pondCount(farm) ? "Hết ao trống: đào thêm ao ở mục Đất & chuồng." : "Chưa có ao: đào ao nuôi cá ở mục Đất & chuồng."}</p>
              )}
              <ul className="grid gap-2 md:grid-cols-2">
                {ANIMALS.filter((a) => a.water).map((a) => (
                  <ShopRow
                    key={a.id}
                    emoji={a.emoji}
                    en={a.en}
                    vi={a.vi}
                    detail={`Ăn ${ITEMS[a.eats].vi} · mỗi bữa cho thêm 1 ${ITEMS[a.gives].vi}`}
                    cost={a.cost}
                    locked={a.unlock > lp.level ? a.unlock : undefined}
                    disabled={coins < a.cost || emptyPond < 0}
                    {...earnFor(a.cost, emptyPond >= 0)}
                    action="Thả"
                    onBuy={() => buyAnimal(a.id)}
                  />
                ))}
              </ul>
            </>
          )}
          {tab === "land" && (
            <ul className="grid gap-2 md:grid-cols-2">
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
                detail={nextPenPrice(farm) === null ? "Đã dựng hết chuồng" : `Hiện có ${farm.pens.length - pondCount(farm)} chuồng`}
                cost={nextPenPrice(farm) ?? 0}
                disabled={nextPenPrice(farm) === null || coins < (nextPenPrice(farm) ?? 0)}
                {...earnFor(nextPenPrice(farm) ?? 0, nextPenPrice(farm) !== null)}
                action="Dựng"
                onBuy={buyPens}
              />
              <ShopRow
                emoji="🐟"
                en="fish pond"
                vi="2 ao nuôi cá"
                detail={nextPondPrice(farm) === null ? "Đã đào hết ao" : `Hiện có ${pondCount(farm)} ao · nuôi cá rô phi, cá hồi, tôm hùm`}
                cost={nextPondPrice(farm) ?? 0}
                disabled={nextPondPrice(farm) === null || coins < (nextPondPrice(farm) ?? 0)}
                {...earnFor(nextPondPrice(farm) ?? 0, nextPondPrice(farm) !== null)}
                action="Đào"
                onBuy={buyPonds}
              />
              <ShopRow
                emoji="🏡"
                en="house"
                vi={house ? `nhà dân: ${VILLAGERS[house.i].name} dọn đến giúp việc` : "nhà dân"}
                detail={house ? `Đã có ${farm.village.length}/${STREET_HOUSES.length} nhà · tự thu hoạch, gieo lại, cho vật nuôi ăn` : "Đã xây hết nhà dân"}
                cost={house?.price ?? 0}
                locked={house && !house.open ? house.unlock : undefined}
                disabled={!house || coins < house.price}
                {...earnFor(house?.price ?? 0, !!house)}
                action="Xem"
                onBuy={() => house && setDialog({ kind: "house", i: house.i })}
              />
              <ShopRow
                emoji="🍎"
                en="orchard house"
                vi={grove ? `nhà vườn: ${VILLAGERS[grove.i].name} dọn đến hái quả` : "nhà vườn"}
                detail={grove ? `Đã có ${farm.grove}/${ORCHARD_HOUSES.length} nhà · tự hái quả chín trong vườn` : "Đã xây hết nhà vườn"}
                cost={grove?.price ?? 0}
                locked={grove && !grove.open ? grove.unlock : undefined}
                disabled={!grove || coins < grove.price}
                {...earnFor(grove?.price ?? 0, !!grove)}
                action="Xem"
                onBuy={() => grove && setDialog({ kind: "house", i: grove.i })}
              />
              <ShopRow
                emoji="🪓"
                en="gardener's cottage"
                vi={shed ? `nhà người làm vườn: ${VILLAGERS[shed.i].name} dọn cỏ, chặt cây` : "nhà người làm vườn"}
                detail={shed ? "Tự nhổ cỏ dại, dọn đá, chặt cây mọc hoang · gỗ và đá xếp cạnh nhà, bán ở sạp" : `Đã có ${VILLAGERS[GARDEN_HOUSES[0]].name} làm vườn`}
                cost={shed?.price ?? 0}
                locked={shed && !shed.open ? shed.unlock : undefined}
                disabled={!shed || coins < shed.price}
                {...earnFor(shed?.price ?? 0, !!shed)}
                action="Xem"
                onBuy={() => shed && setDialog({ kind: "house", i: shed.i })}
              />
            </ul>
          )}
          {tab === "decor" && (
            <ul className="grid gap-2 md:grid-cols-2">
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

      {levelUp && (
        <div role="status" className="pointer-events-none fixed inset-x-0 top-1/3 z-[70] flex justify-center px-4">
          <div className="victory-pop flex items-end gap-3 rounded-[1.5rem] border-[2.5px] border-ink bg-sun py-3 pl-3 pr-6 text-left shadow-[0_6px_0_0_var(--color-ink)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- a tiny pixel sprite, shown at its own size */}
            <img src="/farm/mascot.png" alt="" width={60} height={96} className="h-24 w-[3.75rem] shrink-0 [image-rendering:pixelated]" />
            <div className="pb-2">
              <p className="font-display text-3xl font-extrabold">🎉 Lên cấp {levelUp.level}!</p>
              {levelUp.opened.length > 0 && <p className="mt-1 font-semibold">Mở khóa: {levelUp.opened.join(", ")}</p>}
            </div>
          </div>
        </div>
      )}
      {/* the news: under the display over the map, or at the top of the page for the tiles; read out either way */}
      <div role="status" aria-live="polite" className={mode === "world" ? "sr-only" : "pointer-events-none fixed inset-x-0 top-20 z-40 flex flex-col items-center gap-2 px-4"}>
        {mode === "world" ? toasts.map((t) => <p key={t.id}>{t.text}</p>) : toastList}
      </div>
    </div>
  );
}
