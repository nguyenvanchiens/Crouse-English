import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { hear: ["new", "welcome"], read: ["very", "too", "school"] },
  talk: {
    pieces: [
      { to: 6, ask: ["a1-1-d3"] },
      { to: 11, ask: ["a1-1-d1", "a1-1-d2"] },
    ],
    replies: [
      reply(
        "a1-1-p1",
        "How are you today?",
        ["I'm a student.", "I'm fine, thanks. And you?", "Nice to meet you."],
        1,
        "How are you today? là câu hỏi thăm: Hôm nay bạn thế nào? Đáp: I'm fine, thanks. And you? (Tôi khỏe, cảm ơn. Còn bạn?). Nice to meet you chỉ dùng khi gặp nhau lần đầu.",
      ),
      reply(
        "a1-1-p2",
        "Have a nice day!",
        ["Thank you. You too!", "Yes, I am.", "I'm from Vietnam."],
        0,
        "Have a nice day! là lời chúc khi chia tay: Chúc bạn một ngày vui vẻ! Đáp: Thank you. You too! (Cảm ơn. Bạn cũng vậy nhé!).",
      ),
    ],
  },
  hear: {
    title: "Anna mới chuyển đến",
    context: "Trong một tòa nhà ở Washington, D.C., Pete dẫn theo một người bạn. Jonathan, hàng xóm của họ, lại làm quen.",
    lines: [
      heard("Jonathan", "Hey, Pete! Who's your friend?", "Này, Pete! Bạn của cậu là ai thế?"),
      heard("Pete", "She is Anna. She is new to D.C.", "Cô ấy là Anna. Cô ấy mới đến D.C."),
      heard("Jonathan", "Where are you from?", "Bạn đến từ đâu?"),
      heard("Anna", "I am from a small town.", "Tôi đến từ một thị trấn nhỏ."),
      heard("Jonathan", "Welcome to D.C.", "Chào mừng bạn đến D.C."),
      heard("Anna", "Thank you.", "Cảm ơn bạn."),
      heard("Jonathan", "I'm Jonathan. I'm in apartment B4.", "Tôi là Jonathan. Tôi ở căn hộ B4."),
      heard("Anna", "I am in apartment C2. Marsha is my roommate.", "Tôi ở căn hộ C2. Marsha là bạn cùng nhà của tôi."),
      heard("Jonathan", "I know Marsha. She is nice.", "Tôi biết Marsha. Cô ấy dễ mến lắm."),
      heard("Pete", "And I am in apartment D7. I have to go now.", "Còn tôi ở căn hộ D7. Tôi phải đi bây giờ rồi."),
    ],
    pieces: [
      { to: 6, ask: ["a1-1-h1"] },
      { to: 10, ask: ["a1-1-h2"] },
    ],
    questions: [
      mc("a1-1-h1", "Anna đến từ đâu?", ["Một thị trấn nhỏ", "Một thành phố lớn", "Một nước khác"], 0, "Jonathan hỏi Where are you from?, Anna đáp I am from a small town: tôi đến từ một thị trấn nhỏ."),
      mc("a1-1-h2", "Anna ở căn hộ số mấy?", ["B4", "D7", "C2"], 2, "Anna nói I am in apartment C2. B4 là căn hộ của Jonathan, D7 là căn hộ của Pete."),
    ],
    message: listenQ(
      "a1-1-m1",
      "Cô Kate là ai?",
      "Hello, everyone. My name is Kate Brown, and I'm your new English teacher. I'm from London. Welcome to the class!",
      ["Một học viên mới", "Giáo viên tiếng Anh mới", "Một người bạn của lớp"],
      1,
      "Cô Kate nói I'm your new English teacher: tôi là giáo viên tiếng Anh mới của các bạn.",
    ),
    messageVi: "Chào cả lớp. Tôi tên là Kate Brown, tôi là giáo viên tiếng Anh mới của các bạn. Tôi đến từ London. Chào mừng các bạn đến với lớp học!",
  },
  read: {},
  own: {
    title: "Giới thiệu về bạn",
    ask: [
      askCard("NAME?", "Có một bạn mới vào lớp. Hãy hỏi tên bạn ấy.", ["What's your name?", "What is your name?"], "Bạn tên là gì?", "My name is Anna.", "Tên tôi là Anna."),
      askCard("COUNTRY?", "Hãy hỏi xem bạn ấy đến từ đâu.", ["Where are you from?", "What country are you from?"], "Bạn đến từ đâu?", "I'm from England. And you?", "Tôi đến từ nước Anh. Còn bạn?"),
    ],
    first: [0, 2],
    write: {
      frames: [
        frame("My name is ___.", "Tên tôi là …", "Minh"),
        frame("I'm from ___.", "Tôi đến từ …", "Da Nang"),
        frame("I'm ___.", "Tôi là … (nghề hoặc việc bạn đang làm)", "a student", [
          ["a student", "sinh viên, học sinh"],
          ["a teacher", "giáo viên"],
          ["a nurse", "y tá"],
          ["a driver", "tài xế"],
          ["an engineer", "kỹ sư"],
          ["a factory worker", "công nhân nhà máy"],
          ["a farmer", "nông dân"],
          ["an office worker", "nhân viên văn phòng"],
        ]),
      ],
    },
    check: ["Tên bạn và tên quê bạn đã viết hoa chữ cái đầu chưa?", "Trước nghề nghiệp đã có a hoặc an chưa (a student, an engineer)?"],
  },
});
