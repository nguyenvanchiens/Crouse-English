import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["go", "home"], hear: ["busy", "later"], read: ["early"] },
  talk: {
    pieces: [
      { to: 5, ask: ["a1-4-d1", "a1-4-d3"] },
      { to: 11, ask: ["a1-4-d2"] },
    ],
    replies: [
      reply(
        "a1-4-p1",
        "Excuse me, what time is it?",
        ["I go to work at nine.", "It's nine o'clock.", "No, I'm not late."],
        1,
        "Người kia hỏi giờ: Xin lỗi, bây giờ là mấy giờ? Đáp: It's nine o'clock. (Chín giờ.) I go to work at nine là giờ đi làm hằng ngày, đáp cho câu What time do you go to work? Còn No, I'm not late đáp cho câu Are you late?",
      ),
      reply(
        "a1-4-p2",
        "I'm sorry I'm late.",
        ["Bye! See you later.", "Yes, I always work late.", "That's OK. We have time."],
        2,
        "Người kia xin lỗi: Xin lỗi, tôi đến muộn. Hãy nói cho họ yên tâm: That's OK. We have time. (Không sao. Mình còn thời gian mà.) Yes, I always work late cũng có chữ late, nhưng nghĩa là tôi luôn làm việc đến muộn. Bye! See you later là lời chào lúc chia tay: Chào nhé! Hẹn gặp lại sau.",
      ),
      reply(
        "a1-4-p3",
        "Where do you usually have lunch?",
        ["At work.", "At twelve o'clock.", "Yes, I usually do."],
        0,
        "Where hỏi nơi chốn: Bạn thường ăn trưa ở đâu? Đáp: At work. (Ở chỗ làm.) At twelve o'clock cũng bắt đầu bằng At, nhưng là nói giờ, đáp cho câu hỏi What time…? Yes, I usually do đáp cho câu hỏi có hay không, bắt đầu bằng Do you…?",
      ),
    ],
  },
  hear: {
    title: "Ai cũng bận",
    context: "Anna mới vào làm ở một đài phát thanh, truyền hình. Cô lần lượt gặp hai đồng nghiệp là Anne và Jonathan, rồi gặp bà Weaver, sếp của cô.",
    lines: [
      heard("Anna", "Hi, Anne. Are you busy?", "Chào Anne. Chị có bận không?"),
      heard("Anne", "Hi, Anna. Yes. At 10 a.m. I am writing. Every day I do my morning show. Sorry!", "Chào Anna. Có, tôi bận. Mười giờ sáng là lúc tôi viết bài. Ngày nào tôi cũng làm chương trình buổi sáng. Xin lỗi nhé!"),
      heard("Anna", "Okay. See you later, maybe.", "Không sao. Có lẽ gặp chị sau vậy."),
      heard("Anne", "Maybe I'll see you later.", "Ừ, có lẽ lát nữa gặp lại chị."),
      heard("Anna", "Hi, Jonathan. Are you busy?", "Chào Jonathan. Anh có bận không?"),
      heard("Jonathan", "Yes, I'm busy. When the studio light is on, I am recording my evening show.", "Có, tôi bận. Khi đèn phòng thu sáng là tôi đang thu chương trình buổi tối."),
      heard("Anna", "Right. Sorry about yesterday.", "Vâng. Xin lỗi anh về chuyện hôm qua."),
      heard("Jonathan", "No worries.", "Không sao đâu."),
      heard("Ms. Weaver", "Anna.", "Cô Anna."),
      heard("Anna", "Yes, Ms. Weaver.", "Vâng, thưa bà Weaver."),
      heard("Ms. Weaver", "Are you busy?", "Cô có bận không?"),
      heard("Anna", "Yes, Ms. Weaver. I am busy.", "Có, thưa bà Weaver. Tôi đang bận ạ."),
      heard("Ms. Weaver", "My office. 5 p.m.", "Đến văn phòng tôi. Năm giờ chiều."),
    ],
    pieces: [
      { to: 4, ask: ["a1-4-h1"] },
      { to: 8, ask: ["a1-4-h2"] },
      { to: 13, ask: ["a1-4-h3"] },
    ],
    questions: [
      mc("a1-4-h1", "Anne làm chương trình buổi nào?", ["Buổi sáng", "Buổi trưa", "Buổi tối"], 0, "Anne nói Every day I do my morning show: ngày nào tôi cũng làm chương trình buổi sáng. Morning là buổi sáng."),
      mc("a1-4-h2", "Câu cuối Anna nói với Jonathan là gì?", ["Lời cảm ơn", "Lời xin lỗi", "Lời tạm biệt"], 1, "Anna nói Sorry about yesterday: xin lỗi anh về chuyện hôm qua. Jonathan đáp No worries: không sao đâu. See you later (hẹn gặp lại sau) là câu cô nói với Anne."),
      mc("a1-4-h3", "Anna phải đến văn phòng bà Weaver lúc mấy giờ?", ["9 giờ sáng", "10 giờ sáng", "5 giờ chiều"], 2, "Bà Weaver nói My office. 5 p.m.: đến văn phòng tôi, năm giờ chiều. P.m. là buổi chiều và buổi tối, a.m. là buổi sáng. 10 a.m. là lúc Anne viết bài."),
    ],
    message: listenQ(
      "a1-4-m1",
      "Bạn đi chơi Oxford bằng xe khách. Cả đoàn ăn trưa lúc mấy giờ?",
      "Good morning, everyone! I'm Paul, your driver. We get to Oxford at ten o'clock. We have lunch at half past twelve, and we go home at four. Please don't be late!",
      ["12 giờ", "12 giờ 30", "1 giờ 30"],
      1,
      "Bác tài nói We have lunch at half past twelve. Half past twelve là mười hai giờ rưỡi. 12 giờ đúng phải là twelve o'clock, còn 1 giờ 30 phải là half past one.",
    ),
    messageVi: "Chào buổi sáng cả đoàn! Tôi là Paul, lái xe của đoàn. Mười giờ chúng ta đến Oxford. Chúng ta ăn trưa lúc mười hai giờ rưỡi, và bốn giờ thì về. Mọi người đừng đến muộn nhé!",
  },
  read: {},
  own: {
    title: "Một ngày của bạn",
    ask: [
      askCard(
        "GET UP – TIME?",
        "Bạn đang nói chuyện với một đồng nghiệp mới. Hãy hỏi xem bạn ấy dậy lúc mấy giờ.",
        [
          "What time do you get up?",
          "What time do you usually get up?",
          "What time do you get up in the morning?",
          "When do you get up?",
          "When do you usually get up?",
        ],
        "Bạn dậy lúc mấy giờ?",
        "I usually get up at half past six. And you?",
        "Tôi thường dậy lúc sáu giờ rưỡi. Còn bạn?",
      ),
      askCard(
        "BREAKFAST – HOME?",
        "Hỏi tiếp xem bạn ấy có ăn sáng ở nhà không.",
        [
          "Do you have breakfast at home?",
          "Do you usually have breakfast at home?",
          "Do you always have breakfast at home?",
          "Do you eat breakfast at home?",
          "Do you usually eat breakfast at home?",
        ],
        "Bạn có ăn sáng ở nhà không?",
        "No, I don't. I have breakfast at work.",
        "Không. Tôi ăn sáng ở chỗ làm.",
      ),
    ],
    write: {
      frames: [
        frame("I usually get up at ___.", "Tôi thường dậy lúc …", "half past six", [
          ["five o'clock", "năm giờ"],
          ["six o'clock", "sáu giờ"],
          ["half past six", "sáu giờ rưỡi"],
          ["seven fifteen", "bảy giờ mười lăm"],
        ]),
        frame("In the morning, I always ___.", "Buổi sáng, tôi luôn …", "drink coffee", [
          ["drink coffee", "uống cà phê"],
          ["have breakfast at home", "ăn sáng ở nhà"],
          ["read the news", "đọc tin tức"],
          ["go to the market", "đi chợ"],
        ]),
        frame("My family and I sometimes ___.", "Thỉnh thoảng gia đình tôi …", "watch TV", [
          ["watch TV", "xem ti vi"],
          ["cook dinner", "nấu bữa tối"],
          ["go to the park", "đi công viên"],
          ["go to the market", "đi chợ"],
        ]),
      ],
    },
    check: [
      "Sau always và sometimes đã có động từ chưa (I always drink coffee, không viết I always coffee)?",
      "Giờ lẻ đã bỏ o'clock chưa (six o'clock, nhưng half past six)?",
    ],
  },
});
