/**
 * The hunter's own gear, besides the weapon, the armour and the ring: a hat, a necklace, gloves and boots, found on
 * monsters out in the lands (a boss always drops one) or in a chest from the smithy. Each piece has a slot, a base
 * (its look and name, by how high the monster was), a rarity (more and stronger stats the rarer) and an item level.
 * Pieces of one set worn together give more. The hunter's stat points (three a hunter level) go to four attributes.
 * Numbers only: the rolling and the sums are in lib/hero-gear.
 */

export type Slot = "helmet" | "amulet" | "gloves" | "boots";
export const SLOTS: readonly Slot[] = ["helmet", "amulet", "gloves", "boots"];
export const SLOT_INFO: Record<Slot, { en: string; vi: string; emoji: string }> = {
  helmet: { en: "Head", vi: "Mũ", emoji: "🪖" },
  amulet: { en: "Necklace", vi: "Dây chuyền", emoji: "📿" },
  gloves: { en: "Gloves", vi: "Găng tay", emoji: "🧤" },
  boots: { en: "Boots", vi: "Giày", emoji: "🥾" },
};

/** what a piece (or an attribute, or a set) can add */
export type StatId = "hp" | "mp" | "atk" | "def" | "crit" | "haste" | "dodge" | "skill" | "regen" | "coins" | "xp";
export const STAT_IDS: readonly StatId[] = ["hp", "mp", "atk", "def", "crit", "haste", "dodge", "skill", "regen", "coins", "xp"];
/** each stat's name, and whether it is a share (shown with %) or a count */
export const STAT_INFO: Record<StatId, { en: string; vi: string; pct: boolean }> = {
  hp: { en: "Health", vi: "Máu", pct: false },
  mp: { en: "Mana", vi: "Năng lượng", pct: false },
  atk: { en: "Attack", vi: "Sát thương", pct: true },
  def: { en: "Defense", vi: "Giảm sát thương", pct: true },
  crit: { en: "Crit chance", vi: "Chí mạng", pct: true },
  haste: { en: "Attack speed", vi: "Tốc đánh", pct: true },
  dodge: { en: "Dodge", vi: "Né đòn", pct: true },
  skill: { en: "Skill power", vi: "Sức chiêu", pct: true },
  regen: { en: "Mana regen", vi: "Hồi năng lượng", pct: true },
  coins: { en: "Coin find", vi: "Thêm xu", pct: true },
  xp: { en: "XP gain", vi: "Thêm kinh nghiệm", pct: true },
};
/** the most a stat adds up to, all sources together (shares in %) */
export const STAT_CAP: Partial<Record<StatId, number>> = { def: 60, dodge: 40, crit: 60, haste: 60, coins: 150, xp: 150 };

/** rarity: 0 common, 1 rare, 2 epic, 3 legendary */
export type Rarity = 0 | 1 | 2 | 3;
export const RARITY: readonly { en: string; vi: string; color: string; glow: string; main: number; salvage: number }[] = [
  { en: "Common", vi: "Thường", color: "#8a8f98", glow: "#c9ccd2", main: 1, salvage: 1 },
  { en: "Rare", vi: "Hiếm", color: "#2f7de1", glow: "#8fc2ff", main: 1.25, salvage: 2 },
  { en: "Epic", vi: "Sử thi", color: "#9b4de0", glow: "#d3a6ff", main: 1.55, salvage: 4 },
  { en: "Legendary", vi: "Huyền thoại", color: "#e8870e", glow: "#ffd27a", main: 2, salvage: 8 },
];
/** the chance of each rarity (or better) dropping: from a monster, from a boss, from the chest */
export const RARITY_ODDS = {
  mob: { legend: 0.02, epic: 0.08, rare: 0.25 },
  boss: { legend: 0.1, epic: 0.3, rare: 1 },
  chest: { legend: 0.04, epic: 0.16, rare: 0.45 },
} as const;

/** each slot's own stats (always there): at item level L, `base + per * L`, times the rarity's strength */
export const MAIN: Record<Slot, { stat: StatId; base: number; per: number }[]> = {
  helmet: [
    { stat: "hp", base: 8, per: 3 },
    { stat: "def", base: 1.5, per: 0.25 },
  ],
  amulet: [
    { stat: "atk", base: 2, per: 0.5 },
    { stat: "mp", base: 4, per: 1 },
  ],
  gloves: [
    { stat: "crit", base: 1, per: 0.2 },
    { stat: "haste", base: 2, per: 0.3 },
  ],
  boots: [
    { stat: "dodge", base: 1.5, per: 0.2 },
    { stat: "hp", base: 5, per: 2 },
  ],
};
/** an extra stat (one for a rare, two for an epic, three for a legendary): at most `base + per * L`, rolled 60–100% of it */
export const EXTRA: Record<StatId, { base: number; per: number }> = {
  hp: { base: 4, per: 2 },
  mp: { base: 3, per: 1 },
  atk: { base: 1, per: 0.35 },
  def: { base: 1, per: 0.2 },
  crit: { base: 0.5, per: 0.15 },
  haste: { base: 1, per: 0.25 },
  dodge: { base: 0.5, per: 0.15 },
  skill: { base: 2, per: 0.5 },
  regen: { base: 4, per: 1 },
  coins: { base: 3, per: 0.6 },
  xp: { base: 3, per: 0.6 },
};

