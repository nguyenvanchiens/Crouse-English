/**
 * Nông trại Từ Vựng: the farm the learner builds with the points earned by studying. Crops and animals carry
 * their English names (tap to hear), orders arrive as short English messages to read, and watering a crop
 * asks one word of the learner's level. Prices are set against the earning rate (a lesson brings about
 * 25–45 points): a plot of the cheapest crop costs a few points, an animal about a lesson or three.
 */

export interface FarmItem {
  id: string;
  /** English, singular and plural, as an order counts them ("two eggs", "three bundles of wheat") */
  en: string;
  plural: string;
  /** Vietnamese with its classifier, as an order's translation counts them ("2 quả trứng") */
  vi: string;
  emoji: string;
  /** points an order pays for one */
  value: number;
  /** from clearing the garden: kept in the woodpile by the gardener's shed, not on the barn's shelves (and never ordered) */
  yard?: boolean;
  /** a dish cooked in the farmhouse kitchen (content/kitchen.ts), and its word for the notebook ("bread", "bánh mì") */
  dish?: { en: string; vi: string };
  /** found in the wild, in the woods, on the beach or up the peaks away from the farm: kept in the barn, not on its shelves */
  wild?: "forest" | "beach" | "peaks";
}

export interface Crop {
  id: string;
  /** the item a harvest puts in the barn */
  item: string;
  /** the plant's name, shown on the seed packet */
  en: string;
  vi: string;
  emoji: string;
  seedCost: number;
  growMinutes: number;
  /** items one harvest gives */
  yield: number;
  /** farm XP for one harvest */
  xp: number;
  unlock: number;
}

export interface Animal {
  id: string;
  en: string;
  vi: string;
  emoji: string;
  cost: number;
  /** the crop item it eats, one per meal */
  eats: string;
  /** the item it gives after each meal */
  gives: string;
  produceMinutes: number;
  xp: number;
  unlock: number;
  /** a fish: lives in a fish pond, not a pen, and what it gives is more of its own kind */
  water?: boolean;
}

export interface Decor {
  id: string;
  en: string;
  vi: string;
  emoji: string;
  cost: number;
  unlock: number;
}

