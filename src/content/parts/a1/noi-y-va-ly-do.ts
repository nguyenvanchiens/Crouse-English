import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["bus", "take"], hear: ["warm", "sunny", "cheap"], read: [] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n18-d1"] },
      { to: 7, ask: ["a1-n18-d2"] },
      { to: 12, ask: ["a1-n18-d3"] },
    ],
    replies: [
      reply(
        "a1-n18-p1",
        "Why do you walk to work?",
        ["At quarter to eight.", "Because I live near here.", "Yes, I walk every day."],
        1,
        "Why hỏi lý do: Sao bạn lại đi bộ đi làm? Đáp bằng Because: Because I live near here. (Vì tôi sống gần đây.) At quarter to eight đáp cho câu hỏi mấy giờ (What time…?), Yes, I walk every day đáp cho câu hỏi có hay không, bắt đầu bằng Do you…?",
      ),
      reply(
        "a1-n18-p2",
        "Good morning! Tea or coffee?",
        ["Tea with milk, please.", "It's very good, thank you.", "Because it's cold."],
        0,
        "Buổi sáng ở khách sạn, người ta hay mời ngắn gọn như vậy: Chào buổi sáng! Trà hay cà phê ạ? Nghe thấy or thì chọn một thứ: Tea with milk, please. (Cho tôi trà pha sữa nhé.) It's very good, thank you là lời khen khi đã uống rồi, Because it's cold đáp cho câu hỏi Why…?",
      ),
      reply(
        "a1-n18-p3",
        "I'm very sleepy this morning.",
        ["At six o'clock every morning.", "Yes, it is. It's very cold.", "Do you want some coffee?"],
        2,
        "Người kia nói: Sáng nay tôi buồn ngủ quá. Hãy quan tâm tới họ: Do you want some coffee? (Bạn uống cà phê nhé?) Yes, it is. It's very cold đáp cho lời nhận xét về thời tiết, At six o'clock every morning đáp cho câu hỏi dậy lúc mấy giờ.",
      ),
    ],
  },
  hear: {
    title: "Hỏi điện thoại về thời tiết",
    context: "Ở Washington, D.C., ngày nào Anna cũng xem dự báo thời tiết. Hôm nay cô hỏi thẳng chiếc điện thoại của mình.",
    lines: [
      heard(
        "Anna",
        "Here in Washington, D.C., the weather changes often. One day is cold and windy. But the next day is warm and sunny! So, every day I check the forecast.",
        "Ở Washington, D.C. này, thời tiết hay thay đổi. Có hôm trời lạnh và nhiều gió. Nhưng hôm sau trời lại ấm và có nắng! Vì vậy ngày nào tôi cũng xem dự báo thời tiết.",
      ),
      heard("Anna", "Hello, Phone? What is today's temperature?", "A lô, Điện thoại ơi? Nhiệt độ hôm nay là bao nhiêu?"),
      heard("Phone", "Today, it is 18 degrees.", "Hôm nay trời mười tám độ."),
      heard("Anna", "Eighteen degrees! That is cold!", "Mười tám độ! Lạnh thế!"),
      heard("Phone", "Eighteen degrees Celsius.", "Mười tám độ C."),
      heard("Anna", "Oh, Celsius. That is 65 degrees Fahrenheit. That's warm.", "À, độ C. Tức là sáu mươi lăm độ F. Thế thì ấm."),
      heard("Phone", "Yes, Anna. It is warm.", "Đúng vậy, Anna. Trời ấm."),
      heard("Anna", "Excuse me, Phone. Is it windy today?", "Cho hỏi chút nhé, Điện thoại. Hôm nay trời có gió không?"),
      heard("Phone", "No, it is not windy today.", "Không, hôm nay trời không có gió."),
      heard("Anna", "Is it sunny today?", "Hôm nay trời có nắng không?"),
      heard("Phone", "Yes, Anna. It is sunny.", "Có, Anna. Trời có nắng."),
    ],
    pieces: [
      { to: 3, ask: ["a1-n18-h1"] },
      { to: 7, ask: ["a1-n18-h2"] },
      { to: 11, ask: ["a1-n18-h3"] },
    ],
    questions: [
      mc("a1-n18-h1", "Điện thoại nói hôm nay bao nhiêu độ?", ["8 độ", "18 độ", "28 độ"], 1, "Điện thoại đáp Today, it is 18 degrees: hôm nay trời mười tám độ. Eighteen là 18, eight là 8, còn twenty-eight là 28."),
      mc("a1-n18-h2", "Cuối cùng, Anna thấy trời hôm nay thế nào?", ["Nóng", "Lạnh", "Ấm"], 2, "Lúc đầu Anna kêu That is cold!, vì người Mỹ dùng độ F, mà 18 độ F là khoảng âm 8 độ C. Biết là độ C rồi, cô nói lại: That's warm. (Thế thì ấm.) Điện thoại cũng đáp It is warm."),
      mc("a1-n18-h3", "Hôm nay trời có gió (windy), có nắng (sunny) không?", ["Có nắng, không có gió", "Có gió, không có nắng", "Có cả nắng lẫn gió"], 0, "Anna hỏi Is it windy today?, điện thoại đáp No: trời không có gió. Cô hỏi tiếp Is it sunny today?, điện thoại đáp Yes, Anna. It is sunny: trời có nắng."),
    ],
    message: listenQ(
      "a1-n18-m1",
      "Cô lễ tân khách sạn khuyên bạn ra chợ bằng cách nào?",
      "Good morning! You want to go to the market? OK. It's very cold today, so don't walk. And don't take a taxi, because it isn't cheap. Take the bus! It's warm, and it's only one pound.",
      ["Đi bộ", "Đi taxi", "Đi xe buýt"],
      2,
      "Cô lễ tân nói Take the bus!: bạn đi xe buýt đi! Trời lạnh nên cô bảo đừng đi bộ (so don't walk), taxi không rẻ nên cô bảo đừng đi taxi (don't take a taxi, because it isn't cheap).",
    ),
    messageVi: "Chào buổi sáng! Bạn muốn ra chợ ạ? Vâng. Hôm nay trời rất lạnh nên bạn đừng đi bộ. Bạn cũng đừng đi taxi, vì taxi không rẻ đâu. Bạn đi xe buýt đi! Trên xe ấm, mà vé chỉ một bảng thôi.",
  },
  read: {},
  own: {
    title: "Lý do của bạn",
    ask: [
      askCard(
        "GO TO WORK – HOW?",
        "Bạn nói chuyện với một đồng nghiệp mới. Hãy hỏi xem bạn ấy đi làm bằng gì.",
        ["How do you go to work?", "How do you usually go to work?", "How do you get to work?", "How do you usually get to work?", "How do you come to work?"],
        "Bạn đi làm bằng gì?",
        "I usually take the bus because it's cheap.",
        "Tôi thường đi xe buýt vì xe buýt rẻ.",
      ),
      askCard(
        "LATE – WHY?",
        "Bạn hẹn một người bạn lúc tám giờ, tám giờ rưỡi bạn ấy mới đến. Hãy hỏi vì sao.",
        ["Why are you late?", "Why are you late today?", "Why are you so late?"],
        "Sao bạn đến muộn thế?",
        "Because my bus is always late. I'm sorry!",
        "Vì xe buýt của mình lúc nào cũng đến muộn. Xin lỗi bạn nhé!",
      ),
    ],
    write: {
      frames: [
        frame("I want to learn English because ___.", "Tôi muốn học tiếng Anh vì …", "it's good for my job", [
          ["I want a good job", "tôi muốn có việc làm tốt"],
          ["I like English films", "tôi thích phim tiếng Anh"],
          ["my children speak English", "các con tôi nói tiếng Anh"],
          ["I have friends in America", "tôi có bạn bè ở Mỹ"],
        ]),
        frame("I'm often sleepy in the afternoon, so I ___.", "Buổi chiều tôi hay buồn ngủ nên tôi …", "drink coffee", [
          ["listen to music", "nghe nhạc"],
          ["walk in the park", "đi dạo trong công viên"],
          ["sleep after lunch", "ngủ trưa"],
          ["go to bed early", "đi ngủ sớm"],
        ]),
        frame("I like noodles, but I don't like ___.", "Tôi thích ăn mì, nhưng tôi không thích …", "milk", [
          ["fish", "cá"],
          ["eggs", "trứng"],
          ["cold tea", "trà lạnh"],
        ]),
      ],
    },
    check: [
      "Sau because đã có đủ chủ ngữ và động từ chưa (because it's good, không viết because good)?",
      "Sau I don't like đã là tên món, hoặc động từ thêm -ing chưa (fish, eating fish, không viết eat fish)?",
    ],
  },
});
