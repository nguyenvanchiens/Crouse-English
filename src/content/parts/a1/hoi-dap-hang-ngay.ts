import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["good", "day"], hear: ["game"], read: ["some", "soon"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n08-d1"] },
      { to: 7, ask: ["a1-n08-d2"] },
      { to: 12, ask: ["a1-n08-d3"] },
    ],
    replies: [
      reply(
        "a1-n08-p1",
        "What do you do?",
        ["At eight o'clock.", "Yes, I do. Every week.", "I'm a driver."],
        2,
        "What do you do? hỏi nghề nghiệp: Bạn làm nghề gì? Đáp: I'm a driver. (Tôi là tài xế.) Yes, I do đáp cho câu hỏi bắt đầu bằng Do you…?, còn At eight o'clock đáp cho câu hỏi mấy giờ (What time…?).",
      ),
      reply(
        "a1-n08-p2",
        "How often do you visit your family?",
        ["They live in Da Nang.", "Twice a month.", "At half past six."],
        1,
        "How often hỏi bao lâu một lần: Bao lâu bạn về thăm gia đình một lần? Đáp: Twice a month. (Hai lần một tháng.) They live in Da Nang đáp cho câu hỏi ở đâu (Where…?), At half past six đáp cho câu hỏi mấy giờ (What time…?).",
      ),
      reply(
        "a1-n08-p3",
        "Where does your sister work?",
        ["At a school in Hue.", "At seven in the morning.", "Yes, she does."],
        0,
        "Where hỏi nơi chốn: Chị gái bạn làm việc ở đâu? Đáp: At a school in Hue. (Ở một trường học ở Huế.) At seven in the morning cũng bắt đầu bằng At, nhưng là nói giờ. Yes, she does đáp cho câu hỏi có hay không: Does she…?",
      ),
    ],
  },
  hear: {
    title: "Hai cô bạn cùng nhà",
    context: "Ở Washington, D.C., Anna và Marsha, hai người bạn cùng nhà, hỏi nhau về những việc mình hay làm.",
    lines: [
      heard("Anna", "What do you and your family do together?", "Cậu và gia đình hay làm gì cùng nhau?"),
      heard("Marsha", "We always eat dinner together and sometimes we play board games.", "Nhà tớ luôn ăn tối cùng nhau, thỉnh thoảng thì chơi cờ bàn."),
      heard("Anna", "Playing board games is fun, too! The word game Scrabble is my favorite.", "Chơi cờ bàn cũng vui mà! Tớ thích nhất trò xếp chữ Scrabble."),
      heard("Marsha", "I like Connect Four!", "Tớ thích trò Connect Four!"),
      heard("Marsha", "Do you jog?", "Cậu có chạy bộ không?"),
      heard("Anna", "Oh! I always jog. Well, sometimes I jog. Okay, I never jog. But I will try because it is good for you.", "Ồ! Tớ luôn chạy bộ. À, thỉnh thoảng tớ mới chạy. Thôi được, tớ chẳng bao giờ chạy bộ cả. Nhưng tớ sẽ thử, vì chạy bộ tốt cho sức khỏe."),
      heard("Marsha", "I always feel great after I jog.", "Lần nào chạy bộ xong tớ cũng thấy rất khoan khoái."),
    ],
    pieces: [
      { to: 3, ask: ["a1-n08-h1"] },
      { to: 7, ask: ["a1-n08-h2"] },
    ],
    questions: [
      mc("a1-n08-h1", "Thỉnh thoảng, gia đình Marsha cùng làm gì?", ["Chơi cờ bàn", "Chơi bóng đá", "Ăn tối"], 0, "Marsha nói We always eat dinner together and sometimes we play board games. Always là luôn luôn: tối nào cả nhà cũng ăn cùng nhau. Sometimes là thỉnh thoảng: thỉnh thoảng mới chơi cờ bàn."),
      mc("a1-n08-h2", "Anna có hay chạy bộ (jog) không?", ["Có, chạy thường xuyên", "Có, thỉnh thoảng", "Không bao giờ"], 2, "Đầu tiên Anna nói I always jog, rồi sửa thành sometimes I jog, cuối cùng mới nói thật: Okay, I never jog. Never là không bao giờ."),
    ],
    message: listenQ(
      "a1-n08-m1",
      "Ở phòng tập này, lớp nhảy học mấy lần một tuần?",
      "Hello, everyone, and welcome to City Gym! We have two new classes. The swimming class is once a week, on Mondays. The dance class is twice a week, on Wednesdays and Fridays. Please ask at the desk.",
      ["1 lần", "2 lần", "3 lần"],
      1,
      "Người nói báo The dance class is twice a week, on Wednesdays and Fridays: lớp nhảy học hai lần một tuần, thứ Tư và thứ Sáu. Once a week (một lần một tuần) là lớp bơi.",
    ),
    messageVi: "Chào mọi người, chào mừng các bạn đến với phòng tập City Gym! Chúng tôi có hai lớp mới. Lớp bơi học một lần một tuần, vào thứ Hai. Lớp nhảy học hai lần một tuần, vào thứ Tư và thứ Sáu. Mời các bạn hỏi thêm ở quầy.",
  },
  read: {},
  own: {
    title: "Thói quen của bạn",
    ask: [
      askCard(
        "LIVE – WHERE?",
        "Bạn vừa quen một người ở lớp tiếng Anh. Hãy hỏi xem bạn ấy sống ở đâu.",
        ["Where do you live?", "Where do you live now?", "What city do you live in?"],
        "Bạn sống ở đâu?",
        "I live in Hanoi with my sister.",
        "Tôi sống ở Hà Nội với chị gái.",
      ),
      askCard(
        "GYM – HOW OFTEN?",
        "Bạn ấy hay đi tập gym. Hãy hỏi xem bao lâu bạn ấy đi một lần.",
        ["How often do you go to the gym?", "How often do you go?", "How many times a week do you go to the gym?", "How many times a week do you go?"],
        "Bao lâu bạn đi tập gym một lần?",
        "Three times a week. And you?",
        "Ba lần một tuần. Còn bạn?",
      ),
    ],
    write: {
      frames: [
        frame("I live in ___.", "Tôi sống ở …", "Hue", [
          ["a small house", "một ngôi nhà nhỏ"],
          ["a big city", "một thành phố lớn"],
          ["a village", "một làng quê"],
        ]),
        frame("I see my friends ___.", "Tôi gặp bạn bè …", "twice a month", [
          ["every day", "hằng ngày"],
          ["every Sunday", "Chủ nhật hằng tuần"],
          ["once a week", "một lần một tuần"],
          ["three times a week", "ba lần một tuần"],
        ]),
        frame("Once a week, I ___.", "Mỗi tuần một lần, tôi …", "go to the market", [
          ["go to the gym", "đi tập gym"],
          ["visit my parents", "về thăm bố mẹ"],
          ["call my brother", "gọi điện cho anh trai"],
          ["clean the house", "dọn nhà"],
          ["eat out with my family", "đi ăn ngoài cùng gia đình"],
        ]),
      ],
    },
    check: [
      "Hai lần đã viết là twice chưa (twice a month, không viết two time a month)?",
      "Sau Once a week, I đã là động từ thường chưa (I go, không viết I am go)?",
    ],
  },
});
