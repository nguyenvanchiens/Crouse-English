import { askCard, frame, heard, listenQ, mc, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["see", "past"], hear: ["want"], read: ["open", "evening"] },
  talk: {
    pieces: [
      { to: 4, ask: ["a1-n06-d1"] },
      { to: 8, ask: ["a1-n06-d2"] },
      { to: 12, ask: ["a1-n06-d3"] },
    ],
    replies: [
      reply(
        "a1-n06-p1",
        "Is Monday at ten OK for you?",
        ["It's ten past nine.", "On the first of June.", "Sorry, I'm busy on Monday."],
        2,
        "Người kia đề nghị một giờ hẹn: Mười giờ thứ Hai có được không? Không đến được thì xin lỗi rồi nói lý do: Sorry, I'm busy on Monday. (Xin lỗi, thứ Hai tôi bận.) It's ten past nine đáp cho câu hỏi bây giờ là mấy giờ, On the first of June đáp cho câu hỏi ngày nào.",
      ),
      reply(
        "a1-n06-p2",
        "See you on Wednesday!",
        ["See you. Bye!", "It's on Wednesday at nine.", "No, it's Monday today."],
        0,
        "See you on Wednesday! là lời chào lúc chia tay: Hẹn gặp bạn thứ Tư nhé! Đáp: See you. Bye! (Hẹn gặp lại. Chào nhé!) It's on Wednesday at nine đáp cho câu hỏi cuộc hẹn là khi nào, No, it's Monday today đáp cho câu hỏi hôm nay có phải thứ Tư không.",
      ),
      reply(
        "a1-n06-p3",
        "When is your birthday?",
        ["It's quarter past two.", "It's on the second of May.", "Happy birthday to you!"],
        1,
        "Người kia hỏi: Sinh nhật bạn vào ngày nào? Đáp bằng ngày tháng: It's on the second of May. (Mùng hai tháng Năm.) It's quarter past two là nói giờ: hai giờ mười lăm. Happy birthday to you! là lời chúc, nói với người đang có sinh nhật.",
      ),
    ],
  },
  hear: {
    title: "Khi nào đi xem phim?",
    context: "Ở Washington, D.C., Marsha rủ Anna, bạn cùng nhà của cô, đi xem phim. Hai người tìm một buổi tối mà cả hai cùng rảnh.",
    lines: [
      heard("Marsha", "Hey, do you want to see a movie with me?", "Này, cậu có muốn đi xem phim với tớ không?"),
      heard("Anna", "Sure! I never have time to see a movie. When?", "Có chứ! Tớ chẳng bao giờ có thời gian đi xem phim. Khi nào thế?"),
      heard("Marsha", "Are you busy this Thursday at 6 p.m.?", "Sáu giờ tối thứ Năm này cậu có bận không?"),
      heard("Anna", "Let's see. I'm busy.", "Để tớ xem nào. Tớ bận rồi."),
      heard("Anna", "Are you busy on Friday night?", "Tối thứ Sáu cậu có bận không?"),
      heard("Marsha", "Yes. Friday nights are when I visit my parents.", "Có. Tối thứ Sáu nào tớ cũng về thăm bố mẹ."),
      heard("Anna", "I'm not busy on Monday night. Are you?", "Tối thứ Hai tớ không bận. Còn cậu?"),
      heard("Marsha", "I am busy on Monday night.", "Tối thứ Hai tớ lại bận."),
      heard("Marsha", "How about on Wednesday night?", "Thế tối thứ Tư thì sao?"),
      heard("Anna", "Wednesday night I am not busy. Oh, no, wait. This Wednesday night I will be busy.", "Tối thứ Tư tớ không bận. Ôi không, khoan đã. Tối thứ Tư này tớ lại bận mất rồi."),
    ],
    pieces: [
      { to: 4, ask: ["a1-n06-h1"] },
      { to: 10, ask: ["a1-n06-h2"] },
    ],
    questions: [
      mc("a1-n06-h1", "Đầu tiên, Marsha muốn đi vào tối thứ mấy?", ["Tối thứ Ba", "Tối thứ Năm", "Tối thứ Sáu"], 1, "Marsha hỏi Are you busy this Thursday at 6 p.m.?: sáu giờ tối thứ Năm này cậu có bận không? Đừng nhầm Thursday (thứ Năm) với Tuesday (thứ Ba)."),
      mc("a1-n06-h2", "Hai người đã chọn được tối nào chưa?", ["Rồi, tối thứ Hai", "Rồi, tối thứ Tư", "Chưa chọn được"], 2, "Tối thứ Hai Marsha bận. Tối thứ Tư, lúc đầu Anna nói I am not busy, rồi nói lại: Oh, no, wait. This Wednesday night I will be busy. Vậy là chưa tối nào cả hai cùng rảnh."),
    ],
    message: listenQ(
      "a1-n06-m1",
      "Phòng khám để lại lời nhắn cho bạn. Bạn cần có mặt lúc mấy giờ?",
      "Good morning. This is Doctor Brown's office. Your appointment is on Wednesday at ten o'clock. It's your first time with us, so please be here at quarter to ten. Thank you. Goodbye!",
      ["9:45", "10:00", "10:15"],
      0,
      "Người gọi dặn please be here at quarter to ten: bạn nhớ có mặt lúc mười giờ kém mười lăm, tức 9:45. 10:00 là giờ khám, còn 10:15 phải là quarter past ten.",
    ),
    messageVi: "Chào buổi sáng. Đây là phòng khám của bác sĩ Brown. Lịch hẹn của bạn là thứ Tư, lúc mười giờ. Đây là lần đầu bạn đến khám, nên bạn nhớ có mặt lúc mười giờ kém mười lăm nhé. Cảm ơn bạn. Chào bạn!",
  },
  read: {},
  own: {
    title: "Lịch của bạn",
    ask: [
      askCard(
        "BIRTHDAY?",
        "Hãy hỏi một người bạn xem sinh nhật bạn ấy vào ngày nào.",
        ["When is your birthday?", "When's your birthday?", "What date is your birthday?", "What day is your birthday?", "What's the date of your birthday?"],
        "Sinh nhật bạn vào ngày nào?",
        "It's on the third of June.",
        "Vào ngày mùng ba tháng Sáu.",
      ),
      askCard(
        "CLASS – TIME?",
        "Bạn sắp học một lớp tiếng Anh ở trung tâm. Hãy hỏi chị lễ tân xem lớp học lúc mấy giờ.",
        [
          "What time is the class?",
          "What time is the English class?",
          "When is the class?",
          "When is the English class?",
          "What time does the class start?",
          "What time does the English class start?",
          "When does the class start?",
          "When does the English class start?",
        ],
        "Lớp học lúc mấy giờ?",
        "It's at quarter to seven, on Mondays and Wednesdays.",
        "Lúc bảy giờ kém mười lăm, thứ Hai và thứ Tư hằng tuần.",
      ),
    ],
    write: {
      frames: [
        frame("My birthday is in ___.", "Sinh nhật tôi vào … (tháng mấy)", "October", [
          ["January", "tháng Một"],
          ["February", "tháng Hai"],
          ["March", "tháng Ba"],
          ["April", "tháng Tư"],
          ["May", "tháng Năm"],
          ["June", "tháng Sáu"],
          ["July", "tháng Bảy"],
          ["August", "tháng Tám"],
          ["September", "tháng Chín"],
          ["October", "tháng Mười"],
          ["November", "tháng Mười một"],
          ["December", "tháng Mười hai"],
        ]),
        frame("I'm busy on ___.", "Tôi bận vào … (thứ mấy, buổi nào, ví dụ Wednesday evening)", "Monday morning", [
          ["Monday morning", "sáng thứ Hai"],
          ["Wednesday evening", "tối thứ Tư"],
          ["Friday afternoon", "chiều thứ Sáu"],
          ["Saturdays", "các ngày thứ Bảy"],
        ]),
        frame("I usually have lunch at ___.", "Tôi thường ăn trưa lúc … (viết giờ bằng chữ, ví dụ half past eleven)", "quarter past twelve", [
          ["half past eleven", "mười một giờ rưỡi"],
          ["quarter to twelve", "mười hai giờ kém mười lăm"],
          ["twelve o'clock", "mười hai giờ"],
          ["quarter past twelve", "mười hai giờ mười lăm"],
        ]),
      ],
    },
    check: [
      "Tên thứ và tên tháng đã viết hoa chữ cái đầu chưa (Monday, October)?",
      "Giờ hơn dùng past, giờ kém dùng to: bạn đã chọn đúng chưa (quarter to twelve là 11:45)?",
    ],
  },
});
