import { askCard, frame, heard, listenQ, mc, parts, reply, statement } from "../../builders";

export default parts({
  words: { talk: ["should"], hear: ["feel", "sick"], read: ["ill", "before"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n21-d1"] },
      { to: 8, ask: ["a1-n21-d2"] },
      { to: 12, ask: ["a1-n21-d3"] },
    ],
    replies: [
      reply(
        "a1-n21-p1",
        "What's the matter?",
        ["It's ten o'clock.", "I've got a headache.", "I'm a nurse."],
        1,
        "What's the matter? là câu hỏi thăm: Bạn bị sao vậy? Đáp bằng điều đang không ổn: I've got a headache (tôi bị đau đầu). It's ten o'clock là đáp khi người ta hỏi giờ, I'm a nurse là đáp khi người ta hỏi nghề nghiệp.",
      ),
      reply(
        "a1-n21-p2",
        "Can you help me, please?",
        ["Yes, please. How much is this bag?", "No, thank you. I'm fine.", "Of course. What's the problem?"],
        2,
        "Người kia nhờ bạn: Bạn giúp tôi được không? Đáp: Of course. What's the problem? (Được chứ. Bạn gặp vấn đề gì vậy?). Yes, please và No, thank you là để đáp câu ngược lại, khi người ta muốn giúp bạn: Can I help you?",
      ),
      reply(
        "a1-n21-p3",
        "I can't come today. I'm ill.",
        ["Oh, I'm sorry. Get well soon!", "Great! See you this evening.", "I'm fine, thanks. And you?"],
        0,
        "Người kia báo: Hôm nay tôi không đến được. Tôi bị ốm. Đáp bằng lời chia sẻ và lời chúc: Oh, I'm sorry. Get well soon! (Ôi, tiếc quá. Chúc bạn mau khỏe!). Great! See you this evening chỉ hợp khi bạn ấy đến được; I'm fine, thanks là đáp cho How are you?",
      ),
      reply(
        "a1-n21-p4",
        "Sorry, can you say that again, please?",
        ["That's all right. You aren't late.", "Of course. It's Room twelve.", "Yes, please. Two coffees."],
        1,
        "Người kia chưa nghe rõ nên nhờ: Xin lỗi, bạn nói lại được không? Đáp Of course (được chứ) rồi nói lại điều vừa nói: It's Room twelve (phòng mười hai). That's all right. You aren't late là nói với người xin lỗi vì đến muộn; Yes, please. Two coffees là đáp cho người bán hàng.",
      ),
    ],
  },
  hear: {
    title: "Anna gọi cho bác sĩ",
    context: "Anna gọi điện đến phòng khám. Bác sĩ Bennett nghe máy.",
    lines: [
      heard("Dr. Bennett", "Hello. This is Dr. Bennett. How can I help you?", "Xin chào. Bác sĩ Bennett đây. Tôi giúp gì được ạ?"),
      heard("Anna", "Hello, Dr. Bennett. This is Anna.", "Chào bác sĩ Bennett. Tôi là Anna."),
      heard("Dr. Bennett", "Oh, hi, Anna. How can I help you?", "À, chào Anna. Tôi giúp gì được cho cô?"),
      heard("Anna", "I think I'm sick.", "Tôi nghĩ là tôi bị ốm rồi."),
      heard("Dr. Bennett", "Let me ask you a couple of questions. Do you have a sore throat?", "Để tôi hỏi cô vài câu nhé. Cô có bị đau họng không?"),
      heard("Anna", "Yes. I have a sore throat.", "Có. Tôi bị đau họng."),
      heard("Dr. Bennett", "Do you have a cough?", "Cô có bị ho không?"),
      heard("Anna", "Yes. I have a cough.", "Có. Tôi có bị ho.", "tiếng ho"),
      heard("Dr. Bennett", "When did you start feeling sick?", "Cô bắt đầu thấy không khỏe từ khi nào?"),
      heard("Anna", "This morning.", "Từ sáng nay."),
      heard("Dr. Bennett", "I want you to drink lots of water. Rest in bed and get lots of sleep.", "Cô nhớ uống thật nhiều nước nhé. Nằm nghỉ trên giường và ngủ cho nhiều vào."),
    ],
    pieces: [
      { to: 8, ask: ["a1-n21-h1"] },
      { to: 11, ask: ["a1-n21-h2", "a1-n21-h3"] },
    ],
    questions: [
      mc("a1-n21-h1", "Anna bị làm sao?", ["Cô ấy bị sốt", "Cô ấy bị ho", "Cô ấy bị đau đầu"], 1, "Bác sĩ hỏi Do you have a cough?, Anna ho mấy tiếng rồi đáp Yes. I have a cough. Cô ấy còn bị đau họng (a sore throat). Người Mỹ nói I have a cough, người Anh hay nói I've got a cough."),
      mc("a1-n21-h2", "Anna bắt đầu thấy không khỏe từ khi nào?", ["Từ sáng nay", "Từ tối qua", "Từ hôm kia"], 0, "Bác sĩ hỏi When did you start feeling sick?, Anna đáp This morning: từ sáng nay."),
      mc("a1-n21-h3", "Bác sĩ dặn Anna uống gì?", ["Thuốc ho", "Trà nóng", "Nhiều nước"], 2, "Bác sĩ nói I want you to drink lots of water: uống thật nhiều nước. Rest in bed là nằm nghỉ trên giường."),
    ],
    message: listenQ(
      "a1-n21-m1",
      "Sam nhờ bạn việc gì?",
      "Hi, it's Sam. I can't come to class today. I've got a cold. Can you help me with my English this evening? Please call me after seven o'clock. Thank you. Bye!",
      ["Mua thuốc cho Sam", "Giúp Sam học tiếng Anh", "Gọi cho Sam trước bảy giờ"],
      1,
      "Can you help me with my English this evening? là câu nhờ: tối nay giúp mình học tiếng Anh được không? Sam có dặn gọi điện, nhưng là sau bảy giờ (after seven o'clock), không phải trước bảy giờ.",
    ),
    messageVi: "Chào bạn, Sam đây. Hôm nay mình không đến lớp được. Mình bị cảm. Tối nay bạn giúp mình học tiếng Anh được không? Bạn gọi cho mình sau bảy giờ nhé. Cảm ơn bạn. Chào bạn!",
  },
  read: {
    statement: statement(
      "a1-n21-s1",
      "Mary has got a car.",
      "Mary có ô tô.",
      "They don't say",
      "Kate nhờ Mary đón con ở trường, nhưng bài không nói Mary đi bằng gì, cũng không nói Mary có ô tô hay không. Bài không nhắc tới thì chọn They don't say, đừng tự đoán.",
    ),
  },
  own: {
    title: "Hôm nay bạn không khỏe",
    ask: [
      askCard(
        "HELP?",
        "Điện thoại của bạn bị hỏng. Hãy nhờ một người bạn giúp.",
        ["Can you help me, please?", "Can you help me?", "Excuse me, can you help me, please?", "Can you help me with my phone, please?", "Can you help me with my phone?"],
        "Bạn giúp tôi được không?",
        "Of course. What's the problem?",
        "Được chứ. Bạn gặp vấn đề gì vậy?",
      ),
      askCard(
        "SAY AGAIN?",
        "Cô lễ tân vừa nói số phòng mà bạn nghe không kịp. Hãy nhờ cô ấy nói lại.",
        ["Can you say that again, please?", "Sorry, can you say that again, please?", "Can you say that again?", "Can you say it again, please?", "Say that again, please.", "Can you repeat that, please?"],
        "Cô nói lại được không ạ?",
        "Of course. You're in Room twelve.",
        "Được chứ ạ. Bạn ở phòng mười hai.",
      ),
    ],
    write: {
      frames: [
        frame("I'm sorry, I can't come to ___.", "Xin lỗi, tôi không đến … được.", "class today", [
          ["class today", "lớp học hôm nay"],
          ["work today", "chỗ làm hôm nay"],
          ["your party", "bữa tiệc của bạn"],
        ]),
        frame("I've got ___.", "Tôi bị … (đau đầu, sốt, ho, cảm)", "a headache", [
          ["a headache", "đau đầu"],
          ["a fever", "sốt"],
          ["a cough", "ho"],
          ["a cold", "cảm"],
        ]),
        frame("I should ___.", "Tôi nên …", "stay at home", [
          ["stay at home", "ở nhà"],
          ["stay in bed", "nằm nghỉ trên giường"],
          ["take my medicine", "uống thuốc"],
        ]),
        frame("Can you ___, please?", "Bạn … được không?", "call me this evening", [
          ["call me this evening", "gọi cho tôi tối nay"],
          ["buy some medicine for me", "mua thuốc giúp tôi"],
          ["help me", "giúp tôi"],
        ]),
      ],
    },
    check: ["Trước headache, fever, cough, cold đã có a chưa (I've got a headache)?", "Sau Can you và I should, động từ đã đứng một mình, không có to chưa (I should stay, không viết I should to stay)?"],
  },
});
