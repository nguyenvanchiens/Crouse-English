/**
 * What the farm's customers say, the replies the learner picks from, and the words of the farm's notebook.
 * Replies come in three kinds: handing the order over (right when everything is in the barn), asking to wait
 * (right when it is not), and replies that are never right: off topic, rude or ungrammatical, each with why.
 */
import { ANIMALS, CROPS, DEBRIS, DECOR, FISH, ITEMS } from "./farm";
import { PETS } from "./pets";
import { MOUNTS } from "./mounts";

export interface TalkLine { en: string; vi: string }
export interface WrongLine extends TalkLine { why: string }

export const GREETINGS: TalkLine[] = [
  { en: "Hi there! Have you got a minute?", vi: "Chào bạn! Bạn rảnh một chút không?" },
  { en: "Hello! I hope I'm not too early.", vi: "Xin chào! Mong là mình không đến quá sớm." },
  { en: "Good to see you again!", vi: "Rất vui được gặp lại bạn!" },
  { en: "Morning! Sorry to bother you.", vi: "Chào bạn! Xin lỗi đã làm phiền." },
  { en: "Hey! I'm here about my order.", vi: "Chào! Mình đến vì đơn hàng của mình." },
];

/** right when the order can be handed over now */
export const REPLY_GIVE: TalkLine[] = [
  { en: "Sure! Here you are. Everything's fresh.", vi: "Được chứ! Của bạn đây. Hàng tươi cả." },
  { en: "Of course. Here's your order.", vi: "Tất nhiên rồi. Đơn hàng của bạn đây." },
  { en: "Yes, it's all ready. Here you go!", vi: "Vâng, có đủ cả rồi. Gửi bạn này!" },
  { en: "Good timing! I've just packed it for you.", vi: "Đúng lúc quá! Mình vừa đóng gói xong cho bạn." },
];

/** right when the barn does not have everything yet */
export const REPLY_LATER: TalkLine[] = [
  { en: "Sorry, I don't have everything yet. Can I bring it later?", vi: "Xin lỗi, mình chưa có đủ hàng. Để lát mình mang tới nhé?" },
  { en: "I'm still growing them. Could you wait a little?", vi: "Mình vẫn đang trồng. Bạn đợi thêm chút được không?" },
  { en: "Not yet, I'm afraid. I'll get it ready as soon as I can.", vi: "Tiếc là chưa có. Mình sẽ chuẩn bị sớm nhất có thể." },
  { en: "It's not ready yet. I'll let you know when it is.", vi: "Hàng chưa xong. Khi nào xong mình báo bạn nhé." },
];

/** never right, whatever is in the barn */
export const REPLY_WRONG: WrongLine[] = [
  { en: "Yesterday I will go to the market.", vi: "(Hôm qua tôi sẽ đi chợ.)", why: "Sai ngữ pháp: yesterday (hôm qua) không đi với will (tương lai). Câu này cũng chẳng liên quan đến đơn hàng." },
  { en: "Give me the money first. Now!", vi: "(Đưa tiền trước đi. Ngay!)", why: "Cộc lốc và bất lịch sự với khách. Nói chuyện với khách nên dùng could, please, sorry." },
  { en: "My favourite colour is Tuesday.", vi: "(Màu tôi thích nhất là thứ Ba.)", why: "Vô nghĩa: Tuesday là thứ Ba, không phải một màu." },
  { en: "I am agree with you.", vi: "(Tôi đồng ý với bạn.)", why: "Sai ngữ pháp: nói I agree, không có am. Mà khách đang hỏi về đơn hàng chứ không xin ý kiến." },
  { en: "How much is the weather today?", vi: "(Thời tiết hôm nay giá bao nhiêu?)", why: "Vô nghĩa: how much hỏi giá tiền, thời tiết thì không có giá." },
  { en: "Please wait me a minute.", vi: "(Đợi tôi một chút.)", why: "Sai: phải nói wait for me. Wait luôn cần for trước người hoặc vật được đợi." },
  { en: "Nice to meet you. Goodbye forever!", vi: "(Rất vui được gặp. Vĩnh biệt!)", why: "Kỳ cục và lạc đề: không trả lời gì về đơn hàng." },
  { en: "She don't need any carrots.", vi: "(Cô ấy không cần cà rốt.)", why: "Sai ngữ pháp: she đi với doesn't, không phải don't. Và khách đang nói về chính họ." },
];