export const ITEMS: Record<string, FarmItem> = {
  wheat: { id: "wheat", en: "bundle of wheat", plural: "bundles of wheat", vi: "bó lúa mì", emoji: "🌾", value: 3 },
  carrot: { id: "carrot", en: "carrot", plural: "carrots", vi: "củ cà rốt", emoji: "🥕", value: 6 },
  corn: { id: "corn", en: "ear of corn", plural: "ears of corn", vi: "bắp ngô", emoji: "🌽", value: 9 },
  tomato: { id: "tomato", en: "tomato", plural: "tomatoes", vi: "quả cà chua", emoji: "🍅", value: 12 },
  potato: { id: "potato", en: "potato", plural: "potatoes", vi: "củ khoai tây", emoji: "🥔", value: 16 },
  sunflower: { id: "sunflower", en: "sunflower", plural: "sunflowers", vi: "bông hướng dương", emoji: "🌻", value: 20 },
  strawberry: { id: "strawberry", en: "box of strawberries", plural: "boxes of strawberries", vi: "hộp dâu tây", emoji: "🍓", value: 24 },
  pumpkin: { id: "pumpkin", en: "pumpkin", plural: "pumpkins", vi: "quả bí ngô", emoji: "🎃", value: 34 },
  egg: { id: "egg", en: "egg", plural: "eggs", vi: "quả trứng", emoji: "🥚", value: 8 },
  wool: { id: "wool", en: "ball of wool", plural: "balls of wool", vi: "cuộn len", emoji: "🧶", value: 15 },
  milk: { id: "milk", en: "bottle of milk", plural: "bottles of milk", vi: "chai sữa", emoji: "🥛", value: 22 },
  honey: { id: "honey", en: "jar of honey", plural: "jars of honey", vi: "hũ mật ong", emoji: "🍯", value: 32 },
  apple: { id: "apple", en: "apple", plural: "apples", vi: "quả táo", emoji: "🍎", value: 4 },
  orange: { id: "orange", en: "orange", plural: "oranges", vi: "quả cam", emoji: "🍊", value: 7 },
  lemon: { id: "lemon", en: "lemon", plural: "lemons", vi: "quả chanh vàng", emoji: "🍋", value: 10 },
  peach: { id: "peach", en: "peach", plural: "peaches", vi: "quả đào", emoji: "🍑", value: 13 },
  // from the fish ponds: most fish say the same for one and for many ("three salmon"), a lobster does not
  tilapia: { id: "tilapia", en: "tilapia", plural: "tilapia", vi: "con cá rô phi", emoji: "🐟", value: 10 },
  salmon: { id: "salmon", en: "salmon", plural: "salmon", vi: "con cá hồi", emoji: "🐠", value: 26 },
  lobster: { id: "lobster", en: "lobster", plural: "lobsters", vi: "con tôm hùm", emoji: "🦞", value: 38 },
  // from clearing the garden: the wild trees and branches give logs, the rocks stones
  log: { id: "log", en: "log", plural: "logs", vi: "khúc gỗ", emoji: "🪵", value: 6, yard: true },
  stone: { id: "stone", en: "stone", plural: "stones", vi: "hòn đá", emoji: "🪨", value: 4, yard: true },
  // cooked in the farmhouse kitchen, each worth about half as much again as what goes into it
  bread: { id: "bread", en: "loaf of bread", plural: "loaves of bread", vi: "ổ bánh mì", emoji: "🍞", value: 13, dish: { en: "bread", vi: "bánh mì" } },
  soup: { id: "soup", en: "bowl of carrot soup", plural: "bowls of carrot soup", vi: "bát súp cà rốt", emoji: "🥣", value: 26, dish: { en: "soup", vi: "súp" } },
  popcorn: { id: "popcorn", en: "bag of popcorn", plural: "bags of popcorn", vi: "túi bỏng ngô", emoji: "🍿", value: 26, dish: { en: "popcorn", vi: "bỏng ngô" } },
  pie: { id: "pie", en: "apple pie", plural: "apple pies", vi: "chiếc bánh táo", emoji: "🥧", value: 38, dish: { en: "pie", vi: "bánh nướng có nhân" } },
  omelette: { id: "omelette", en: "omelette", plural: "omelettes", vi: "đĩa trứng tráng", emoji: "🍳", value: 40, dish: { en: "omelette", vi: "trứng tráng" } },
  fries: { id: "fries", en: "portion of fries", plural: "portions of fries", vi: "phần khoai tây chiên", emoji: "🍟", value: 46, dish: { en: "fries", vi: "khoai tây chiên" } },
  pancakes: { id: "pancakes", en: "stack of pancakes", plural: "stacks of pancakes", vi: "chồng bánh kếp", emoji: "🥞", value: 64, dish: { en: "pancake", vi: "bánh kếp" } },
  salad: { id: "salad", en: "salmon salad", plural: "salmon salads", vi: "đĩa salad cá hồi", emoji: "🥗", value: 72, dish: { en: "salad", vi: "món rau trộn (salad)" } },
  lemonade: { id: "lemonade", en: "glass of lemonade", plural: "glasses of lemonade", vi: "cốc nước chanh mật ong", emoji: "🍹", value: 75, dish: { en: "lemonade", vi: "nước chanh" } },
  jam: { id: "jam", en: "jar of jam", plural: "jars of jam", vi: "hũ mứt dâu", emoji: "🫙", value: 104, dish: { en: "jam", vi: "mứt" } },
  pumpkinsoup: { id: "pumpkinsoup", en: "bowl of pumpkin soup", plural: "bowls of pumpkin soup", vi: "bát súp bí đỏ", emoji: "🍲", value: 80, dish: { en: "pumpkin soup", vi: "súp bí đỏ" } },
  // found in the Pine Forest and on Sunny Beach, a new handful each day
  mushroom: { id: "mushroom", en: "mushroom", plural: "mushrooms", vi: "cây nấm", emoji: "🍄", value: 8, wild: "forest" },
  blackberry: { id: "blackberry", en: "bunch of blackberries", plural: "bunches of blackberries", vi: "chùm mâm xôi đen", emoji: "🫐", value: 10, wild: "forest" },
  pinecone: { id: "pinecone", en: "pine cone", plural: "pine cones", vi: "quả thông", emoji: "🌰", value: 4, wild: "forest" },
  truffle: { id: "truffle", en: "truffle", plural: "truffles", vi: "nấm truffle", emoji: "🟤", value: 45, wild: "forest" },
  seashell: { id: "seashell", en: "seashell", plural: "seashells", vi: "vỏ sò", emoji: "🐚", value: 5, wild: "beach" },
  starfish: { id: "starfish", en: "starfish", plural: "starfish", vi: "con sao biển", emoji: "⭐", value: 12, wild: "beach" },
  coral: { id: "coral", en: "piece of coral", plural: "pieces of coral", vi: "nhánh san hô", emoji: "🪸", value: 20, wild: "beach" },
  pearl: { id: "pearl", en: "pearl", plural: "pearls", vi: "viên ngọc trai", emoji: "🦪", value: 60, wild: "beach" },
  // found up on the Snowy Peaks
  snowberry: { id: "snowberry", en: "bunch of snowberries", plural: "bunches of snowberries", vi: "chùm quả tuyết", emoji: "🍒", value: 9, wild: "peaks" },
  icicle: { id: "icicle", en: "icicle", plural: "icicles", vi: "cột băng nhỏ", emoji: "🧊", value: 7, wild: "peaks" },
  frostflower: { id: "frostflower", en: "frost flower", plural: "frost flowers", vi: "hoa sương giá", emoji: "❄️", value: 18, wild: "peaks" },
  icecrystal: { id: "icecrystal", en: "ice crystal", plural: "ice crystals", vi: "tinh thể băng", emoji: "💠", value: 70, wild: "peaks" },
};

/**
 * The orchard's fruit, one kind to each of its rows (nearest the road first): a ripe tree is picked by hand or by
 * a villager from the orchard houses, and bears again after its time. A row bears once the farm reaches its level.
 */
export interface Fruit {
  id: string;
  /** the item a picking puts in the barn */
  item: string;
  en: string;
  vi: string;
  emoji: string;
  growMinutes: number;
  /** items one picking gives */
  yield: number;
  xp: number;
  unlock: number;
  /** the fruit's colour on the tree: light, main, shade */
  colour: [string, string, string];
}
export const FRUITS: Fruit[] = [
  { id: "apple", item: "apple", en: "apple tree", vi: "cây táo", emoji: "🍎", growMinutes: 20, yield: 3, xp: 2, unlock: 1, colour: ["#ff6b5e", "#e0262f", "#981624"] },
  { id: "orange", item: "orange", en: "orange tree", vi: "cây cam", emoji: "🍊", growMinutes: 40, yield: 3, xp: 3, unlock: 3, colour: ["#ffc35a", "#ff8a1c", "#c25a0e"] },
  { id: "lemon", item: "lemon", en: "lemon tree", vi: "cây chanh vàng", emoji: "🍋", growMinutes: 60, yield: 3, xp: 4, unlock: 4, colour: ["#fff59a", "#ffd91c", "#c99a0a"] },
  { id: "peach", item: "peach", en: "peach tree", vi: "cây đào", emoji: "🍑", growMinutes: 90, yield: 3, xp: 5, unlock: 6, colour: ["#ffc7d2", "#ff7aa0", "#c2456e"] },
];
/** the orchard: its rows (one fruit each) and the trees in a row */
export const ORCHARD_ROWS = FRUITS.length;
export const ORCHARD_COLS = 5;
export const TREE_COUNT = ORCHARD_ROWS * ORCHARD_COLS;
/** the fruit of a tree, by its row */
export const fruitOfTree = (i: number) => FRUITS[Math.floor(i / ORCHARD_COLS)];

