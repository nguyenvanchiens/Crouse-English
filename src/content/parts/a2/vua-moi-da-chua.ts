import { askCard, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["report", "print"], read: ["pack", "truck", "curtain"] },
  talk: {
    // d2 explains who tidied the room, which is the answer of d3: d3 is asked first
    pieces: [
      { to: 4, ask: ["a2-n16-d1"] },
      { to: 12, ask: ["a2-n16-d3", "a2-n16-d2"] },
    ],
    replies: [
      reply(
        "a2-n16-p1",
        "Have you done the shopping yet?",
        ["Yes, I do. I love shopping.", "Not yet. I'll go after lunch.", "No, thanks. I'm just looking."],
        1,
        "Người kia hỏi: Bạn đi mua đồ chưa? Chưa làm thì đáp: Not yet. I'll go after lunch. (Chưa. Ăn trưa xong mình đi.) Yes, I do. I love shopping đáp cho câu hỏi có thích mua sắm không, còn No, thanks. I'm just looking là nói với người bán hàng khi bạn chỉ xem thôi.",
      ),
      reply(
        "a2-n16-p2",
        "Where's Tom? I can't find him.",
        ["He's from a small town near London.", "He's tall, and he's got short hair.", "He's just gone out for a coffee."],
        2,
        "Người kia đang tìm Tom: Tom đâu rồi? Mình không thấy anh ấy. Hãy cho biết Tom đi đâu: He's just gone out for a coffee. (Anh ấy vừa ra ngoài uống cà phê.) He's from a small town near London là nói về quê quán, còn He's tall, and he's got short hair là tả ngoại hình.",
      ),
      reply(
        "a2-n16-p3",
        "Don't forget to call the hotel!",
        ["It's OK. I've already called them.", "It's a nice hotel near the beach.", "Hello. I'd like to book a room."],
        0,
        "Người kia dặn: Đừng quên gọi cho khách sạn nhé! Gọi rồi thì đáp: It's OK. I've already called them. (Yên tâm, mình gọi rồi.) It's a nice hotel near the beach là tả khách sạn, còn Hello. I'd like to book a room là nói với lễ tân khi đặt phòng.",
      ),
    ],
  },
  drill: { title: "Just, already và yet" },
  read: {},
  own: {
    title: "Tối nay nhà bạn có khách",
    ask: [
      askCard(
        "TICKETS?",
        "Tối mai bạn đi xem phim với một người bạn. Hãy hỏi xem bạn ấy đã mua vé chưa.",
        [
          "Have you bought the tickets yet?",
          "Have you bought the tickets?",
          "Have you bought tickets yet?",
          "Have you already bought the tickets?",
          "Have you bought our tickets yet?",
          "Have you got the tickets yet?",
          "Have you got the tickets?",
          "Have you booked the tickets yet?",
          "Have you booked the tickets?",
          "Did you buy the tickets?",
        ],
        "Bạn mua vé chưa?",
        "Yes, I've just bought them online. The film starts at eight!",
        "Rồi, mình vừa mua trên mạng xong. Tám giờ phim bắt đầu nhé!",
      ),
      askCard(
        "BUS?",
        "Bạn chạy ra bến vì sợ lỡ xe buýt. Hãy hỏi một người đang đợi xem xe đã đến chưa.",
        [
          "Has the bus come yet?",
          "Has the bus arrived yet?",
          "Has the bus come?",
          "Has the bus arrived?",
          "Is the bus here yet?",
          "Has the bus left yet?",
          "Has the bus gone yet?",
          "Has the bus already left?",
          "Has the bus already gone?",
        ],
        "Xe buýt đến chưa ạ?",
        "No, not yet. It's late again!",
        "Chưa. Xe lại đến muộn rồi!",
      ),
    ],
    write: {
      prompt: "Bảy giờ tối nay, Grace, một người bạn nước ngoài, đến nhà bạn ăn tối. Grace nhắn tin hỏi: “Are you ready?” Viết tin nhắn trả lời Grace: có lời chào, lời kết và đủ ba ý dưới đây.",
      points: ["Việc bạn đã làm xong", "Việc bạn chưa làm", "Hỏi xem Grace đã ra khỏi nhà chưa"],
      model: "Hi Grace!\nI've already cleaned the flat, and I've just been to the market. I haven't cooked the fish yet, but it won't take long. Have you left home yet?\nSee you at seven!\nQuynh",
      minWords: 25,
      help: [
        ["I'm nearly ready!", "Tôi sắp xong rồi!"],
        ["I've already cleaned the house.", "Tôi dọn nhà xong rồi."],
        ["I've already bought some drinks.", "Tôi mua đồ uống rồi."],
        ["I've just got home.", "Tôi vừa về đến nhà."],
        ["I've just made some tea.", "Tôi vừa pha trà xong."],
        ["I haven't cooked dinner yet.", "Tôi chưa nấu bữa tối."],
        ["I haven't washed the fruit yet.", "Tôi chưa rửa trái cây."],
        ["I haven't tidied the living room yet.", "Tôi chưa dọn phòng khách."],
        ["It won't take long.", "Không lâu đâu."],
        ["Have you left home yet?", "Bạn đã ra khỏi nhà chưa?"],
        ["Have you finished work yet?", "Bạn đã xong việc chưa?"],
        ["See you at seven!", "Hẹn gặp bạn lúc bảy giờ!"],
      ],
    },
    check: [
      "Việc chưa làm, bạn đã dùng haven't và quá khứ phân từ chưa (I haven't cooked yet, không viết I didn't cook yet)?",
      "Already và just đã đứng sau have, còn yet đứng cuối câu chưa (I've already eaten, I haven't eaten yet)?",
    ],
  },
});
