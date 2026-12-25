import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { hear: ["uncle", "aunt"], read: ["small", "love", "house"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n17-d1"] },
      { to: 8, ask: ["a1-n17-d2"] },
      { to: 11, ask: ["a1-n17-d3"] },
    ],
    replies: [
      reply(
        "a1-n17-p1",
        "How is your family?",
        ["This is my family.", "They're fine, thank you.", "I have two brothers."],
        1,
        "How is your family? là câu hỏi thăm: Gia đình bạn có khỏe không? Đáp: They're fine, thank you. (Cả nhà tôi khỏe, cảm ơn bạn). This is my family là câu giới thiệu khi bạn cho người khác xem ảnh.",
      ),
      reply(
        "a1-n17-p2",
        "Is this your brother's phone?",
        ["No, it's my father's phone.", "Yes, he's my brother.", "His name is Nam."],
        0,
        "Is this your brother's phone? nghĩa là: Đây có phải điện thoại của anh trai bạn không? Người ta hỏi về cái điện thoại, nên đáp: No, it's my father's phone. (Không, đó là điện thoại của bố tôi). Hai câu kia nói về anh trai, không nói về cái điện thoại.",
      ),
    ],
  },
  hear: {
    title: "Ảnh gia đình của Anna",
    context: "Ở một công viên, Anna thấy nhớ nhà. Cô cho Marsha xem ảnh gia đình mình.",
    lines: [
      heard("Anna", "This is my mother and this is my father.", "Đây là mẹ tớ, còn đây là bố tớ."),
      heard("Marsha", "Who is that woman in the picture?", "Người phụ nữ kia trong ảnh là ai thế?"),
      heard("Anna", "That is my Aunt Lavender. She is my mom's sister.", "Đó là dì Lavender của tớ. Dì là em gái của mẹ tớ."),
      heard("Anna", "Oh! This is my Uncle John. He is my father's brother.", "À! Đây là chú John của tớ. Chú là em trai của bố tớ."),
      heard("Marsha", "Who are they?", "Còn những người này là ai?"),
      heard("Anna", "They are my cousins. They are my Uncle John's daughter and son.", "Đó là hai em họ của tớ. Hai em là con gái và con trai của chú John."),
    ],
    pieces: [
      { to: 3, ask: ["a1-n17-h1"] },
      { to: 6, ask: ["a1-n17-h2", "a1-n17-h3"] },
    ],
    questions: [
      mc("a1-n17-h1", "Người phụ nữ mà Marsha hỏi là ai?", ["Mẹ của Anna", "Chị gái của Anna", "Dì của Anna"], 2, "Anna nói That is my Aunt Lavender. She is my mom's sister: đó là dì Lavender, em gái của mẹ. Mom là cách người Mỹ gọi mẹ."),
      mc("a1-n17-h2", "John là ai?", ["Em trai của bố Anna", "Em trai của mẹ Anna", "Bạn của mẹ Anna"], 0, "Anna nói He is my father's brother: chú là em trai của bố. Em trai của mẹ thì là my mother's brother."),
      mc("a1-n17-h3", "Hai người cuối cùng trong ảnh là ai?", ["Bố mẹ của Anna", "Con gái và con trai của John", "Em gái và em trai của Anna"], 1, "Anna nói They are my Uncle John's daughter and son: họ là con gái và con trai của chú John. Cousins là anh chị em họ."),
    ],
    message: listenQ(
      "a1-n17-m1",
      "Ở cửa hàng, loa đang gọi ai đến?",
      "Hello. Mr Brown, please come to our desk. Your son, Ben, is here with his sister. Mr Brown, please come to the desk. Thank you.",
      ["Mẹ của Ben", "Chị gái của Ben", "Bố của Ben"],
      2,
      "Loa mời Mr Brown đến quầy, rồi nói Your son, Ben, is here: Ben là con trai của ông Brown, vậy loa đang gọi bố của Ben. Chị gái của Ben thì đang ở quầy cùng cậu bé.",
    ),
    messageVi: "Xin chào quý khách. Mời ông Brown đến quầy của chúng tôi. Con trai ông, cháu Ben, đang ở đây cùng chị gái. Xin mời ông Brown đến quầy. Xin cảm ơn.",
  },
  read: {},
  own: {
    title: "Kể về gia đình bạn",
    ask: [
      askCard("MOTHER'S NAME?", "Một người bạn cho bạn xem ảnh mẹ. Hãy hỏi tên mẹ của bạn ấy.", ["What's your mother's name?", "What is your mother's name?", "What's her name?", "What is her name?"], "Mẹ bạn tên là gì?", "Her name is Susan. And this is my father.", "Mẹ tôi tên là Susan. Còn đây là bố tôi."),
      askCard(
        "BROTHERS, SISTERS?",
        "Hãy hỏi tiếp xem bạn ấy có anh chị em không. Mở đầu bằng Do you have, như câu Do you have a pen?",
        ["Do you have brothers or sisters?", "Do you have any brothers or sisters?", "Do you have brothers and sisters?", "Do you have any brothers and sisters?", "Do you have a brother or a sister?", "Have you got any brothers or sisters?", "Have you got brothers or sisters?"],
        "Bạn có anh chị em không?",
        "Yes, I do. I have a brother and two sisters.",
        "Có. Tôi có một anh trai và hai em gái.",
      ),
    ],
    write: {
      frames: [
        frame("I have ___.", "Tôi có … (người trong gia đình bạn)", "two sisters", [
          ["a brother", "một anh trai hoặc em trai"],
          ["two sisters", "hai chị gái hoặc em gái"],
          ["a husband", "chồng"],
          ["a wife", "vợ"],
          ["a son", "một con trai"],
          ["a daughter", "một con gái"],
          ["three children", "ba người con"],
          ["a big family", "một gia đình đông người"],
        ]),
        frame("This is my ___.", "Đây là … của tôi (một người trong gia đình)", "sister Lan", [
          ["mother", "mẹ"],
          ["father", "bố"],
          ["husband", "chồng"],
          ["wife", "vợ"],
          ["son", "con trai"],
          ["daughter", "con gái"],
        ]),
        frame("I love ___.", "Tôi yêu … (mẹ, bố hoặc cả nhà)", "her", [
          ["him", "anh ấy, ông ấy, em ấy (nam)"],
          ["her", "cô ấy, bà ấy, em ấy (nữ)"],
          ["them", "họ, các em ấy"],
          ["my family", "gia đình tôi"],
        ]),
      ],
    },
    check: ["Sau I have, một người đã có a (a brother), nhiều người đã có -s (two brothers) chưa?", "Sau love, nếu dùng đại từ thì đã là him, her, them chưa (không phải he, she, they)?"],
  },
});