export const CROPS: Crop[] = [
  { id: "wheat", item: "wheat", en: "wheat", vi: "lúa mì", emoji: "🌾", seedCost: 1, growMinutes: 2, yield: 2, xp: 1, unlock: 1 },
  { id: "carrot", item: "carrot", en: "carrot", vi: "cà rốt", emoji: "🥕", seedCost: 3, growMinutes: 10, yield: 2, xp: 2, unlock: 1 },
  { id: "corn", item: "corn", en: "corn", vi: "ngô", emoji: "🌽", seedCost: 5, growMinutes: 30, yield: 2, xp: 3, unlock: 2 },
  { id: "tomato", item: "tomato", en: "tomato", vi: "cà chua", emoji: "🍅", seedCost: 7, growMinutes: 60, yield: 2, xp: 5, unlock: 3 },
  { id: "potato", item: "potato", en: "potato", vi: "khoai tây", emoji: "🥔", seedCost: 9, growMinutes: 120, yield: 2, xp: 7, unlock: 4 },
  { id: "sunflower", item: "sunflower", en: "sunflower", vi: "hướng dương", emoji: "🌻", seedCost: 11, growMinutes: 180, yield: 2, xp: 9, unlock: 5 },
  { id: "strawberry", item: "strawberry", en: "strawberry", vi: "dâu tây", emoji: "🍓", seedCost: 14, growMinutes: 240, yield: 2, xp: 11, unlock: 6 },
  { id: "pumpkin", item: "pumpkin", en: "pumpkin", vi: "bí ngô", emoji: "🎃", seedCost: 20, growMinutes: 480, yield: 2, xp: 16, unlock: 7 },
];

export const ANIMALS: Animal[] = [
  { id: "chicken", en: "chicken", vi: "gà", emoji: "🐔", cost: 30, eats: "wheat", gives: "egg", produceMinutes: 20, xp: 2, unlock: 2 },
  { id: "sheep", en: "sheep", vi: "cừu", emoji: "🐑", cost: 70, eats: "carrot", gives: "wool", produceMinutes: 60, xp: 4, unlock: 3 },
  { id: "cow", en: "cow", vi: "bò", emoji: "🐄", cost: 110, eats: "corn", gives: "milk", produceMinutes: 120, xp: 6, unlock: 4 },
  { id: "bee", en: "bee", vi: "ong", emoji: "🐝", cost: 150, eats: "sunflower", gives: "honey", produceMinutes: 180, xp: 8, unlock: 6 },
  // the fish ponds' fish: fed from the field (a lobster eats the tilapia), each meal nets one more of them
  { id: "tilapia", en: "tilapia", vi: "cá rô phi", emoji: "🐟", cost: 50, eats: "wheat", gives: "tilapia", produceMinutes: 30, xp: 3, unlock: 3, water: true },
  { id: "salmon", en: "salmon", vi: "cá hồi", emoji: "🐠", cost: 120, eats: "corn", gives: "salmon", produceMinutes: 120, xp: 6, unlock: 5, water: true },
  { id: "lobster", en: "lobster", vi: "tôm hùm", emoji: "🦞", cost: 180, eats: "tilapia", gives: "lobster", produceMinutes: 180, xp: 9, unlock: 7, water: true },
];

export const DECOR: Decor[] = [
  { id: "tree", en: "tree", vi: "cây xanh", emoji: "🌳", cost: 15, unlock: 1 },
  { id: "flowers", en: "flowers", vi: "khóm hoa", emoji: "🌷", cost: 20, unlock: 1 },
  { id: "scarecrow", en: "scarecrow", vi: "bù nhìn", emoji: "🧑‍🌾", cost: 40, unlock: 2 },
  { id: "dog", en: "dog", vi: "chú chó giữ nhà", emoji: "🐕", cost: 60, unlock: 3 },
  { id: "windmill", en: "windmill", vi: "cối xay gió", emoji: "🌬️", cost: 90, unlock: 4 },
  { id: "pond", en: "pond", vi: "ao cá", emoji: "🐟", cost: 120, unlock: 5 },
  { id: "house", en: "farmhouse", vi: "nhà gỗ", emoji: "🏡", cost: 200, unlock: 6 },
  { id: "rainbow", en: "rainbow", vi: "cầu vồng", emoji: "🌈", cost: 300, unlock: 8 },
];

/**
 * total XP to reach each farm level: index 0 is level 1. The first ten as they always were; past level 10 each level
 * asks 50 XP more than the one before (11 at 1,950, 20 at 8,750, 30 at 20,000), a goal of months: the XP is the
 * farmer's own (their work, their English), the villagers' work brings goods, not XP
 */
export const MAX_LEVEL = 30;
export const LEVEL_XP: number[] = [0, 20, 60, 130, 230, 370, 560, 800, 1100, 1500];
for (let level = LEVEL_XP.length + 1; level <= MAX_LEVEL; level++) LEVEL_XP.push(LEVEL_XP[level - 2] + 400 + 50 * (level - 10));

