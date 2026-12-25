import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { hear: ["big", "know"], read: ["please", "here", "room"] },
  talk: {
    pieces: [
      { to: 5, ask: ["a1-2-d3"] },
      { to: 9, ask: ["a1-2-d1"] },
      { to: 12, ask: ["a1-2-d2"] },
    ],
    replies: [
      reply(
        "a1-2-p1",
        "Is this your umbrella?",
        ["It's an umbrella.", "They're my pens.", "Yes, it is. Thank you!"],
        2,
        "Is this your umbrella? nghĩa là: Đây có phải ô của bạn không? Đáp: Yes, it is. Thank you! (Đúng rồi. Cảm ơn bạn!). It's an umbrella là lời đáp khi người ta hỏi What's this? (Đây là cái gì?).",
      ),
      reply(
        "a1-2-p2",
        "Thank you very much.",
        ["You're welcome.", "I'm fine, thanks.", "Welcome to Vietnam!"],
        0,
        "Thank you very much nghĩa là: Cảm ơn bạn rất nhiều. Đáp: You're welcome. (Không có gì). Welcome to Vietnam! cũng có chữ welcome, nhưng đó là lời chào đón khách đến Việt Nam.",
      ),
    ],
  },
  hear: {
    title: "Trong túi Anna có gì?",
    context: "Ở Washington, D.C., Anna và Marsha gặp Pete để đi uống cà phê. Marsha cần một thứ, nên Anna tìm trong túi của mình.",
    lines: [
      heard("Marsha", "Anna, do you have a pen?", "Anna, cậu có bút không?"),
      heard("Anna", "Yes. I have a pen in my bag. I have a...", "Có. Tớ có một cái bút trong túi. Tớ có một…"),
      heard("Pete", "It is not a pen. It is a book. It is a big book.", "Đó không phải cái bút. Đó là quyển sách. Một quyển sách to."),
      heard("Anna", "Yes. Yes, it is, Pete. I know I have a pen, though. I have a...", "Ừ. Ừ, đúng rồi, Pete. Nhưng tớ biết là tớ có bút mà. Tớ có một…"),
      heard("Marsha", "It is not a pen, Anna. A toy?", "Đó không phải cái bút, Anna. Đồ chơi à?"),
      heard("Anna", "I have a...", "Tớ có một…"),
      heard("Pete", "And it is a pillow.", "Còn đây là cái gối."),
      heard("Anna", "Pete, Marsha, I know I have a pen.", "Pete, Marsha, tớ biết là tớ có bút."),
      heard("Marsha", "Anna, it is a map.", "Anna, đó là tấm bản đồ."),
      heard("Pete", "Why do you have a map of the world?", "Sao cậu lại có bản đồ thế giới?"),
      heard("Anna", "Pete, Marsha, now I know I have a pen.", "Pete, Marsha, giờ thì tớ biết là tớ có bút."),
      heard("Pete", "And now you have a lamp.", "Còn giờ thì cậu có một cái đèn."),
    ],
    pieces: [
      { to: 5, ask: ["a1-2-h1"] },
      { to: 12, ask: ["a1-2-h2"] },
    ],
    questions: [
      mc("a1-2-h1", "Thứ đầu tiên Anna lấy từ trong túi ra là gì?", ["Một cái bút màu đỏ", "Một quyển sách to", "Một cái hộp to"], 1, "Anna tưởng mình lấy ra cái bút, nhưng Pete nói It is not a pen, rồi It is a big book: đó là một quyển sách to."),
      mc("a1-2-h2", "Anna nhắc đi nhắc lại điều gì?", ["Tớ không biết bút ở đâu", "Đây không phải túi của tớ", "Tớ biết là tớ có bút"], 2, "Anna nói mấy lần I know I have a pen: tớ biết là tớ có bút. Nhưng cô toàn lấy ra thứ khác: cái gối, tấm bản đồ, rồi cái đèn."),
    ],
    message: listenQ(
      "a1-2-m1",
      "Tom gọi cho Linh. Trong cái túi Tom đang cầm có gì?",
      "Hi, Linh. It's Tom. I have a bag here, but it isn't my bag. There are two notebooks and an umbrella in it. Is it your bag? And is my bag on your desk? Please call me. Bye!",
      ["Hai quyển vở và một cái ô", "Một quyển vở và hai cái ô", "Hai cái bút và hai cái ô"],
      0,
      "Tom nói There are two notebooks and an umbrella in it: trong túi có hai quyển vở và một cái ô.",
    ),
    messageVi: "Chào Linh. Tom đây. Tôi đang cầm một cái túi, nhưng đó không phải túi của tôi. Trong túi có hai quyển vở và một cái ô. Đó có phải túi của chị không? Còn túi của tôi có ở trên bàn chị không? Gọi lại cho tôi nhé. Tạm biệt!",
  },
  read: {},
  own: {
    title: "Trong túi bạn có gì?",
    ask: [
      askCard("YOUR BAG?", "Có một cái túi để quên trên ghế. Hãy hỏi người ngồi cạnh xem đó có phải túi của người ấy không.", ["Is this your bag?", "Is that your bag?", "Is it your bag?"], "Đây có phải túi của bạn không?", "Yes, it is! Thank you very much.", "Vâng, đúng rồi! Cảm ơn bạn rất nhiều."),
      askCard("THIS – WHAT?", "Trên bàn của một người bạn có một đồ vật lạ. Hãy hỏi xem đó là cái gì.", ["What's this?", "What is this?", "What's that?", "What is that?", "What is it?"], "Cái này là cái gì vậy?", "It's a box for my pens.", "Đó là cái hộp đựng bút của tôi."),
    ],
    write: {
      frames: [
        frame("This is ___.", "Đây là … (một đồ vật của bạn, nhớ có my)", "my phone", [
          ["my phone", "điện thoại của tôi"],
          ["my desk", "bàn làm việc, bàn học của tôi"],
          ["my bag", "túi của tôi"],
          ["my umbrella", "ô của tôi"],
        ]),
        frame("These are ___.", "Đây là … (những đồ vật của bạn, từ hai vật trở lên)", "my notebooks", [
          ["my keys", "chìa khóa của tôi"],
          ["my books", "sách của tôi"],
          ["my pens", "bút của tôi"],
          ["my glasses", "kính mắt của tôi (luôn ở số nhiều)"],
        ]),
        frame("In my bag, I have ___.", "Trong túi của tôi có …", "an umbrella", [
          ["a laptop", "một cái máy tính xách tay"],
          ["a wallet", "một cái ví"],
          ["a bottle of water", "một chai nước"],
          ["an umbrella", "một cái ô"],
          ["two pens", "hai cái bút"],
        ]),
      ],
    },
    check: ["Sau These are, danh từ đã có -s hoặc -es chưa (my pens, my boxes)?", "Trước tên một đồ vật đã có my, a hoặc an chưa (my phone, a pen, an umbrella)?"],
  },
});
