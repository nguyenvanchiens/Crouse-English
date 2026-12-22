/**
 * The Monster Wood: what lives there, the farmer's skills, and the runes between waves. Every monster and rune
 * has its English word, so the fighting is also a word list: monsters are named as they first appear, and a
 * rune is an English adjective whose meaning must be picked to get its full power.
 */

export type MonsterId =
  | "slime" | "bat" | "mushroom" | "skeleton" | "wolf" | "ghost" | "golem" | "kingslime"
  | "iceslime" | "icebat" | "icegolem" | "snowman" | "frostwolf" | "yeti" | "frostgiant"
  | "lavaslime" | "firebat" | "magmagolem" | "imp" | "hellhound" | "titan" | "phoenix"
  | "sandslime" | "vulture" | "sandgolem" | "cactus" | "fennec" | "sphinx" | "djinn"
  | "scarab" | "falcon" | "guardian" | "mummy" | "jackal" | "pharaoh" | "anubis"
  | "bogslime" | "mosquito" | "zombie" | "shaman" | "croc" | "hydra" | "witch"
  | "shadowslime" | "vampire" | "darkknight" | "wraith" | "archer" | "demonlord" | "blackdragon"
  | "crab" | "jellyfish" | "seagull" | "seaturtle" | "pirate" | "kingcrab" | "kraken";

/**
 * How a monster moves and attacks: hops; weaves in flying; walks straight at the farmer; fades in and out; keeps
 * its distance and throws; stalks, crouches and charges; plods and slams the ground round it (calling its little
 * ones); the king slime's splitting and leaping; the giant's boulders thrown where the farmer stands; the firebird
 * circling overhead and raining fire.
 */
export type Act = "hop" | "weave" | "walk" | "fade" | "throw" | "charge" | "slam" | "king" | "giant" | "flyer";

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
  act: Act;
  /** the wood's monster it is drawn as until its own art has loaded */
  base: MonsterId;
  /** the little ones it calls, or splits into */
  spawn?: MonsterId;
  /** what it throws */
  shot?: "bone" | "snow" | "fire" | "poison" | "curse";
}

