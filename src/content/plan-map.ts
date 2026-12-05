/**
 * What each stage of the personal plan is for at work (the owner is a programmer), shown on the plan map so
 * every stage has a visible pay-off. The levels follow the CEFR's global scale: B1 deals with familiar matters
 * at work, B2 follows technical discussions in one's own field, C1 uses the language flexibly for
 * professional purposes and understands long, demanding texts.
 */
export interface StageUse {
  /** what the learner can do at work once the stage is passed */
  atWork: string[];
  /** one way to use it straight away, while still on the stage */
  tryNow: string;
}

/** keyed by "base" for the grammar base and by the level (A2…C1) for the others */
export const STAGE_USE: Record<string, StageUse> = {
  base: {
    atWork: [
      "Đọc một câu trong ticket hoặc commit message và biết ai làm gì, việc đã xong hay sắp làm.",
      "Tách câu dài trong tài liệu theo 4 bước thay vì dịch từng từ.",
      "Đọc đúng các từ hay dùng (cache, queue, deploy, schedule) để người khác nghe hiểu.",
    ],
    tryNow: "Mỗi ngày chọn 1 câu trong ticket hoặc tài liệu ở công ty, tách theo 4 bước.",
  },
  A2: {
    atWork: [
      "Viết tin nhắn ngắn trên Slack hoặc Teams: báo đã xong, xin thêm thời gian, hỏi lại yêu cầu.",
      "Đọc hiểu email, ticket và mô tả lỗi ngắn, viết bằng câu đơn giản.",
      "Giới thiệu bản thân và việc mình đang làm trong khoảng 1 phút.",
    ],
    tryNow: "Viết commit message và tin nhắn báo tiến độ bằng tiếng Anh, dù chỉ 1 câu.",
  },
  B1: {
    atWork: [
      "Nói daily standup: hôm qua làm gì, hôm nay làm gì, đang vướng ở đâu.",
      "Đọc README và tài liệu của công nghệ quen thuộc, nắm ý chính, chỉ tra vài từ.",
      "Viết báo lỗi và mô tả PR rõ ràng: các bước tái hiện, kết quả mong đợi, đã sửa gì.",
    ],
    tryNow: "Tập nói to bản standup của mình bằng tiếng Anh trước mỗi buổi họp.",
  },
  B2: {
    atWork: [
      "Theo kịp và tham gia họp kỹ thuật: giải thích giải pháp, nêu ưu nhược điểm, phản biện lịch sự.",
      "Đọc nhanh issue dài, RFC, bài blog kỹ thuật mà không cần dịch sang tiếng Việt.",
      "Trả lời phỏng vấn kỹ thuật bằng tiếng Anh, kể lại một dự án đã làm.",
    ],
    tryNow: "Viết phần giải thích cho PR của mình như đang thuyết phục người review.",
  },
  C1: {
    atWork: [
      "Trình bày, demo và dẫn dắt cuộc họp với khách hàng hoặc đồng nghiệp nước ngoài.",
      "Viết tài liệu thiết kế, đề xuất kỹ thuật rõ ràng, đúng giọng điệu công việc.",
      "Nghe hiểu bài nói ở hội thảo và podcast kỹ thuật ở tốc độ thật.",
    ],
    tryNow: "Mỗi tuần tóm tắt một bài nói kỹ thuật bằng tiếng Anh trong 5 câu.",
  },
};

/** The destination, in work terms: what reaching C1 gives. */
export const DESTINATION: string[] = [
  "Đọc tài liệu, issue, RFC bằng tiếng Anh trực tiếp, không cần dịch.",
  "Họp, phỏng vấn, trình bày với người nước ngoài một cách tự tin.",
  "Viết email, PR, tài liệu thiết kế rõ ràng và đúng giọng điệu.",
  "Đủ trình độ để thi chứng chỉ C1 (IELTS 7 hoặc C1 Advanced) khi cần.",
];