/** why a reply that fits the other case is wrong now */
export const WRONG_GIVE = "Bạn chưa có đủ hàng trong kho nên chưa giao được. Hãy hẹn khách đợi thêm.";
export const WRONG_LATER = "Kho đã có đủ hàng rồi, cứ giao luôn cho khách.";

export const NPC_THANKS: TalkLine[] = [
  { en: "Thank you so much! See you next time.", vi: "Cảm ơn bạn nhiều! Hẹn gặp lần sau." },
  { en: "Perfect, that's exactly what I needed. Thanks!", vi: "Tuyệt, đúng thứ mình cần. Cảm ơn nhé!" },
  { en: "Great! You're a lifesaver.", vi: "Tuyệt quá! Bạn cứu mình một phen đấy." },
];
export const NPC_WAIT: TalkLine[] = [
  { en: "No problem. Take your time!", vi: "Không sao. Bạn cứ từ từ!" },
  { en: "Sure, I'll come back later.", vi: "Được, lát mình quay lại." },
  { en: "That's fine. Just let me know when it's ready.", vi: "Ổn mà. Có hàng thì báo mình nhé." },
];
export const NPC_CONFUSED: TalkLine[] = [
  { en: "Sorry? I don't quite follow.", vi: "Xin lỗi? Mình chưa hiểu lắm." },
  { en: "Hmm, what do you mean?", vi: "Hừm, ý bạn là sao?" },
  { en: "Pardon? Could you say that again?", vi: "Xin lỗi? Bạn nói lại được không?" },
];

/* ---- the notebook */

export type WordGroup = "item" | "animal" | "fish" | "decor" | "place" | "sky" | "garden" | "pet";
export interface NotebookWord { id: string; group: WordGroup; en: string; vi: string; emoji: string }

export const WORD_GROUPS: { group: WordGroup; title: string; hint: string }[] = [
  { group: "item", title: "Nông sản", hint: "Thu hoạch hoặc thu từ vật nuôi để mở" },
  { group: "animal", title: "Vật nuôi", hint: "Mua con vật này để mở" },
  { group: "fish", title: "Dưới hồ", hint: "Câu được con này ở hồ để mở" },
  { group: "place", title: "Nơi chốn", hint: "Đi tới chỗ này trên bản đồ để mở" },
  { group: "sky", title: "Thời tiết và thời gian", hint: "Gặp thời tiết hoặc buổi này để mở" },
  { group: "decor", title: "Trang trí", hint: "Mua món này ở cửa hàng để mở" },
  { group: "garden", title: "Dọn vườn", hint: "Dọn thứ này trong vườn (hoặc có nó trong đống gỗ) để mở" },
  { group: "pet", title: "Thú cưng và thú cưỡi", hint: "Mua con này ở cửa hàng thú cưng để mở" },
];

/** the farm's places, by the kind of thing they are on the map */
export const PLACE_WORDS: Record<string, { en: string; vi: string; emoji: string }> = {
  home: { en: "house", vi: "ngôi nhà", emoji: "🏠" },
  barn: { en: "barn", vi: "nhà kho", emoji: "🏚️" },
  shop: { en: "market stall", vi: "sạp hàng", emoji: "🏪" },
  board: { en: "notice board", vi: "bảng thông báo", emoji: "📋" },
  plot: { en: "field", vi: "ruộng, ô đất", emoji: "🟫" },
  pen: { en: "pen", vi: "chuồng", emoji: "🐾" },
  shelf: { en: "shelf", vi: "cái kệ", emoji: "🗄️" },
  door: { en: "door", vi: "cửa ra vào", emoji: "🚪" },
  npc: { en: "customer", vi: "khách hàng", emoji: "🧑" },
  lake: { en: "lake", vi: "cái hồ", emoji: "🎣" },
  land: { en: "land for sale", vi: "đất đang bán", emoji: "🪧" },
  gate: { en: "signpost", vi: "biển chỉ đường", emoji: "🪧" },
  office: { en: "office", vi: "văn phòng", emoji: "💼" },
  petshop: { en: "pet shop", vi: "cửa hàng thú cưng", emoji: "🐾" },
};