export const MONSTERS: Record<MonsterId, Monster> = {
  slime: { id: "slime", en: "slime", vi: "quái nhầy", hp: 30, speed: 26, dmg: 8, coins: 0.4, r: 6, act: "hop", base: "slime" },
  bat: { id: "bat", en: "bat", vi: "con dơi", hp: 16, speed: 58, dmg: 6, coins: 0.4, r: 5, act: "weave", base: "bat" },
  mushroom: { id: "mushroom", en: "mushroom", vi: "cây nấm", hp: 48, speed: 18, dmg: 10, coins: 0.5, r: 6, act: "walk", base: "mushroom" },
  skeleton: { id: "skeleton", en: "skeleton", vi: "bộ xương", hp: 40, speed: 24, dmg: 6, coins: 0.6, r: 6, act: "throw", base: "skeleton", shot: "bone" },
  wolf: { id: "wolf", en: "wolf", vi: "con sói", hp: 55, speed: 36, dmg: 12, coins: 0.7, r: 7, act: "charge", base: "wolf" },
  ghost: { id: "ghost", en: "ghost", vi: "con ma", hp: 36, speed: 32, dmg: 10, coins: 0.7, r: 6, act: "fade", base: "ghost" },
  golem: { id: "golem", en: "golem", vi: "người đá", hp: 900, speed: 16, dmg: 22, coins: 6, r: 14, boss: true, act: "slam", base: "golem", spawn: "slime" },
  kingslime: { id: "kingslime", en: "king slime", vi: "vua quái nhầy", hp: 1000, speed: 20, dmg: 20, coins: 10, r: 16, boss: true, act: "king", base: "kingslime", spawn: "slime" },
  // the Frozen Cave
  iceslime: { id: "iceslime", en: "ice slime", vi: "quái nhầy băng", hp: 48, speed: 28, dmg: 10, coins: 0.5, r: 6, act: "hop", base: "slime" },
  icebat: { id: "icebat", en: "frost bat", vi: "dơi băng", hp: 26, speed: 62, dmg: 8, coins: 0.5, r: 5, act: "weave", base: "bat" },
  icegolem: { id: "icegolem", en: "ice golem", vi: "người băng nhỏ", hp: 80, speed: 20, dmg: 13, coins: 0.7, r: 7, act: "walk", base: "mushroom" },
  snowman: { id: "snowman", en: "snowman", vi: "người tuyết", hp: 60, speed: 24, dmg: 9, coins: 0.8, r: 6, act: "throw", base: "skeleton", shot: "snow" },
  frostwolf: { id: "frostwolf", en: "frost wolf", vi: "sói tuyết", hp: 85, speed: 38, dmg: 15, coins: 0.9, r: 7, act: "charge", base: "wolf" },
  yeti: { id: "yeti", en: "yeti", vi: "người tuyết khổng lồ", hp: 1500, speed: 17, dmg: 26, coins: 9, r: 15, boss: true, act: "slam", base: "golem", spawn: "iceslime" },
  frostgiant: { id: "frostgiant", en: "frost giant", vi: "khổng lồ băng giá", hp: 1800, speed: 15, dmg: 26, coins: 14, r: 16, boss: true, act: "giant", base: "golem", spawn: "icegolem" },
  // the Volcano
  lavaslime: { id: "lavaslime", en: "lava slime", vi: "quái nhầy dung nham", hp: 70, speed: 30, dmg: 13, coins: 0.7, r: 6, act: "hop", base: "slime" },
  firebat: { id: "firebat", en: "fire bat", vi: "dơi lửa", hp: 38, speed: 66, dmg: 10, coins: 0.7, r: 5, act: "weave", base: "bat" },
  magmagolem: { id: "magmagolem", en: "magma golem", vi: "người dung nham", hp: 115, speed: 21, dmg: 16, coins: 0.9, r: 7, act: "walk", base: "mushroom" },
  imp: { id: "imp", en: "fire imp", vi: "tiểu quỷ lửa", hp: 80, speed: 28, dmg: 12, coins: 1, r: 6, act: "throw", base: "skeleton", shot: "fire" },
  hellhound: { id: "hellhound", en: "hellhound", vi: "chó săn địa ngục", hp: 120, speed: 40, dmg: 18, coins: 1.1, r: 7, act: "charge", base: "wolf" },
  titan: { id: "titan", en: "lava titan", vi: "khổng lồ dung nham", hp: 2300, speed: 17, dmg: 30, coins: 12, r: 16, boss: true, act: "slam", base: "golem", spawn: "lavaslime" },
  phoenix: { id: "phoenix", en: "phoenix", vi: "phượng hoàng lửa", hp: 2500, speed: 46, dmg: 24, coins: 18, r: 14, boss: true, act: "flyer", base: "kingslime", spawn: "firebat" },
  // the Desert
  sandslime: { id: "sandslime", en: "sand slime", vi: "quái nhầy cát", hp: 95, speed: 30, dmg: 15, coins: 0.8, r: 6, act: "hop", base: "slime" },
  vulture: { id: "vulture", en: "vulture", vi: "chim kền kền", hp: 52, speed: 68, dmg: 12, coins: 0.8, r: 5, act: "weave", base: "bat" },
  sandgolem: { id: "sandgolem", en: "sand golem", vi: "người cát", hp: 155, speed: 21, dmg: 18, coins: 1, r: 7, act: "walk", base: "mushroom" },
  cactus: { id: "cactus", en: "cactus", vi: "xương rồng", hp: 108, speed: 26, dmg: 14, coins: 1.1, r: 6, act: "throw", base: "skeleton", shot: "fire" },
  fennec: { id: "fennec", en: "desert fox", vi: "cáo sa mạc", hp: 160, speed: 44, dmg: 20, coins: 1.2, r: 7, act: "charge", base: "wolf" },
  sphinx: { id: "sphinx", en: "sphinx", vi: "tượng nhân sư", hp: 3000, speed: 16, dmg: 32, coins: 14, r: 16, boss: true, act: "giant", base: "golem", spawn: "sandslime" },
  djinn: { id: "djinn", en: "djinn", vi: "thần đèn", hp: 3200, speed: 44, dmg: 26, coins: 20, r: 14, boss: true, act: "flyer", base: "kingslime", spawn: "vulture" },
  // the Tomb
  scarab: { id: "scarab", en: "scarab", vi: "bọ hung", hp: 125, speed: 32, dmg: 17, coins: 0.9, r: 6, act: "hop", base: "slime" },
  falcon: { id: "falcon", en: "falcon", vi: "chim ưng", hp: 66, speed: 72, dmg: 14, coins: 0.9, r: 5, act: "weave", base: "bat" },
  guardian: { id: "guardian", en: "tomb guardian", vi: "tượng giữ mộ", hp: 200, speed: 21, dmg: 20, coins: 1.1, r: 7, act: "walk", base: "mushroom" },
  mummy: { id: "mummy", en: "mummy", vi: "xác ướp", hp: 140, speed: 25, dmg: 16, coins: 1.2, r: 6, act: "throw", base: "skeleton", shot: "curse" },
  jackal: { id: "jackal", en: "jackal", vi: "chó rừng", hp: 210, speed: 46, dmg: 22, coins: 1.3, r: 7, act: "charge", base: "wolf" },
  pharaoh: { id: "pharaoh", en: "pharaoh", vi: "pharaoh", hp: 3800, speed: 17, dmg: 34, coins: 16, r: 16, boss: true, act: "slam", base: "golem", spawn: "mummy" },
  anubis: { id: "anubis", en: "Anubis", vi: "thần Anubis", hp: 4000, speed: 18, dmg: 34, coins: 22, r: 16, boss: true, act: "giant", base: "golem", spawn: "jackal" },
  // the Swamp
  bogslime: { id: "bogslime", en: "bog slime", vi: "quái nhầy độc", hp: 155, speed: 30, dmg: 19, coins: 1, r: 6, act: "hop", base: "slime" },
  mosquito: { id: "mosquito", en: "mosquito", vi: "con muỗi", hp: 80, speed: 76, dmg: 15, coins: 1, r: 5, act: "weave", base: "bat" },
  zombie: { id: "zombie", en: "zombie", vi: "thây ma", hp: 250, speed: 20, dmg: 22, coins: 1.2, r: 7, act: "walk", base: "mushroom" },
  shaman: { id: "shaman", en: "goblin shaman", vi: "yêu tinh pháp sư", hp: 175, speed: 26, dmg: 18, coins: 1.3, r: 6, act: "throw", base: "skeleton", shot: "poison" },
  croc: { id: "croc", en: "crocodile", vi: "cá sấu", hp: 260, speed: 46, dmg: 25, coins: 1.4, r: 7, act: "charge", base: "wolf" },
  hydra: { id: "hydra", en: "hydra", vi: "rắn chín đầu", hp: 4600, speed: 15, dmg: 36, coins: 18, r: 16, boss: true, act: "slam", base: "golem", spawn: "bogslime" },
  witch: { id: "witch", en: "witch", vi: "phù thủy", hp: 4800, speed: 48, dmg: 30, coins: 24, r: 14, boss: true, act: "flyer", base: "kingslime", spawn: "mosquito" },
  // the Dark Castle
  shadowslime: { id: "shadowslime", en: "shadow slime", vi: "quái nhầy bóng tối", hp: 190, speed: 32, dmg: 21, coins: 1.1, r: 6, act: "hop", base: "slime" },
  vampire: { id: "vampire", en: "vampire bat", vi: "dơi hút máu", hp: 95, speed: 80, dmg: 17, coins: 1.1, r: 5, act: "weave", base: "bat" },
  darkknight: { id: "darkknight", en: "dark knight", vi: "hiệp sĩ bóng tối", hp: 310, speed: 21, dmg: 26, coins: 1.4, r: 7, act: "walk", base: "mushroom" },
  wraith: { id: "wraith", en: "wraith", vi: "bóng ma", hp: 170, speed: 36, dmg: 22, coins: 1.3, r: 6, act: "fade", base: "ghost" },
  archer: { id: "archer", en: "skeleton archer", vi: "xương cung thủ", hp: 210, speed: 26, dmg: 20, coins: 1.4, r: 6, act: "throw", base: "skeleton", shot: "curse" },
  demonlord: { id: "demonlord", en: "demon lord", vi: "chúa quỷ", hp: 5600, speed: 17, dmg: 40, coins: 22, r: 16, boss: true, act: "giant", base: "golem", spawn: "shadowslime" },
  blackdragon: { id: "blackdragon", en: "black dragon", vi: "rồng đen", hp: 6000, speed: 50, dmg: 34, coins: 30, r: 14, boss: true, act: "flyer", base: "kingslime", spawn: "vampire" },
  // the beach's own, out in the lands only (not a stage of the wood's)
  crab: { id: "crab", en: "crab", vi: "con cua", hp: 140, speed: 40, dmg: 18, coins: 1, r: 6, act: "charge", base: "wolf" },
  jellyfish: { id: "jellyfish", en: "jellyfish", vi: "con sứa", hp: 110, speed: 28, dmg: 19, coins: 1.1, r: 6, act: "throw", base: "ghost", shot: "snow" },
  seagull: { id: "seagull", en: "seagull", vi: "chim hải âu", hp: 70, speed: 72, dmg: 15, coins: 1, r: 5, act: "weave", base: "bat" },
  seaturtle: { id: "seaturtle", en: "spiky turtle", vi: "rùa gai", hp: 300, speed: 16, dmg: 22, coins: 1.4, r: 7, act: "walk", base: "mushroom" },
  pirate: { id: "pirate", en: "skeleton pirate", vi: "cướp biển xương", hp: 210, speed: 30, dmg: 26, coins: 1.6, r: 6, act: "walk", base: "skeleton" },
  kingcrab: { id: "kingcrab", en: "king crab", vi: "cua hoàng đế", hp: 5000, speed: 26, dmg: 34, coins: 20, r: 16, boss: true, act: "charge", base: "golem", spawn: "crab" },
  kraken: { id: "kraken", en: "kraken", vi: "bạch tuộc khổng lồ", hp: 5600, speed: 14, dmg: 38, coins: 24, r: 18, boss: true, act: "slam", base: "golem", spawn: "jellyfish" },
};

