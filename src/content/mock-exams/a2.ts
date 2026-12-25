import type { MockExam } from "./types";

const TALKED = ["Chưa nói được", "Nói được ít, khó hiểu", "Chủ yếu trả lời, vẫn hiểu được", "Vừa hỏi vừa đáp, còn lỗi", "Vừa hỏi vừa đáp, rất ít lỗi"] as const;
const WRITTEN = ["Chưa viết, hoặc khó hiểu", "Được một phần, còn lỗi", "Đủ ý, đọc là hiểu"] as const;

/** telc English A2, Mock Examination 1 (2016), read on 2026-12-26. */
export const A2: MockExam = {
  level: "A2",
  page: "https://www.telc.net/en/language-examinations/certificate-exams/english/telc-english-a2/",
  lasts: "khoảng 1 tiếng 45 phút",
  file: { mb: 7, closed: "trang 30–32: đáp án và lời file nghe in ở đó" },
  skills: [
    {
      id: "words",
      en: "Language Elements",
      name: "Từ và ngữ pháp",
      pages: "trang 6–7",
      minutes: "15 phút",
      todo: "Câu 1–10: một lá thư ngắn có 10 chỗ trống, mỗi chỗ chọn a, b hoặc c. Câu 11–18: 2 đoạn hội thoại, điền các từ trong khung bên cạnh. Mỗi từ chỉ dùng một lần, và khung nào cũng thừa 2 từ.",
      marks: [
        { id: "1-10", label: "Câu 1–10", of: 10, each: 0.5 },
        { id: "11-18", label: "Câu 11–18", of: 8, each: 1 },
      ],
      again: "Các câu sai thường nằm ở từ nhỏ. Đọc lại cả câu có chỗ trống, và để ý những từ người ta hay chêm vào khi nói chuyện.",
      lessons: [["toi-cung-vay", "drill"], ["ke-hoach-cuoi-tuan", "talk"]],
    },
    {
      id: "listening",
      en: "Listening Comprehension",
      name: "Nghe hiểu",
      pages: "trang 8–10",
      minutes: "khoảng 20 phút",
      todo: "Đọc trước cả 3 trang, vì ở trang 10 bạn chỉ có khoảng 10 giây cho mỗi câu. Rồi bật file nghe và để chạy một mạch: đoạn dừng đã có sẵn, mỗi đoạn được nghe 2 lần. Câu in trong đề đúng với lời bạn nghe thì ghi dấu +, không đúng thì ghi dấu –.",
      marks: [
        { id: "19-23", label: "Câu 19–23", of: 5, each: 2 },
        { id: "24-25", label: "Câu 24–25", of: 2, each: 2 },
        { id: "26-30", label: "Câu 26–30", of: 5, each: 2 },
      ],
      again: "Nghe lại hai hội thoại này khi chưa nhìn chữ, rồi tự nói lại điều quan trọng nhất: ai cần gì, giờ nào, giá bao nhiêu.",
      lessons: [["goi-dien-thoai", "talk"], ["hoi-duong-va-di-lai", "talk"]],
    },
    {
      id: "reading",
      en: "Reading Comprehension",
      name: "Đọc hiểu",
      pages: "trang 11–15",
      minutes: "30 phút",
      todo: "Câu 31–34: ghép 4 mẩu tin với 4 trong 8 tiêu đề. Câu 35–38: đọc một email và một tờ hướng dẫn, câu nào đúng thì ghi +, không đúng thì ghi –. Câu 39–42: tìm xem điều bạn cần nằm ở đoạn nào trong một tờ quảng cáo dài. Tờ này nhiều từ khó, bạn không cần hiểu hết.",
      marks: [
        { id: "31-34", label: "Câu 31–34", of: 4, each: 2 },
        { id: "35-38", label: "Câu 35–38", of: 4, each: 2 },
        { id: "39-42", label: "Câu 39–42", of: 4, each: 2 },
      ],
      again: "Đọc lại bản tin và email trong hai bài này. Đọc câu hỏi trước, rồi tìm đúng chỗ trả lời.",
      lessons: [["qua-khu-tiep-dien", "read"], ["hoi-duong-va-di-lai", "read"]],
    },
    {
      id: "writing",
      en: "Writing",
      name: "Viết",
      pages: "trang 16",
      minutes: "15 phút",
      todo: "Viết một tấm bưu thiếp cho một người bạn. Đề cho 6 ý, bạn chỉ cần chọn 3. Đề không nói phải viết bao nhiêu từ: mỗi ý vài câu ngắn là được. Nhớ lời chào đầu thư và cuối thư.",
      marks: [
        { id: "point-1", label: "Ý thứ nhất", of: 2, each: 1.5, levels: WRITTEN },
        { id: "point-2", label: "Ý thứ hai", of: 2, each: 1.5, levels: WRITTEN },
        { id: "point-3", label: "Ý thứ ba", of: 2, each: 1.5, levels: WRITTEN },
        { id: "form", label: "Lời chào đầu thư và cuối thư", of: 2, each: 1.5, levels: ["Chưa có", "Thiếu một lời", "Có đủ"] },
      ],
      again: "Viết lại phần Nói và viết của hai bài này, mỗi ý một hai câu, có lời chào đầu thư và cuối thư.",
      lessons: [["hom-qua-ban-lam-gi", "own"], ["hoi-duong-va-di-lai", "own"]],
    },
    {
      id: "speaking",
      en: "Oral Examination",
      name: "Nói",
      pages: "trang 18–19",
      minutes: "15 phút chuẩn bị, 10 phút nói",
      todo: "Phần này dành cho hai người nói chuyện với nhau. Trang 18: nói về mình theo các gợi ý, rồi chọn 2 hoặc 3 đề tài để hỏi và kể. Trang 19: rủ nhau, nêu lý do và chọn 2 việc cùng làm. Có bạn học cùng thì làm đúng như vậy; một mình thì ghi âm, nói lời của cả hai người rồi nghe lại.",
      marks: [
        { id: "a", label: "Trang 18: nói về mình", of: 2, each: 1.5, levels: ["Chưa nói được", "Nói được một ít", "Nói được nhiều ý, dễ hiểu"] },
        { id: "b", label: "Trang 18: hỏi và kể theo đề tài", of: 4, each: 3, levels: TALKED },
        { id: "c", label: "Trang 19: rủ nhau và chọn 2 việc", of: 4, each: 3, levels: TALKED },
      ],
      again: "Nói to phần Nói và viết của hai bài này. Đừng chỉ trả lời: hỏi lại, rủ và nêu lý do thì được nhiều điểm hơn.",
      lessons: [["ky-nghi-cua-toi", "own"], ["loi-moi-va-de-nghi", "own"]],
    },
  ],
  pass: [{ skills: ["words", "listening", "reading", "writing", "speaking"], need: 60 }],
  marking:
    "Mở đáp án ở trang 30, đếm số câu đúng rồi chọn vào đây. Bưu thiếp và phần nói không có đáp án sẵn: bạn chọn mức gần đúng nhất, hoặc nhờ người khác chấm giúp. Trong bưu thiếp, lỗi chính tả và ngữ pháp chỉ bị trừ điểm khi làm người đọc khó hiểu; viết hơn 3 ý thì tính 3 ý tốt nhất.",
  words: [
    ["answer sheet", "phiếu trả lời"],
    ["item", "câu hỏi có đánh số trong đề"],
    ["missing", "còn thiếu"],
    ["phrase", "cụm từ"],
    ["statement", "câu nêu một điều, có thể đúng hoặc sai"],
    ["headline", "tiêu đề bài báo"],
    ["instructions", "lời hướng dẫn"],
    ["point", "ý cần viết"],
    ["topic", "đề tài để nói chuyện"],
    ["examiner", "người hỏi và chấm phần nói"],
    ["suggest", "gợi ý, rủ làm gì"],
    ["reason", "lý do"],
    ["agree on", "cùng đồng ý chọn"],
    ["consensus finding", "bàn để đi đến cùng một ý"],
  ],
};
