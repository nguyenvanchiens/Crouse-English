/**
 * Hunting in the lands beyond the farm: where each pack of monsters lives (the Monster Wood's own kinds, at a level
 * for the place: gentle by the way in, fiercer deeper in, and fiercer on the beach than in the forest), the boss of
 * each wild corner, and the numbers of a fight out in the open. The monsters and the gear are the Monster Wood's,
 * so a sword bought or forged for one is the sword for the other.
 */
import type { MonsterId, WeaponId } from "./battle";
import type { RegionId } from "./regions";

/** a pack: so many of a kind, at a level, wandering round a spot */
export interface Camp {
  id: string;
  monster: MonsterId;
  x: number;
  y: number;
  n: number;
  lv: number;
  /** how far they wander from their spot */
  roam: number;
}
/** a wild corner's boss: one a day, with its prize the first time it falls that day */
export interface BossCamp {
  id: string;
  monster: MonsterId;
  x: number;
  y: number;
  lv: number;
  /** coins the first time it falls in a day, outside the hunt's daily pot */
  prize: number;
}

export const CAMPS: Record<RegionId, Camp[]> = {
  forest: [
    // by the way in from the farm, east of the stream: slimes, gentle
    { id: "f-slime-1", monster: "slime", x: 1440, y: 830, n: 4, lv: 1, roam: 60 },
    { id: "f-slime-2", monster: "slime", x: 1330, y: 470, n: 3, lv: 1, roam: 50 },
    { id: "f-slime-3", monster: "slime", x: 1580, y: 960, n: 3, lv: 2, roam: 60 },
    // bats over the stream
    { id: "f-bat-1", monster: "bat", x: 1190, y: 900, n: 3, lv: 2, roam: 70 },
    { id: "f-bat-2", monster: "bat", x: 1160, y: 380, n: 3, lv: 3, roam: 70 },
    // over the bridge: mushrooms round the cabin's wood
    { id: "f-mush-1", monster: "mushroom", x: 860, y: 820, n: 3, lv: 3, roam: 50 },
    { id: "f-mush-2", monster: "mushroom", x: 720, y: 300, n: 3, lv: 3, roam: 50 },
    // skeletons in the south, by the old logs
    { id: "f-skel-1", monster: "skeleton", x: 900, y: 1060, n: 3, lv: 4, roam: 50 },
    // wolves on the way to the fairy ring, and in the west
    { id: "f-wolf-1", monster: "wolf", x: 1440, y: 400, n: 3, lv: 4, roam: 60 },
    { id: "f-wolf-2", monster: "wolf", x: 300, y: 560, n: 3, lv: 5, roam: 70 },
    // skeletons under the old oaks
    { id: "f-skel-2", monster: "skeleton", x: 420, y: 260, n: 3, lv: 5, roam: 50 },
    // ghosts by the pond
    { id: "f-ghost-1", monster: "ghost", x: 560, y: 960, n: 3, lv: 6, roam: 60 },
    { id: "f-ghost-2", monster: "ghost", x: 160, y: 1160, n: 2, lv: 7, roam: 50 },
  ],
  beach: [
    // sand slimes by the way down from the farm
    { id: "b-sand-1", monster: "sandslime", x: 1160, y: 300, n: 4, lv: 6, roam: 60 },
    { id: "b-sand-2", monster: "sandslime", x: 820, y: 260, n: 3, lv: 6, roam: 60 },
    // vultures over the dunes
    { id: "b-vult-1", monster: "vulture", x: 1420, y: 230, n: 3, lv: 7, roam: 80 },
    { id: "b-vult-2", monster: "vulture", x: 480, y: 300, n: 3, lv: 7, roam: 80 },
    // scarabs on the wet sand
    { id: "b-scar-1", monster: "scarab", x: 1240, y: 620, n: 4, lv: 7, roam: 70 },
    { id: "b-scar-2", monster: "scarab", x: 680, y: 640, n: 3, lv: 8, roam: 70 },
    // bog slimes round the tide pools
    { id: "b-bog-1", monster: "bogslime", x: 340, y: 610, n: 3, lv: 8, roam: 50 },
    { id: "b-bog-2", monster: "bogslime", x: 1760, y: 620, n: 3, lv: 9, roam: 50 },
    // crocodiles by the lagoon
    { id: "b-croc-1", monster: "croc", x: 1600, y: 470, n: 3, lv: 9, roam: 60 },
    { id: "b-croc-2", monster: "croc", x: 1880, y: 470, n: 2, lv: 10, roam: 50 },
    // the beach's own: seagulls over the dunes, crabs along the water's edge, jellyfish washed up by the tide pools,
    // spiky turtles by the sandcastles, skeleton pirates by the piers (the fiercest)
    { id: "b-gull-1", monster: "seagull", x: 620, y: 190, n: 3, lv: 9, roam: 90 },
    { id: "b-gull-2", monster: "seagull", x: 1700, y: 200, n: 3, lv: 10, roam: 90 },
    { id: "b-crab-1", monster: "crab", x: 1160, y: 700, n: 4, lv: 9, roam: 60 },
    { id: "b-crab-2", monster: "crab", x: 1540, y: 690, n: 3, lv: 10, roam: 60 },
    { id: "b-jelly-1", monster: "jellyfish", x: 880, y: 600, n: 3, lv: 10, roam: 50 },
    { id: "b-jelly-2", monster: "jellyfish", x: 1320, y: 500, n: 3, lv: 11, roam: 50 },
    { id: "b-turtle-1", monster: "seaturtle", x: 600, y: 500, n: 2, lv: 11, roam: 40 },
    { id: "b-turtle-2", monster: "seaturtle", x: 1460, y: 380, n: 2, lv: 12, roam: 40 },
    { id: "b-pirate-1", monster: "pirate", x: 1300, y: 640, n: 3, lv: 12, roam: 50 },
    { id: "b-pirate-2", monster: "pirate", x: 470, y: 560, n: 3, lv: 13, roam: 50 },
  ],
  peaks: [
    // ice slimes sliding about the frozen lake, by the way in
    { id: "p-slime-1", monster: "iceslime", x: 430, y: 760, n: 4, lv: 13, roam: 70 },
    { id: "p-slime-2", monster: "iceslime", x: 560, y: 840, n: 3, lv: 14, roam: 60 },
    // frost bats over the lower slopes
    { id: "p-bat-1", monster: "icebat", x: 1220, y: 900, n: 3, lv: 14, roam: 80 },
    { id: "p-bat-2", monster: "icebat", x: 700, y: 1050, n: 3, lv: 15, roam: 80 },
    // snowmen throwing snowballs round the igloos and the middle slope
    { id: "p-snow-1", monster: "snowman", x: 820, y: 560, n: 3, lv: 15, roam: 50 },
    { id: "p-snow-2", monster: "snowman", x: 1120, y: 640, n: 3, lv: 16, roam: 50 },
    // frost wolves stalking the east and the west
    { id: "p-wolf-1", monster: "frostwolf", x: 1380, y: 700, n: 3, lv: 16, roam: 60 },
    { id: "p-wolf-2", monster: "frostwolf", x: 300, y: 540, n: 3, lv: 17, roam: 60 },
    // ice golems guarding the high ground, by the cave and below the summit
    { id: "p-golem-1", monster: "icegolem", x: 1240, y: 430, n: 3, lv: 17, roam: 50 },
    { id: "p-golem-2", monster: "icegolem", x: 1560, y: 560, n: 3, lv: 18, roam: 50 },
    { id: "p-golem-3", monster: "icegolem", x: 620, y: 250, n: 2, lv: 18, roam: 40 },
    { id: "p-wolf-3", monster: "frostwolf", x: 1080, y: 250, n: 3, lv: 19, roam: 50 },
  ],
};