/** whether a monster flies, over the rocks */
export const flies = (id: MonsterId) => ["weave", "fade", "flyer"].includes(MONSTERS[id].act);

/** monsters met only in the farm's lands (the beach), on no Monster Wood stage: the Monster Book leaves them out */
export const LANDS_ONLY: readonly MonsterId[] = ["crab", "jellyfish", "seagull", "seaturtle", "pirate", "kingcrab", "kraken"];
export type StageId = "wood" | "ice" | "lava" | "desert" | "tomb" | "swamp" | "castle";
/** a patch of the ground that does something: ice to slide on, lava that burns, quicksand that holds you, cursed sand that drains your mana, a poison bog, dark fire that does both (an ellipse, in map pixels) */
export interface Patch { x: number; y: number; rx: number; ry: number }
/**
 * The places to fight, one after another: each opens once the last is won (all ten waves). Each has its monsters, in
 * the order they first come (at waves 1, 2, 3, 4 and 6, and 7 for a sixth), and its two bosses (waves 5 and 10).
 */
export type Ground = "grass" | "ice" | "lava" | "sand" | "curse" | "poison" | "void";
export interface Stage {
  id: StageId;
  en: string;
  vi: string;
  emoji: string;
  pool: MonsterId[];
  bosses: [MonsterId, MonsterId];
  /** what the patches on its ground do */
  ground: Ground;
  /** how much tougher its monsters are than their numbers (health and blows), to even out the climb from stage to stage */
  tough: number;
  /** said once it opens */
  about: string;
}
export const STAGES: Stage[] = [
  { id: "wood", tough: 1.35, en: "Monster Wood", vi: "Rừng Quái Vật", emoji: "🌲", pool: ["slime", "bat", "mushroom", "skeleton", "wolf", "ghost"], bosses: ["golem", "kingslime"], ground: "grass", about: "Slimes, bats and wolves in a green wood." },
  { id: "ice", tough: 1.35, en: "Frozen Cave", vi: "Hang Băng", emoji: "❄️", pool: ["iceslime", "icebat", "icegolem", "snowman", "frostwolf"], bosses: ["yeti", "frostgiant"], ground: "ice", about: "The ice is slippery: you slide on it." },
  { id: "lava", tough: 1.3, en: "Volcano", vi: "Núi Lửa", emoji: "🌋", pool: ["lavaslime", "firebat", "magmagolem", "imp", "hellhound"], bosses: ["titan", "phoenix"], ground: "lava", about: "The lava burns: keep off it." },
  { id: "desert", tough: 1.2, en: "Desert", vi: "Sa Mạc", emoji: "🏜️", pool: ["sandslime", "vulture", "sandgolem", "cactus", "fennec"], bosses: ["sphinx", "djinn"], ground: "sand", about: "Quicksand slows you down." },
  { id: "tomb", tough: 1, en: "Tomb", vi: "Lăng Mộ", emoji: "🏺", pool: ["scarab", "falcon", "guardian", "mummy", "jackal"], bosses: ["pharaoh", "anubis"], ground: "curse", about: "Cursed sand drains your mana." },
  { id: "swamp", tough: 1, en: "Swamp", vi: "Đầm Lầy", emoji: "🐊", pool: ["bogslime", "mosquito", "zombie", "shaman", "croc"], bosses: ["hydra", "witch"], ground: "poison", about: "The bog is poison: it hurts and slows you." },
  { id: "castle", tough: 1, en: "Dark Castle", vi: "Lâu Đài Bóng Tối", emoji: "🏰", pool: ["shadowslime", "vampire", "darkknight", "wraith", "archer"], bosses: ["demonlord", "blackdragon"], ground: "void", about: "Dark fire burns you and drains your mana." },
];
export const stageById = (id: StageId) => STAGES.find((s) => s.id === id)!;
/** the patches of the clearing (bare earth in the wood, ice in the cave, lava on the volcano): the same on each */
export const PATCHES: Patch[] = [
  { x: 280, y: 346, rx: 62, ry: 56 },
  { x: 406, y: 454, rx: 58, ry: 46 },
  { x: 616, y: 216, rx: 48, ry: 38 },
  { x: 718, y: 360, rx: 45, ry: 38 },
  { x: 388, y: 164, rx: 28, ry: 18 },
  { x: 458, y: 350, rx: 35, ry: 18 },
  { x: 659, y: 506, rx: 35, ry: 26 },
];
/** lava's burn; how long ice keeps you sliding (seconds to come to your new way); quicksand's hold on your speed; the bog's poison and its hold; the mana cursed ground drains a second; the dark fire's burn */
export const GROUND = { burn: 7, slide: 0.45, sand: 0.5, poison: 5, bog: 0.75, drain: 14, dark: 9 };