/** what the farmer is called as the farm grows: a ladder of work titles, in English, from the level each begins */
export const LEVEL_TITLES: { from: number; en: string; vi: string }[] = [
  { from: 1, en: "Newcomer", vi: "người mới" },
  { from: 3, en: "Farmhand", vi: "người phụ việc" },
  { from: 5, en: "Grower", vi: "người trồng trọt" },
  { from: 8, en: "Farmer", vi: "nông dân" },
  { from: 10, en: "Senior Farmer", vi: "nông dân lâu năm" },
  { from: 13, en: "Team Leader", vi: "trưởng nhóm" },
  { from: 16, en: "Supervisor", vi: "giám sát viên" },
  { from: 19, en: "Farm Manager", vi: "quản lý trang trại" },
  { from: 22, en: "Operations Director", vi: "giám đốc vận hành" },
  { from: 25, en: "Vice President", vi: "phó chủ tịch" },
  { from: 28, en: "Chief Executive", vi: "tổng giám đốc" },
  { from: 30, en: "Farm Tycoon", vi: "ông trùm nông trại" },
];
/** the title of a level */
export const titleOf = (level: number) => [...LEVEL_TITLES].reverse().find((t) => level >= t.from) ?? LEVEL_TITLES[0];

/** plots at the start, and the price of each extra row of three */
export const START_PLOTS = 6;
export const PLOT_ROW = 3;
export const PLOT_PRICES = [40, 80, 150, 250, 350, 450, 600, 800];
/** animal pens at the start, and the price of each extra pair */
export const START_PENS = 2;
export const PEN_PAIR = 2;
export const PEN_PRICES = [60, 120, 220, 320, 450];
/** fish ponds, dug two at a time below the pens: none at the start */
export const POND_PAIR = 2;
export const POND_PRICES = [100, 200, 350];

/** orders on the board at once, and how long a new one takes to arrive after one is sent or turned down */
export const ORDER_SLOTS = 3;
export const ORDER_WAIT_MINUTES = 10;
/** an order pays its goods' value times this, so filling orders pays a little more than the seeds cost */
export const ORDER_BONUS = 1.15;
/** what the market stall pays for one of a good, against its value: half (an order pays more, and XP too) */
export const SELL_SHARE = 0.5;
export const sellPrice = (item: string) => Math.max(1, Math.ceil((ITEMS[item]?.value ?? 0) * SELL_SHARE));
/** a watered crop is ready this much sooner (share of its whole growing time) */
export const WATER_SPEEDUP = 0.4;
/** the welcome gift on the first visit */
export const WELCOME_POINTS = 20;
/** farm XP for a fitting reply to a customer: on handing over the order, or (once an order) on asking them to wait */
export const TALK_XP = { give: 2, later: 1 };
/** "Kiếm xu nhanh": questions a round, and the points for each right answer (paid as game points, capped a day) */
export const EARN_ROUND = 5;
export const EARN_PER_RIGHT = 2;

/** Order messages: {items} is the English list in `en`, the Vietnamese list in `vi`. */
export const ORDER_TEMPLATES: { from: string; en: string; vi: string }[] = [
  { from: "Lan", en: "Hi! Could you send me {items}, please?", vi: "Chào bạn! Bạn gửi giúp mình {items} nhé?" },
  { from: "Minh", en: "I'm baking a cake for my team. I need {items}.", vi: "Mình đang nướng bánh cho cả nhóm. Mình cần {items}." },
  { from: "Sunny Café", en: "Our café is running low. We'd like {items} by today.", vi: "Quán cà phê của chúng tôi sắp hết hàng. Chúng tôi muốn có {items} trong hôm nay." },
  { from: "Mrs. Hoa", en: "My kids love fresh food. Can I order {items}?", vi: "Bọn trẻ nhà tôi rất thích đồ tươi. Tôi đặt {items} được không?" },
  { from: "Tuấn", en: "We're having a picnic this weekend. Please bring {items}.", vi: "Cuối tuần này chúng tôi đi dã ngoại. Mang giúp {items} nhé." },
  { from: "Green Kitchen", en: "The restaurant needs {items} for tonight's menu.", vi: "Nhà hàng cần {items} cho thực đơn tối nay." },
  { from: "David", en: "I'm cooking dinner for my parents. Have you got {items}?", vi: "Tôi đang nấu bữa tối cho bố mẹ. Bạn có {items} không?" },
  { from: "Mai", en: "Our office party is on Friday. We still need {items}.", vi: "Thứ Sáu này công ty mình liên hoan. Bọn mình vẫn cần {items}." },
  { from: "Tom (dev team)", en: "Hi! Quick request from the dev team: could we get {items} before Friday's sprint review?", vi: "Chào bạn! Nhóm dev nhờ chút: bọn mình lấy {items} trước buổi sprint review thứ Sáu được không?" },
  { from: "Ms. Linh (HR)", en: "Hello! We're planning a team lunch. Would it be possible to order {items}?", vi: "Xin chào! Chúng tôi đang lên kế hoạch ăn trưa cả nhóm. Có thể đặt {items} được không?" },
];

