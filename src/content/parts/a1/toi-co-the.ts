import { askCard, frame, heard, listenQ, mc, parts, reply, statement } from "../../builders";

export default parts({
  words: { talk: ["car"], hear: ["restaurant", "help"], read: ["child", "drink"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n11-d1"] },
      { to: 9, ask: ["a1-n11-d2"] },
      { to: 12, ask: ["a1-n11-d3"] },
    ],
    replies: [
      reply(
        "a1-n11-p1",
        "Can I borrow your umbrella, please?",
        ["Yes, I can.", "Yes. Here you are.", "You're welcome."],
        1,
        "Người kia hỏi mượn: Cho tôi mượn ô của bạn được không? Đồng ý thì vừa đưa ô vừa nói: Yes. Here you are (Được. Đây, bạn cầm lấy). Yes, I can là lời đáp khi được hỏi bạn có biết làm gì không (Can you…?), còn You're welcome dùng để đáp lại lời cảm ơn.",
      ),
      reply(
        "a1-n11-p2",
        "Excuse me. You can't ride your bike here.",
        ["Great! Thank you.", "Yes, it's my bike.", "Oh, I'm sorry."],
        2,
        "Người kia nhắc: Xin lỗi, bạn không được đi xe đạp ở đây. Bị nhắc thì xin lỗi: Oh, I'm sorry. Nghe can't thành can thì dễ chọn nhầm Great! Thank you (Tuyệt quá! Cảm ơn bạn), như thể người ta vừa cho phép. Yes, it's my bike là lời đáp khi được hỏi đây có phải xe của bạn không.",
      ),
    ],
  },
  hear: {
    title: "Pete biết làm gì?",
    context: "Pete đang không có việc làm. Trong một quán cà phê, Anna hỏi xem anh biết làm những gì.",
    lines: [
      heard("Anna", "Next question. Can you drive?", "Câu tiếp theo nhé. Cậu biết lái xe không?"),
      heard("Pete", "Do you mean drive a race car? It's really hard to be a race car driver. First, you need a race car.", "Ý cậu là lái xe đua á? Làm tay đua khó lắm. Trước hết là phải có một chiếc xe đua."),
      heard("Anna", "No, I mean drive a taxi or drive a bus.", "Không, ý tớ là lái taxi hay lái xe buýt ấy."),
      heard("Pete", "No, I always fall asleep when I drive.", "Không được, cứ lái xe là tớ ngủ gật."),
      heard("Anna", "Oh, that's not good. Next question. Can you teach? You can be a teacher in a school.", "Ôi, thế thì không ổn rồi. Câu tiếp theo. Cậu biết dạy học không? Cậu có thể làm giáo viên ở trường."),
      heard("Pete", "No, I cannot teach.", "Không, tớ không biết dạy học."),
      heard("Anna", "Can you cook? You can be a chef in a restaurant.", "Cậu biết nấu ăn không? Cậu có thể làm đầu bếp ở nhà hàng."),
      heard("Pete", "No, I can't code! I can't teach! I can't cook! Anna, I can't do anything.", "Không, tớ không biết lập trình! Tớ không biết dạy học! Tớ không biết nấu ăn! Anna ơi, tớ chẳng biết làm gì cả."),
    ],
    pieces: [
      { to: 4, ask: ["a1-n11-h1"] },
      { to: 8, ask: ["a1-n11-h2"] },
    ],
    questions: [
      mc("a1-n11-h1", "Hỏi Pete có biết lái xe không, ý Anna là những xe nào?", ["Taxi hoặc xe buýt", "Taxi hoặc xe đua", "Xe tải hoặc xe buýt"], 0, "Anna nói I mean drive a taxi or drive a bus: ý tớ là lái taxi hay lái xe buýt. Xe đua (a race car) là do Pete hiểu nhầm, nên Anna mới nói No."),
      mc("a1-n11-h2", "Pete có biết dạy học và nấu ăn không?", ["Biết dạy học, không biết nấu ăn", "Biết nấu ăn, không biết dạy học", "Cả hai đều không biết"], 2, "Pete nói I can't teach! I can't cook!: tớ không biết dạy học, cũng không biết nấu ăn. Pete là người Mỹ nên đọc can't là /kænt/, không kéo dài /kɑːnt/ như người Anh."),
    ],
    message: listenQ(
      "a1-n11-m1",
      "Jack nhờ bạn làm gì?",
      "Hi, it's Jack. It's Emma's birthday on Saturday. I can play the guitar, and Ben can dance, but we can't sing. Can you help us? Please call me this evening. Bye!",
      ["Chơi đàn ghi-ta", "Nhảy", "Hát"],
      2,
      "Jack nói we can't sing (bọn mình không biết hát), rồi hỏi Can you help us? (bạn giúp bọn mình được không?). Đàn ghi-ta thì Jack biết chơi (I can play the guitar), nhảy thì Ben biết (Ben can dance).",
    ),
    messageVi: "Chào bạn, Jack đây. Thứ Bảy này là sinh nhật Emma. Mình biết chơi đàn ghi-ta, Ben biết nhảy, nhưng bọn mình không biết hát. Bạn giúp bọn mình được không? Tối nay gọi cho mình nhé. Chào bạn!",
  },
  read: {
    statement: statement(
      "a1-n11-s1",
      "The swimming classes are cheap.",
      "Các lớp học bơi có giá rẻ.",
      "They don't say",
      "Bài chỉ nói có lớp học bơi cho trẻ em và người lớn vào thứ Bảy và Chủ nhật, không nói học phí bao nhiêu. Bài không nhắc tới giá thì chọn They don't say, đừng tự đoán.",
    ),
  },
  own: {
    title: "Bạn biết làm gì?",
    ask: [
      askCard(
        "LANGUAGES?",
        "Bạn vừa làm quen với một vị khách nước ngoài. Hãy hỏi xem người ấy nói được những thứ tiếng nào.",
        [
          "What languages can you speak?",
          "What languages do you speak?",
          "Which languages can you speak?",
          "Which languages do you speak?",
        ],
        "Bạn nói được những thứ tiếng nào?",
        "I can speak English and Japanese.",
        "Tôi nói được tiếng Anh và tiếng Nhật.",
      ),
      askCard(
        "YOUR PEN?",
        "Bạn phải điền một tờ mẫu đơn mà quên mang bút. Hãy hỏi mượn bút của cô nhân viên.",
        [
          "Can I borrow your pen, please?",
          "Can I borrow a pen, please?",
          "Can I use your pen, please?",
          "Can I have a pen, please?",
          "Could I borrow your pen, please?",
          "May I borrow your pen, please?",
        ],
        "Cho tôi mượn bút của cô được không?",
        "Of course. Here you are.",
        "Được chứ. Bút đây ạ.",
      ),
    ],
    write: {
      frames: [
        frame("I can ___.", "Tôi biết …", "cook and speak a little English", [
          ["cook", "nấu ăn"],
          ["swim", "bơi"],
          ["sing", "hát"],
          ["dance", "nhảy múa"],
          ["ride a motorbike", "đi xe máy"],
          ["use a computer", "dùng máy tính"],
          ["speak a little English", "nói một chút tiếng Anh"],
        ]),
        frame("I can't ___.", "Tôi không biết …", "drive a car", [
          ["drive a car", "lái ô tô"],
          ["swim", "bơi"],
          ["sing", "hát"],
          ["play the guitar", "chơi đàn ghi-ta"],
        ]),
        frame("My friend can ___.", "Bạn tôi biết …", "play the guitar", [
          ["play football", "đá bóng"],
          ["play the guitar", "chơi đàn ghi-ta"],
          ["dance", "nhảy múa"],
          ["cook", "nấu ăn"],
        ]),
        frame("Can I ___, please?", "Cho tôi … được không?", "use your phone", [
          ["sit here", "ngồi đây"],
          ["borrow your book", "mượn sách của bạn"],
          ["borrow your pen", "mượn bút của bạn"],
        ]),
      ],
    },
    check: [
      "Sau can và can't đã bỏ to chưa (can cook, không viết can to cook)?",
      "Câu về người bạn: động từ đã bỏ -s chưa (can play, không viết can plays)?",
    ],
  },
});