export type SkillId =
  | "dash"
  | "slashwave" | "whirlwind" | "flyswords" | "swordrain"
  | "axethrow" | "quake" | "fireaxes" | "titanchop"
  | "thrust" | "charge" | "dragon" | "dragonfury"
  | "multishot" | "arrowrain" | "icearrow" | "phoenix"
  | "fireball" | "frost" | "meteor" | "storm";

export interface Skill {
  id: SkillId;
  vi: string;
  en: string;
  mp: number;
  /** seconds; a finishing move has none, it waits on its charge (filled by felling monsters) */
  cd: number;
  emoji: string;
  /** a line for the button's tooltip */
  say: string;
  /** a finishing move, on key 4 */
  ult?: boolean;
  /** what it is made of, for the runes that strengthen fire or frost */
  element?: "fire" | "frost";
}

export const SKILLS: Skill[] = [
  { id: "dash", vi: "Lướt", en: "Dash", mp: 0, cd: 1.2, emoji: "💨", say: "Lướt nhanh và né mọi đòn trong chốc lát" },
  // the sword: quick and sure
  { id: "slashwave", vi: "Sóng kiếm", en: "Slash Wave", mp: 8, cd: 1.2, emoji: "🌙", say: "Chém ra một làn sóng kiếm bay xuyên qua quái" },
  { id: "whirlwind", vi: "Lốc kiếm", en: "Whirlwind", mp: 16, cd: 5, emoji: "🌀", say: "Tung một cơn lốc lưỡi kiếm bay về phía trước, cuốn và chém quái trên đường" },
  { id: "flyswords", vi: "Phi kiếm", en: "Flying Swords", mp: 14, cd: 5, emoji: "🗡️", say: "Những thanh kiếm ánh sáng bay ra, mỗi thanh tự tìm một con quái" },
  { id: "swordrain", vi: "Mưa kiếm", en: "Sword Rain", mp: 0, cd: 0, emoji: "⚔️", say: "Tuyệt chiêu: kiếm khổng lồ rơi xuống những con quái gần nhất", ult: true },
  // the axe: heavy and wild
  { id: "axethrow", vi: "Phi rìu", en: "Axe Throw", mp: 8, cd: 1.5, emoji: "🪓", say: "Ném rìu xoay bay ra rồi quay về, chém cả hai lượt" },
  { id: "quake", vi: "Địa chấn", en: "Earth Spikes", mp: 16, cd: 6, emoji: "🪨", say: "Gai đá trồi lên thành một đường dài về phía quái, làm chúng choáng" },
  { id: "fireaxes", vi: "Rìu lửa", en: "Fire Axes", mp: 16, cd: 5, emoji: "🔥", say: "Ném ba chiếc rìu lửa xoay hình quạt, xuyên qua quái rồi nổ tung", element: "fire" },
  { id: "titanchop", vi: "Rìu khổng lồ", en: "Titan Chop", mp: 0, cd: 0, emoji: "🌟", say: "Tuyệt chiêu: một chiếc rìu vàng khổng lồ bổ xuống cả một đường dài", ult: true },
  // the spear: reach and the dragon
  { id: "thrust", vi: "Đâm xuyên", en: "Piercing Thrust", mp: 7, cd: 1, emoji: "📍", say: "Đâm một nhát dài xuyên qua hàng quái" },
  { id: "charge", vi: "Xung phong", en: "Charge", mp: 12, cd: 4, emoji: "🏇", say: "Lao thẳng tới, xuyên qua mọi con quái trên đường" },
  { id: "dragon", vi: "Rồng thần", en: "Dragon", mp: 12, cd: 3, emoji: "🐉", say: "Gọi rồng bay uốn lượn xuyên qua đàn quái; hạ trùm đợt 5 thì lên cấp 2: hai con rồng", element: "fire" },
  { id: "dragonfury", vi: "Long nộ", en: "Dragon Fury", mp: 0, cd: 0, emoji: "🐲", say: "Tuyệt chiêu: tám con rồng bay ra khắp mọi hướng", ult: true, element: "fire" },
  // the bow: from far off
  { id: "multishot", vi: "Tên chùm", en: "Multishot", mp: 8, cd: 1.4, emoji: "🎯", say: "Bắn năm mũi tên xòe ra cùng lúc" },
  { id: "arrowrain", vi: "Mưa tên", en: "Arrow Rain", mp: 16, cd: 5, emoji: "🌧️", say: "Tên rơi như mưa xuống chỗ quái đông nhất" },
  { id: "icearrow", vi: "Tên băng", en: "Ice Arrow", mp: 12, cd: 4, emoji: "🧊", say: "Mũi tên băng bay xuyên, đóng băng quái nó trúng", element: "frost" },
  { id: "phoenix", vi: "Tên phượng hoàng", en: "Phoenix Arrow", mp: 0, cd: 0, emoji: "🦅", say: "Tuyệt chiêu: mũi tên lửa hình phượng hoàng bay xuyên cả bãi", ult: true, element: "fire" },
  // the staff: magic
  { id: "fireball", vi: "Cầu lửa", en: "Fireball", mp: 10, cd: 1.2, emoji: "🔥", say: "Ném cầu lửa vào con quái gần nhất, nổ lan", element: "fire" },
  { id: "frost", vi: "Bão tuyết", en: "Blizzard", mp: 16, cd: 5, emoji: "❄️", say: "Gọi bão tuyết trút băng nhọn xuống chỗ quái: làm chậm, rồi đóng băng", element: "frost" },
  { id: "meteor", vi: "Thiên thạch", en: "Meteor", mp: 22, cd: 7, emoji: "☄️", say: "Gọi thiên thạch rơi xuống, nổ một vùng rộng", element: "fire" },
  { id: "storm", vi: "Sấm sét", en: "Storm", mp: 0, cd: 0, emoji: "⚡", say: "Tuyệt chiêu: sét đánh mọi con quái", ult: true },
];
/** each weapon's four skills, on keys 1 to 4 (the fourth its finishing move); the dash is everyone's, on Space */
export const KITS: Record<WeaponId, [SkillId, SkillId, SkillId, SkillId]> = {
  sword: ["slashwave", "whirlwind", "flyswords", "swordrain"],
  axe: ["axethrow", "quake", "fireaxes", "titanchop"],
  spear: ["thrust", "charge", "dragon", "dragonfury"],
  bow: ["multishot", "arrowrain", "icearrow", "phoenix"],
  staff: ["fireball", "frost", "meteor", "storm"],
};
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
  { id: "fiery", en: "fiery", vi: "rực lửa", does: "Fire skills hit harder", emoji: "🔥", max: 3 },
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

