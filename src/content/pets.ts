/**
 * The pet shop by the road: pets to buy and name, one of them walking at the farmer's heels. A pet learns tricks
 * from commands in English: the learner reads what to tell it (in Vietnamese) and picks the English command; the
 * pet does the trick, likes its owner a little more, and the farm gets a few XP (a few times a day for each pet).
 */

/** how a pet shows a trick on the map */
export type TrickMove = "hop" | "spin" | "roll" | "sit" | "fly" | "wave";
export interface PetTrick {
  /** the command, as said to the pet */
  en: string;
  /** what the learner is asked to tell it to do, for "{name}" */
  vi: string;
  move: TrickMove;
}
export interface PetKind {
  id: string;
  en: string;
  vi: string;
  emoji: string;
  price: number;
  unlock: number;
  /** the sound it makes, in English */
  sound: string;
  /** the shop's card: what the pet is like */
  about: { en: string; vi: string };
  /** names to pick from */
  names: string[];
  /** what it praises a pet with ("Good dog!") */
  praise: string;
  tricks: PetTrick[];
}

const COME: PetTrick = { en: "Come here!", vi: "Gọi {name} lại đây", move: "hop" };
const SPIN: PetTrick = { en: "Spin around!", vi: "Bảo {name} xoay một vòng", move: "spin" };

export const PETS: PetKind[] = [
  {
    id: "hamster",
    en: "hamster",
    vi: "chuột hamster",
    emoji: "🐹",
    price: 60,
    unlock: 1,
    sound: "squeak",
    about: { en: "Hamsters are tiny and curious. They love to stuff their cheeks with seeds.", vi: "Chuột hamster nhỏ xíu và tò mò, thích nhét đầy hạt vào hai má." },
    names: ["Peanut", "Mochi", "Nibbles", "Biscuit"],
    praise: "Good little hamster!",
    tricks: [COME, SPIN, { en: "Stand up!", vi: "Bảo {name} đứng lên", move: "hop" }],
  },
  {
    id: "rabbit",
    en: "rabbit",
    vi: "con thỏ",
    emoji: "🐰",
    price: 90,
    unlock: 1,
    sound: "sniff",
    about: { en: "Rabbits are gentle and quick. A happy rabbit jumps and twists in the air.", vi: "Thỏ hiền lành và nhanh nhẹn. Thỏ vui thì nhảy cẫng và xoay người trên không." },
    names: ["Clover", "Snowball", "Hazel", "Thumper"],
    praise: "Good bunny!",
    tricks: [COME, SPIN, { en: "Jump!", vi: "Bảo {name} nhảy lên", move: "hop" }],
  },
  {
    id: "cat",
    en: "cat",
    vi: "con mèo",
    emoji: "🐱",
    price: 120,
    unlock: 2,
    sound: "meow",
    about: { en: "Cats are clever and independent, but they purr when they feel at home.", vi: "Mèo thông minh và thích tự do, nhưng sẽ kêu rừ rừ khi thấy thân thuộc." },
    names: ["Luna", "Milo", "Ginger", "Shadow"],
    praise: "Good kitty!",
    tricks: [COME, { en: "Sit!", vi: "Bảo {name} ngồi xuống", move: "sit" }, { en: "High five!", vi: "Đập tay với {name}", move: "wave" }, { en: "Roll over!", vi: "Bảo {name} lăn một vòng", move: "roll" }],
  },
  {
    id: "dog",
    en: "dog",
    vi: "con chó",
    emoji: "🐶",
    price: 150,
    unlock: 2,
    sound: "woof",
    about: { en: "Dogs are loyal and full of energy. They follow you everywhere and love to learn tricks.", vi: "Chó trung thành và tràn đầy năng lượng, theo bạn khắp nơi và rất thích học trò mới." },
    names: ["Buddy", "Max", "Daisy", "Rocky"],
    praise: "Good dog!",
    tricks: [
      { en: "Sit!", vi: "Bảo {name} ngồi xuống", move: "sit" },
      { en: "Roll over!", vi: "Bảo {name} lăn một vòng", move: "roll" },
      { en: "Shake hands!", vi: "Bảo {name} bắt tay", move: "wave" },
      SPIN,
    ],
  },
  {
    id: "parrot",
    en: "parrot",
    vi: "con vẹt",
    emoji: "🦜",
    price: 220,
    unlock: 4,
    sound: "squawk",
    about: { en: "Parrots are colourful and chatty. Some of them can copy the words they hear.", vi: "Vẹt sặc sỡ và lắm lời, có con còn nhại được những từ nghe thấy." },
    names: ["Kiwi", "Mango", "Rio", "Sunny"],
    praise: "Clever bird!",
    tricks: [
      { en: "Say hello!", vi: "Bảo {name} nói xin chào", move: "wave" },
      { en: "Fly up!", vi: "Bảo {name} bay lên", move: "fly" },
      { en: "Dance!", vi: "Bảo {name} nhảy múa", move: "spin" },
    ],
  },
  {
    id: "hedgehog",
    en: "hedgehog",
    vi: "con nhím",
    emoji: "🦔",
    price: 260,
    unlock: 5,
    sound: "huff",
    about: { en: "Hedgehogs are shy and spiky. When they are scared, they roll up into a ball.", vi: "Nhím nhút nhát và đầy gai. Khi sợ, nhím cuộn tròn lại thành một quả bóng." },
    names: ["Spike", "Pickles", "Bramble", "Pip"],
    praise: "Good hedgehog!",
    tricks: [COME, { en: "Roll up!", vi: "Bảo {name} cuộn tròn lại", move: "roll" }, { en: "Sniff around!", vi: "Bảo {name} đánh hơi xung quanh", move: "spin" }],
  },
];
export const petById = (id: string) => PETS.find((p) => p.id === id);

/** how a pet's friendship grows: points for each trick, its most in a day, and the points to each heart */
export const PET_LOVE = { trick: 5, perDay: 3, heart: 20, max: 100, xp: 2 };

/**
 * A pet's time with the farmer: a day when it comes home, ten more minutes for each English answer given right
 * while playing with it (up to three days ahead); when its time runs out it goes back to the pet shop, and is
 * brought home again for its price (its name and hearts kept). Said once when less than `warn` is left.
 */
export const PET_TIME = { start: 24 * 3600_000, add: 10 * 60_000, max: 72 * 3600_000, warn: 2 * 3600_000 };
