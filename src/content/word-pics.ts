/**
 * A picture for the words of A1 that can be seen, by the word in lower case: a beginner's first words are met
 * with an image, not only a translation. Used for the A1 course alone (see practice-pack.ts): higher up the same
 * spelling may mean something else. No two words of one lesson share a picture, and a word that no emoji shows
 * plainly has none; a number is written in digits.
 */
export const WORD_PICS: Readonly<Record<string, string>> = {
  hello: "👋", student: "🧑‍🎓", teacher: "🧑‍🏫", country: "🗺️", nice: "😊", friend: "🧑‍🤝‍🧑", school: "🏫",
  bag: "👜", umbrella: "☂️", phone: "📱", box: "📦", pen: "🖊️", notebook: "📓",
  family: "👨‍👩‍👧‍👦", mother: "👩", father: "👨", son: "👦", daughter: "👧", love: "❤️", house: "🏡",
  number: "🔢", twelve: "12", thirteen: "13", fifteen: "15", thirty: "30", hundred: "💯", old: "👴", age: "🎂", wrong: "❌", call: "📞",
  job: "💼", doctor: "🧑‍⚕️", engineer: "👷", driver: "🚕", vietnamese: "🇻🇳", japanese: "🇯🇵", english: "🇬🇧", time: "⏰", office: "🏢", twenty: "20",
  birth: "👶", married: "💍", alphabet: "🔤", meet: "🤝",
  morning: "🌅", breakfast: "🍳", lunch: "🍱", work: "🧑‍💻", "o'clock": "🕒",
  week: "🗓️", minute: "⏱️", appointment: "📅", quarter: "¼", half: "½", evening: "🌆",
  hobby: "🎨", enjoy: "😄", hate: "😡", swim: "🏊", dance: "💃", read: "📖", music: "🎵", football: "⚽",
  live: "🏠", gym: "🏋️", market: "🛒", dinner: "🍽️", good: "👍", game: "🎮",
  idea: "💡", cinema: "🎬",
  walk: "🚶", cold: "🥶", noodles: "🍜", sleepy: "🥱", milk: "🥛", bike: "🚲", sunny: "☀️", bus: "🚌",
  water: "💧", rice: "🍚", bread: "🍞", egg: "🥚", chicken: "🍗", coffee: "☕", bottle: "🍾", tea: "🍵", buy: "🛍️",
  shirt: "👔", dress: "👗", trousers: "👖", jacket: "🧥", colour: "🌈", black: "⚫", yellow: "🟡", green: "🟢", blue: "🔵", expensive: "💸",
  ride: "🚴", drive: "🚗", cook: "🧑‍🍳", sing: "🎤", guitar: "🎸", speak: "🗣️", child: "🧒", drink: "🥤",
  hair: "👱", curly: "🧑‍🦱", eye: "👁️", beard: "🧔", glasses: "👓", red: "🔴",
  headache: "🤕", fever: "🤒", medicine: "💊", dentist: "🦷",
  bedroom: "🛏️", bathroom: "🛁", chair: "🪑", sofa: "🛋️", window: "🪟", wash: "🧼", eat: "🍴", building: "🏢",
  pharmacy: "💊", library: "📚", supermarket: "🏪", museum: "🏛️", park: "🏞️", left: "⬅️", right: "➡️", bank: "🏦", city: "🏙️", quiet: "🤫",
  sleep: "😴", wait: "⏳", write: "✍️", run: "🏃", listen: "👂", rain: "🌧️", clean: "🧹",
  ticket: "🎫", station: "🚉", airport: "🛫", price: "🏷️", money: "💵", taxi: "🚕", train: "🚆", hotel: "🏨",
  beach: "🏖️", party: "🎉", tired: "😩", weather: "⛅", concert: "🎻", happy: "😀", food: "🍲",
};