/**
 * A weapon's tier: two of the same weapon at one tier are forged into one of the next, which looks different, hits
 * harder and swings a little faster, and has a stronger weapon skill. Each tier has its own English name.
 */
export type Tier = 1 | 2 | 3;
export const TIERS: Tier[] = [1, 2, 3];
export const TIER_NAMES: Record<WeaponId, { en: string; vi: string }[]> = {
  sword: [
    { en: "wooden sword", vi: "kiếm gỗ" },
    { en: "steel sword", vi: "kiếm thép" },
    { en: "flame sword", vi: "kiếm lửa" },
  ],
  axe: [
    { en: "battle axe", vi: "rìu chiến" },
    { en: "iron axe", vi: "rìu sắt hai lưỡi" },
    { en: "thunder axe", vi: "rìu sấm sét" },
  ],
  spear: [
    { en: "long spear", vi: "giáo dài" },
    { en: "silver spear", vi: "giáo bạc" },
    { en: "dragon spear", vi: "giáo rồng" },
  ],
  bow: [
    { en: "longbow", vi: "cung dài" },
    { en: "hunter's bow", vi: "cung thợ săn" },
    { en: "star bow", vi: "cung sao" },
  ],
  staff: [
    { en: "magic staff", vi: "gậy phép" },
    { en: "crystal staff", vi: "gậy pha lê" },
    { en: "storm staff", vi: "gậy bão tố" },
  ],
};
export const weaponName = (id: WeaponId, tier: Tier) => TIER_NAMES[id][tier - 1];
/** a tier's blow: its damage, and its wait between blows, against the first tier's */
export const TIER_ATK = [1, 1.45, 2] as const;
export const TIER_EVERY = [1, 0.94, 0.86] as const;
/** the stars a tier is shown with */
export const tierStars = (tier: Tier) => "★".repeat(tier);

