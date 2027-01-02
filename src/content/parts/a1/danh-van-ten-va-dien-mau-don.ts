import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["date"], hear: ["again", "meet"], read: ["address", "husband"] },
  talk: {
    pieces: [
      { to: 6, ask: ["a1-n19-d1"] },
      { to: 10, ask: ["a1-n19-d2"] },
      { to: 12, ask: ["a1-n19-d3"] },
    ],
    replies: [
      reply(
        "a1-n19-p1",
        "Can you spell your surname for me?",
        ["I'm Vietnamese.", "Yes. It's P-H-A-M.", "No, I'm single."],
        1,
        "Câu vừa nghe là lời nhờ: Bạn đánh vần họ của bạn giúp tôi được không? Đáp Yes rồi đọc từng chữ cái: It's P-H-A-M. I'm Vietnamese trả lời câu hỏi về quốc tịch, còn No, I'm single trả lời câu Are you married?",
      ),
      reply(
        "a1-n19-p2",
        "Your signature here, please.",
        ["It's Tran. T-R-A-N.", "I'm from Da Nang.", "OK. Here you are."],
        2,
        "Your signature here, please nghĩa là: Mời bạn ký vào đây. Ký xong, bạn đưa lại tờ đơn và nói OK. Here you are (Vâng, đây ạ). It's Tran trả lời khi người ta hỏi surname (họ), đừng nghe nhầm với signature (chữ ký).",
      ),
    ],
  },
  hear: {
    title: "Anna gặp Pete",
    context: "Ở Washington, D.C., Anna vừa đến tòa nhà số 1400 phố Irving, nơi cô sắp ở. Pete đang ở đó.",
    lines: [
      heard("Pete", "Hi! Are you Anna?", "Chào! Bạn là Anna à?"),
      heard("Anna", "Yes! Hi there! Are you Pete?", "Đúng rồi! Chào bạn! Bạn là Pete à?"),
      heard("Pete", "I am Pete.", "Tôi là Pete."),
      heard("Anna", "Nice to meet you. Let's try that again. I'm Anna. Nice to meet you.", "Rất vui được gặp bạn. Mình làm lại nhé. Tôi là Anna. Rất vui được gặp bạn."),
      heard("Pete", "I'm Pete. Anna. Is that A-N-A?", "Tôi là Pete. Anna. Viết là A-N-A phải không?"),
      heard("Anna", "No. A-N-N-A.", "Không. A-N-N-A."),
      heard("Pete", "Well, Anna with two Ns, welcome to 1400 Irving Street!", "À, Anna có hai chữ N, chào mừng bạn đến số 1400 phố Irving!"),
      heard("Anna", "My new apartment!", "Căn hộ mới của tôi!"),
    ],
    pieces: [
      { to: 4, ask: ["a1-n19-h1"] },
      { to: 8, ask: ["a1-n19-h2"] },
    ],
    questions: [
      mc("a1-n19-h1", "Anna nói điều gì hai lần?", ["Tôi là Anna", "Bạn là Pete à?", "Rất vui được gặp bạn"], 2, "Anna nói Nice to meet you (rất vui được gặp bạn) hai lần. Sau lần đầu, cô nói Let's try that again (mình làm lại nhé), nói tên mình, rồi nói lại câu ấy. Are you Pete? và I'm Anna thì cô chỉ nói một lần."),
      mc("a1-n19-h2", "Lúc đầu, Pete đánh vần tên Anna thế nào?", ["A-N-N-A", "A-N-A", "E-N-A"], 1, "Pete hỏi Is that A-N-A?, chỉ có một chữ N. Anna đáp No rồi đánh vần lại cho đúng: A-N-N-A."),
    ],
    message: listenQ(
      "a1-n19-m1",
      "Bạn cần gọi lại cho ai?",
      "Hello. This is Jean from the school office. That's J-E-A-N. Your date of birth isn't on your form. Please call me. Thank you!",
      ["Jane", "Gene", "Jean"],
      2,
      "Người gọi đánh vần J-E-A-N: chữ đầu là J, đọc /dʒeɪ/ (chây), chữ thứ hai là E, đọc /iː/ (i). Gene đọc lên nghe y như Jean nhưng viết bằng chữ G; còn Jane thì sau J là chữ A.",
    ),
    messageVi: "Xin chào. Tôi là Jean ở văn phòng nhà trường. Tên tôi viết là J-E-A-N. Trên mẫu đơn của bạn chưa có ngày sinh. Bạn gọi lại cho tôi nhé. Cảm ơn bạn!",
  },
  read: {},
  own: {
    title: "Mẫu đơn của bạn",
    ask: [
      askCard(
        "SPELL – SURNAME?",
        "Bạn ngồi ở bàn đăng ký. Một người vừa nói họ của mình mà bạn không biết viết thế nào. Hãy hỏi người ấy.",
        [
          "How do you spell your surname?",
          "How do you spell that?",
          "How do you spell it?",
          "How do you spell your family name?",
          "How do you spell your last name?",
          "Can you spell your surname, please?",
          "Can you spell that, please?",
          "Can you spell it, please?",
          "Can you spell your surname for me?",
          "Can you spell that for me?",
        ],
        "Họ của bạn đánh vần thế nào?",
        "It's Brown. B-R-O-W-N.",
        "Họ của tôi là Brown. B-R-O-W-N.",
      ),
      askCard(
        "MARRIED?",
        "Bạn điền mẫu đơn giúp một người nước ngoài. Đến ô Married / Single, bạn hỏi người ấy thế nào?",
        ["Are you married?", "Are you married or single?", "Are you single or married?"],
        "Bạn đã kết hôn chưa?",
        "I'm single.",
        "Tôi còn độc thân.",
      ),
    ],
    write: {
      frames: [
        frame("My surname is ___.", "Họ của tôi là …", "Pham", [
          ["Nguyen", "Nguyễn"],
          ["Tran", "Trần"],
          ["Dang", "Đặng"],
        ]),
        frame("My nationality is ___.", "Quốc tịch của tôi là …", "Vietnamese", [
          ["Vietnamese", "người Việt Nam, quốc tịch Việt Nam"],
        ]),
        frame("I'm ___.", "Tôi … (đã kết hôn hay còn độc thân)", "married", [
          ["married", "đã kết hôn"],
          ["single", "độc thân"],
          ["divorced", "đã ly hôn"],
          ["widowed", "góa vợ, góa chồng"],
        ]),
      ],
    },
    check: [
      "Sau My surname is, bạn đã viết họ của mình, chứ không phải tên, đúng không?",
      "Quốc tịch bạn viết là Vietnamese, chứ không phải Vietnam, đúng không?",
    ],
  },
});