export const SKY_WORDS: Record<string, { en: string; vi: string; emoji: string }> = {
  sunny: { en: "sunny", vi: "trời nắng", emoji: "☀️" },
  clear: { en: "clear", vi: "trời quang (không mây)", emoji: "✨" },
  cloudy: { en: "cloudy", vi: "trời nhiều mây", emoji: "☁️" },
  rainy: { en: "rainy", vi: "trời mưa", emoji: "🌧️" },
  foggy: { en: "foggy", vi: "trời có sương mù", emoji: "🌫️" },
  snowy: { en: "snowy", vi: "trời có tuyết", emoji: "🌨️" },
  morning: { en: "morning", vi: "buổi sáng", emoji: "🌅" },
  afternoon: { en: "afternoon", vi: "buổi chiều", emoji: "🌤️" },
  evening: { en: "evening", vi: "buổi tối (chập tối)", emoji: "🌇" },
  night: { en: "night", vi: "ban đêm", emoji: "🌙" },
};

/** every word the notebook can hold; ids are "<group>:<id>" */
export const NOTEBOOK: NotebookWord[] = [
  ...Object.values(ITEMS)
    .filter((it) => !it.yard && !ANIMALS.some((a) => a.water && a.gives === it.id))
    .map((it) => {
    const crop = CROPS.find((c) => c.item === it.id);
    // a crop by its plant's name ("wheat"), an animal's product by its own ("egg", "wool")
    const en = crop ? crop.en : it.dish ? it.dish.en : it.id;
    const vi = crop ? crop.vi : it.dish ? it.dish.vi : it.vi.replace(/^(quả|cuộn|chai|hũ) /, "");
    return { id: `item:${it.id}`, group: "item" as const, en, vi, emoji: it.emoji };
  }),
  ...ANIMALS.map((a) => ({ id: `animal:${a.id}`, group: "animal" as const, en: a.en, vi: a.vi, emoji: a.emoji })),
  ...FISH.map((x) => ({ id: `fish:${x.id}`, group: "fish" as const, en: x.en, vi: x.vi, emoji: x.emoji })),
  ...Object.entries(PLACE_WORDS).map(([k, w]) => ({ id: `place:${k}`, group: "place" as const, ...w })),
  ...Object.entries(SKY_WORDS).map(([k, w]) => ({ id: `sky:${k}`, group: "sky" as const, ...w })),
  ...DECOR.map((d) => ({ id: `decor:${d.id}`, group: "decor" as const, en: d.en, vi: d.vi, emoji: d.emoji })),
  ...Object.values(DEBRIS).map((d) => ({ id: `garden:${d.id}`, group: "garden" as const, en: d.en, vi: d.vi, emoji: d.emoji })),
  ...Object.values(ITEMS)
    .filter((it) => it.yard)
    .map((it) => ({ id: `garden:${it.id}`, group: "garden" as const, en: it.en, vi: it.vi.replace(/^(khúc|hòn) /, ""), emoji: it.emoji })),
  ...PETS.map((p) => ({ id: `pet:${p.id}`, group: "pet" as const, en: p.en, vi: p.vi.replace(/^con /, ""), emoji: p.emoji })),
  ...MOUNTS.map((m) => ({ id: `pet:${m.id}`, group: "pet" as const, en: m.en, vi: m.vi, emoji: m.emoji })),
];
export const notebookWord = (id: string) => NOTEBOOK.find((w) => w.id === id);