/** colours the farmer can wear, as [name, main, shade] */
export const LOOK_OPTIONS: Record<"skin" | "hair" | "shirt" | "pants", [string, string, string][]> = {
  skin: [["Sáng", "#f6cfa8", "#e0ab80"], ["Ngăm", "#d9a273", "#b97f52"], ["Hồng", "#f3c0a6", "#d99a7e"], ["Nâu", "#9a6646", "#7a4c31"]],
  hair: [["Đen", "#2b2633", "#141119"], ["Nâu", "#6b4126", "#4a2c19"], ["Vàng", "#e7c15a", "#c49b35"], ["Đỏ", "#c4502f", "#963a20"], ["Xanh", "#3d7bd9", "#2a59a3"], ["Hồng", "#e87aa8", "#c25784"]],
  shirt: [["Cam", "#ff8a3d", "#d96a22"], ["Xanh lá", "#3fae5c", "#2c8644"], ["Xanh dương", "#3e8fe0", "#2a6cb0"], ["Đỏ", "#e0453a", "#b3302a"], ["Vàng", "#ffd43b", "#d9ad1c"], ["Tím", "#8e6ce8", "#6a4cc0"], ["Trắng", "#f4f4f4", "#cfd3da"], ["Đen", "#3a3a48", "#24242e"]],
  pants: [["Xanh jean", "#3c5a9a", "#2a4072"], ["Nâu", "#7a5536", "#5a3d26"], ["Đen", "#2f2f3a", "#1c1c24"], ["Xám", "#8a8f9c", "#6b707c"], ["Xanh rêu", "#4f6b3a", "#3a5029"]],
};

export const NUMBERS_EN = ["zero", "one", "two", "three", "four", "five", "six"];

export const cropById = (id: string) => CROPS.find((c) => c.id === id);
export const animalById = (id: string) => ANIMALS.find((a) => a.id === id);
export const decorById = (id: string) => DECOR.find((d) => d.id === id);

/* ---- fishing at the lake: hear a word, pick it, land a fish (each kind goes into the notebook) */

export interface Fish {
  id: string;
  en: string;
  vi: string;
  emoji: string;
  /** how often it bites, against the others */
  weight: number;
  /** farm XP for landing one */
  xp: number;
  /** how big one comes, smallest and biggest, in centimetres */
  cm: [number, number];
}

export const FISH: Fish[] = [
  { id: "carp", en: "carp", vi: "cá chép", emoji: "🐟", weight: 30, xp: 1, cm: [20, 60] },
  { id: "catfish", en: "catfish", vi: "cá trê", emoji: "🐟", weight: 22, xp: 1, cm: [25, 80] },
  { id: "shrimp", en: "shrimp", vi: "con tôm", emoji: "🦐", weight: 20, xp: 1, cm: [5, 15] },
  { id: "boot", en: "old boot", vi: "chiếc ủng cũ", emoji: "👢", weight: 10, xp: 1, cm: [24, 32] },
  { id: "crab", en: "crab", vi: "con cua", emoji: "🦀", weight: 12, xp: 2, cm: [8, 20] },
  { id: "trout", en: "trout", vi: "cá hồi suối", emoji: "🐟", weight: 10, xp: 2, cm: [20, 50] },
  { id: "eel", en: "eel", vi: "con lươn", emoji: "🐍", weight: 8, xp: 2, cm: [40, 100] },
  { id: "goldfish", en: "goldfish", vi: "cá vàng", emoji: "🐠", weight: 5, xp: 3, cm: [5, 16] },
  { id: "pufferfish", en: "pufferfish", vi: "cá nóc", emoji: "🐡", weight: 4, xp: 3, cm: [10, 30] },
  { id: "turtle", en: "turtle", vi: "con rùa", emoji: "🐢", weight: 3, xp: 4, cm: [15, 40] },
];
export const fishById = (id: string) => FISH.find((x) => x.id === id);

/* ---- daily tasks: three a day, one of them always practice with English; all three open a chest */

export type QuestKind = "plant" | "harvest" | "feed" | "deliver" | "water" | "talk" | "fish" | "office" | "meeting";
export const QUEST_TEXT: Record<QuestKind, { say: (n: number) => string; emoji: string; xp: number; goals: number[]; learn: boolean }> = {
  plant: { say: (n) => `Gieo hạt ${n} lần`, emoji: "🌱", xp: 3, goals: [3, 4], learn: false },
  harvest: { say: (n) => `Thu hoạch ${n} lần`, emoji: "🧺", xp: 4, goals: [3, 4], learn: false },
  feed: { say: (n) => `Cho vật nuôi ăn ${n} lần`, emoji: "🐔", xp: 4, goals: [2, 3], learn: false },
  deliver: { say: (n) => `Giao ${n} đơn hàng`, emoji: "📦", xp: 6, goals: [1, 2], learn: false },
  water: { say: (n) => `Tưới cây đúng ${n} từ`, emoji: "💧", xp: 5, goals: [2, 3], learn: true },
  talk: { say: (n) => `Trả lời khách bằng tiếng Anh ${n} lần`, emoji: "💬", xp: 5, goals: [1, 2], learn: true },
  fish: { say: (n) => `Nghe và câu được ${n} con cá`, emoji: "🎣", xp: 5, goals: [2, 3], learn: true },
  office: { say: (n) => `Trả lời ${n} việc ở văn phòng`, emoji: "💼", xp: 5, goals: [1, 2], learn: true },
  meeting: { say: (n) => `Nghe hoặc nói ${n} câu ở phòng họp`, emoji: "🎧", xp: 5, goals: [2, 3], learn: true },
};
/** the chest for finishing all three of a day's tasks */
export const QUEST_CHEST = { points: 10, xp: 10 };

/* ---- the village: houses to build by the road, each bringing a villager to help on the farm, and houses by the
   orchard, whose villagers pick its fruit. A villager at work does whatever needs doing on their own; the learner
   tells one in English to go to work or to stay at home (picking the sentence that says it). The villager does the work with their
   hands and brings the English questions of the work (a watering word) back to the learner. */