export const BOSS_CAMPS: Record<RegionId, BossCamp[]> = {
  forest: [
    { id: "kingslime", monster: "kingslime", x: 1390, y: 250, lv: 6, prize: 40 },
    { id: "golem", monster: "golem", x: 1180, y: 1180, lv: 9, prize: 60 },
  ],
  beach: [
    { id: "hydra", monster: "hydra", x: 280, y: 520, lv: 12, prize: 120 },
    { id: "kingcrab", monster: "kingcrab", x: 1840, y: 690, lv: 13, prize: 150 },
    { id: "kraken", monster: "kraken", x: 720, y: 690, lv: 15, prize: 200 },
  ],
  peaks: [
    // the yeti in the ice cave's mouth, the frost giant on the summit
    { id: "yeti", monster: "yeti", x: 1480, y: 250, lv: 18, prize: 260 },
    { id: "frostgiant", monster: "frostgiant", x: 880, y: 150, lv: 21, prize: 340 },
  ],
};

/**
 * What some bosses do beyond the slam and calling their little ones: the king crab draws into its shell (a blow does
 * a quarter of its harm for a while); the kraken's arms come up out of the sand where the farmer stands, a ring
 * warning of each first.
 */
export const BOSS_POWER: Partial<Record<MonsterId, "shell" | "arms">> = { kingcrab: "shell", kraken: "arms" };
export const SHELL = { every: 9, lasts: 2.6, harm: 0.25 } as const;
export const ARMS = { every: 6, n: 3, warn: 1.1, r: 20, dmg: 1.15, reach: 170 } as const;