/**
 * The forge at the wood's edge, paid in the farm's coins: a new weapon of the first tier, and the fee to forge two
 * of one tier into one of the next.
 */
/**
 * A skill's levels, bought at the camp with coins and kept for good: each level hits a fifth harder and comes back a
 * little sooner, and at levels 3 and 5 the skill grows a step (one more sword, axe or spike, a wider storm…), the same
 * step a weapon of the next tier gives.
 */
export const SKILL_MAX = 5;
export const SKILL_UP = {
  /** damage added a level */
  dmg: 0.2,
  /** cooldown taken off a level */
  cd: 0.05,
  /** coins to reach each level (index 2 to 5) */
  cost: [0, 0, 25, 50, 90, 150] as readonly number[],
};
/** how much harder a skill hits at a level */
export const skillPower = (lv: number) => 1 + SKILL_UP.dmg * (lv - 1);
/** the steps a level has grown the skill by */
export const skillSteps = (lv: number) => (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0);

export const FORGE = {
  buy: { sword: 30, axe: 45, spear: 45, bow: 60, staff: 75 } as Record<WeaponId, number>,
  merge: { 1: 20, 2: 60 } as Record<1 | 2, number>,
};

/** potions, bought at the forge and drunk in a fight (each kind on its own key); a few of each at most */
export type PotionId = "hp" | "mp";
export interface Potion {
  id: PotionId;
  en: string;
  vi: string;
  emoji: string;
  price: number;
  key: string;
  /** what one gives back: a share of full health, or mana */
  gives: number;
  does: string;
}
export const POTIONS: Record<PotionId, Potion> = {
  hp: { id: "hp", en: "health potion", vi: "bình máu", emoji: "❤️", price: 15, key: "Q", gives: 0.45, does: "Heals almost half your health" },
  mp: { id: "mp", en: "mana potion", vi: "bình phép", emoji: "💧", price: 12, key: "E", gives: 40, does: "Gives back 40 mana" },
};
export const POTION_MAX = 5;

