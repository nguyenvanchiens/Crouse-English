/**
 * A picture for the words of A1 that can be seen, by the word in lower case: a beginner's first words are met
 * with an image, not only a translation. Used for the A1 course alone (see practice-pack.ts): higher up the same
 * spelling may mean something else. No two words of one lesson share a picture, and a word that no emoji shows
 * plainly has none.
 */
export const WORD_PICS: Readonly<Record<string, string>> = {
  hello: "👋", student: "🧑‍🎓", teacher: "🧑‍🏫", country: "🗺️", nice: "😊", friend: "🧑‍🤝‍🧑",
  bag: "👜", umbrella: "☂️", phone: "📱", box: "📦", pen: "🖊️", notebook: "📓",
  family: "👨‍👩‍👧‍👦", mother: "👩", father: "👨", son: "👦", daughter: "👧",
  number: "🔢", hundred: "💯", old: "👴", age: "🎂",
  job: "💼", doctor: "🧑‍⚕️", engineer: "👷", driver: "🚕",
  morning: "🌅", breakfast: "🍳", lunch: "🍱", work: "🧑‍💻", "o'clock": "🕒",
  week: "🗓️", minute: "⏱️", appointment: "📅",
  hobby: "🎨", enjoy: "😄", hate: "😡", swim: "🏊", dance: "💃", read: "📖", music: "🎵", football: "⚽",
  live: "🏠", gym: "🏋️", market: "🛒", dinner: "🍽️",
  walk: "🚶", cold: "🥶", noodles: "🍜", sleepy: "🥱", milk: "🥛", bike: "🚲",
  water: "💧", rice: "🍚", bread: "🍞", egg: "🥚", chicken: "🍗", coffee: "☕", bottle: "🍾",
  shirt: "👔", dress: "👗", trousers: "👖", jacket: "🧥", colour: "🎨", black: "⚫", yellow: "🟡", expensive: "💎",
  ride: "🚴", drive: "🚗", cook: "🧑‍🍳", sing: "🎤", guitar: "🎸", speak: "🗣️",
  hair: "💇", curly: "🧑‍🦱", eye: "👁️", beard: "🧔", glasses: "👓",
  bedroom: "🛏️", bathroom: "🛁", chair: "🪑", sofa: "🛋️", window: "🪟",
  pharmacy: "💊", library: "📚", supermarket: "🏪", museum: "🏛️", park: "🏞️", left: "⬅️",
  sleep: "😴", wait: "⏳", write: "✍️", run: "🏃", listen: "👂", rain: "🌧️",
  beach: "🏖️", party: "🎉", tired: "😩", weather: "⛅", concert: "🎻",
};