/** the numbers of a fight in the open */
export const HUNT = {
  /** how near the farmer comes before a monster notices (a boss sooner), and how far from home it chases */
  aggro: 64,
  bossAggro: 100,
  leash: 230,
  /** seconds a felled monster takes to come back (while the farmer is not too near its spot) */
  respawn: 40,
  /** the farmer's health: to start, and more each hunter level */
  hp: 100,
  hpLevel: 12,
  /** each hunter level hits this much harder */
  dmgLevel: 0.08,
  /** health back a second (a share of full) once out of the fight this long */
  regen: 0.05,
  regenWait: 5,
  /** mana, and mana back a second */
  mp: 50,
  mpRegen: 5,
  /** a monster's touch: the wait between, and how far it knocks the farmer back */
  touchEvery: 0.9,
  knock: 20,
  /** a critical hit's chance, doubling the blow */
  crit: 0.08,
  /** what drops: a potion now and then, a weapon rarely (a boss always), and the reach of picking up */
  potion: 0.06,
  weapon: 0.006,
  pick: 12,
  magnet: 44,
} as const;

/** a monster's level: what it hits and how much health it has, against the Monster Wood's numbers */
export const LEVEL = {
  hp: 0.25,
  dmg0: 0.7,
  dmg: 0.11,
  /** a boss out here is lighter than in the wood's arena */
  bossHp: 0.25,
  bossHpLv: 0.15,
} as const;

/**
 * How each weapon fights out in the lands: up close (a blow in front, at its reach) or from afar (a shot, at its
 * range). Its skill may reach further; its plain blow is one or the other. A shot's damage is the weapon's blow
 * times `dmg`.
 */
export const STYLE: Record<WeaponId, { ranged: boolean; range: number; dmg: number; en: string; vi: string }> = {
  sword: { ranged: false, range: 0, dmg: 1, en: "Quick blows up close", vi: "Chém nhanh ở gần" },
  axe: { ranged: false, range: 0, dmg: 1, en: "Heavy blows that hit all around", vi: "Bổ mạnh, trúng cả đám quanh mình" },
  spear: { ranged: false, range: 0, dmg: 1, en: "Long thrusts, safer up close", vi: "Đâm xa nhất trong đồ cận chiến" },
  bow: { ranged: true, range: 190, dmg: 1.5, en: "Arrows from far off", vi: "Bắn tên từ xa" },
  staff: { ranged: true, range: 160, dmg: 1.45, en: "Bolts through every monster", vi: "Tia phép xuyên qua mọi quái" },
};

/** the weapon shop: each tier sold outright, dearer and for a higher hunter level as it goes up */
export const WEAPON_SHOP = {
  /** a tier's price, times the weapon's own (the forge's) */
  times: [1, 5, 15] as const,
  /** the hunter level a tier asks */
  level: [1, 4, 8] as const,
};
/** how wide the farmer's blow or aim reaches round the way they face (radians either side) */
export const AIM = { melee: 1.25, ranged: 0.7 } as const;
