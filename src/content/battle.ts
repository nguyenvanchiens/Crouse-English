/**
 * The Monster Wood: what lives there, the farmer's skills, and the runes between waves. Every monster and rune
 * has its English word, so the fighting is also a word list: monsters are named as they first appear, and a
 * rune is an English adjective whose meaning must be picked to get its full power.
 */

export type MonsterId = "slime" | "bat" | "mushroom" | "skeleton" | "wolf" | "ghost" | "golem" | "kingslime";

export interface Monster {
  id: MonsterId;
  en: string;
  vi: string;
  hp: number;
  /** map pixels a second */
  speed: number;
  /** damage on touch */
  dmg: number;
  /** coins it drops, on average */
  coins: number;
  /** how far it reaches, for touching the farmer */
  r: number;
  boss?: boolean;
}

export const MONSTERS: Record<MonsterId, Monster> = {
  slime: { id: "slime", en: "slime", vi: "quái nhầy", hp: 30, speed: 26, dmg: 8, coins: 0.4, r: 6 },
  bat: { id: "bat", en: "bat", vi: "con dơi", hp: 16, speed: 58, dmg: 6, coins: 0.4, r: 5 },
  mushroom: { id: "mushroom", en: "mushroom", vi: "cây nấm", hp: 48, speed: 18, dmg: 10, coins: 0.5, r: 6 },
  skeleton: { id: "skeleton", en: "skeleton", vi: "bộ xương", hp: 40, speed: 24, dmg: 6, coins: 0.6, r: 6 },
  wolf: { id: "wolf", en: "wolf", vi: "con sói", hp: 55, speed: 36, dmg: 12, coins: 0.7, r: 7 },
  ghost: { id: "ghost", en: "ghost", vi: "con ma", hp: 36, speed: 32, dmg: 10, coins: 0.7, r: 6 },
  golem: { id: "golem", en: "golem", vi: "người đá", hp: 900, speed: 16, dmg: 22, coins: 6, r: 14, boss: true },
  kingslime: { id: "kingslime", en: "king slime", vi: "vua quái nhầy", hp: 1300, speed: 20, dmg: 20, coins: 10, r: 16, boss: true },
};

export type SkillId = "spin" | "fireball" | "frost" | "storm" | "dash";

export interface Skill {
  id: SkillId;
  /** its key, as shown on the button */
  key: string;
  vi: string;
  en: string;
  mp: number;
  /** seconds; the storm has none, it waits on its charge */
  cd: number;
  emoji: string;
  /** a line for the button's tooltip */
  say: string;
}

export const SKILLS: Skill[] = [
  { id: "spin", key: "1", vi: "Chém xoáy", en: "Spin", mp: 12, cd: 5, emoji: "🌀", say: "Chém một vòng quanh mình, đẩy lùi quái" },
  { id: "fireball", key: "2", vi: "Cầu lửa", en: "Fireball", mp: 15, cd: 2.5, emoji: "🔥", say: "Ném cầu lửa vào con quái gần nhất, nổ lan" },
  { id: "frost", key: "3", vi: "Băng giá", en: "Frost", mp: 20, cd: 9, emoji: "❄️", say: "Làm chậm và đóng băng quái xung quanh" },
  { id: "storm", key: "4", vi: "Sấm sét", en: "Storm", mp: 0, cd: 0, emoji: "⚡", say: "Tuyệt chiêu: sét đánh mọi con quái, nạp đầy bằng cách hạ quái" },
  { id: "dash", key: "Space", vi: "Lướt", en: "Dash", mp: 0, cd: 2.2, emoji: "💨", say: "Lướt nhanh và né mọi đòn trong chốc lát" },
];
export const skillById = (id: SkillId) => SKILLS.find((s) => s.id === id)!;

export type RuneId = "swift" | "mighty" | "sturdy" | "wise" | "greedy" | "fiery" | "icy" | "vampiric" | "calm" | "brave" | "lucky" | "tough";

export interface Rune {
  id: RuneId;
  /** the English adjective, shown big */
  en: string;
  /** its meaning, to be picked from four */
  vi: string;
  /** what it does, in plain English (a clue to the meaning) */
  does: string;
  emoji: string;
  /** how many times it can be taken in a run */
  max: number;
}

export const RUNES: Rune[] = [
  { id: "swift", en: "swift", vi: "nhanh nhẹn", does: "Move faster", emoji: "👟", max: 3 },
  { id: "mighty", en: "mighty", vi: "mạnh mẽ", does: "Hit harder", emoji: "💪", max: 3 },
  { id: "sturdy", en: "sturdy", vi: "cứng cáp, chắc khỏe", does: "More health", emoji: "🛡️", max: 3 },
  { id: "wise", en: "wise", vi: "khôn ngoan", does: "Skills come back sooner", emoji: "🦉", max: 3 },
  { id: "greedy", en: "greedy", vi: "tham lam", does: "More coins, picked up from further away", emoji: "🪙", max: 2 },
  { id: "fiery", en: "fiery", vi: "rực lửa", does: "Bigger, stronger fireballs", emoji: "🔥", max: 3 },
  { id: "icy", en: "icy", vi: "lạnh giá", does: "Frost lasts longer and hits harder", emoji: "🧊", max: 3 },
  { id: "vampiric", en: "vampiric", vi: "hút máu (như ma cà rồng)", does: "Heal a little when you hit", emoji: "🧛", max: 2 },
  { id: "calm", en: "calm", vi: "bình tĩnh", does: "Mana comes back faster", emoji: "🧘", max: 3 },
  { id: "brave", en: "brave", vi: "dũng cảm", does: "Attack faster", emoji: "⚔️", max: 3 },
  { id: "lucky", en: "lucky", vi: "may mắn", does: "Critical hits: double damage", emoji: "🍀", max: 3 },
  { id: "tough", en: "tough", vi: "dai, khó bị đánh bại", does: "Take less damage", emoji: "🪨", max: 3 },
];
export const runeById = (id: RuneId) => RUNES.find((r) => r.id === id)!;

/** waves in a run; a boss closes the fifth and the last */
export const WAVES = 10;
/** coins for a rune's meaning picked right */
export const RUNE_COINS = 1;