/** the item level a piece is found at: the monster's; the bases change with it */
export const ITEM_LV_MAX = 30;

/**
 * The five sets, one for each band of item levels: their pieces' names, and what two and four of them worn
 * together add.
 */
export interface GearSet {
  id: string;
  en: string;
  vi: string;
  /** the lowest item level the set drops from */
  from: number;
  names: Record<Slot, { en: string; vi: string }>;
  two: Partial<Record<StatId, number>>;
  four: Partial<Record<StatId, number>>;
}
export const SETS: readonly GearSet[] = [
  {
    id: "farmhand",
    en: "Farmhand",
    vi: "Nhà nông",
    from: 1,
    names: {
      helmet: { en: "Straw Hat", vi: "Nón rơm" },
      amulet: { en: "Lucky Seed Charm", vi: "Bùa hạt giống" },
      gloves: { en: "Garden Gloves", vi: "Găng làm vườn" },
      boots: { en: "Straw Sandals", vi: "Dép rơm" },
    },
    two: { hp: 15 },
    four: { atk: 6, xp: 10 },
  },
  {
    id: "ranger",
    en: "Ranger",
    vi: "Kiểm lâm",
    from: 4,
    names: {
      helmet: { en: "Leather Cap", vi: "Mũ da" },
      amulet: { en: "Wolf Fang Necklace", vi: "Vòng nanh sói" },
      gloves: { en: "Leather Gloves", vi: "Găng da" },
      boots: { en: "Ranger Boots", vi: "Giày kiểm lâm" },
    },
    two: { hp: 30 },
    four: { atk: 10, haste: 6 },
  },
  {
    id: "knight",
    en: "Knight",
    vi: "Hiệp sĩ",
    from: 7,
    names: {
      helmet: { en: "Iron Helm", vi: "Mũ sắt" },
      amulet: { en: "Silver Amulet", vi: "Bùa bạc" },
      gloves: { en: "Iron Gauntlets", vi: "Găng sắt" },
      boots: { en: "Iron Greaves", vi: "Giày sắt" },
    },
    two: { hp: 45, def: 3 },
    four: { atk: 14, def: 6 },
  },
  {
    id: "storm",
    en: "Storm",
    vi: "Bão tố",
    from: 11,
    names: {
      helmet: { en: "Storm Crown", vi: "Vương miện bão" },
      amulet: { en: "Thunder Pendant", vi: "Mặt dây sấm" },
      gloves: { en: "Spark Gloves", vi: "Găng tia lửa" },
      boots: { en: "Wind Boots", vi: "Giày gió" },
    },
    two: { hp: 60, crit: 4 },
    four: { atk: 18, skill: 20 },
  },
  {
    id: "dragon",
    en: "Dragon",
    vi: "Rồng",
    from: 15,
    names: {
      helmet: { en: "Dragon Helm", vi: "Mũ rồng" },
      amulet: { en: "Dragon Heart", vi: "Tim rồng" },
      gloves: { en: "Dragon Claws", vi: "Vuốt rồng" },
      boots: { en: "Dragon Boots", vi: "Giày rồng" },
    },
    two: { hp: 80, def: 5 },
    four: { atk: 25, crit: 6, dodge: 5 },
  },
];

/** the hunter's stat points: so many each hunter level after the first, and what each attribute gives a point */
export const POINTS_PER_LEVEL = 3;
export type AttrId = "str" | "vit" | "spi" | "agi";
export const ATTR_IDS: readonly AttrId[] = ["str", "vit", "spi", "agi"];
export const ATTRS: Record<AttrId, { en: string; vi: string; emoji: string; gives: Partial<Record<StatId, number>> }> = {
  str: { en: "Strength", vi: "Sức mạnh", emoji: "💪", gives: { atk: 1.5 } },
  vit: { en: "Vitality", vi: "Thể lực", emoji: "❤️", gives: { hp: 6 } },
  spi: { en: "Spirit", vi: "Tinh thần", emoji: "🔮", gives: { mp: 3, skill: 2, regen: 2 } },
  agi: { en: "Agility", vi: "Nhanh nhẹn", emoji: "🍃", gives: { haste: 0.8, crit: 0.4, dodge: 0.3 } },
};
/** the coins taken to set every point free again */
export const RESET_COST = 30;

/** how many pieces the bag holds; a piece found with it full breaks down into stones at once */
export const BAG_MAX = 30;
/** the smithy's chest: a piece at the hunter's level, rarer than a monster's */
export const CHEST = { price: 90, en: "Gear Chest", vi: "Rương trang bị" } as const;
/** a monster's chance of dropping a piece (and more the higher it is); a boss always drops one */
export const PIECE_DROP = { chance: 0.07, chanceLv: 0.004 } as const;
