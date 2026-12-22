/**
 * The farmhouse kitchen: the farm's goods cooked into dishes worth more than what goes in. Each recipe is three
 * short steps in English, the verbs of cooking (knead, peel, whisk, flip, squeeze), with their Vietnamese; one verb
 * left out of a step is a word to pick while the pot is on, and the right one gets the dish done sooner. Nothing
 * waits on it: a dish cooks all the same.
 */

export interface Recipe {
  id: string;
  /** the dish it makes, an item of the barn (ITEMS) */
  dish: string;
  /** what goes in, from the barn: item and how many */
  needs: Record<string, number>;
  minutes: number;
  /** farm XP when the dish is taken off the stove */
  xp: number;
  unlock: number;
  steps: { en: string; vi: string }[];
  /** the word left out of a step (it is in that step's English), and two that do not fit */
  gap: { step: number; word: string; wrong: [string, string] };
}

/** the stove: pots at the start, the price of each one more, and how much sooner a right word makes a dish */
export const KITCHEN = { pots: 2, potPrices: [120, 300], faster: 0.5 } as const;

export const RECIPES: Recipe[] = [
  {
    id: "bread",
    dish: "bread",
    needs: { wheat: 3 },
    minutes: 5,
    xp: 2,
    unlock: 1,
    steps: [
      { en: "Mix the flour with water and a little salt.", vi: "Trộn bột mì với nước và một chút muối." },
      { en: "Knead the dough for ten minutes.", vi: "Nhào bột trong mười phút." },
      { en: "Bake it in a hot oven until it is golden.", vi: "Nướng trong lò nóng đến khi vàng." },
    ],
    gap: { step: 1, word: "Knead", wrong: ["Drink", "Paint"] },
  },
  {
    id: "soup",
    dish: "soup",
    needs: { carrot: 3 },
    minutes: 10,
    xp: 3,
    unlock: 1,
    steps: [
      { en: "Peel the carrots and cut them into small pieces.", vi: "Gọt vỏ cà rốt và cắt thành miếng nhỏ." },
      { en: "Boil them in water for twenty minutes.", vi: "Luộc trong nước hai mươi phút." },
      { en: "Blend the soup until it is smooth.", vi: "Xay súp đến khi mịn." },
    ],
    gap: { step: 0, word: "Peel", wrong: ["Fly", "Read"] },
  },
  {
    id: "popcorn",
    dish: "popcorn",
    needs: { corn: 2 },
    minutes: 8,
    xp: 3,
    unlock: 2,
    steps: [
      { en: "Heat some oil in a big pan.", vi: "Đun nóng một ít dầu trong chảo lớn." },
      { en: "Add the corn and cover the pan.", vi: "Cho ngô vào và đậy nắp chảo." },
      { en: "Shake the pan until the popping stops.", vi: "Lắc chảo đến khi hết tiếng nổ lách tách." },
    ],
    gap: { step: 2, word: "Shake", wrong: ["Sleep", "Send"] },
  },
  {
    id: "pie",
    dish: "pie",
    needs: { apple: 3, wheat: 2, egg: 1 },
    minutes: 20,
    xp: 5,
    unlock: 2,
    steps: [
      { en: "Slice the apples thinly.", vi: "Thái táo thật mỏng." },
      { en: "Lay them on the pastry and add some sugar.", vi: "Xếp lên vỏ bánh và rắc thêm ít đường." },
      { en: "Bake the pie for forty minutes.", vi: "Nướng bánh trong bốn mươi phút." },
    ],
    gap: { step: 0, word: "Slice", wrong: ["Throw", "Call"] },
  },
  {
    id: "omelette",
    dish: "omelette",
    needs: { egg: 2, tomato: 1 },
    minutes: 12,
    xp: 5,
    unlock: 3,
    steps: [
      { en: "Beat the eggs in a bowl.", vi: "Đánh trứng trong bát." },
      { en: "Pour them into a hot pan.", vi: "Đổ trứng vào chảo nóng." },
      { en: "Add the tomato and fold the omelette in half.", vi: "Cho cà chua vào rồi gập đôi trứng lại." },
    ],
    gap: { step: 1, word: "Pour", wrong: ["Plant", "Open"] },
  },
  {
    id: "fries",
    dish: "fries",
    needs: { potato: 2 },
    minutes: 15,
    xp: 6,
    unlock: 4,
    steps: [
      { en: "Cut the potatoes into long thin sticks.", vi: "Cắt khoai tây thành thanh dài và mỏng." },
      { en: "Fry them in hot oil until they are crispy.", vi: "Chiên trong dầu nóng đến khi giòn." },
      { en: "Sprinkle a little salt on top.", vi: "Rắc một chút muối lên trên." },
    ],
    gap: { step: 1, word: "Fry", wrong: ["Freeze", "Wear"] },
  },
  {
    id: "pancakes",
    dish: "pancakes",
    needs: { wheat: 2, egg: 2, milk: 1 },
    minutes: 25,
    xp: 8,
    unlock: 4,
    steps: [
      { en: "Whisk the flour, eggs and milk together.", vi: "Đánh đều bột mì, trứng và sữa với nhau." },
      { en: "Pour a little batter into a hot pan.", vi: "Đổ một ít bột vào chảo nóng." },
      { en: "Flip the pancake when bubbles appear.", vi: "Lật bánh khi thấy bọt nổi lên." },
    ],
    gap: { step: 2, word: "Flip", wrong: ["Kick", "Plant"] },
  },
  {
    id: "salad",
    dish: "salad",
    needs: { salmon: 1, tomato: 2 },
    minutes: 20,
    xp: 8,
    unlock: 5,
    steps: [
      { en: "Grill the salmon for five minutes on each side.", vi: "Nướng cá hồi năm phút mỗi mặt." },
      { en: "Chop the tomatoes.", vi: "Thái nhỏ cà chua." },
      { en: "Mix everything with a little olive oil.", vi: "Trộn tất cả với một chút dầu ô liu." },
    ],
    gap: { step: 1, word: "Chop", wrong: ["Ride", "Borrow"] },
  },
  {
    id: "lemonade",
    dish: "lemonade",
    needs: { lemon: 2, honey: 1 },
    minutes: 15,
    xp: 8,
    unlock: 6,
    steps: [
      { en: "Squeeze the lemons into a jug.", vi: "Vắt chanh vào bình." },
      { en: "Stir in the honey and some cold water.", vi: "Khuấy mật ong với ít nước lạnh." },
      { en: "Serve it with ice.", vi: "Dùng kèm đá." },
    ],
    gap: { step: 0, word: "Squeeze", wrong: ["Paint", "Sell"] },
  },
  {
    id: "jam",
    dish: "jam",
    needs: { strawberry: 3 },
    minutes: 30,
    xp: 10,
    unlock: 6,
    steps: [
      { en: "Wash the strawberries and cut off the leaves.", vi: "Rửa dâu và cắt bỏ lá." },
      { en: "Cook them slowly with sugar.", vi: "Nấu lửa nhỏ với đường." },
      { en: "Pour the hot jam into clean jars.", vi: "Đổ mứt nóng vào hũ sạch." },
    ],
    gap: { step: 0, word: "Wash", wrong: ["Write", "Climb"] },
  },
  {
    id: "pumpkinsoup",
    dish: "pumpkinsoup",
    needs: { pumpkin: 1, milk: 1 },
    minutes: 40,
    xp: 12,
    unlock: 7,
    steps: [
      { en: "Roast the pumpkin until it is soft.", vi: "Nướng bí đến khi mềm." },
      { en: "Scoop out the inside with a spoon.", vi: "Dùng thìa nạo phần ruột ra." },
      { en: "Blend it with warm milk.", vi: "Xay cùng sữa ấm." },
    ],
    gap: { step: 0, word: "Roast", wrong: ["Run", "Borrow"] },
  },
];

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);