/** a skill's damage at each tier of the weapon */
export const TIER_ART = [1, 1.5, 2.2] as const;
/** each skill's numbers: damage, reach, and how long or how many times */
export const ART = {
  /** the whirlwind thrown forward: cutting all in it every so often, drawing them in */
  tornado: { dmg: 14, every: 0.15, r: 24, grow: 4, speed: 105, life: 1.5, pull: 40 },
  /** the flying swords: how many (more at each tier), each seeking its own monster */
  fly: { dmg: 42, n: 4, speed: 270, turn: 9, life: 1.6, r: 6, wait: 0.18 },
  /** the earth spikes: rising one after another along a line */
  spikes: { dmg: 45, n: 6, step: 20, from: 18, r: 16, wait: 0.12, gap: 0.06, stun: 1, aim: 170 },
  /** the fire axes: three in a fan, through everyone, bursting at the end */
  fireaxe: { dmg: 30, n: 3, fan: 0.32, speed: 215, life: 0.75, r: 8, blast: 26 },
  /** the blizzard: ice falling on a ring, slowing, then freezing at its last fall */
  blizzard: { dmg: 12, r: 44, grow: 6, wait: 0.25, every: 0.25, falls: 6, freeze: 1, aim: 200 },
  charge: { dmg: 60, speed: 330, time: 0.26, reach: 14, aim: 170 },
  rain: { dmg: 14, every: 0.2, r: 32, grow: 5, volleys: [5, 6, 7, 8, 9], wait: 0.3, aim: 220 },
  meteor: { dmg: 95, r: 46, grow: 8, wait: 0.75, aim: 200 },
  wave: { dmg: 30, speed: 220, life: 0.75, r: 9 },
  swords: { dmg: 100, r: 16, max: 10, wait: 0.25, gap: 0.08 },
  axe: { dmg: 26, speed: 230, out: 0.5, r: 7 },
  chop: { dmg: 150, len: 150, r: 22, wait: 0.45, stun: 1.2, aim: 170 },
  thrust: { dmg: 38, len: 72, r: 12, push: 60 },
  fury: { dragons: 8 },
  multi: { dmg: 18, n: 5, fan: 0.45, speed: 300, life: 0.7 },
  ice: { dmg: 45, speed: 320, life: 0.8, r: 4, freeze: 1.4 },
  phoenix: { dmg: 160, speed: 230, life: 2, r: 14 },
  storm: { dmg: 90, max: 12 },
  fireball: { dmg: 40 },
} as const;

/**
 * The pet walking with the farmer comes into the wood too: it runs at the monsters near the farmer and bites (a
 * share of the farmer's blow, `every` seconds), and brings back coins lying within `fetch` of it. Each kind has
 * its way; a pet's hearts (from tricks on the farm) make its bites harder.
 */
export interface PetFight {
  /** a bite, as a share of the farmer's plain blow */
  dmg: number;
  every: number;
  speed: number;
  fetch: number;
  /** what it bites is slowed for a moment */
  slows?: boolean;
  /** what it does, in plain English, with its gloss */
  does: string;
  vi: string;
}
export const PET_FIGHT: Record<string, PetFight> = {
  hamster: { dmg: 0.35, every: 0.8, speed: 82, fetch: 48, does: "Fetches coins from far away", vi: "nhặt xu ở xa" },
  rabbit: { dmg: 0.3, every: 0.42, speed: 108, fetch: 22, does: "Quick little bites", vi: "cắn nhanh liên tục" },
  cat: { dmg: 0.55, every: 0.65, speed: 92, fetch: 22, does: "Sharp claws", vi: "vuốt sắc" },
  dog: { dmg: 0.8, every: 0.8, speed: 96, fetch: 26, does: "Strong, brave bites", vi: "cắn mạnh, dũng cảm" },
  parrot: { dmg: 0.5, every: 0.6, speed: 112, fetch: 34, does: "Flies over rocks and pecks", vi: "bay qua đá để mổ" },
  hedgehog: { dmg: 0.55, every: 0.85, speed: 72, fetch: 22, slows: true, does: "Spikes slow monsters down", vi: "gai làm quái chậm lại" },
};
/** each heart a pet has makes its bites this much harder */
export const PET_HEART = 0.1;

/**
 * Armour and rings, bought at the forge and kept: one of each worn into the wood. Armour gives health and takes
 * a share off every blow; a ring adds one strength of its own.
 */
export type ArmorId = "leather" | "chain" | "dragon";
export interface Armor { id: ArmorId; en: string; vi: string; emoji: string; price: number; hp: number; guard: number; does: string }
export const ARMORS: Armor[] = [
  { id: "leather", en: "leather armor", vi: "giáp da", emoji: "🦺", price: 60, hp: 30, guard: 0.92, does: "+30 health, 8% less damage" },
  { id: "chain", en: "chain mail", vi: "giáp lưới thép", emoji: "⛓️", price: 160, hp: 60, guard: 0.84, does: "+60 health, 16% less damage" },
  { id: "dragon", en: "dragon scale armor", vi: "giáp vảy rồng", emoji: "🐉", price: 400, hp: 100, guard: 0.75, does: "+100 health, 25% less damage" },
];
export const armorById = (id: ArmorId) => ARMORS.find((a) => a.id === id)!;

export type RingId = "power" | "wisdom" | "fortune";
export interface Ring { id: RingId; en: string; vi: string; emoji: string; price: number; does: string }
export const RINGS: Ring[] = [
  { id: "power", en: "ring of power", vi: "nhẫn sức mạnh", emoji: "💍", price: 120, does: "Hit 15% harder" },
  { id: "wisdom", en: "ring of wisdom", vi: "nhẫn trí tuệ", emoji: "🔮", price: 120, does: "+20 mana, mana comes back faster" },
  { id: "fortune", en: "ring of fortune", vi: "nhẫn may mắn", emoji: "🍀", price: 150, does: "More critical hits and coins" },
];
export const ringById = (id: RingId) => RINGS.find((r) => r.id === id)!;
export const RING_POWER = { dmg: 0.15, mp: 20, regen: 1.3, crit: 0.08, coins: 0.25 };

