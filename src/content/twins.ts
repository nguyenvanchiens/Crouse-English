/**
 * Words that a course teaches again as a level below it does, by course and by that level: who met one there is asked
 * it here, not taught it (cardOf). One written the same with another meaning is not here: "book" (đặt vé), "past" (đi
 * ngang qua), "mean" (keo kiệt), "report" (đưa tin). src/lib/content.test.ts keeps the list whole.
 */
export const TAUGHT_BEFORE: Record<string, Record<string, readonly string[]>> = {
  "tieng-anh-a2": {
    "tieng-anh-a1": [
      "yesterday", "finish", "ago", "watch", "holiday", "hotel", "remember", "change", "married", "invite", "free", "busy", "tomorrow", "cinema",
      "soon", "idea", "spell", "later", "cheap", "price", "money", "news", "few", "key", "ticket", "station", "headache", "fever", "cough",
      "medicine", "dentist", "something", "nothing", "never", "arrive", "send", "leave", "together", "single", "double",
    ],
  },
  "tieng-anh-b1": {
    "tieng-anh-a2": ["suddenly", "happen", "forget", "practise", "project", "advice", "reception", "platform", "reply", "owner", "rent", "product", "alcohol"],
  },
  "tieng-anh-b2": { "tieng-anh-a1": ["signature"], "tieng-anh-b1": ["connection", "flexible", "technician"] },
};
