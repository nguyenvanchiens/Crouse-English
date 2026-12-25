import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { hear: ["English", "time"], read: ["office", "ask", "twenty"] },
  talk: {
    pieces: [
      { to: 5, ask: ["a1-n04-d3"] },
      { to: 7, ask: ["a1-n04-d1"] },
      { to: 12, ask: ["a1-n04-d2"] },
    ],
    replies: [
      reply(
        "a1-n04-p1",
        "What's your job?",
        ["I'm fine, thank you.", "I'm a nurse.", "I'm Vietnamese."],
        1,
        "What's your job? nghĩa là: Bạn làm nghề gì? Đáp bằng tên nghề, có a hoặc an đứng trước: I'm a nurse. (Tôi là y tá). I'm Vietnamese nói về quốc tịch, còn I'm fine, thank you là lời đáp khi có người hỏi thăm sức khỏe.",
      ),
      reply(
        "a1-n04-p2",
        "Where is your teacher from?",
        ["She's in the office.", "She's my new teacher.", "She's from Japan."],
        2,
        "Where is your teacher from? nghĩa là: Giáo viên của bạn đến từ nước nào? Nghe thấy from thì đáp bằng tên nước: She's from Japan. (Cô ấy đến từ Nhật Bản). She's in the office là lời đáp cho Where is your teacher? (Giáo viên của bạn đang ở đâu?).",
      ),
    ],
  },
  hear: {
    title: "Anna hỏi chuyện du khách",
    context: "Ở Washington, D.C., Anna làm phóng viên cho một chương trình tin tức. Cô hỏi chuyện hai du khách.",
    lines: [
      heard("Anna", "Excuse me. I'm Anna Matteo from The News. Do you have time for an interview?", "Xin lỗi chị. Tôi là Anna Matteo của The News. Chị có thời gian trả lời phỏng vấn không?"),
      heard("Sabrina", "Sure, I have time.", "Được chứ, tôi có thời gian."),
      heard("Anna", "What is your name?", "Chị tên là gì?"),
      heard("Sabrina", "My name is Sabrina.", "Tên tôi là Sabrina."),
      heard("Anna", "What country are you from?", "Chị đến từ nước nào?"),
      heard("Sabrina", "I'm from Bangladesh.", "Tôi đến từ Bangladesh."),
      heard("Anna", "So, you are Bangladeshi.", "Vậy chị là người Bangladesh."),
      heard("Sabrina", "That's right! My nationality is Bangladeshi.", "Đúng rồi! Quốc tịch của tôi là Bangladesh."),
      heard("Anna", "Are you from Washington, D.C.?", "Anh là người Washington, D.C. phải không?"),
      heard("Louis", "No, I'm not.", "Không, không phải."),
      heard("Anna", "What is your name and where are you from?", "Anh tên là gì và anh đến từ đâu?"),
      heard("Louis", "My name is Louis. And I'm from China.", "Tên tôi là Louis. Tôi đến từ Trung Quốc."),
      heard("Anna", "What languages do you speak?", "Anh nói được những thứ tiếng nào?"),
      heard("Louis", "I speak Chinese and English.", "Tôi nói tiếng Trung và tiếng Anh."),
    ],
    pieces: [
      { to: 8, ask: ["a1-n04-h1"] },
      { to: 14, ask: ["a1-n04-h2"] },
    ],
    questions: [
      mc("a1-n04-h1", "Sabrina đến từ nước nào?", ["Trung Quốc", "Bangladesh", "Nhật Bản"], 1, "Anna hỏi What country are you from?, Sabrina đáp I'm from Bangladesh. Bangladeshi là người Bangladesh."),
      mc("a1-n04-h2", "Louis nói được những thứ tiếng nào?", ["Tiếng Trung và tiếng Anh", "Tiếng Nhật và tiếng Anh", "Tiếng Hàn và tiếng Anh"], 0, "Louis nói I speak Chinese and English: tiếng Trung và tiếng Anh. Chinese vừa là người Trung Quốc, vừa là tiếng Trung; English cũng vậy (người Anh, tiếng Anh)."),
    ],
    message: listenQ(
      "a1-n04-m1",
      "Trên đài có quảng cáo việc làm. Bệnh viện đang tìm ai?",
      "We have a new job at our hospital! Are you a doctor or a nurse? Sorry, it isn't for you. Are you a driver? Is your English good? Great! Please call our office and ask for Lucy.",
      ["Một bác sĩ", "Một y tá", "Một tài xế"],
      2,
      "Sau câu Are you a doctor or a nurse?, đài nói Sorry, it isn't for you: việc này không dành cho bác sĩ hay y tá. Rồi đài hỏi Are you a driver?: bệnh viện đang cần một tài xế.",
    ),
    messageVi: "Bệnh viện chúng tôi đang có một công việc mới! Bạn là bác sĩ hay y tá? Xin lỗi, việc này không dành cho bạn. Bạn là tài xế? Tiếng Anh của bạn tốt chứ? Tuyệt quá! Hãy gọi đến văn phòng của chúng tôi và hỏi gặp Lucy.",
  },
  read: {},
  own: {
    title: "Bạn làm nghề gì?",
    ask: [
      askCard("JOB?", "Bạn vừa làm quen với một người ở hội thảo. Hãy hỏi người ấy làm nghề gì.", ["What's your job?", "What is your job?", "What do you do?"], "Bạn làm nghề gì?", "I'm an engineer. What about you?", "Tôi là kỹ sư. Còn bạn?"),
      askCard("JAPANESE?", "Bạn đoán người ấy là người Nhật. Hãy hỏi cho chắc.", ["Are you Japanese?", "Are you from Japan?"], "Bạn là người Nhật à?", "No, I'm not. I'm Korean.", "Không. Tôi là người Hàn Quốc."),
    ],
    write: {
      frames: [
        frame("I'm Vietnamese, and I'm ___.", "Tôi là người Việt Nam, và tôi là … (nghề hoặc việc bạn đang làm)", "an accountant", [
          ["an office worker", "nhân viên văn phòng"],
          ["a factory worker", "công nhân nhà máy"],
          ["a farmer", "nông dân"],
          ["a shop assistant", "nhân viên bán hàng"],
          ["a shop owner", "chủ cửa hàng"],
          ["a housewife", "người nội trợ (nữ)"],
          ["a student", "sinh viên, học sinh"],
          ["retired", "đã nghỉ hưu (không có a)"],
        ]),
        frame("My friend is ___.", "Bạn tôi là … (nghề của bạn ấy)", "a nurse", [
          ["an office worker", "nhân viên văn phòng"],
          ["a factory worker", "công nhân nhà máy"],
          ["a farmer", "nông dân"],
          ["a shop assistant", "nhân viên bán hàng"],
          ["a housewife", "người nội trợ (nữ)"],
          ["a student", "sinh viên, học sinh"],
        ]),
        frame("My phone is ___.", "Điện thoại của tôi là hàng … (của nước nào)", "Korean", [
          ["Korean", "của Hàn Quốc"],
          ["Chinese", "của Trung Quốc"],
          ["Japanese", "của Nhật Bản"],
          ["American", "của Mỹ"],
        ]),
      ],
    },
    check: ["Trước tên nghề đã có a hoặc an chưa (a nurse, an accountant)?", "Sau My phone is, đã dùng từ chỉ quốc tịch và viết hoa chữ cái đầu chưa (Korean, không phải Korea)?"],
  },
});
