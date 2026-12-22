/**
 * The Winter Festival, from 15 December to 6 January: snow instead of rain, lights on the pines, and each day three
 * gift boxes left about the farm and the village. A gift opened holds a word or a line of the season (the year-end
 * messages of an office among them), said aloud, with a question on its meaning for a little more.
 */

/** the festival's days (month, day), and what its gifts pay */
export const FESTIVAL = { from: [12, 15], to: [1, 6], gifts: 3, open: 5, right: 5, all: 15 } as const;

export interface GiftWord {
  en: string;
  vi: string;
  emoji: string;
}

export const GIFT_WORDS: GiftWord[] = [
  { en: "Merry Christmas!", vi: "Giáng sinh vui vẻ!", emoji: "🎄" },
  { en: "present", vi: "món quà", emoji: "🎁" },
  { en: "wrap a present", vi: "gói quà", emoji: "🎀" },
  { en: "Season's greetings", vi: "Chúc mừng mùa lễ hội", emoji: "💌" },
  { en: "reindeer", vi: "con tuần lộc", emoji: "🦌" },
  { en: "out of office", vi: "vắng mặt, không ở văn phòng", emoji: "📭" },
  { en: "snowman", vi: "người tuyết", emoji: "⛄" },
  { en: "Wishing you a happy holiday season.", vi: "Chúc bạn một mùa lễ thật vui.", emoji: "✉️" },
  { en: "fireplace", vi: "lò sưởi", emoji: "🔥" },
  { en: "annual leave", vi: "nghỉ phép năm", emoji: "🏖️" },
  { en: "ornament", vi: "đồ treo trang trí cây thông", emoji: "🔴" },
  { en: "Secret Santa", vi: "trò tặng quà bí mật (bốc thăm người nhận)", emoji: "🎅" },
  { en: "snowflake", vi: "bông tuyết", emoji: "❄️" },
  { en: "I'll be back on January 2nd.", vi: "Tôi sẽ quay lại làm việc vào ngày 2 tháng 1.", emoji: "📅" },
  { en: "decorate the tree", vi: "trang trí cây thông", emoji: "✨" },
  { en: "year-end party", vi: "tiệc tất niên", emoji: "🥂" },
  { en: "stocking", vi: "chiếc tất treo để đựng quà", emoji: "🧦" },
  { en: "Thanks for all your hard work this year.", vi: "Cảm ơn bạn vì đã làm việc chăm chỉ suốt năm qua.", emoji: "🙏" },
  { en: "sleigh", vi: "xe trượt tuyết", emoji: "🛷" },
  { en: "code freeze", vi: "thời gian ngừng đưa code mới lên (đóng băng code)", emoji: "🧊" },
  { en: "gingerbread", vi: "bánh gừng", emoji: "🍪" },
  { en: "Let's catch up after the holidays.", vi: "Sau kỳ nghỉ mình trao đổi lại nhé.", emoji: "💬" },
  { en: "hot chocolate", vi: "sô-cô-la nóng", emoji: "☕" },
  { en: "year in review", vi: "nhìn lại một năm qua", emoji: "📊" },
  { en: "mittens", vi: "găng tay len (liền ngón)", emoji: "🧤" },
  { en: "Happy New Year!", vi: "Chúc mừng năm mới!", emoji: "🎉" },
  { en: "scarf", vi: "khăn quàng cổ", emoji: "🧣" },
  { en: "New Year's resolution", vi: "quyết tâm (mục tiêu) cho năm mới", emoji: "📝" },
  { en: "fireworks", vi: "pháo hoa", emoji: "🎆" },
  { en: "countdown", vi: "đếm ngược", emoji: "⏳" },
  { en: "All the best for the new year!", vi: "Chúc mọi điều tốt đẹp nhất trong năm mới!", emoji: "🌟" },
  { en: "holiday season", vi: "mùa lễ hội cuối năm", emoji: "🔔" },
  { en: "carol", vi: "bài hát mừng Giáng sinh", emoji: "🎶" },
  { en: "Lunar New Year", vi: "Tết Nguyên Đán", emoji: "🏮" },
  { en: "lucky money", vi: "tiền lì xì", emoji: "🧧" },
  { en: "family reunion", vi: "sum họp gia đình", emoji: "👨‍👩‍👧" },
];
