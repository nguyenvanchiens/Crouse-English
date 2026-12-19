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
  kingslime: { id: "kingslime", en: "king slime", vi: "vua quái nhầy", hp: 1000, speed: 20, dmg: 20, coins: 10, r: 16, boss: true },
};

export type SkillId = "dragon" | "fireball" | "frost" | "storm" | "dash";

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
  { id: "dragon", key: "1", vi: "Rồng thần", en: "Dragon", mp: 12, cd: 3, emoji: "🐉", say: "Gọi rồng bay uốn lượn xuyên qua đàn quái; hạ trùm đợt 5 thì lên cấp 2: hai con rồng" },
  { id: "fireball", key: "2", vi: "Cầu lửa", en: "Fireball", mp: 10, cd: 1.2, emoji: "🔥", say: "Ném cầu lửa vào con quái gần nhất, nổ lan" },
  { id: "frost", key: "3", vi: "Băng giá", en: "Frost", mp: 14, cd: 4.5, emoji: "❄️", say: "Làm chậm và đóng băng quái xung quanh" },
  { id: "storm", key: "4", vi: "Sấm sét", en: "Storm", mp: 0, cd: 0, emoji: "⚡", say: "Tuyệt chiêu: sét đánh mọi con quái, nạp đầy bằng cách hạ quái" },
  { id: "dash", key: "Space", vi: "Lướt", en: "Dash", mp: 0, cd: 1.2, emoji: "💨", say: "Lướt nhanh và né mọi đòn trong chốc lát" },
];
export const skillById = (id: SkillId) => SKILLS.find((s) => s.id === id)!;
/**
 * The dragon: it flies out of the farmer towards the nearest monster, weaving, through everything in its way (each
 * monster struck once), for its time. Clearing the wave with the first boss (DRAGON.upgrade) raises the skill to
 * its second level: two dragons, weaving about each other.
 */
export const DRAGON = { speed: 165, life: 1.7, dmg: 48, reach: 11, sway: 16, swayRate: 8, push: 110, aim: 210, upgrade: 5, trail: 60 };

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

export type WeaponId = "sword" | "axe" | "spear" | "bow" | "staff";

/**
 * What the farmer fights with: each changes the plain attack. The sword's blow (atk every `every` seconds,
 * within `reach`, hurting others within `cleave` of the one struck); and, with nothing in reach, a shot at one
 * up to `shot` away: `share` of the blow's damage, `pace` times the blow's wait, flying at `speed`, through
 * every monster in its way when it `pierces`. Found in chests in the Monster Wood, and kept.
 */
export interface Weapon {
  id: WeaponId;
  en: string;
  vi: string;
  emoji: string;
  does: string;
  atk: number;
  every: number;
  reach: number;
  cleave: number;
  shot: number;
  share: number;
  pace: number;
  speed: number;
  pierces: boolean;
  /** the share of damage taken it lets through: a blade fought up close guards, a bow or a staff does not */
  guard: number;
}

export const WEAPONS: Weapon[] = [
  { id: "sword", en: "wooden sword", vi: "kiếm gỗ", emoji: "🗡️", does: "Quick blows, and a magic arrow at range", atk: 15, every: 0.5, reach: 26, cleave: 16, shot: 130, share: 0.7, pace: 1.3, speed: 240, pierces: false, guard: 0.8 },
  { id: "axe", en: "battle axe", vi: "rìu chiến", emoji: "🪓", does: "Slow, heavy blows that hit all around", atk: 28, every: 0.8, reach: 28, cleave: 26, shot: 100, share: 0.45, pace: 1.2, speed: 220, pierces: false, guard: 0.7 },
  { id: "spear", en: "long spear", vi: "giáo dài", emoji: "🔱", does: "Strikes from further away", atk: 20, every: 0.55, reach: 44, cleave: 8, shot: 120, share: 0.6, pace: 1.3, speed: 260, pierces: false, guard: 0.8 },
  { id: "bow", en: "longbow", vi: "cung dài", emoji: "🏹", does: "Strong arrows from far off; weak up close", atk: 8, every: 0.5, reach: 14, cleave: 0, shot: 200, share: 0.85, pace: 1.1, speed: 320, pierces: false, guard: 1.15 },
  { id: "staff", en: "magic staff", vi: "gậy phép", emoji: "🪄", does: "Bolts that pass through every monster", atk: 9, every: 0.6, reach: 24, cleave: 6, shot: 170, share: 0.7, pace: 1.2, speed: 200, pierces: true, guard: 1.15 },
];
export const weaponById = (id: WeaponId) => WEAPONS.find((w) => w.id === id)!;
/** coins in a chest, besides its weapon */
export const CHEST_COINS = 3;
