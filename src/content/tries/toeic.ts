import type { Said, TryPart } from "./types";

export const TOEIC_SAID: Record<string, Said> = {
  "toeic-1a": [["am_michael", "A. A man is standing on a ladder."], ["am_michael", "B. A woman is painting a wall."], ["am_michael", "C. Some chairs are being carried outside."], ["am_michael", "D. The people are leaving the building."]],
  "toeic-1b": [["bf_emma", "A. The man is closing a suitcase."], ["bf_emma", "B. They are waiting in line for a taxi."], ["bf_emma", "C. A map is spread out on the counter."], ["bf_emma", "D. The woman is putting flowers in a vase."]],
  "toeic-2a": [["af_heart", "When will the new printers arrive?"], ["am_michael", "A. In the copy room."], ["am_michael", "B. Not until next Tuesday."], ["am_michael", "C. Yes, I printed it."]],
  "toeic-2b": [["bm_george", "Would you like me to book the meeting room?"], ["bf_emma", "A. It was a good book."], ["bf_emma", "B. About fifteen people."], ["bf_emma", "C. Linda has already done it."]],
  "toeic-3": [
    ["bf_isabella", "Hi, Mark. I'm calling about the brochures we ordered for Friday's trade fair. Have they arrived yet?"],
    ["am_michael", "They came this morning, but there's a problem. The phone number on the back page is wrong."],
    ["bf_isabella", "Oh no. Is there enough time to print them again?"],
    ["am_michael", "I've already spoken to the printer. They can do it by Thursday afternoon, and they won't charge us, because it was their mistake."],
    ["bf_isabella", "That's a relief. I'll pick them up myself on my way home on Thursday."],
  ],
  "toeic-4": [["bm_fable", "Attention, passengers waiting for the ten fifteen train to Bristol. Because of a signal problem, this train will leave from platform eight instead of platform three, and it will depart about twenty minutes late. If you have a connecting train in Bristol, please speak to a member of staff at the information desk. They will help you find another service. We are sorry for the delay."]],
};

const lesson = (level: string, slug: string, label: string) => ({ href: `/hoc/tieng-anh-${level}/${slug}`, label });

