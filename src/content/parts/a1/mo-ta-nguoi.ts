import { askCard, frame, heard, listenQ, mc, parts, reply, statement } from "../../builders";

export default parts({
  words: { hear: ["look", "short"], read: ["long", "red", "little"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n12-d1"] },
      { to: 8, ask: ["a1-n12-d2"] },
      { to: 12, ask: ["a1-n12-d3"] },
    ],
    replies: [
      reply(
        "a1-n12-p1",
        "What does your teacher look like?",
        ["She likes music and football.", "She's fine, thank you.", "She's short and slim."],
        2,
        "Người kia hỏi về ngoại hình: Cô giáo của bạn trông thế nào? Đáp bằng dáng người, mái tóc: She's short and slim (cô ấy thấp và thon thả). She likes music and football là lời đáp khi được hỏi cô ấy thích gì, còn She's fine, thank you là lời đáp khi được hỏi thăm cô ấy có khỏe không.",
      ),
      reply(
        "a1-n12-p2",
        "Who's that tall man with glasses?",
        ["That's my uncle.", "Yes, he's very tall.", "He's got short black hair."],
        0,
        "Câu hỏi bắt đầu bằng Who là hỏi người: Người đàn ông cao, đeo kính kia là ai? Đáp: That's my uncle (đó là chú tôi). Yes, he's very tall là lời đáp khi được hỏi chú ấy có cao không, còn He's got short black hair là lời đáp khi được hỏi tóc chú ấy thế nào.",
      ),
    ],
  },
  hear: {
    title: "Mỗi người một vẻ",
    context: "Giờ nghỉ trưa, Anna ngồi ngoài trời với hai người bạn, Ashley và Keyana. Họ so xem ba người khác nhau ở điểm nào.",
    lines: [
      heard("Keyana", "For example, Anna, you are tall. But Ashley and I are short.", "Ví dụ nhé, Anna, cậu cao. Còn Ashley và tớ thì thấp."),
      heard("Anna", "And Keyana, you and Ashley have brown eyes. I have blue eyes.", "Còn Keyana, cậu và Ashley có mắt nâu. Tớ thì mắt xanh."),
      heard("Anna", "Ashley, you have straight hair. Keyana and I have curly hair.", "Ashley, tóc cậu thẳng. Keyana và tớ thì tóc xoăn."),
      heard("Ashley", "You have very curly hair, Anna.", "Tóc cậu xoăn tít ấy, Anna."),
      heard("Ashley", "Um, Anna, what does your boss look like?", "À này, Anna, sếp của cậu trông thế nào?"),
      heard("Anna", "She is short. She has straight, light hair.", "Bà ấy thấp. Tóc thẳng, màu sáng."),
      heard("Ashley", "Does she wear glasses?", "Bà ấy có đeo kính không?"),
      heard("Anna", "Yes. Yes, she does.", "Có. Có chứ."),
      heard("Ashley", "Is she wearing a blue sweater today?", "Hôm nay bà ấy mặc áo len xanh da trời phải không?"),
    ],
    pieces: [
      { to: 4, ask: ["a1-n12-h1"] },
      { to: 9, ask: ["a1-n12-h2"] },
    ],
    questions: [
      mc("a1-n12-h1", "Trong ba người, ai cao?", ["Ashley", "Anna", "Keyana"], 1, "Keyana nói Anna, you are tall: Anna, cậu cao. Còn Ashley and I are short: Ashley và Keyana thì thấp."),
      mc("a1-n12-h2", "Sếp của Anna trông thế nào?", ["Thấp, đeo kính", "Cao, đeo kính", "Thấp, tóc xoăn"], 0, "Anna nói She is short (bà ấy thấp), tóc thì thẳng (straight). Ashley hỏi Does she wear glasses?, Anna đáp Yes, she does: bà ấy có đeo kính."),
    ],
    message: listenQ(
      "a1-n12-m1",
      "Ca sĩ hôm nay trông thế nào?",
      "Hello, and welcome to Radio Oxford! Who is our singer today? He's from London. He's tall, and he's got short curly hair and a beard. He plays the guitar too. Do you know his name? Please call us!",
      ["Cao, tóc thẳng", "Thấp, tóc xoăn", "Cao, tóc xoăn"],
      2,
      "Người dẫn chương trình nói He's tall (anh ấy cao) và he's got short curly hair (tóc ngắn, xoăn). Short ở đây tả mái tóc là ngắn, không phải tả người là thấp.",
    ),
    messageVi: "Xin chào và chào mừng các bạn đến với Đài Oxford! Ca sĩ hôm nay của chúng ta là ai? Anh ấy đến từ London. Anh cao, có râu và mái tóc ngắn, xoăn. Anh còn chơi cả đàn ghi-ta nữa. Các bạn có biết tên anh ấy không? Hãy gọi cho chúng tôi nhé!",
  },
  read: {
    statement: statement(
      "a1-n12-s1",
      "Lily has got blue eyes.",
      "Lily có đôi mắt màu xanh da trời.",
      "False",
      "Mai viết She's got long straight red hair and green eyes: mắt Lily màu xanh lá. Blue trong bài là màu cái túi to của cô ấy (a big blue bag).",
    ),
  },
  own: {
    title: "Bạn trông thế nào?",
    ask: [
      askCard(
        "YOUR SISTER?",
        "Bạn ra bến xe đón em gái của một người bạn, nhưng chưa gặp em ấy bao giờ. Hãy hỏi bạn mình xem em ấy trông thế nào.",
        ["What does your sister look like?", "What does she look like?"],
        "Em gái bạn trông thế nào?",
        "She's tall, and she's got long black hair.",
        "Em ấy cao, tóc đen dài.",
      ),
      askCard(
        "GLASSES?",
        "Hãy hỏi thêm xem em ấy có đeo kính không.",
        [
          "Has she got glasses?",
          "Does she wear glasses?",
          "Does she have glasses?",
          "Is she wearing glasses?",
          "Has your sister got glasses?",
          "Does your sister wear glasses?",
          "Does your sister have glasses?",
        ],
        "Em ấy có đeo kính không?",
        "No, but she's got a big yellow bag.",
        "Không, nhưng em ấy có một cái túi to màu vàng.",
      ),
    ],
    write: {
      frames: [
        frame("I'm ___.", "Tôi … (cao, thấp, thon thả)", "tall and slim", [
          ["tall", "cao"],
          ["not very tall", "không cao lắm"],
          ["short", "thấp"],
          ["slim", "thon thả"],
        ]),
        frame("I've got ___.", "Tôi có … (tóc hoặc mắt)", "short black hair", [
          ["long straight black hair", "tóc đen, dài và thẳng"],
          ["short curly brown hair", "tóc nâu, ngắn và xoăn"],
          ["grey hair", "tóc bạc"],
          ["dark brown eyes", "mắt đen (nâu sẫm)"],
        ]),
        frame("I haven't got ___.", "Tôi không có … (râu, kính)", "glasses", [
          ["a beard", "râu"],
          ["glasses", "kính"],
          ["long hair", "tóc dài"],
        ]),
        frame("My friend has got ___.", "Bạn tôi có …", "long curly hair and brown eyes", [
          ["short straight hair", "tóc ngắn, thẳng"],
          ["long black hair", "tóc đen dài"],
          ["big brown eyes", "mắt to màu nâu"],
          ["a beard", "râu"],
          ["glasses", "kính"],
        ]),
      ],
    },
    check: [
      "Khi tả mái tóc đã bỏ a chưa (short black hair, không viết a short black hair)?",
      "Màu đã đứng sát hair, eyes chưa (long black hair, không viết black long hair)?",
    ],
  },
});
