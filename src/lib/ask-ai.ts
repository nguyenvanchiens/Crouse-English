import type { Level } from "@/content/types";

/*
 * What the site cannot do, any free chat with an AI can: put right what a learner wrote, and talk with them. These are the
 * words to ask it with, in the learner's own language, so that they can read what they send.
 */

/** `text` as it was written, to be put right; `task`: what was asked for. */
export const askToCorrect = (text: string, task: string): string =>
  `Bạn là giáo viên tiếng Anh cho người Việt. Đề bài: ${task.trim()}

Bài của mình:
${text.trim()}

Hãy trả lời bằng tiếng Việt:
1. Chỉ ra tối đa 5 lỗi quan trọng nhất: câu mình viết, câu đúng, và vì sao. Không có lỗi thì nói là không có.
2. Viết lại cả bài cho đúng, giữ ý của mình, đừng dùng từ khó hơn trình độ của mình.
3. Hỏi mình một câu tiếng Anh về bài này để mình viết tiếp.`;

const TALK: Record<Level, string> = {
  A1: "bản thân và gia đình, một ngày của mình, đồ ăn mình thích, cuối tuần vừa rồi",
  A2: "chuyến đi gần đây, kế hoạch cuối tuần, sức khỏe, chỗ ở, mua sắm",
  B1: "công việc hoặc việc học, một lần gặp rắc rối, phim hay sách vừa xem, ước mơ",
  B2: "ưu và nhược điểm của làm việc ở nhà, công nghệ, môi trường, một quyết định khó ở chỗ làm",
  C1: "một tin thời sự, giáo dục, trí tuệ nhân tạo, một ý kiến mà bạn sẽ phản bác lại mình",
};

/** A talk at a level, about something its lessons taught to talk of. */
export const askToTalk = (level: Level): string =>
  `Bạn là người bạn nói tiếng Anh với mình. Mình là người Việt, trình độ ${level}. Hãy trò chuyện với mình bằng tiếng Anh khoảng 10 phút, chọn một chuyện: ${TALK[level]}.

- Mỗi lần nói một đến hai câu ngắn, dùng từ ở trình độ ${level}, rồi hỏi mình một câu.
- Mình nói sai thì nhắc lại câu đúng, rồi nói chuyện tiếp.
- Khi mình nói "stop", hãy tóm tắt bằng tiếng Việt: 3 lỗi mình hay mắc nhất và câu đúng.`;

/** A text of the learner's own, to be put right. */
export const AI_WRITING = {
  title: "Muốn có người sửa?",
  about: "Chép bài này kèm lời nhờ sửa, rồi dán vào ChatGPT hoặc Gemini. AI cũng có lúc sai: chỗ nào thấy lạ thì hỏi lại.",
  action: "Chép bài để nhờ AI sửa",
};
export const AI_TALK = {
  title: "Tập nói với AI",
  about: "Mở ChatGPT hoặc Gemini, dán đoạn này vào, bật chế độ nói chuyện bằng giọng nói. Nói “stop” để nghe nhận xét.",
  action: "Chép lời mời nói chuyện",
};
