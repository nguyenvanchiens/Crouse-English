import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["great"], hear: ["come", "today"], read: ["need", "next"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n20-d1"] },
      { to: 10, ask: ["a1-n20-d2", "a1-n20-d3"] },
    ],
    replies: [
      reply(
        "a1-n20-p1",
        "Would you like to have lunch with us?",
        ["Yes, I do. Every day.", "Thank you. I'd love to!", "It's at twelve o'clock."],
        1,
        "Câu vừa nghe là lời mời: Bạn đi ăn trưa với chúng tôi nhé? Nhận lời thì đáp Thank you. I'd love to! (Cảm ơn. Tôi rất muốn!). Yes, I do chỉ đáp cho câu hỏi bắt đầu bằng Do you…?, còn It's at twelve o'clock đáp cho câu hỏi giờ.",
      ),
      reply(
        "a1-n20-p2",
        "Let's have dinner together this evening.",
        ["Good evening. Nice to meet you.", "No, she doesn't. She works in the evening.", "Good idea! Where?"],
        2,
        "Let's… là lời rủ: Tối nay mình ăn tối cùng nhau đi. Đáp Good idea! Where? (Ý hay đấy! Ở đâu?). Hai câu kia cũng có chữ evening, nhưng Good evening là lời chào buổi tối, còn No, she doesn't đáp cho câu hỏi về một người khác, bắt đầu bằng Does she…?",
      ),
      reply(
        "a1-n20-p3",
        "I'm sorry, but I can't come on Friday.",
        ["Oh, what a pity! What about Saturday?", "Thank you. See you on Friday!", "Yes, I'd love to. What time?"],
        0,
        "Người kia xin lỗi vì thứ Sáu không đến được. Hãy nói tiếc quá rồi đề nghị hôm khác: Oh, what a pity! What about Saturday? (Ôi, tiếc quá! Thứ Bảy thì sao?). See you on Friday là hẹn gặp thứ Sáu, ngược hẳn với điều vừa nghe.",
      ),
      reply(
        "a1-n20-p4",
        "Are you doing anything on Saturday?",
        ["Yes, please. Thank you.", "No, nothing. Why?", "At half past six."],
        1,
        "Người kia hỏi: Thứ Bảy bạn có bận gì không? Nếu rảnh thì đáp No, nothing. Why? (Không, mình không bận gì. Sao thế?), rồi chờ nghe lời rủ. Yes, please dùng khi được mời ăn, mời uống; At half past six đáp cho câu hỏi giờ.",
      ),
    ],
  },
  hear: {
    title: "Lời mời của Marsha",
    context: "Ở Washington, D.C., Marsha có chuyện muốn rủ Anna, bạn cùng nhà của cô.",
    lines: [
      heard("Marsha", "Hey, Anna! My friend is having a party on Saturday. Can you come with me?", "Này, Anna! Thứ Bảy này bạn tớ mở tiệc. Cậu đi cùng tớ được không?"),
      heard("Anna", "Sorry, I can't come with you. I have to get my driver's license.", "Xin lỗi, tớ không đi cùng cậu được. Tớ phải đi lấy bằng lái xe."),
      heard("Marsha", "The party is at night.", "Tiệc vào buổi tối mà."),
      heard("Anna", "Oh, then I can come with you to the party on Saturday night.", "Ồ, thế thì tối thứ Bảy tớ đi dự tiệc với cậu được."),
      heard("Marsha", "Great! I have to help my friend with the party. Can you help me?", "Tuyệt! Tớ phải giúp bạn tớ lo bữa tiệc. Cậu giúp tớ được không?"),
      heard("Anna", "Sure. That sounds like fun.", "Được chứ. Nghe vui đấy."),
    ],
    pieces: [
      { to: 2, ask: ["a1-n20-h1"] },
      { to: 6, ask: ["a1-n20-h2"] },
    ],
    questions: [
      mc("a1-n20-h1", "Nghe Marsha rủ, Anna trả lời thế nào?", ["Nhận lời ngay", "Xin lỗi vì không đi được", "Hẹn Marsha sang tuần sau"], 1, "Anna nói Sorry, I can't come with you: xin lỗi, tớ không đi cùng cậu được."),
      mc("a1-n20-h2", "Tối thứ Bảy, Anna sẽ làm gì?", ["Đi dự một bữa tiệc", "Đi lấy bằng lái xe", "Ở nhà một mình"], 0, "Biết bữa tiệc vào buổi tối, Anna đổi ý: I can come with you to the party on Saturday night. Vậy là tối thứ Bảy Anna đi cùng Marsha."),
    ],
    message: listenQ(
      "a1-n20-m1",
      "Lucy muốn gặp bạn khi nào?",
      "Hi, it's Lucy. I'm so sorry, but I can't come to lunch today. I'm very busy at work. Are you free on Thursday? Let's meet at quarter past twelve. See you soon!",
      ["Hôm nay, 12:15", "Thứ Năm, 11:45", "Thứ Năm, 12:15"],
      2,
      "Hôm nay Lucy bận nên không đến được. Cô ấy hỏi Are you free on Thursday? rồi hẹn at quarter past twelve: thứ Năm, mười hai giờ mười lăm. 11:45 phải là quarter to twelve.",
    ),
    messageVi: "Chào bạn, Lucy đây. Mình xin lỗi nhé, hôm nay mình không đến ăn trưa được. Mình bận việc quá. Thứ Năm bạn có rảnh không? Mình gặp nhau lúc mười hai giờ mười lăm nhé. Hẹn sớm gặp lại bạn!",
  },
  read: {},
  own: {
    title: "Lời mời của bạn",
    ask: [
      askCard(
        "CINEMA – SUNDAY?",
        "Chủ nhật này bạn muốn đi xem phim với một người bạn. Hãy rủ bạn ấy.",
        [
          "Would you like to go to the cinema on Sunday?",
          "Would you like to go to the cinema with me on Sunday?",
          "Would you like to come to the cinema with me on Sunday?",
          "Would you like to see a film on Sunday?",
          "Would you like to see a film with me on Sunday?",
          "Do you want to go to the cinema on Sunday?",
          "Do you want to see a film on Sunday?",
          "Let's go to the cinema on Sunday.",
          "Let's see a film on Sunday.",
        ],
        "Chủ nhật bạn đi xem phim nhé?",
        "Yes, I'd love to. What time?",
        "Có chứ, mình thích lắm. Mấy giờ vậy?",
      ),
      askCard(
        "COFFEE?",
        "Một người bạn đến nhà bạn chơi. Hãy mời bạn ấy uống cà phê.",
        [
          "Would you like a coffee?",
          "Would you like some coffee?",
          "Would you like to have a coffee?",
          "Do you want a coffee?",
          "Do you want some coffee?",
        ],
        "Bạn uống cà phê nhé?",
        "Yes, please. Thank you!",
        "Có, cảm ơn bạn nhé!",
      ),
    ],
    write: {
      frames: [
        frame("I'm free on ___.", "Tôi rảnh vào …", "Saturday evening", [
          ["Saturday morning", "sáng thứ Bảy"],
          ["Sunday afternoon", "chiều Chủ nhật"],
          ["Friday evening", "tối thứ Sáu"],
          ["Monday and Tuesday", "thứ Hai và thứ Ba"],
        ]),
        frame("Would you like to ___?", "Bạn có muốn … không?", "have lunch together on Sunday", [
          ["have a coffee", "uống cà phê"],
          ["have lunch together", "cùng ăn trưa"],
          ["see a film", "xem phim"],
          ["go to the market", "đi chợ"],
          ["play football", "đá bóng"],
          ["come to my house", "đến nhà tôi"],
        ]),
        frame("I'm sorry, I can't. I'm busy on ___.", "Xin lỗi, tôi không đi được. Tôi bận vào …", "Friday", [
          ["Saturday morning", "sáng thứ Bảy"],
          ["Sunday afternoon", "chiều Chủ nhật"],
          ["Friday evening", "tối thứ Sáu"],
          ["Monday and Tuesday", "thứ Hai và thứ Ba"],
        ]),
      ],
    },
    check: [
      "Sau Would you like to đã là động từ nguyên mẫu chưa (to have, to see)?",
      "Tên thứ đã viết hoa chữ cái đầu chưa (Sunday, Friday)?",
    ],
  },
});