/**
 * Endless mode, on a stage already won: the waves never stop, each harder than the last, with a boss every
 * `bossEvery` waves (two at a time from `twoBossesFrom`); the runes between them go on until all are taken.
 */
export const ENDLESS = { bossEvery: 5, twoBossesFrom: 20, maxCount: 40 };

/**
 * The Boss Tower: a climb, one floor at a time, each floor a boss (two on every tenth) with a few of its stage's
 * monsters at its side, fought on its stage's ground. The bosses come in the order of the stages and round again,
 * stronger each time; from floor 6 each boss has a trait, an English adjective (two from floor 21). A floor won
 * heals a little and offers a rune; the first time a floor is won it pays its coins, and every fifth floor a chest
 * too. A climb starts from the bottom or from any fifth floor already passed.
 */
/**
 * The Daily Boss: one of the tower's bosses each day, as strong as a floor a little below the best floor won (never
 * below the third). Beaten the first time in a day it pays coins (more on a floor higher up, and more for each day
 * in a row it was beaten, up to a week) and opens a weapon chest; fought again the same day it pays nothing more.
 */
/**
 * A boss below half its health flies into a rage: it glows red, moves faster and hits harder, and shouts one line
 * in English (with its Vietnamese), said aloud. The line is the boss's own: its place in the list, by the wave.
 */
export const RAGE = { at: 0.5, spd: 1.2, dmg: 1.2 } as const;
export const RAGE_LINES: { en: string; vi: string }[] = [
  { en: "You will regret this!", vi: "Ngươi sẽ phải hối hận!" },
  { en: "Now I'm really angry!", vi: "Giờ thì ta giận thật rồi!" },
  { en: "Is that all you've got?", vi: "Ngươi chỉ có thế thôi sao?" },
  { en: "Enough games!", vi: "Đùa thế đủ rồi!" },
  { en: "You can't stop me!", vi: "Ngươi không cản được ta đâu!" },
  { en: "I'm just getting started!", vi: "Ta mới chỉ bắt đầu thôi!" },
  { en: "Get out of my home!", vi: "Cút khỏi nhà của ta!" },
  { en: "You're stronger than you look.", vi: "Ngươi mạnh hơn vẻ ngoài đấy." },
  { en: "This ends now!", vi: "Mọi chuyện kết thúc tại đây!" },
  { en: "I won't lose to a farmer!", vi: "Ta không thua một nông dân đâu!" },
  { en: "You made a big mistake.", vi: "Ngươi đã phạm sai lầm lớn rồi." },
  { en: "Feel my power!", vi: "Hãy nếm sức mạnh của ta!" },
];

export const DAILY = { coins: 25, streak: 5, streakMax: 7, ease: 0.8, min: 3 } as const;

export const TOWER = {
  /** a boss's health on floor 1, and how it grows: by `grow` a floor, and by `curve` times the floors squared */
  hp: 1500,
  grow: 0.16,
  curve: 0.004,
  /** a boss's blows: its own, times `dmg0`, plus `dmgGrow` a floor */
  dmg0: 0.9,
  dmgGrow: 0.03,
  /** how much faster a boss is each floor, and the most */
  spdGrow: 0.01,
  spdMax: 1.35,
  /** each of the two bosses on a tenth floor, against one alone */
  pair: 0.65,
  /** the monsters at the boss's side: how many on floor 1, one more every `addEvery` floors, at most `addMax` */
  adds: 2,
  addEvery: 3,
  addMax: 10,
  /** their health and blows grow by this a floor */
  addGrow: 0.05,
  /** the floors a climb may start from: the first, and the one after each fifth passed */
  checkpoint: 5,
  /** the first win of a floor pays `bonus` coins plus `bonusGrow` a floor; every fifth floor brings a chest too */
  bonus: 4,
  bonusGrow: 1,
  /** a floor won gives back this share of health and all the mana */
  heal: 0.3,
  /** the floor a trait first comes on, and the floor two come on */
  traitFrom: 6,
  twoTraitsFrom: 21,
} as const;

export type TraitId = "swift" | "armored" | "furious" | "crowded";
export interface Trait {
  id: TraitId;
  /** the English adjective said before the boss's name, and its gloss */
  en: string;
  vi: string;
  /** what it does, in a few words */
  does: string;
  hp: number;
  dmg: number;
  spd: number;
  /** more of the boss's monsters at its side */
  adds: number;
}
export const TRAITS: Trait[] = [
  { id: "swift", en: "swift", vi: "nhanh nhẹn", does: "moves faster", hp: 1, dmg: 1, spd: 1.25, adds: 1 },
  { id: "armored", en: "armored", vi: "bọc giáp", does: "more health", hp: 1.5, dmg: 1, spd: 1, adds: 1 },
  { id: "furious", en: "furious", vi: "giận dữ", does: "hits harder", hp: 1, dmg: 1.3, spd: 1, adds: 1 },
  { id: "crowded", en: "crowded", vi: "đông đúc", does: "more monsters", hp: 1, dmg: 1, spd: 1, adds: 2 },
];
export const traitById = (id: TraitId) => TRAITS.find((t) => t.id === id)!;
