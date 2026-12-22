/**
 * The Monster Book's sums: how many of each monster the farmer has beaten, the stars that earns, the coins each star
 * and each finished stage page pays once, and how much harder the farmer hits a kind with stars.
 */
import { MONSTERS, STAGES, type MonsterId, type StageId } from "@/content/battle";
import { MASTERY } from "@/content/bestiary";

/** monsters beaten, by kind */
export type Book = Partial<Record<MonsterId, number>>;

const isMonster = (x: string): x is MonsterId => x in MONSTERS;

/** a saved book, kept to known monsters and whole counts */
export function parseBook(v: unknown): Book {
  const out: Book = {};
  if (!v || typeof v !== "object") return out;
  for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
    const c = Math.floor(Number(n) || 0);
    if (isMonster(k) && c > 0) out[k] = Math.min(1e7, c);
  }
  return out;
}

const steps = (kind: MonsterId) => (MONSTERS[kind].boss ? MASTERY.boss : MASTERY.common);

/** a page's stars, 0 to 3 */
export const starsOf = (kind: MonsterId, beaten: number) => steps(kind).filter((n) => beaten >= n).length;

/** how many more to beat for the next star, and at what count; null with all three */
export function nextStar(kind: MonsterId, beaten: number): { at: number; left: number } | null {
  const at = steps(kind).find((n) => beaten < n);
  return at === undefined ? null : { at, left: at - beaten };
}

/** the coins a star pays (1, 2 or 3) */
export const starCoins = (kind: MonsterId, star: number) => (MONSTERS[kind].boss ? MASTERY.coins.boss : MASTERY.coins.common)[star - 1] ?? 0;

/** the key a star's coins are paid under, so each is paid once */
export const starKey = (kind: MonsterId, star: number) => `book:${kind}:${star}`;
export const pageKey = (stage: StageId) => `book:page:${stage}`;

/** the stage a monster lives on */
export const stageOfMonster = (kind: MonsterId): StageId => STAGES.find((s) => s.pool.includes(kind) || s.bosses.includes(kind))?.id ?? "wood";

/** a stage's monsters as the book shows them: its common ones in the order they come, then its bosses */
export const pageOf = (stage: StageId): MonsterId[] => {
  const s = STAGES.find((x) => x.id === stage)!;
  return [...s.pool, ...s.bosses];
};

/** every star reached and not yet paid, with its coins */
export function unpaid(book: Book, paid: readonly string[]): { key: string; kind: MonsterId; star: number; coins: number }[] {
  const out: { key: string; kind: MonsterId; star: number; coins: number }[] = [];
  for (const [kind, n] of Object.entries(book) as [MonsterId, number][]) {
    for (let s = 1; s <= starsOf(kind, n); s++) {
      const key = starKey(kind, s);
      if (!paid.includes(key)) out.push({ key, kind, star: s, coins: starCoins(kind, s) });
    }
  }
  return out;
}

/** whether every monster on a stage's page has a star */
export const pageDone = (book: Book, stage: StageId) => pageOf(stage).every((k) => starsOf(k, book[k] ?? 0) >= 1);

/** the stars of every kind, for the fight: each star a little more damage against that kind */
export function masteryOf(book: Book): Partial<Record<MonsterId, number>> {
  const out: Partial<Record<MonsterId, number>> = {};
  for (const [kind, n] of Object.entries(book) as [MonsterId, number][]) {
    const s = starsOf(kind, n);
    if (s) out[kind] = s;
  }
  return out;
}

/** the damage against a kind with these stars */
export const masteryMul = (stars = 0) => 1 + MASTERY.dmg * Math.max(0, Math.min(3, stars));

/** a run's beaten monsters added to the book, and the stars that came of it */
export function addToBook(book: Book, run: Book): { book: Book; stars: { kind: MonsterId; star: number }[] } {
  const next: Book = { ...book };
  const stars: { kind: MonsterId; star: number }[] = [];
  for (const [kind, n] of Object.entries(run) as [MonsterId, number][]) {
    if (!n) continue;
    const was = next[kind] ?? 0;
    next[kind] = was + n;
    const from = starsOf(kind, was);
    const to = starsOf(kind, was + n);
    for (let s = from + 1; s <= to; s++) stars.push({ kind, star: s });
  }
  return { book: next, stars };
}

/** how many kinds have been met at all, of how many */
export const bookCount = (book: Book) => ({ met: (Object.keys(MONSTERS) as MonsterId[]).filter((k) => (book[k] ?? 0) > 0).length, of: Object.keys(MONSTERS).length });