/**
 * at work or at home: a farm villager at work (auto) does everything the farm needs, from the harvest to sowing a
 * mix of crops and buying animals for empty pens with the coins to spare; an orchard villager at work (fruit) picks
 */
export type VillagerJob = "auto" | "rest" | "fruit" | "tidy";
/** what a farm villager can be told, and an orchard villager */
export const FARM_JOBS: VillagerJob[] = ["auto", "rest"];
export const GROVE_JOBS: VillagerJob[] = ["fruit", "rest"];
export const GARDEN_JOBS: VillagerJob[] = ["tidy", "rest"];
/** coins the villagers always leave in the purse when they buy an animal: the seeds come first */
export const VILLAGE_SPARE = 50;
/**
 * the villagers' working day, by the learner's own clock: at work from six in the morning, home to bed at ten at
 * night. Asked kindly in English, one of them works one more hour at night, once a night
 */
export const WORKDAY = { wake: 6, sleep: 22, overtimeMinutes: 60 };
export interface Villager {
  id: string;
  name: string;
  /** colours, as indexes into LOOK_OPTIONS */
  look: { skin: number; hair: number; shirt: number; pants: number };
  /** their house's roof and its shade */
  roof: [string, string];
  hello: { en: string; vi: string };
}
/**
 * The houses: three by the road (farm work), then two by the orchard (fruit picking); each row is built in its own
 * order. Each one's price and the farm level it needs.
 */
export const HOUSES: { price: number; unlock: number; row: "street" | "orchard" | "garden" }[] = [
  { price: 120, unlock: 3, row: "street" },
  { price: 240, unlock: 5, row: "street" },
  { price: 400, unlock: 7, row: "street" },
  { price: 150, unlock: 4, row: "orchard" },
  { price: 300, unlock: 6, row: "orchard" },
  { price: 180, unlock: 4, row: "garden" },
];
/** the houses of each row, by index into HOUSES */
export const STREET_HOUSES = HOUSES.flatMap((h, i) => (h.row === "street" ? [i] : []));
export const ORCHARD_HOUSES = HOUSES.flatMap((h, i) => (h.row === "orchard" ? [i] : []));
export const GARDEN_HOUSES = HOUSES.flatMap((h, i) => (h.row === "garden" ? [i] : []));
export const VILLAGERS: Villager[] = [
  {
    id: "anna",
    name: "Anna",
    look: { skin: 2, hair: 3, shirt: 1, pants: 0 },
    roof: ["#3e8fe0", "#2a6cb0"],
    hello: { en: "Hi, I'm Anna! Thank you for the new house. I'll help with everything on the farm.", vi: "Chào bạn, mình là Anna! Cảm ơn bạn vì ngôi nhà mới. Mình sẽ giúp mọi việc ở nông trại." },
  },
  {
    id: "ben",
    name: "Ben",
    look: { skin: 1, hair: 0, shirt: 4, pants: 1 },
    roof: ["#3fae5c", "#2c8644"],
    hello: { en: "Hello, I'm Ben. Nice to meet you! I'll get to work right away.", vi: "Xin chào, tôi là Ben. Rất vui được gặp bạn! Tôi sẽ bắt tay vào việc ngay." },
  },
  {
    id: "mia",
    name: "Mia",
    look: { skin: 0, hair: 5, shirt: 5, pants: 3 },
    roof: ["#8e6ce8", "#6a4cc0"],
    hello: { en: "Hey there, I'm Mia! I love farm work. I'll start with whatever needs doing.", vi: "Chào nhé, mình là Mia! Mình mê việc nhà nông lắm. Việc gì cần làm, mình làm trước." },
  },
  {
    id: "leo",
    name: "Leo",
    look: { skin: 3, hair: 1, shirt: 0, pants: 4 },
    roof: ["#f0a030", "#c77a16"],
    hello: { en: "Hi, I'm Leo! I grew up in an orchard. I'll pick the fruit when it's ripe.", vi: "Chào bạn, mình là Leo! Mình lớn lên trong một vườn cây. Quả chín là mình đi hái." },
  },
  {
    id: "sara",
    name: "Sara",
    look: { skin: 2, hair: 2, shirt: 3, pants: 0 },
    roof: ["#2fb8a8", "#1f8a7e"],
    hello: { en: "Hello, I'm Sara. What a lovely orchard! I'll keep the trees picked for you.", vi: "Xin chào, tôi là Sara. Vườn cây đẹp quá! Tôi sẽ hái quả giúp bạn." },
  },
  {
    id: "tom",
    name: "Tom",
    look: { skin: 1, hair: 4, shirt: 2, pants: 2 },
    roof: ["#c4553f", "#9a3b2a"],
    hello: {
      en: "Hi, I'm Tom, the gardener! I'll pull up the weeds, clear away the rocks and chop down the wild trees.",
      vi: "Chào bạn, mình là Tom, người làm vườn! Mình sẽ nhổ cỏ dại, dọn đá và chặt cây mọc hoang.",
    },
  },
];
/** what a villager asks when the learner comes to talk */
export const VILLAGER_ASK = {
  work: [
    { en: "Hi, boss! I'm keeping busy. Should I keep working, or can I take a break?", vi: "Chào sếp! Tôi vẫn đang làm việc. Tôi làm tiếp hay được nghỉ một chút?" },
    { en: "Good to see you! The farm is busy today. Do you need me to keep going?", vi: "Gặp bạn vui quá! Hôm nay nông trại nhiều việc. Bạn cần tôi làm tiếp không?" },
    { en: "Hello! Everything is going well. Any changes for me?", vi: "Chào bạn! Mọi việc đều ổn. Có gì thay đổi cho tôi không?" },
  ],
  rest: [
    { en: "Hi, boss! I'm having a nice rest at home. Is it time to go back to work?", vi: "Chào sếp! Tôi đang nghỉ ở nhà rất thoải mái. Đến giờ quay lại làm việc chưa?" },
    { en: "Hello! I'm enjoying my day off. Do you need me on the farm?", vi: "Chào bạn! Tôi đang tận hưởng ngày nghỉ. Bạn cần tôi ra nông trại không?" },
  ],
};
/** what an orchard villager says when the learner comes to talk, by how the orchard is doing */
export const PICKER_LINES = {
  busy: { en: "The fruit is ripe, so I'm picking it now. It all goes into the barn.", vi: "Quả chín rồi nên tôi đang hái. Tất cả đều vào nhà kho." },
  wait: { en: "All the ripe fruit is picked. I'm waiting for the next fruit to grow.", vi: "Quả chín đã hái hết. Tôi đang chờ lứa quả tiếp theo." },
};
/**
 * The signposts in front of the buildings, in English: what each one is. A villager's house says what its villager
 * does, with whose house it is underneath.
 */
