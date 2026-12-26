import type { Said, TryPart } from "./types";

export const IELTS_SAID: Record<string, Said> = {
  "ielts-1": [
    ["bf_emma", "Good morning, Lakeside Sports Centre."],
    ["am_michael", "Hello. I'd like to join the swimming class for beginners. Is it still on Monday evenings?"],
    ["bf_emma", "It was, but we've moved it to Wednesdays now, at half past six."],
    ["am_michael", "That's fine, Wednesday suits me. How much is it?"],
    ["bf_emma", "It's forty-five pounds for ten lessons. If you're a student, it's only thirty-six."],
    ["am_michael", "I am a student, so that's good news. Do I need to bring anything?"],
    ["bf_emma", "Just a towel, and your student card for the first lesson. We'll give you a swimming cap."],
  ],
};
const CLOCKS = "Before the railways came, every town in Britain kept its own time, set by the sun, and a clock in Bristol was about ten minutes behind one in London. Nobody minded until trains made the difference confusing and even dangerous. In 1840 the Great Western Railway began to use London time at all its stations, and other companies soon copied it. Some towns were slow to give up their own time: for years, a public clock in Bristol had two minute hands, one for each. By the middle of the 1850s most public clocks showed London time, although it did not become the legal time of Great Britain until 1880.";

const lesson = (level: string, slug: string, label: string) => ({ href: `/hoc/tieng-anh-${level}/${slug}`, label });
const TFNG = ["True", "False", "Not given"];

export const IELTS_PARTS: TryPart[] = [
  {
    id: "listening", name: "Listening", title: "Nghe", size: "40 câu, khoảng 30 phút",
    about: "Bốn phần, mỗi phần mười câu: hai người nói chuyện hằng ngày, một người nói về một địa điểm hay dịch vụ, một nhóm bàn chuyện học, một bài giảng. Chỉ nghe một lần.",
    tip: "Người nói hay đổi ý hoặc sửa lại. Nghe hết câu rồi mới viết đáp án, và viết đúng chính tả.",
    train: [{ href: "/nghe", label: "Luyện nghe người thật" }, lesson("b2", "goi-dien-va-hop-truc-tuyen", "Gọi điện và họp trực tuyến (B2)")],
    questions: [
      { id: "i1a", heard: "ielts-1", prompt: "When is the class for beginners?", options: ["Monday, 6.30", "Wednesday, 6.30", "Wednesday, 7.30"], answer: 1, why: "“It was, but we've moved it to Wednesdays now”: trước là thứ Hai, giờ là thứ Tư. Half past six là 6 rưỡi." },
      { id: "i1b", heard: "ielts-1", prompt: "How much will the man pay?", options: ["£36", "£45", "£54"], answer: 0, why: "45 bảng là giá thường. Người này là sinh viên nên trả 36 bảng (thirty-six)." },
      { id: "i1c", heard: "ielts-1", prompt: "What does he NOT need to bring?", options: ["a towel", "a student card", "a swimming cap"], answer: 2, why: "“We'll give you a swimming cap”: mũ bơi thì trung tâm phát." },
    ],
  },
  {
    id: "reading", name: "Reading", title: "Đọc", size: "40 câu, 60 phút",
    about: "Ba bài dài (bản Academic). Dạng nổi tiếng khó là True, False, Not given: câu này đúng với bài, trái với bài, hay bài không nói tới.",
    tip: "False là bài nói ngược lại. Not given là bài không nói, dù bạn biết điều đó đúng hay sai. Chỉ dựa vào bài.",
    train: [lesson("b2", "nhuong-bo-va-doi-lap", "Nhượng bộ và đối lập (B2)"), lesson("c1", "bi-dong-nang-cao", "Người ta nói rằng… (C1)")],
    questions: [
      { id: "i2a", text: CLOCKS, prompt: "At one time, clocks in Bristol and London did not show the same time.", options: TFNG, answer: 0, why: "“About ten minutes behind”: đồng hồ ở Bristol chậm hơn London khoảng mười phút, tức là không giống nhau." },
      { id: "i2b", text: CLOCKS, prompt: "The Great Western Railway was the last company to use London time.", options: TFNG, answer: 1, why: "“Other companies soon copied it”: các công ty khác làm theo sau, nên công ty này đi trước, trái hẳn với last." },
      { id: "i2c", text: CLOCKS, prompt: "Many passengers complained about the new time.", options: TFNG, answer: 2, why: "Bài nói vài thành phố chậm bỏ giờ riêng, không hề nói hành khách có than phiền hay không. Đừng tự suy ra: Not given." },
      { id: "i2d", text: CLOCKS, prompt: "London time became the legal time as soon as most clocks showed it.", options: TFNG, answer: 1, why: "Giữa những năm 1850 đa số đồng hồ đã theo giờ London, nhưng tới 1880 mới thành luật: cách nhau hơn hai mươi năm." },
    ],
  },
];

export const IELTS_WRITING = {
  task: "Some people think that empty shops in town centres should be turned into places for the community. Others believe their owners should decide what to do with them. Discuss both views and give your own opinion.",
  vi: "Có người cho rằng các cửa hàng bỏ trống ở trung tâm nên thành nơi sinh hoạt chung. Người khác tin rằng chủ nhà nên tự quyết định. Hãy bàn cả hai ý và nêu ý kiến của bạn.",
  plan: [
    "Mở bài, 2 câu: nói lại đề bằng lời của mình, rồi nêu ý kiến của bạn.",
    "Thân bài 1: vì sao nên thành nơi sinh hoạt chung. Một lý do, giải thích, một ví dụ.",
    "Thân bài 2: vì sao chủ nhà nên tự quyết. Cũng một lý do, giải thích, ví dụ; rồi nói vì sao bạn nghiêng về bên nào.",
    "Kết bài, 1–2 câu: nhắc lại ý kiến, không thêm ý mới.",
  ],
};
export const IELTS_SPEAKING = {
  card: "Describe a small repair you would like to be able to do yourself.",
  say: ["what the repair is", "when you would need it", "who could show you how", "and explain why you would like to do it yourself"],
  vi: "Tả một việc sửa chữa nhỏ mà bạn muốn tự làm được: việc gì, khi nào cần, ai có thể chỉ cho bạn, và vì sao bạn muốn tự làm.",
};
