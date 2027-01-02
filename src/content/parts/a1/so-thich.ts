import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["every", "about"], hear: ["like", "beautiful"], read: ["play"] },
  talk: {
    pieces: [
      { to: 3, ask: ["a1-n07-d1"] },
      { to: 7, ask: ["a1-n07-d2"] },
      { to: 10, ask: ["a1-n07-d3"] },
    ],
    replies: [
      reply(
        "a1-n07-p1",
        "I love swimming. What about you?",
        ["I'm fine, thank you.", "Me too! I swim on Sundays.", "Yes, she loves it too."],
        1,
        "Người kia nói mình rất thích bơi, rồi hỏi lại bạn: Còn bạn thì sao? Bạn cũng thích thì đáp: Me too! I swim on Sundays. (Tôi cũng thế! Chủ nhật tôi hay đi bơi.) I'm fine, thank you đáp cho câu hỏi thăm How are you?, còn Yes, she loves it too là nói về một người khác.",
      ),
      reply(
        "a1-n07-p2",
        "Does your brother like football?",
        ["No, I don't. I hate it.", "No, he isn't. He's a doctor.", "No, he doesn't. He likes music."],
        2,
        "Người kia hỏi về anh trai bạn: Anh trai bạn có thích bóng đá không? Hỏi Does your brother…? thì đáp bằng he: No, he doesn't. He likes music. (Không. Anh ấy thích âm nhạc.) No, I don't là nói về chính bạn, còn No, he isn't đáp cho câu hỏi Is he…?",
      ),
      reply(
        "a1-n07-p3",
        "What's your hobby?",
        ["I enjoy reading.", "I'm an engineer.", "My name is Mai."],
        0,
        "Hobby là sở thích: Sở thích của bạn là gì? Đáp: I enjoy reading. (Tôi thích đọc sách.) I'm an engineer đáp cho câu What's your job?, My name is Mai đáp cho câu What's your name? Ba câu hỏi bắt đầu giống nhau, nên phải nghe rõ từ cuối.",
      ),
    ],
  },
  hear: {
    title: "Bạn thích gì ở Washington?",
    context: "Trên đường phố Washington, D.C., Anna phỏng vấn hai người khách du lịch: một chị tên Sabrina, rồi một anh tên Louis.",
    lines: [
      heard("Anna", "Do you like Washington, D.C.?", "Chị có thích Washington, D.C. không?"),
      heard("Sabrina", "Yes! The city is very beautiful!", "Có chứ! Thành phố rất đẹp!"),
      heard("Anna", "What do you like to do in Washington, D.C.?", "Ở Washington, D.C., chị thích làm gì?"),
      heard("Sabrina", "I like history. So, I like walking around and looking at all the monuments and memorials.", "Tôi thích lịch sử. Vì vậy tôi thích đi dạo và ngắm các tượng đài, các khu tưởng niệm."),
      heard("Anna", "What do you like about Washington, D.C.?", "Anh thích điều gì ở Washington, D.C.?"),
      heard("Louis", "I like the museums. I really like the art museums.", "Tôi thích các bảo tàng. Tôi rất thích các bảo tàng nghệ thuật."),
      heard("Anna", "Many of the museums are free.", "Nhiều bảo tàng vào cửa miễn phí đấy."),
      heard("Louis", "I like that too!", "Điều đó tôi cũng thích!"),
    ],
    pieces: [
      { to: 4, ask: ["a1-n07-h1"] },
      { to: 8, ask: ["a1-n07-h2"] },
    ],
    questions: [
      mc("a1-n07-h1", "Ở Washington, D.C., Sabrina thích làm gì?", ["Đi mua sắm", "Đi dạo", "Đi ăn nhà hàng"], 1, "Sabrina khen thành phố rất đẹp (very beautiful), rồi nói I like walking around: tôi thích đi dạo. Walking là walk thêm -ing, đúng mẫu like + V-ing vừa học. Vừa đi, chị vừa ngắm (looking at) các tượng đài."),
      mc("a1-n07-h2", "Anna nói gì về các bảo tàng (museums) ở đây?", ["Nhiều nơi vào cửa miễn phí", "Nhiều nơi rất đẹp", "Nhiều nơi đang đóng cửa"], 0, "Anna nói Many of the museums are free: nhiều bảo tàng vào cửa miễn phí. Free là miễn phí. Beautiful là lời Sabrina khen thành phố."),
    ],
    message: listenQ(
      "a1-n07-m1",
      "Lúc rảnh, bác sĩ Emma thích làm gì?",
      "Good evening. This is Radio London, and I'm Tom Brown. My friend Emma is here with me. She's a doctor. She doesn't like swimming or football, but she loves dancing. She dances every week! Hello, Emma.",
      ["Đi bơi", "Đá bóng", "Nhảy"],
      2,
      "Người dẫn chương trình nói She doesn't like swimming or football, but she loves dancing: chị ấy không thích bơi, cũng không thích bóng đá, nhưng rất thích nhảy. Nghe thấy but là biết điều sau đó ngược với điều vừa nói.",
    ),
    messageVi: "Chào buổi tối. Đây là Đài phát thanh London, tôi là Tom Brown. Bạn tôi, Emma, đang ở đây với tôi. Chị ấy là bác sĩ. Chị ấy không thích bơi hay bóng đá, nhưng rất thích nhảy. Tuần nào chị ấy cũng nhảy! Chào Emma.",
  },
  read: {},
  own: {
    title: "Bạn thích gì, ghét gì?",
    ask: [
      askCard(
        "HOBBY?",
        "Giờ nghỉ, bạn ngồi cạnh một đồng nghiệp mới. Hãy hỏi sở thích của bạn ấy.",
        [
          "What's your hobby?",
          "What is your hobby?",
          "What are your hobbies?",
          "Do you have a hobby?",
          "Do you have any hobbies?",
          "What do you like doing?",
          "What do you like to do?",
          "What do you enjoy doing?",
          "What do you do in your free time?",
        ],
        "Sở thích của bạn là gì?",
        "I love swimming. I swim every week.",
        "Tôi rất thích bơi. Tuần nào tôi cũng bơi.",
      ),
      askCard(
        "MUSIC?",
        "Hỏi tiếp xem bạn ấy có thích âm nhạc không.",
        ["Do you like music?", "Do you enjoy music?", "Do you like listening to music?", "Do you enjoy listening to music?"],
        "Bạn có thích âm nhạc không?",
        "Yes, I do. And I love dancing too!",
        "Có. Và tôi cũng rất thích nhảy nữa!",
      ),
    ],
    write: {
      frames: [
        frame("My hobby is ___.", "Sở thích của tôi là …", "swimming", [
          ["cooking", "nấu ăn"],
          ["shopping", "đi mua sắm"],
          ["listening to music", "nghe nhạc"],
          ["playing football", "chơi bóng đá"],
          ["growing flowers", "trồng hoa"],
          ["fishing", "câu cá"],
        ]),
        frame("In the evening, I enjoy ___.", "Buổi tối, tôi thích …", "reading books", [
          ["reading books", "đọc sách"],
          ["watching films", "xem phim"],
          ["listening to music", "nghe nhạc"],
          ["walking in the park", "đi dạo trong công viên"],
          ["playing with my children", "chơi với các con"],
        ]),
        frame("I don't like ___.", "Tôi không thích …", "watching football", [
          ["getting up early", "dậy sớm"],
          ["washing the dishes", "rửa bát"],
          ["waiting for the bus", "chờ xe buýt"],
          ["cooking", "nấu ăn"],
          ["shopping", "đi mua sắm"],
        ]),
      ],
    },
    check: [
      "Động từ sau is, enjoy và like đã thêm -ing chưa (enjoy reading, không viết enjoy read)?",
      "Chính tả đuôi -ing đã đúng chưa (dance thành dancing, swim thành swimming)?",
    ],
  },
});