export const SIGNS = {
  home: "Farmhouse",
  barn: "Barn",
  shop: "Market",
  track: "Race Track",
  casino: "Casino",
  petshop: "Pet Shop",
  office: "Dev Office",
  street: "Farmhand",
  orchard: "Fruit Picker",
  garden: "Gardener",
} as const;
/** what the gardener says when the learner comes to talk, by how the garden is doing */
export const GARDENER_LINES = {
  busy: { en: "The weeds are growing back, so I'm tidying up the garden.", vi: "Cỏ dại lại mọc rồi nên tôi đang dọn dẹp khu vườn." },
  wait: { en: "The garden is neat and tidy now. I'll clear it again when the weeds grow back.", vi: "Khu vườn giờ gọn gàng sạch sẽ rồi. Khi cỏ dại mọc lại tôi sẽ dọn tiếp." },
};
/** the ways to say each job (one of each is offered), and the villager's answer once told */
export const JOB_LINES: Record<VillagerJob, { say: { en: string; vi: string }[]; reply: { en: string; vi: string }; label: string; emoji: string }> = {
  auto: {
    say: [
      { en: "Time to go to work. Please do whatever the farm needs.", vi: "Đến giờ đi làm rồi. Nông trại cần gì thì làm nấy nhé." },
      { en: "Could you go back to work on the farm, please?", vi: "Bạn quay lại làm việc ở nông trại giúp tôi nhé?" },
      { en: "Let's get to work! Look after the crops and the animals.", vi: "Bắt tay vào việc thôi! Lo cả cây trồng lẫn vật nuôi nhé." },
    ],
    reply: {
      en: "On my way! I'll plant, harvest, feed the animals, and buy new ones when we have coins to spare. I'll ask you when I need help with a word.",
      vi: "Tôi đi ngay! Tôi sẽ gieo, thu hoạch, cho vật nuôi ăn và mua thêm con mới khi dư xu. Khi cần giúp một từ, tôi sẽ hỏi bạn.",
    },
    label: "Đi làm",
    emoji: "🧺",
  },
  rest: {
    say: [
      { en: "Take the day off and get some rest.", vi: "Nghỉ một ngày và nghỉ ngơi đi." },
      { en: "You can have a break today.", vi: "Hôm nay bạn có thể nghỉ." },
      { en: "No work today. Enjoy your day off!", vi: "Hôm nay không có việc. Tận hưởng ngày nghỉ nhé!" },
    ],
    reply: { en: "Thanks, boss! I'll be at home if you need me.", vi: "Cảm ơn sếp! Tôi ở nhà nếu bạn cần." },
    label: "Nghỉ ở nhà",
    emoji: "💤",
  },
  fruit: {
    say: [
      { en: "Time to go to work. Please pick the ripe fruit.", vi: "Đến giờ đi làm rồi. Hái giúp tôi quả chín nhé." },
      { en: "Could you go back to the orchard, please?", vi: "Bạn quay lại vườn cây giúp tôi nhé?" },
      { en: "Let's get to work! The fruit trees need you.", vi: "Bắt tay vào việc thôi! Vườn cây cần bạn đấy." },
    ],
    reply: { en: "On my way! I'll pick the fruit when it's ripe.", vi: "Tôi đi ngay! Quả chín là tôi đi hái." },
    label: "Đi làm",
    emoji: "🍎",
  },
  tidy: {
    say: [
      { en: "Time to go to work. Please tidy up the garden.", vi: "Đến giờ đi làm rồi. Dọn dẹp khu vườn giúp tôi nhé." },
      { en: "Could you clear the weeds and the wild trees, please?", vi: "Bạn dọn giúp tôi cỏ dại và cây mọc hoang nhé?" },
      { en: "Let's get to work! The garden is getting messy.", vi: "Bắt tay vào việc thôi! Khu vườn đang bừa bộn rồi." },
    ],
    reply: { en: "On my way! I'll keep the garden neat and stack the logs and stones by my shed.", vi: "Tôi đi ngay! Tôi sẽ giữ khu vườn gọn gàng và xếp gỗ, đá cạnh nhà kho nhỏ của tôi." },
    label: "Đi dọn vườn",
    emoji: "🪓",
  },
};
/** at night: what a villager says when woken, and what the learner can say to them (in place of the jobs) */
export const NIGHT_LINES = {
  asleep: { en: "It's late, so I've finished work for today. I'll start again at six in the morning.", vi: "Muộn rồi nên hôm nay tôi nghỉ làm. Sáu giờ sáng tôi làm tiếp." },
  late: { en: "I'm working one more hour tonight, as you asked. Then I'm off to bed!", vi: "Tối nay tôi làm thêm một tiếng như bạn nhờ. Xong là đi ngủ!" },
  tired: { en: "I already worked late tonight. I really need some sleep now!", vi: "Tối nay tôi làm thêm rồi. Giờ tôi phải đi ngủ thật đây!" },
};
export type NightWord = "overtime" | "night";
export const NIGHT_WORDS: Record<NightWord, { say: { en: string; vi: string }[]; reply: { en: string; vi: string }; label: string; emoji: string }> = {
  overtime: {
    say: [
      { en: "Could you work one more hour tonight, please?", vi: "Tối nay bạn làm thêm một tiếng nữa giúp tôi nhé?" },
      { en: "Would you mind working overtime tonight?", vi: "Tối nay bạn làm thêm giờ giúp tôi được không?" },
      { en: "Can you stay up and work a little longer?", vi: "Bạn thức làm thêm một chút được không?" },
    ],
    reply: { en: "Sure, I can work one more hour. Then I'm going to bed!", vi: "Được thôi, tôi làm thêm một tiếng. Xong là đi ngủ đấy!" },
    label: "Làm thêm 1 tiếng",
    emoji: "⏰",
  },
  night: {
    say: [
      { en: "Good night! See you in the morning.", vi: "Chúc ngủ ngon! Sáng mai gặp lại." },
      { en: "Sleep well. See you tomorrow.", vi: "Ngủ ngon nhé. Mai gặp lại." },
      { en: "Have a good rest. Good night!", vi: "Nghỉ ngơi cho khỏe nhé. Chúc ngủ ngon!" },
    ],
    reply: { en: "Good night, boss!", vi: "Chúc sếp ngủ ngon!" },
    label: "Đi ngủ",
    emoji: "💤",
  },
};

