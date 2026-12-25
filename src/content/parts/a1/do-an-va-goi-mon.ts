import { askCard, frame, heard, listenQ, mc, parts, reply, statement } from "../../builders";

export default parts({
  words: { hear: ["much", "buy"], read: ["tea", "place", "any"] },
  talk: {
    pieces: [
      { to: 6, ask: ["a1-5-d1", "a1-5-d2"] },
      { to: 11, ask: ["a1-5-d3"] },
    ],
    replies: [
      reply(
        "a1-5-p1",
        "What would you like to drink?",
        ["Chicken and rice, please.", "Yes, I drink coffee every day.", "A bottle of water, please."],
        2,
        "Người phục vụ hỏi: Bạn muốn uống gì? Drink là uống, nên đáp bằng tên đồ uống: A bottle of water, please (cho tôi một chai nước). Chicken and rice, please là lời đáp khi được hỏi muốn ăn gì, còn Yes, I drink coffee every day đáp cho câu hỏi bạn có uống cà phê không.",
      ),
      reply(
        "a1-5-p2",
        "Sorry, we don't have any chicken today.",
        ["OK. Can I have some noodles, please?", "Yes, please. I love chicken.", "It's very good, thank you."],
        0,
        "Người phục vụ nói: Xin lỗi, hôm nay quán không có thịt gà. Vậy thì gọi món khác: OK. Can I have some noodles, please? (Vậy cho tôi món mì nhé?). Yes, please. I love chicken là lời đáp khi có người mời bạn ăn gà, còn It's very good, thank you là lời khen khi được hỏi món ăn thế nào.",
      ),
    ],
  },
  hear: {
    title: "Anna đi chợ hải sản",
    context: "Anna đến một khu chợ hải sản bên bờ sông. Người bán hàng hóa ra lại là Pete, bạn của cô.",
    lines: [
      heard("Anna", "Excuse me. Can you help me?", "Xin lỗi, cậu giúp tớ một chút được không?"),
      heard("Pete", "Sure! What do you need?", "Được chứ! Cậu cần gì?"),
      heard("Pete", "How much money can you spend?", "Cậu tiêu được bao nhiêu tiền?"),
      heard("Anna", "I can only spend $50.", "Tớ chỉ tiêu được 50 đô la thôi."),
      heard("Pete", "Okay. What do you want?", "Được rồi. Cậu muốn mua gì?"),
      heard("Anna", "First, I want to buy some shrimp.", "Trước hết, tớ muốn mua một ít tôm."),
      heard("Pete", "Sure thing. Follow me. How much shrimp do you want?", "Có ngay. Đi theo tớ. Cậu muốn mua bao nhiêu tôm?"),
      heard("Anna", "How much do I need for five people?", "Năm người ăn thì cần bao nhiêu?"),
      heard("Pete", "Give her a pound of shrimp!", "Lấy cho cô ấy nửa cân tôm nhé!"),
    ],
    pieces: [
      { to: 4, ask: ["a1-5-h1"] },
      { to: 9, ask: ["a1-5-h2"] },
    ],
    questions: [
      mc("a1-5-h1", "Anna chỉ tiêu được bao nhiêu tiền?", ["15 đô la", "60 đô la", "50 đô la"], 2, "Pete hỏi How much money can you spend?, Anna đáp I can only spend fifty dollars: tớ chỉ tiêu được 50 đô la. Fifty (50) nhấn âm đầu, còn fifteen (15) nhấn âm sau và kéo dài."),
      mc("a1-5-h2", "Anna hỏi Pete điều gì về tôm?", ["Tôm bao nhiêu tiền", "Cần bao nhiêu tôm cho 5 người", "Hôm nay có tôm không"], 1, "Anna hỏi How much do I need for five people?: năm người ăn thì cần bao nhiêu. How much ở đây hỏi số lượng, không phải hỏi giá. Sau đó Pete gọi người làm cùng, bảo lấy cho cô a pound of shrimp (gần nửa cân tôm)."),
    ],
    message: listenQ(
      "a1-5-m1",
      "Emma nhờ bạn mua gì?",
      "Hi, it's Emma. I'm at home. We have some bread and eggs for breakfast, but we don't have any milk. Can you buy two bottles, please? Thank you! Bye.",
      ["Hai chai sữa", "Hai chai nước", "Bánh mì và trứng"],
      0,
      "Emma nói we don't have any milk: nhà không còn sữa, rồi nhờ Can you buy two bottles, please?: bạn mua hai chai nhé. Bánh mì và trứng thì có rồi (we have some bread and eggs).",
    ),
    messageVi: "Chào bạn, Emma đây. Mình đang ở nhà. Bữa sáng thì có bánh mì với trứng rồi, nhưng nhà không còn sữa. Bạn mua giúp mình hai chai nhé? Cảm ơn bạn! Chào bạn.",
  },
  read: {
    statement: statement(
      "a1-5-s1",
      "Linh is at the office.",
      "Linh đang ở văn phòng.",
      "False",
      "Linh viết I'm at Hoa Sen Café near our office: Linh đang ngồi ở quán Hoa Sen, gần văn phòng, chứ không ở văn phòng. Near nghĩa là gần.",
    ),
  },
  own: {
    title: "Bạn ăn gì, uống gì?",
    ask: [
      askCard(
        "MENU?",
        "Bạn vừa ngồi xuống bàn trong một quán ăn. Hãy xin người phục vụ cho xem thực đơn.",
        [
          "Can I have the menu, please?",
          "Can I see the menu, please?",
          "Could I have the menu, please?",
          "Could I see the menu, please?",
          "Can I have a menu, please?",
          "I'd like the menu, please.",
          "Can you give me the menu, please?",
          "Do you have a menu?",
          "The menu, please.",
        ],
        "Cho tôi xem thực đơn nhé?",
        "Yes, here you are.",
        "Vâng, thực đơn đây ạ.",
      ),
      askCard(
        "BREAD?",
        "Bạn gọi hai quả trứng và muốn ăn kèm bánh mì. Hãy hỏi xem quán có bánh mì không.",
        ["Do you have any bread?", "Do you have bread?", "Have you got any bread?", "Have you got bread?", "Is there any bread?"],
        "Quán có bánh mì không?",
        "Yes. Would you like some?",
        "Có ạ. Bạn dùng một ít nhé?",
      ),
    ],
    write: {
      frames: [
        frame("For breakfast, I usually have ___.", "Bữa sáng tôi thường ăn …", "some bread and two eggs", [
          ["a bowl of noodles", "một bát mì"],
          ["a bowl of rice", "một bát cơm"],
          ["bread and eggs", "bánh mì và trứng"],
          ["some fruit", "trái cây"],
        ]),
        frame("Every day, I drink ___.", "Mỗi ngày tôi uống …", "two bottles of water", [
          ["a cup of tea", "một tách trà"],
          ["a glass of milk", "một cốc sữa"],
          ["a glass of orange juice", "một cốc nước cam"],
          ["a bottle of water", "một chai nước"],
        ]),
        frame("At home, I don't have any ___.", "Nhà tôi không có …", "milk", [
          ["bread", "bánh mì"],
          ["eggs", "trứng"],
          ["fish", "cá"],
          ["chicken", "thịt gà"],
          ["fruit", "trái cây"],
          ["vegetables", "rau"],
        ]),
        frame("Can I have ___, please?", "Cho tôi … nhé?", "some chicken and rice", [
          ["a bowl of noodles", "một bát mì"],
          ["some vegetables", "rau"],
          ["a cup of tea", "một tách trà"],
          ["a glass of orange juice", "một cốc nước cam"],
        ]),
      ],
    },
    check: [
      "Trước rice, bread, milk, water đã bỏ a chưa (some rice, không viết a rice)?",
      "Từ hai trở lên đã thêm -s chưa (two eggs, two bottles of water)?",
    ],
  },
});
