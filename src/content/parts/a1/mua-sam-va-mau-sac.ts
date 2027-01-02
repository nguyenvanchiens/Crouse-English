import { askCard, frame, heard, listenQ, mc, parts, reply, statement } from "../../builders";

export default parts({
  words: { talk: ["blue"], hear: ["green", "large", "only"], read: ["close"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n10-d1"] },
      { to: 9, ask: ["a1-n10-d2"] },
      { to: 12, ask: ["a1-n10-d3"] },
    ],
    replies: [
      reply(
        "a1-n10-p1",
        "What colour do you want?",
        ["Black, please.", "No, it's very expensive.", "Yes, I love this colour."],
        0,
        "Người bán hàng hỏi: Bạn muốn màu gì? Đáp bằng tên màu: Black, please (cho tôi màu đen). Câu hỏi bắt đầu bằng What thì không đáp Yes hay No: No, it's very expensive là lời đáp khi được hỏi có muốn mua không, còn Yes, I love this colour là lời đáp khi được hỏi có thích màu này không.",
      ),
      reply(
        "a1-n10-p2",
        "This dress is two hundred pounds.",
        ["It's black and yellow.", "Oh, that's very expensive!", "Yes, I have two."],
        1,
        "Người bán hàng báo giá: Chiếc váy này hai trăm bảng (pounds là bảng Anh). Thấy đắt thì nói: Oh, that's very expensive! (Ôi, đắt quá!). It's black and yellow là lời đáp khi được hỏi váy màu gì, còn Yes, I have two là lời đáp khi được hỏi bạn có chiếc nào chưa.",
      ),
    ],
  },
  hear: {
    title: "Thử đồ với Genie",
    context: "Anna chưa biết tối nay đi xem kịch nên mặc gì. Genie, một vị thần hiện ra từ cuốn tạp chí, đến giúp cô chọn quần áo.",
    lines: [
      heard("Anna", "Genie, this dress is beautiful. But it's not the right size. It's too small.", "Genie ơi, chiếc váy này đẹp quá. Nhưng không đúng cỡ. Nó nhỏ quá."),
      heard("Genie", "Yes, it is too small. But green looks great on you.", "Ừ, nhỏ thật. Nhưng màu xanh lá rất hợp với bạn."),
      heard("Anna", "Thanks.", "Cảm ơn nhé."),
      heard("Genie", "Take off the green dress. Let's try a green shirt and a skirt.", "Bạn thay chiếc váy xanh ra đi. Mình thử áo sơ mi xanh lá với chân váy xem nào."),
      heard("Anna", "Oh, Genie! This green shirt is too large. And this orange skirt is too orange.", "Ôi, Genie! Cái áo sơ mi xanh này rộng quá. Còn cái chân váy màu cam này thì cam quá."),
      heard("Genie", "Yes, the right size for you is medium. Let's try again.", "Ừ, cỡ đúng của bạn là cỡ vừa. Mình thử lại nào."),
    ],
    pieces: [
      { to: 3, ask: ["a1-n10-h1"] },
      { to: 6, ask: ["a1-n10-h2"] },
    ],
    questions: [
      mc("a1-n10-h1", "Chiếc váy đầu tiên màu gì?", ["Màu cam", "Màu xanh lá", "Màu xanh da trời"], 1, "Genie nói green looks great on you: màu xanh lá rất hợp với bạn. Nhớ nhé: green là xanh lá, blue mới là xanh da trời. Váy đẹp nhưng nhỏ quá (too small), nên Anna phải thử món khác."),
      mc("a1-n10-h2", "Sau đó, Anna chê món nào rộng quá?", ["Cái áo sơ mi", "Cái chân váy", "Cả áo sơ mi và chân váy"], 0, "Anna nói This green shirt is too large: cái áo sơ mi xanh rộng quá. Còn chân váy (skirt) thì cô chê too orange, màu cam quá. Nghe kỹ để không nhầm shirt với skirt."),
    ],
    message: listenQ(
      "a1-n10-m1",
      "Hôm nay một cái áo khoác xanh lá giá bao nhiêu?",
      "Good evening, and welcome to our shop. Today, we have some beautiful new jackets. The black jackets are fifty pounds, and the green jackets are only thirty pounds. Thank you, and have a nice evening!",
      ["50 bảng", "13 bảng", "30 bảng"],
      2,
      "The green jackets are only thirty pounds: áo khoác xanh lá chỉ 30 bảng (pounds là bảng Anh). 50 bảng là giá áo khoác đen (the black jackets). Thirty (30) nhấn âm đầu, còn thirteen (13) nhấn âm sau và kéo dài.",
    ),
    messageVi: "Kính chào quý khách, chào mừng quý khách đến với cửa hàng. Hôm nay chúng tôi có mấy mẫu áo khoác mới rất đẹp. Áo khoác đen giá năm mươi bảng, còn áo khoác xanh lá chỉ ba mươi bảng. Xin cảm ơn, chúc quý khách một buổi tối vui vẻ!",
  },
  read: {
    statement: statement(
      "a1-n10-s1",
      "The shop is open at nine o'clock in the evening.",
      "Chín giờ tối, cửa hàng vẫn mở cửa.",
      "True",
      "Bài viết close at ten o'clock at night, every day: ngày nào cửa hàng cũng mười giờ đêm mới đóng, nên chín giờ tối vẫn mở. Nine o'clock in the morning trong bài là giờ mở cửa buổi sáng.",
    ),
  },
  own: {
    title: "Bạn mua gì, màu gì?",
    ask: [
      askCard(
        "TROUSERS – PRICE?",
        "Trong một cửa hàng quần áo, bạn cầm một cái quần dài lên xem. Hãy hỏi giá.",
        [
          "How much are these trousers?",
          "How much are the trousers?",
          "How much are these?",
          "How much are they?",
          "How much do these trousers cost?",
          "What's the price of these trousers?",
        ],
        "Cái quần này bao nhiêu tiền?",
        "They're thirty-five pounds.",
        "Ba mươi lăm bảng ạ.",
      ),
      askCard(
        "JACKET – BLUE?",
        "Cửa hàng bày toàn áo khoác đen, còn bạn thích màu xanh da trời. Hãy hỏi xem có áo khoác màu đó không.",
        [
          "Do you have a blue jacket?",
          "Do you have any blue jackets?",
          "Do you have blue jackets?",
          "Do you have this jacket in blue?",
          "Do you have a jacket in blue?",
          "Do you have it in blue?",
          "Have you got a blue jacket?",
          "Have you got any blue jackets?",
          "Have you got this jacket in blue?",
        ],
        "Cửa hàng có áo khoác màu xanh da trời không?",
        "Sorry, we only have black and green.",
        "Xin lỗi, cửa hàng chỉ có màu đen và màu xanh lá thôi ạ.",
      ),
    ],
    write: {
      frames: [
        frame("My phone is ___.", "Điện thoại của tôi màu …", "black", [
          ["white", "màu trắng"],
          ["black", "màu đen"],
          ["red", "màu đỏ"],
          ["blue", "màu xanh da trời"],
          ["green", "màu xanh lá"],
          ["brown", "màu nâu"],
          ["grey", "màu xám"],
        ]),
        frame("I have ___.", "Tôi có …", "two white shirts", [
          ["a T-shirt", "một cái áo phông"],
          ["a red skirt", "một cái chân váy đỏ"],
          ["a brown hat", "một cái mũ nâu"],
          ["blue jeans", "quần bò xanh"],
        ]),
        frame("I want to buy ___.", "Tôi muốn mua …", "a green jacket", [
          ["a white T-shirt", "một cái áo phông trắng"],
          ["a black skirt", "một cái chân váy đen"],
          ["a hat", "một cái mũ"],
          ["new jeans", "quần bò mới"],
        ]),
        frame("Excuse me, how much ___?", "Xin lỗi, … bao nhiêu tiền?", "are these trousers", [
          ["is this dress", "chiếc váy này"],
          ["is this hat", "cái mũ này"],
          ["are these shoes", "đôi giày này"],
          ["are these jeans", "cái quần bò này"],
        ]),
      ],
    },
    check: [
      "Màu đã đứng trước món đồ chưa (a green jacket, không viết a jacket green)?",
      "Câu hỏi giá đã có is hoặc are chưa (how much is this shirt, how much are these trousers)?",
    ],
  },
});
