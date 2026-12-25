import type { LessonPart } from "./types";

/*
 * The free A1 mock exam of telc (Mock Examination 1, 2016), for a learner to sit at home: what each part asks, on which
 * page, for how long and for how many points, by the exam's own booklet, read on 2026-12-24. Nothing of its texts is
 * copied here: they are telc's.
 */

/** Its own page, with the button that gives the booklet and the recording in one file. */
export const MOCK_PAGE = "https://www.telc.net/en/language-examinations/certificate-exams/english/telc-english-a1/";
export const MOCK_BUTTON = "Download Mock Examination";
/** Points to pass, of a hundred. */
export const MOCK_PASS = 60;

/** Something to mark: so many answers right, each worth so many points. `levels`: words for 0, 1, 2 where there is nothing to count. */
export interface MockMark {
  id: string;
  label: string;
  of: number;
  each: number;
  levels?: readonly string[];
}
export interface MockSkill {
  id: "words" | "listening" | "replies" | "reading" | "writing" | "speaking";
  /** the name in the booklet, and in Vietnamese */
  en: string;
  name: string;
  pages: string;
  minutes: string;
  todo: string;
  marks: readonly MockMark[];
  /** what to go over when it is weak: some words, and parts of lessons */
  again: string;
  lessons: readonly (readonly [lesson: string, part: LessonPart])[];
}

const HOW_WELL = ["Chưa nói được", "Được một phần", "Nói được, người nghe hiểu"] as const;

export const MOCK_SKILLS: readonly MockSkill[] = [
  {
    id: "words",
    en: "Language Elements",
    name: "Từ và ngữ pháp",
    pages: "trang 6",
    minutes: "10 phút",
    todo: "Hai lá thư ngắn có 10 chỗ trống. Mỗi chỗ chọn a hoặc b.",
    marks: [{ id: "1-10", label: "Câu 1–10", of: 10, each: 1.5 }],
    again: "Các câu sai thường là ngữ pháp nhỏ: on, at, a few, would like.",
    lessons: [["thoi-gian-va-lich-hen", "read"], ["do-an-va-goi-mon", "talk"]],
  },
  {
    id: "listening",
    en: "Listening Comprehension",
    name: "Nghe hiểu",
    pages: "trang 7–8",
    minutes: "khoảng 15 phút, gồm cả phần 3",
    todo: "Bật file nghe từ đầu rồi để chạy một mạch: đoạn dừng để bạn suy nghĩ đã có sẵn, mỗi câu được nghe hai lần. Đọc câu hỏi trước khi nghe.",
    marks: [
      { id: "11-14", label: "Câu 11–14", of: 4, each: 3 },
      { id: "15-19", label: "Câu 15–19 (giờ, giá, số, đánh vần)", of: 5, each: 1 },
    ],
    again: "Nghe lại hội thoại và người thật khi chưa nhìn chữ, nhất là các bài có số.",
    lessons: [["so-tuoi-va-so-dien-thoai", "hear"], ["danh-van-ten-va-dien-mau-don", "talk"]],
  },
  {
    id: "replies",
    en: "Situational Responses",
    name: "Đáp lại một câu",
    pages: "trang 9",
    minutes: "cùng file nghe",
    todo: "Nghe một câu người khác nói với bạn, rồi chọn câu đáp lại hợp nhất trong các câu in sẵn.",
    marks: [
      { id: "20-22", label: "Câu 20–22", of: 3, each: 2 },
      { id: "23-26", label: "Câu 23–26", of: 4, each: 2 },
    ],
    again: "Học lại các câu đáp ngắn: khi được mời, khi được giúp, khi nghe tin buồn.",
    lessons: [["moi-ru-va-dap-loi", "talk"], ["nho-giup-va-khi-khong-khoe", "talk"]],
  },
  {
    id: "reading",
    en: "Reading Comprehension",
    name: "Đọc hiểu",
    pages: "trang 10–12",
    minutes: "30 phút",
    todo: "Ghép tiêu đề với mẩu báo, trả lời về một tin nhắn, tìm số điện thoại trong quảng cáo. Quảng cáo xe có nhiều chữ viết tắt lạ, bạn không cần hiểu hết.",
    marks: [
      { id: "27-29", label: "Câu 27–29", of: 3, each: 3 },
      { id: "30-32", label: "Câu 30–32", of: 3, each: 3 },
      { id: "33-35", label: "Câu 33–35", of: 3, each: 2 },
    ],
    again: "Đọc lại tin nhắn và quảng cáo trong các bài, tìm đúng điều câu hỏi cần.",
    lessons: [["mua-ve-va-di-lai", "read"], ["moi-ru-va-dap-loi", "read"]],
  },
  {
    id: "writing",
    en: "Writing",
    name: "Viết",
    pages: "trang 14–15",
    minutes: "15 phút",
    todo: "Điền 5 chỗ còn thiếu vào mẫu đặt phòng khách sạn, rồi viết một email khoảng 30 từ, hỏi đủ 3 ý.",
    marks: [
      { id: "36-40", label: "Mẫu đơn: số ô điền đúng", of: 5, each: 0.5 },
      { id: "email", label: "Email: số ý hỏi được, người đọc hiểu", of: 3, each: 2 },
      { id: "greeting", label: "Email: lời chào đầu thư và cuối thư", of: 2, each: 0.75 },
    ],
    again: "Viết lại phần Nói và viết của hai bài này. Đừng quên lời chào đầu thư và cuối thư.",
    lessons: [["danh-van-ten-va-dien-mau-don", "own"], ["moi-ru-va-dap-loi", "own"]],
  },
  {
    id: "speaking",
    en: "Oral Test",
    name: "Nói",
    pages: "trang 20–22",
    minutes: "khoảng 15 phút",
    todo: "Trang 20: nói về mình theo các gợi ý, đánh vần họ tên, đọc số điện thoại. Trang 21: mỗi thẻ đặt một câu hỏi. Trang 22: mỗi tranh nói một lời nhờ, rủ hoặc mời. Có bạn học cùng thì hỏi và đáp; một mình thì ghi âm rồi nghe lại.",
    marks: [
      { id: "a", label: "Trang 20: giới thiệu, đánh vần, đọc số", of: 2, each: 3, levels: HOW_WELL },
      { id: "b", label: "Trang 21: hỏi và trả lời", of: 2, each: 3.5, levels: HOW_WELL },
      { id: "c", label: "Trang 22: nhờ, rủ, mời và đáp lại", of: 2, each: 3.5, levels: HOW_WELL },
    ],
    again: "Nói to phần Nói và viết của các bài này, mỗi ngày một bài.",
    lessons: [["chao-hoi-va-gioi-thieu", "own"], ["moi-ru-va-dap-loi", "own"]],
  },
];

/** Words of the exam's instructions that the course does not teach. */
export const MOCK_WORDS: readonly (readonly [en: string, vi: string])[] = [
  ["answer sheet", "phiếu trả lời"],
  ["mark", "đánh dấu"],
  ["gap", "chỗ trống"],
  ["recording", "đoạn ghi âm"],
  ["statement", "câu nói, câu kể"],
  ["headline", "tiêu đề bài báo"],
  ["complete", "điền cho đủ"],
  ["missing", "còn thiếu"],
  ["request", "lời nhờ, lời xin"],
  ["suggestion", "lời gợi ý, lời rủ"],
  ["offer", "lời mời, lời đề nghị giúp"],
];
