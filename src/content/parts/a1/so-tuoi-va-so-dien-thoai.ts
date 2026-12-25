import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { hear: ["excuse", "wrong"], read: ["year", "class", "call"] },
  talk: {
    pieces: [
      { to: 6, ask: ["a1-3-d1"] },
      { to: 10, ask: ["a1-3-d2"] },
      { to: 14, ask: ["a1-3-d3"] },
    ],
    replies: [
      reply(
        "a1-3-p1",
        "How old is your son?",
        ["He's twelve.", "He's fine, thank you.", "I'm thirty."],
        0,
        "How old is your son? nghĩa là: Con trai bạn mấy tuổi? Đáp: He's twelve. (Cháu mười hai tuổi). He's fine, thank you là lời đáp cho How is your son? (Con trai bạn có khỏe không?), còn I'm thirty là nói tuổi của chính bạn.",
      ),
      reply(
        "a1-3-p2",
        "Sorry, is that fifteen or fifty?",
        ["Yes, that's right.", "Fifty. Five, zero.", "It's my phone number."],
        1,
        "Sorry, is that fifteen or fifty? nghĩa là: Xin lỗi, bạn nói mười lăm hay năm mươi? Câu hỏi có or (hay) thì phải chọn một trong hai, không đáp Yes. Đáp: Fifty. Five, zero. (Năm mươi. Số năm, số không), đọc cả từng chữ số cho rõ.",
      ),
    ],
  },
  hear: {
    title: "Anna gọi cho Marsha",
    context: "Anna mới chuyển đến ở cùng Marsha tại Washington, D.C. Cô gọi điện đến chỗ làm của Marsha.",
    lines: [
      heard("Anna", "Marsha's work number is 555-8986.", "Số điện thoại ở chỗ làm của Marsha là 555-8986."),
      heard("Man", "Hello.", "A lô."),
      heard("Anna", "Hello. Is this Marsha? It is Anna.", "A lô. Marsha đấy à? Anna đây."),
      heard("Man", "I'm sorry. You have the wrong number.", "Xin lỗi, cô gọi nhầm số rồi."),
      heard("Anna", "Is this 555-8986?", "Đây có phải số 555-8986 không ạ?"),
      heard("Man", "No. This is 555-8689.", "Không. Đây là số 555-8689."),
      heard("Anna", "Oh, excuse me!", "Ôi, xin lỗi anh!"),
      heard("Man", "Okay. Bye.", "Không sao. Chào cô."),
    ],
    pieces: [
      { to: 4, ask: ["a1-3-h1", "a1-3-h2"] },
      { to: 8, ask: ["a1-3-h3"] },
    ],
    questions: [
      mc("a1-3-h1", "Số điện thoại ở chỗ làm của Marsha là số nào?", ["555-8689", "555-8968", "555-8986"], 2, "Anna nói Marsha's work number is 555-8986, đọc từng chữ số một: five five five, eight nine eight six."),
      mc("a1-3-h2", "Người nghe máy nói gì với Anna?", ["Marsha không có ở đây", "Cô gọi nhầm số rồi", "Marsha đang bận"], 1, "Người đàn ông nói You have the wrong number: cô gọi nhầm số rồi. Wrong là sai, nhầm."),
      mc("a1-3-h3", "Số máy của người đàn ông là số nào?", ["555-8689", "555-8986", "555-6898"], 0, "Anh ấy nói This is 555-8689: eight six eight nine. Số Anna muốn gọi là 555-8986: số 6 và số 9 đổi chỗ cho nhau."),
    ],
    message: listenQ(
      "a1-3-m1",
      "Ở ngân hàng, bạn cầm số 50. Bạn đến quầy số mấy?",
      "Hello. Number thirty, please go to desk thirteen. Number fifty, please go to desk fifteen. Number fifty, to desk fifteen, please. Thank you.",
      ["Quầy 13", "Quầy 15", "Quầy 50"],
      1,
      "Loa nói Number fifty, please go to desk fifteen: mời số 50 đến quầy 15 (desk ở ngân hàng là quầy). Quầy 13 (thirteen) là của người cầm số 30 (thirty).",
    ),
    messageVi: "Xin chào quý khách. Mời số 30 đến quầy 13. Mời số 50 đến quầy 15. Xin mời số 50 đến quầy 15. Xin cảm ơn.",
  },
  read: {},
  own: {
    title: "Những con số của bạn",
    ask: [
      askCard("AGE?", "Con gái nhỏ của một người bạn ra chào bạn. Hãy hỏi cô bé xem cháu mấy tuổi.", ["How old are you?", "What's your age?", "What is your age?"], "Cháu mấy tuổi rồi?", "I'm nine. And my brother is fifteen.", "Cháu chín tuổi. Còn anh cháu mười lăm tuổi."),
      askCard(
        "PHONE NUMBER?",
        "Bạn muốn gọi điện cho một người mới quen. Hãy hỏi số điện thoại của người ấy.",
        ["What's your phone number?", "What is your phone number?", "What's your number?", "What is your number?", "Can I have your phone number?", "Can I have your phone number, please?"],
        "Số điện thoại của bạn là gì?",
        "It's oh nine one two, double three four, five six seven.",
        "Là 0912 334 567.",
      ),
    ],
    write: {
      frames: [
        frame("I'm ___.", "Tôi … tuổi (viết số bằng chữ)", "thirty-five years old", [
          ["twenty years old", "hai mươi tuổi"],
          ["eighteen", "mười tám"],
          ["twenty-one", "hai mươi mốt"],
          ["thirty", "ba mươi"],
          ["thirty-five", "ba mươi lăm"],
          ["forty", "bốn mươi"],
          ["fifty", "năm mươi"],
          ["sixty", "sáu mươi"],
          ["seventy", "bảy mươi"],
        ]),
        frame("In my family, there are ___.", "Gia đình tôi có … (mấy người, viết cả people)", "four people", [
          ["three people", "ba người"],
          ["four people", "bốn người"],
          ["five people", "năm người"],
          ["six people", "sáu người"],
        ]),
        frame("My phone number is ___.", "Số điện thoại của tôi là … (một số giả cũng được)", "0912 334 567"),
      ],
    },
    check: ["Số viết bằng chữ đã đúng chính tả chưa (thirty-five có gạch nối, forty không có chữ u)?", "Đã viết years thì sau đó đã có old chưa (thirty-five years old)?"],
  },
});
