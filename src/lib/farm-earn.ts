/**
 * "Kiếm xu nhanh": a short round of the learner's own level's words at the farm, each question an English word
 * with four meanings to pick from. Right answers are paid as game points by the caller.
 */
import { shuffled, type Rng } from "./test-draw";

export interface EarnQuestion { word: string; meaning: string; options: string[] }

/** n different words, each with its meaning and three other meanings, all shuffled; fewer when the pool is small */
export function makeEarnRound(pool: { w: string; m: string }[], n: number, rng: Rng): EarnQuestion[] {
  const meanings = [...new Set(pool.map((p) => p.m))];
  if (meanings.length < 4) return [];
  return shuffled(pool, rng)
    .slice(0, n)
    .map((p) => ({
      word: p.w,
      meaning: p.m,
      options: shuffled([p.m, ...shuffled(meanings.filter((m) => m !== p.m), rng).slice(0, 3)], rng),
    }));
}
