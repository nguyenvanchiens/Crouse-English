"use client";

import { useSyncExternalStore } from "react";
import type { LessonPart, Level } from "@/content/types";
import type { Reward, RewardKind } from "./points";
import {
  PARTS_KEY,
  REVIEW_KEY,
  STORAGE_KEY,
  applyCompleteLesson,
  applyEnroll,
  applyLearnerName,
  applyPlacement,
  applyReviewWord,
  applyDailyGoal,
  applyGameRound,
  applyGameRoundPaid,
  applyStudyTime,
  applyToggleTopic,
  applyBuyReward,
  applyFarmEarn,
  applyWoodEarn,
  applyHuntEarn,
  applyOfficeEarn,
  applyFarmSpend,
  applyFarmWelcome,
  applyPractice,
  applyFarmPrize,
  applyGiftFreeze,
  applyRaceBet,
  applyRacePay,
  applyCasinoBet,
  applyCasinoPay,
  applyEquipReward,
  applyAddCustomWord,
  applyRemoveCustomWord,
  applyFinishSession,
  applyLeaveMarks,
  applyStoryLater,
  applyStoryRead,
  applyPutAside,
  applyQuestAwards,
  applySkipRest,
  checkCustomWord,
  emptyState,
  parseState,
  partsCopy,
  reviewCopy,
  savedState,
  type CustomWordError,
  type CustomWordInput,
  type LessonOutcome,
  type ProgressState,
  type SessionInput,
} from "./progress-core";

let cache: ProgressState | null = null;
let persistent = true;
const listeners = new Set<() => void>();
const SERVER_STATE = emptyState();

function read(): ProgressState {
  if (cache) return cache;
  try {
    const [main, review, parts] = [STORAGE_KEY, REVIEW_KEY, PARTS_KEY].map((k) => window.localStorage.getItem(k));
    cache = parseState(main, review, parts);
  } catch {
    persistent = false;
    cache = emptyState();
  }
  return cache;
}