/* ---- the garden: weeds, branches, rocks and saplings come up on the grass by themselves, and a sapling left alone
   grows into a tree. The farmer clears them by hand (a tree takes a few chops), or the gardener does it; the trees
   and branches give logs, the rocks stones, to sell at the stall. Each one teaches the verb for clearing it. */

export type DebrisKind = "weed" | "branch" | "rock" | "sapling" | "tree" | "stump";
export interface DebrisInfo {
  id: DebrisKind;
  en: string;
  vi: string;
  emoji: string;
  /** what clearing it is called: the phrase to learn, and a sentence saying it was done */
  verb: { en: string; vi: string };
  done: { en: string; vi: string };
  /** taps (or chops) to clear it */
  hits: number;
  /** what it gives, how many, and XP */
  item?: string;
  qty: number;
  xp: number;
}
export const DEBRIS: Record<DebrisKind, DebrisInfo> = {
  weed: {
    id: "weed", en: "weeds", vi: "cỏ dại", emoji: "🌿", hits: 1, qty: 0, xp: 1,
    verb: { en: "pull up the weeds", vi: "nhổ cỏ dại" },
    done: { en: "You pulled up the weeds.", vi: "Bạn đã nhổ cỏ dại." },
  },
  branch: {
    id: "branch", en: "branch", vi: "cành cây khô", emoji: "🥢", hits: 1, item: "log", qty: 1, xp: 1,
    verb: { en: "pick up the branch", vi: "nhặt cành cây" },
    done: { en: "You picked up a fallen branch.", vi: "Bạn đã nhặt một cành cây rụng." },
  },
  rock: {
    id: "rock", en: "rock", vi: "tảng đá", emoji: "🪨", hits: 2, item: "stone", qty: 2, xp: 2,
    verb: { en: "break up the rock", vi: "đập vỡ tảng đá" },
    done: { en: "You broke up the rock.", vi: "Bạn đã đập vỡ tảng đá." },
  },
  sapling: {
    id: "sapling", en: "sapling", vi: "cây non", emoji: "🌱", hits: 1, qty: 0, xp: 1,
    verb: { en: "dig up the sapling", vi: "đào cây non lên" },
    done: { en: "You dug up the sapling before it grew into a tree.", vi: "Bạn đã đào cây non lên trước khi nó thành cây to." },
  },
  tree: {
    id: "tree", en: "tree", vi: "cây mọc hoang", emoji: "🌳", hits: 3, item: "log", qty: 3, xp: 4,
    verb: { en: "chop down the tree", vi: "chặt cây" },
    done: { en: "You chopped down the tree. Timber!", vi: "Bạn đã chặt đổ cây. Cây đổ đây!" },
  },
  // what a felled tree leaves behind
  stump: {
    id: "stump", en: "tree stump", vi: "gốc cây", emoji: "🪵", hits: 2, item: "log", qty: 1, xp: 2,
    verb: { en: "dig up the stump", vi: "đào gốc cây" },
    done: { en: "You dug up the stump. The ground is clear now.", vi: "Bạn đã đào gốc cây. Mặt đất giờ đã sạch." },
  },
};
/**
 * How the garden grows: a new thing every while (a random wait between the two), never more than MAX at once; the
 * kinds that come up, by weight; and how long a sapling takes to grow into a tree. A new farm starts with a few.
 */
export const GARDEN = {
  everyMin: [14, 26] as const,
  max: 14,
  start: 6,
  treeHours: 6,
  weights: { weed: 34, branch: 20, rock: 16, sapling: 30 } as Record<"weed" | "branch" | "rock" | "sapling", number>,
};
/** what a villager says on bringing a watering word to the learner */
export const VILLAGER_WATER_ASK = { en: "This plot needs water. Can you help me with this word?", vi: "Ô đất này cần tưới. Bạn giúp tôi từ này được không?" };
