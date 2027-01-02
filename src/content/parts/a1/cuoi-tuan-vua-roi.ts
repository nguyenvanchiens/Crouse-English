import { askCard, heard, listenQ, mc, parts, reply, statement } from "../../builders";

export default parts({
  words: { talk: ["happy"], hear: ["yesterday", "something", "food"], read: ["favourite"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n16-d1"] },
      { to: 8, ask: ["a1-n16-d2"] },
      { to: 12, ask: ["a1-n16-d3"] },
    ],
    replies: [
      reply(
        "a1-n16-p1",
        "How was your weekend?",
        ["I'm fine, thanks. And you?", "Thanks. You too!", "It was great, thanks."],
        2,
        "How was your weekend? nghĩa là Cuối tuần của bạn thế nào? Nghe How was…? thì đáp bằng It was…: It was great, thanks. (Tuyệt lắm, cảm ơn bạn.) I'm fine, thanks đáp cho câu hỏi How are you?, còn Thanks. You too! đáp cho lời chúc Have a nice weekend!",
      ),
      reply(
        "a1-n16-p2",
        "Where were you last night?",
        ["I was at my sister's house.", "I'm in the kitchen with my sister.", "It was great, but it was very crowded."],
        0,
        "Where were you last night? nghĩa là Tối qua bạn ở đâu? Hỏi chuyện đã qua bằng were thì đáp bằng was: I was at my sister's house. (Tôi ở nhà chị gái tôi.) I'm in the kitchen with my sister nói chỗ mình đang ở lúc này, đáp cho câu hỏi Where are you?; It was great, but it was very crowded tả một chỗ vui nhưng đông, không cho biết là ở đâu.",
      ),
      reply(
        "a1-n16-p3",
        "It was my birthday on Sunday.",
        ["Thank you very much.", "Oh, happy birthday! Was there a party?", "Yes, I was at home on Sunday with my family."],
        1,
        "Người kia kể: Chủ nhật vừa rồi là sinh nhật tôi. Hãy chúc mừng rồi hỏi thăm: Oh, happy birthday! Was there a party? (Ồ, chúc mừng sinh nhật! Có tiệc không?) Thank you very much là lời đáp khi chính bạn được chúc; Yes, I was at home on Sunday with my family đáp cho câu hỏi Were you at home?",
      ),
    ],
  },
  hear: {
    title: "Ngày hôm qua của Anna",
    context: "Anna kể về ngày hôm qua của mình. Trong đoạn này chỉ có một mình cô ấy nói.",
    lines: [
      heard("Anna", "Yesterday was the most amazing day.", "Hôm qua đúng là một ngày tuyệt vời."),
      heard("Anna", "I want to tell my friend back home about it. So, I am writing her a letter.", "Tôi muốn kể cho cô bạn ở quê nghe. Vì vậy, tôi đang viết thư cho cô ấy."),
      heard("Anna", "I was at work. And I wanted a break. So, I walked and walked and walked and walked.", "Lúc đó tôi ở chỗ làm. Và tôi muốn nghỉ một lát. Thế là tôi đi bộ, đi mãi, đi mãi."),
      heard("Anna", "Then, I saw something! It was a festival, a big festival!", "Rồi tôi thấy cái gì đó! Đó là một lễ hội, một lễ hội lớn!"),
      heard("Anna", "There was dancing and food and games.", "Ở đó có nhảy múa, có đồ ăn và có trò chơi."),
      heard("Anna", "The whole day was a lot of fun!", "Cả ngày hôm đó vui ơi là vui!"),
    ],
    pieces: [
      { to: 3, ask: ["a1-n16-h1"] },
      { to: 6, ask: ["a1-n16-h2"] },
    ],
    questions: [
      mc("a1-n16-h1", "Hôm qua, trước khi đi bộ, Anna ở đâu?", ["Ở nhà", "Ở chỗ làm", "Ở bãi biển"], 1, "Anna kể I was at work: lúc đó tôi ở chỗ làm. Cô ấy muốn nghỉ một lát nên ra ngoài đi bộ (I walked)."),
      mc("a1-n16-h2", "Ở nơi Anna đến có những gì?", ["Nhảy múa, đồ ăn và trò chơi", "Đồ ăn, hoa và quần áo", "Nhảy múa, bánh sinh nhật và quà"], 0, "Anna đến một lễ hội (a festival). Cô ấy kể There was dancing and food and games: có nhảy múa, đồ ăn và trò chơi."),
    ],
    message: listenQ(
      "a1-n16-m1",
      "Bạn đang nghe đài. Cuối tuần vừa rồi thời tiết thế nào?",
      "Good morning. This is Radio Ten, and here is the weather. Last weekend was very cold, and there was a lot of rain. But today it's warm and sunny, so take the children to the beach!",
      ["Ấm và có nắng", "Lạnh và mưa nhiều", "Lạnh nhưng có nắng"],
      1,
      "Last weekend was very cold, and there was a lot of rain: cuối tuần vừa rồi trời rất lạnh và mưa nhiều. Ấm và có nắng (warm and sunny) là thời tiết hôm nay.",
    ),
    messageVi: "Chào buổi sáng. Đây là đài Radio Ten, và sau đây là tin thời tiết. Cuối tuần vừa rồi trời rất lạnh và mưa nhiều. Nhưng hôm nay trời ấm và có nắng, nên các bạn hãy đưa bọn trẻ ra biển chơi nhé!",
  },
  read: {
    statement: statement(
      "a1-n16-s1",
      "The food at the market wasn't expensive.",
      "Đồ ăn ở chợ không đắt.",
      "True",
      "Nga viết về chợ đêm: The food was cheap and delicious (đồ ăn rẻ và ngon). Rẻ (cheap) tức là không đắt (wasn't expensive), nên câu này đúng.",
    ),
  },
  own: {
    title: "Cuối tuần của bạn",
    ask: [
      askCard(
        "WEEKEND?",
        "Sáng thứ Hai, bạn gặp một đồng nghiệp ở văn phòng. Hãy hỏi xem cuối tuần của cô ấy thế nào.",
        ["How was your weekend?", "How was the weekend?", "Was your weekend good?", "Was it a good weekend?", "Did you have a good weekend?"],
        "Cuối tuần của bạn thế nào?",
        "It was great, thanks! I was at the beach with my family.",
        "Tuyệt lắm, cảm ơn bạn! Tôi đi biển với gia đình.",
      ),
      askCard(
        "WEATHER?",
        "Cô ấy vừa đi biển về. Hãy hỏi hôm đó thời tiết thế nào.",
        ["What was the weather like?", "What was the weather like there?", "How was the weather?", "How was the weather there?", "Was the weather good?", "Was the weather nice?"],
        "Thời tiết hôm đó thế nào?",
        "It was warm and sunny, but the beach was crowded.",
        "Trời ấm và nắng, nhưng bãi biển đông người.",
      ),
    ],
    write: {
      prompt: "Viết cho Paul, một người bạn nước ngoài, một email ngắn về cuối tuần vừa rồi của bạn: có lời chào, lời kết và đủ ba ý dưới đây.",
      points: ["Bạn ở đâu, với ai", "Thời tiết thế nào, ở đó có gì", "Hỏi xem cuối tuần của Paul thế nào"],
      model: "Hi Paul!\nLast weekend, I was in Hue with my family. It was sunny, and there were a lot of people at the market. How was your weekend?\nWrite soon!\nMai",
      minWords: 20,
      help: [
        ["at home with my family", "ở nhà với gia đình"],
        ["at the beach", "ở bãi biển"],
        ["at a party", "ở một bữa tiệc"],
        ["at my friend's house", "ở nhà bạn tôi"],
        ["with my friends", "với bạn bè"],
        ["on Saturday evening", "vào tối thứ Bảy"],
        ["It was hot and sunny.", "Trời nóng và nắng."],
        ["It was cold and rainy.", "Trời lạnh và có mưa."],
        ["It was very crowded.", "Chỗ đó rất đông."],
        ["There was a concert.", "Có một buổi hòa nhạc."],
        ["I was tired but happy.", "Tôi mệt nhưng vui."],
        ["Write soon!", "Sớm viết thư cho mình nhé!"],
      ],
    },
    check: [
      "Kể chuyện đã qua, bạn đã đổi am, is, are thành was, were chưa?",
      "Nói ở đó có nhiều người, nhiều thứ, bạn đã dùng there were chưa (There were a lot of people)?",
    ],
  },
});