export const TOEIC_PARTS: TryPart[] = [
  {
    id: "part-1", name: "Part 1", title: "Tả tranh", size: "6 câu",
    about: "Nhìn một bức ảnh, nghe bốn câu, chọn câu tả đúng. Bốn câu không in trong đề.",
    tip: "Nhìn ảnh trước khi nghe: ai, đang làm gì, có những vật gì. Câu nào nhắc tới thứ không có trong ảnh là sai.",
    train: [lesson("a1", "dang-lam-gi", "Bạn đang làm gì? (A1)"), lesson("b1", "bi-dong-moi-thi", "Bị động ở mọi thì (B1)")],
    questions: [
      { id: "t1a", heard: "toeic-1a", spoken: true, picture: { of: "bi-dong-moi-thi", alt: "Một người đứng trên thang bên máy chiếu gắn trần, một người khác cầm bìa hồ sơ đứng cạnh, trong căn phòng có bàn ghế" }, prompt: "Câu nào tả đúng bức tranh?", options: ["A man is standing on a ladder.", "A woman is painting a wall.", "Some chairs are being carried outside.", "The people are leaving the building."], answer: 0, why: "Người đàn ông đứng trên thang (ladder). Trong tranh có ghế, nhưng không ai mang ghế ra ngoài: câu C nhắc đúng đồ vật mà sai hành động, đó là một bẫy hay gặp." },
      { id: "t1b", heard: "toeic-1b", spoken: true, picture: { of: "cau-hoi-gian-tiep", alt: "Một vị khách với vali xanh lá đứng ở quầy lễ tân khách sạn, tấm bản đồ mở rộng trên quầy, lọ hoa bên cạnh" }, prompt: "Câu nào tả đúng bức tranh?", options: ["The man is closing a suitcase.", "They are waiting in line for a taxi.", "A map is spread out on the counter.", "The woman is putting flowers in a vase."], answer: 2, why: "Be spread out: được trải rộng ra. Vali và hoa có trong tranh, nhưng không ai đóng vali hay cắm hoa." },
    ],
  },
  {
    id: "part-2", name: "Part 2", title: "Hỏi và đáp", size: "25 câu",
    about: "Nghe một câu hỏi và ba câu đáp, chọn câu đáp hợp lý. Không có chữ nào in trong đề.",
    tip: "Nghe thật rõ từ đầu tiên của câu hỏi: when, where, who. Câu đáp lặp lại một từ của câu hỏi thường là bẫy.",
    train: [lesson("a1", "hoi-dap-hang-ngay", "Hỏi đáp về thói quen (A1)"), lesson("b1", "cau-hoi-gian-tiep", "Hỏi một cách lịch sự (B1)")],
    questions: [
      { id: "t2a", heard: "toeic-2a", spoken: true, prompt: "Câu nào đáp lại hợp lý?", options: ["In the copy room.", "Not until next Tuesday.", "Yes, I printed it."], answer: 1, why: "“When will the new printers arrive?” hỏi khi nào. Not until next Tuesday: phải tới thứ Ba tuần sau. Câu A trả lời cho “where”; câu C có printed nghe giống printers." },
      { id: "t2b", heard: "toeic-2b", spoken: true, prompt: "Câu nào đáp lại hợp lý?", options: ["It was a good book.", "About fifteen people.", "Linda has already done it."], answer: 2, why: "Có người ngỏ ý đặt phòng họp giúp. Câu đáp không cần yes hay no: “Linda đặt rồi”. Book ở câu hỏi là đặt chỗ, ở câu A là quyển sách." },
    ],
  },
  {
    id: "part-3", name: "Part 3", title: "Hội thoại", size: "39 câu, 13 đoạn",
    about: "Nghe hai hoặc ba người nói chuyện, trả lời ba câu hỏi. Câu hỏi và đáp án có in trong đề.",
    tip: "Đọc câu hỏi trước khi đoạn băng bắt đầu. Các câu hỏi thường đi theo thứ tự của câu chuyện.",
    train: [lesson("b2", "goi-dien-va-hop-truc-tuyen", "Gọi điện và họp trực tuyến (B2)"), lesson("b2", "than-phien-va-xu-ly", "Khiếu nại và xử lý khiếu nại (B2)")],
    questions: [
      { id: "t3a", heard: "toeic-3", prompt: "What is wrong with the brochures?", options: ["They have not arrived.", "They show the wrong number.", "There are too few of them.", "They were too expensive."], answer: 1, why: "“The phone number on the back page is wrong.” Tờ quảng cáo đã tới sáng nay, nên câu A sai." },
      { id: "t3b", heard: "toeic-3", prompt: "What will the woman do on Thursday?", options: ["Call the printer", "Go to the trade fair", "Pay for the brochures", "Collect the brochures"], answer: 3, why: "“I'll pick them up myself”: pick up nghĩa là tới lấy, bằng collect. Đáp án TOEIC hay nói lại bằng từ khác. Hội chợ là thứ Sáu, không phải thứ Năm." },
    ],
  },
  {
    id: "part-4", name: "Part 4", title: "Bài nói ngắn", size: "30 câu, 10 đoạn",
    about: "Nghe một người nói: thông báo, lời nhắn, quảng cáo. Mỗi đoạn ba câu hỏi.",
    tip: "Câu đầu tiên thường cho biết ai nói và nói ở đâu. Chỗ có “instead of”, “but”, “please” thường là chỗ được hỏi.",
    train: [lesson("a1", "mua-ve-va-di-lai", "Mua vé và đi lại ngày mai (A1)"), { href: "/nghe", label: "Luyện nghe người thật" }],
    questions: [
      { id: "t4a", heard: "toeic-4", prompt: "Which platform will the train leave from?", options: ["Platform 3", "Platform 8", "Platform 10", "Platform 15"], answer: 1, why: "“From platform eight instead of platform three”: sân ga 8 thay cho sân ga 3. Sau instead of là thứ bị bỏ." },
      { id: "t4b", heard: "toeic-4", prompt: "What should passengers with a connecting train do?", options: ["Buy a new ticket", "Wait on the platform", "Go to the information desk", "Call the station"], answer: 2, why: "“Please speak to a member of staff at the information desk.” Connecting train là chuyến tàu nối tiếp, mình đổi sang để đi tiếp." },
    ],
  },
  {
    id: "part-5", name: "Part 5", title: "Điền vào câu", size: "30 câu",
    about: "Chọn từ điền vào chỗ trống: ngữ pháp và từ vựng.",
    tip: "Nhìn hai bên chỗ trống để biết cần loại từ gì, khoan dịch cả câu. Mỗi câu chỉ nên mất khoảng 20 giây, để dành giờ cho Part 7.",
    train: [lesson("b2", "cau-tao-tu-va-ket-hop-tu", "Cấu tạo từ và kết hợp từ (B2)"), lesson("b2", "nhuong-bo-va-doi-lap", "Nhượng bộ và đối lập (B2)")],
    questions: [
      { id: "t5a", prompt: "The manager was very ___ with the results of the survey.", options: ["please", "pleased", "pleasing", "pleasure"], answer: 1, why: "Sau was very cần tính từ. Người cảm thấy hài lòng: pleased. Pleasing tả thứ làm người khác hài lòng." },
      { id: "t5b", prompt: "___ the heavy rain, the delivery arrived on time.", options: ["Although", "Because", "Despite", "However"], answer: 2, why: "Sau chỗ trống là một cụm danh từ (the heavy rain), không có động từ: dùng despite. Although phải đi với cả một câu; however thường có dấu phẩy theo sau." },
      { id: "t5c", prompt: "All employees must submit their reports ___ Friday at the latest.", options: ["by", "until", "since", "during"], answer: 0, why: "By Friday: chậm nhất là thứ Sáu. Until dùng cho việc kéo dài tới lúc đó." },
    ],
  },
  {
    id: "part-6", name: "Part 6", title: "Điền vào đoạn văn", size: "16 câu, 4 đoạn",
    about: "Giống Part 5, nhưng trong một email hay thông báo. Mỗi đoạn có một chỗ phải chọn cả câu.",
    tip: "Đọc cả câu trước và câu sau: thì của động từ thường nằm ở đó, không nằm trong chính câu có chỗ trống.",
    train: [lesson("b1", "tuong-lai-tiep-dien-hoan-thanh", "Tương lai tiếp diễn và hoàn thành (B1)"), lesson("b2", "rut-gon-menh-de", "Rút gọn mệnh đề (B2)")],
    questions: [
      { id: "t6a", text: "Dear customers,\n\nOur Green Street store ___ from 3 to 10 March so that we can put in new lighting. We will open again on Tuesday, 11 March.", prompt: "Chọn từ cho chỗ trống.", options: ["closed", "has closed", "will be closed", "was closing"], answer: 2, why: "Câu sau nói “We will open again”: cả chuyện còn ở phía trước, nên dùng will be closed." },
      { id: "t6b", text: "We will open again on Tuesday, 11 March. ___ We hope to see you there soon.", prompt: "Chọn câu cho chỗ trống.", options: ["The lighting was very old.", "Until then, our Hill Road store is open every day.", "Thank you for buying this lamp.", "Our prices went up last year."], answer: 1, why: "“Until then” (cho tới lúc đó) nối với ngày 11 tháng 3 ở câu trước; “there” là cửa hàng Hill Road vừa nhắc tới." },
    ],
  },
  {
    id: "part-7", name: "Part 7", title: "Đọc hiểu", size: "54 câu, 15 bộ bài",
    about: "Đọc email, tin nhắn, quảng cáo, bài báo. Có những câu phải ghép thông tin từ hai, ba bài.",
    tip: "Đọc câu hỏi trước rồi tìm trong bài. Để dành ít nhất 50 phút cho phần này: nhiều người bỏ trống vì hết giờ.",
    train: [lesson("b1", "tin-tuc-va-su-viec", "Tin tức và sự việc (B1)"), lesson("b2", "mo-ta-so-lieu", "Mô tả số liệu và biểu đồ (B2)")],
    questions: [
      { id: "t7a", text: "To: All staff\nFrom: Dana Reed, Office Manager\nSubject: Parking\n\nThe car park behind the building will be repaired next week. From Monday to Wednesday, please use the public car park on Mill Street. Keep your receipt and give it to me by the end of the month, and the company will pay you back. Bicycles can still be left at the front entrance.", prompt: "Why should employees keep their receipts?", options: ["To enter the building", "To get their money back", "To park behind the building", "To rent a bicycle"], answer: 1, why: "“The company will pay you back”: công ty trả lại tiền. Đáp án nói bằng từ khác: get their money back." },
      { id: "t7b", text: "To: All staff\nFrom: Dana Reed, Office Manager\nSubject: Parking\n\nThe car park behind the building will be repaired next week. From Monday to Wednesday, please use the public car park on Mill Street. Keep your receipt and give it to me by the end of the month, and the company will pay you back. Bicycles can still be left at the front entrance.", prompt: "What is suggested about the car park behind the building?", options: ["It is only for visitors.", "It costs too much.", "It is closed for the whole month.", "It can probably be used on Thursday."], answer: 3, why: "Chỉ phải gửi xe chỗ khác từ thứ Hai tới thứ Tư, nên thứ Năm có lẽ dùng lại được. Câu hỏi có “suggested” bắt mình tự suy ra." },
    ],
  },
];

/** Least scores of listening and reading for each level: ETS, "Mapping the TOEIC Tests on the CEFR", 2025. */
export const TOEIC_LEVELS = [
  { level: "A1", listening: 60, reading: 60 },
  { level: "A2", listening: 110, reading: 115 },
  { level: "B1", listening: 275, reading: 275 },
  { level: "B2", listening: 400, reading: 385 },
  { level: "C1", listening: 490, reading: 455 },
] as const;