function write(next: ProgressState) {
  const last = read();
  cache = next;
  try {
    // first: another tab reads everything again when the progress changes. And whatever changed, when none is kept yet
    // or a course has got parts since: before this very change could be taken for something from before them
    const parts = JSON.stringify(partsCopy(next));
    if (parts !== window.localStorage.getItem(PARTS_KEY)) window.localStorage.setItem(PARTS_KEY, parts);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedState(next)));
    if (next.mistakes !== last.mistakes || next.reviews !== last.reviews || next.tests !== last.tests) window.localStorage.setItem(REVIEW_KEY, JSON.stringify(reviewCopy(next)));
  } catch {
    persistent = false;
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    // key === null means another tab called localStorage.clear(). The parts alone change when one is put aside: no event
    // comes for the progress then, whose text is the same
    if (e.key === STORAGE_KEY || e.key === PARTS_KEY || e.key === null) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const noopSubscribe = () => () => {};

export const __test = { read, subscribe };

export function useProgress() {
  const state = useSyncExternalStore(subscribe, read, () => SERVER_STATE);
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return { state, ready, persistent };
}

export const progress = {
  enroll(courseSlug: string) {
    write(applyEnroll(read(), courseSlug));
  },
  /** `outcome`: what the lesson leaves for the review (its words, its exercises right or wrong, a test's weak chapters) */
  completeLesson(courseSlug: string, lessonSlug: string, score: number | null, kind: "lesson" | "review" | "final" = "lesson", outcome: LessonOutcome = {}): ProgressState {
    const next = applyCompleteLesson(read(), courseSlug, lessonSlug, score, new Date(), kind, outcome);
    write(next);
    return next;
  },
  setLearnerName(name: string) {
    write(applyLearnerName(read(), name));
  },
  savePlacement(level: Level, startLevel: Level, score: number) {
    write(applyPlacement(read(), level, startLevel, score, new Date()));
  },
  /** active study time from the study timer (lessons, games, reviews) */
  addStudyTime(seconds: number) {
    write(applyStudyTime(read(), seconds, new Date()));
  },
  setDailyGoal(minutes: number) {
    // a goal set below today's minutes is met at once: its quest pays now
    write(applyQuestAwards(applyDailyGoal(read(), minutes), new Date()));
  },
  gameRound(xp: number) {
    write(applyGameRound(read(), xp, new Date()));
  },
  /** A game round's points; returns those actually paid after the daily cap. */
  gameEarn(xp: number): number {
    const { state, paid } = applyGameRoundPaid(read(), xp, new Date());
    write(state);
    return paid;
  },
  /** A finished quick-practice session; returns the state it leaves (for the end screens). */
  finishSession(input: SessionInput): ProgressState {
    const next = applyFinishSession(read(), input, new Date());
    write(next);
    return next;
  },
  /** A part of a lesson put aside; the rest of a lesson left. */
  putAside(courseSlug: string, lessonSlug: string, part: LessonPart) {
    write(applyPutAside(read(), courseSlug, lessonSlug, part));
  },
  skipRest(courseSlug: string, lessonSlug: string) {
    write(applySkipRest(read(), courseSlug, lessonSlug));
  },
  /** What was heard in the full lesson, among the lesson's marks. */
  leaveMarks(courseSlug: string, lessonSlug: string, marks: readonly string[]) {
    const state = read();
    const next = applyLeaveMarks(state, courseSlug, lessonSlug, marks);
    if (next !== state) write(next);
  },
  /** A story read to its end, or put aside. */
  storyRead(slug: string) {
    write(applyStoryRead(read(), slug, new Date()));
  },
  storyLater(slug: string) {
    write(applyStoryLater(read(), slug, new Date()));
  },
  /** Pays today's quests that are done (the study goal can be reached outside a session). */
  payQuests() {
    const state = read();
    const next = applyQuestAwards(state, new Date());
    if (next !== state) write(next);
  },
  reviewWord(key: string, remembered: boolean) {
    write(applyReviewWord(read(), key, remembered, new Date()));
  },
  toggleTopic(key: string) {
    write(applyToggleTopic(read(), key));
  },
  /** Spends points at the farm; false (and nothing spent) when the balance is too low. */
  farmSpend(amount: number): boolean {
    const state = read();
    const next = applyFarmSpend(state, amount, new Date());
    if (next === state) return false;
    write(next);
    return true;
  },
  /** Pays a farm order (or a sale at its stall); returns the points paid after the daily cap. */
  farmEarn(amount: number, reason?: string): number {
    const { state, paid } = applyFarmEarn(read(), amount, new Date(), reason);
    if (paid) write(state);
    return paid;
  },
  /** coins brought back from the Monster Wood; returns the points actually paid (there is a daily cap) */
  huntEarn(amount: number): number {
    const { state, paid } = applyHuntEarn(read(), amount, new Date());
    if (paid) write(state);
    return paid;
  },
  woodEarn(amount: number): number {
    const { state, paid } = applyWoodEarn(read(), amount, new Date());
    if (paid) write(state);
    return paid;
  },
  /** a work message answered at the office; returns the points actually paid (there is a daily cap) */
  officeEarn(amount: number): number {
    const { state, paid } = applyOfficeEarn(read(), amount, new Date());
    if (paid) write(state);
    return paid;
  },
  /** a bet at the race track; false (and nothing staked) when the balance is too low */
  raceBet(stake: number): boolean {
    const state = read();
    const next = applyRaceBet(state, stake, new Date());
    if (next === state) return false;
    write(next);
    return true;
  },
  /** a winning bet paid back at the race track */
  racePay(amount: number) {
    const state = read();
    const next = applyRacePay(state, amount, new Date());
    if (next !== state) write(next);
  },
  /** a bet at the casino; false (and nothing staked) when the balance is too low */
  casinoBet(stake: number): boolean {
    const state = read();
    const next = applyCasinoBet(state, stake, new Date());
    if (next === state) return false;
    write(next);
    return true;
  },
  /** a win paid at the casino */
  casinoPay(amount: number) {
    const state = read();
    const next = applyCasinoPay(state, amount, new Date());
    if (next !== state) write(next);
  },
  /** a right answer in English in the farm: counts as a day of study */
  practice() {
    const state = read();
    const next = applyPractice(state, new Date());
    if (next !== state) write(next);
  },
  /** a milestone's reward: a streak freeze when asked for and the learner has room, else points once under its key; true when a freeze was given */
  farmPrize(key: string, amount: number, reason: string, freeze = false): boolean {
    const state = read();
    if (freeze) {
      const next = applyGiftFreeze(state);
      if (next !== state) {
        write(next);
        return true;
      }
    }
    const next = applyFarmPrize(state, key, amount, reason, new Date());
    if (next !== state) write(next);
    return false;
  },
  farmWelcome(amount: number) {
    const state = read();
    const next = applyFarmWelcome(state, amount, new Date());
    if (next !== state) write(next);
  },
  buyReward(reward: Reward) {
    write(applyBuyReward(read(), reward, new Date()));
  },
  equipReward(kind: Exclude<RewardKind, "freeze">, id: string | null) {
    write(applyEquipReward(read(), kind, id));
  },
  /** Adds (or updates) one of the learner's own words; returns why it was refused, or null once saved. */
  addCustomWord(input: CustomWordInput): CustomWordError | null {
    const state = read();
    const error = checkCustomWord(state, input);
    if (error === null) write(applyAddCustomWord(state, input, new Date()));
    return error;
  },
  removeCustomWord(word: string) {
    write(applyRemoveCustomWord(read(), word));
  },
};
