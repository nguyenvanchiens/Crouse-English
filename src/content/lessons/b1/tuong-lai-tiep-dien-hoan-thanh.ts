import { A, B, correct, dialogue, ex, fill, free, lesson, listen, listenQ, mc, mistake, p, reading, reorder, say, summary, table, task, teacher, tip, word } from "../../builders";

export default lesson({
  slug: "tuong-lai-tiep-dien-hoan-thanh",
  title: "Tương lai tiếp diễn và hoàn thành",
  minutes: 30,
  lecture: {
    title: "Will be doing, will have done, by + thời gian, this time next week",
    blocks: [
      p("Sếp hỏi: “Tám giờ sáng thứ Sáu em rảnh không?” Bạn muốn trả lời: “Giờ đó em **đang** bay sang Singapore rồi ạ.” Rồi sếp hỏi tiếp: “Bao giờ xong báo cáo?” Bạn đáp: “Đến thứ Năm là em **làm xong** rồi.” Hai câu này cần hai thì tương lai mà người Việt ít khi dùng: **tương lai tiếp diễn** và **tương lai hoàn thành**."),
      table(
        ["Thì", "Cấu trúc", "Dùng khi", "Ví dụ"],
        ["Tương lai tiếp diễn", "will be + V-ing", "việc sẽ đang diễn ra tại một thời điểm trong tương lai", "At nine tomorrow, I'll be flying to Singapore."],
        ["Tương lai hoàn thành", "will have + V3", "việc sẽ xong trước một mốc trong tương lai", "I'll have finished the report by Thursday."],
      ),
      table(
        ["Dạng", "Tương lai tiếp diễn", "Tương lai hoàn thành"],
        ["Khẳng định", "She'll be working.", "She'll have left."],
        ["Phủ định", "She won't be working.", "She won't have left."],
        ["Nghi vấn", "Will she be working?", "Will she have left?"],
      ),
      p("Dấu hiệu nhận biết: **this time next week / this time tomorrow / at eight tomorrow** thường đi với will be + V-ing. **By + mốc thời gian** (by Friday, by the end of the year) và **by the time + mệnh đề** thường đi với will have + V3. By ở đây nghĩa là “trước hoặc muộn nhất là vào lúc đó”. Bạn đã gặp by the time ở bài quá khứ hoàn thành; cách nghĩ giống hệt, chỉ là mốc nằm ở tương lai."),
      ex("This time next week, I'll be lying on a beach in Phu Quoc.", "Giờ này tuần sau, tôi đang nằm trên bãi biển ở Phú Quốc."),
      ex("Don't call me at eight. I'll be having dinner with my clients.", "Đừng gọi tôi lúc tám giờ. Lúc đó tôi đang ăn tối với khách hàng."),
      ex("By the end of this year, I'll have saved enough money for a new laptop.", "Đến cuối năm nay, tôi sẽ tiết kiệm được đủ tiền mua máy tính xách tay mới.", "Việc tiết kiệm sẽ hoàn tất trước mốc cuối năm."),
      ex("By the time you arrive, the film will have started.", "Đến lúc bạn tới nơi thì phim đã bắt đầu rồi.", "Sau by the time dùng hiện tại đơn (arrive), không dùng will."),
      p("Will be + V-ing còn là cách **hỏi lịch sự về kế hoạch** của người khác, nghe nhẹ nhàng hơn will thường, vì bạn chỉ hỏi dự định chứ không phải đang nhờ vả."),
      ex("Will you be using the car tonight?", "Tối nay anh có định dùng xe không?", "Người hỏi có thể đang muốn mượn xe, nhưng hỏi về kế hoạch trước cho khéo."),
      mistake("This time tomorrow, I will lie on the beach.", "This time tomorrow, I will be lying on the beach.", "Tiếng Việt chỉ cần chữ “đang” mà không đổi động từ. Tiếng Anh cần will be + V-ing để diễn tả việc đang diễn ra tại thời điểm đó."),
      mistake("By the time you will arrive, I will have left.", "By the time you arrive, I will have left.", "Giống mệnh đề if trong câu điều kiện loại 1 mà bạn đã học ở A2 (cuối chương này, bài Nếu… thì… sẽ ôn lại), sau by the time dùng hiện tại đơn dù đang nói về tương lai. Người Việt nghĩ “tương lai thì phải có will” nên thêm will ở cả hai vế."),
      mistake("By Friday, I will have finish the project.", "By Friday, I will have finished the project.", "Sau will have phải là V3. Người Việt nói nhanh hay nuốt đuôi -ed nên viết cũng quên luôn."),
      tip("Mẹo phân biệt: nghĩ tới **một bức ảnh chụp** tại thời điểm tương lai. Trong ảnh việc **đang làm dở** thì dùng will be + V-ing. Trong ảnh việc **đã xong xuôi** thì dùng will have + V3. Khi nói, will have rút gọn thành **I'll have**, đọc lướt như /aɪl əv/."),
      teacher("Khi đứng lớp, tôi thấy người học hiểu hai thì này rất nhanh nhưng lại ít khi dám dùng, cứ quay về will cho an toàn. Tôi giao cho các bạn bài này: **mỗi sáng viết hai câu về ngày hôm đó**, một câu “At three this afternoon, I'll be…” và một câu “By tonight, I'll have…”. Tối về đối chiếu xem mình nói có đúng không. Vừa luyện ngữ pháp, vừa luyện sắp xếp công việc."),
      summary(
        "Will be + V-ing: việc sẽ đang diễn ra tại một thời điểm trong tương lai (this time tomorrow, at eight tomorrow).",
        "Will have + V3: việc sẽ xong trước một mốc trong tương lai (by Friday, by the end of the year).",
        "Sau by the time dùng hiện tại đơn, không dùng will: by the time you arrive.",
        "Will you be + V-ing…? là cách hỏi kế hoạch của người khác một cách lịch sự.",
        "Mẹo bức ảnh: việc đang làm dở thì will be + V-ing, việc đã xong xuôi thì will have + V3.",
      ),
    ],
  },
  words: [
    word("deadline", "/ˈded.laɪn/", "hạn chót", "I'll have finished everything before the deadline.", "dead|line", 0, "Chữ ea đọc là /e/ như trong bread, không đọc là /iː/."),
    word("qualification", "/ˌkwɒl.ɪ.fɪˈkeɪ.ʃən/", "bằng cấp, chứng chỉ", "By next June, I'll have got my teaching qualification.", "qual|i|fi|ca|tion", 3, "Trọng âm chính rơi vào âm -ca-: kwol-i-fi-KAY-shən."),
    word("mortgage", "/ˈmɔː.ɡɪdʒ/", "khoản vay mua nhà", "By the time I'm fifty, I'll have paid off my mortgage.", "mort|gage", 0, "Chữ t và chữ r đều không đọc: /ˈmɔː.ɡɪdʒ/, âm cuối là /ɪdʒ/."),
    word("schedule", "/ˈʃedʒ.uːl/", "lịch trình, thời gian biểu", "According to the schedule, we'll be landing at ten.", "sched|ule", 0, "Anh-Anh đọc âm đầu là /ʃ/, Anh-Mỹ đọc là /sk/. Cả hai đều đúng."),
    word("fluent", "/ˈfluː.ənt/", "trôi chảy, lưu loát", "By the end of the course, you'll be much more fluent.", "flu|ent", 0),
    word("anniversary", "/ˌæn.ɪˈvɜː.sər.i/", "ngày kỷ niệm", "My parents will be celebrating their wedding anniversary next month.", "an|ni|ver|sa|ry", 2),
    word("achieve", "/əˈtʃiːv/", "đạt được", "I hope I'll have achieved my goals by forty.", "a|chieve", 1),
    word("conference", "/ˈkɒn.fər.əns/", "hội nghị, hội thảo", "This time next month, I'll be attending a conference in Singapore.", "con|fer|ence", 0, "Trọng âm ở âm đầu: CON-fer-ence, không nhấn vào âm giữa."),
  ],
  exercises: [
    mc("b1-n15-1", "This time next week, I ___ on a beach in Phu Quoc.", ["will be lying", "will lie", "lie", "was lying"], 0, "This time next week: việc đang diễn ra tại thời điểm đó trong tương lai, dùng will be + V-ing."),
    mc("b1-n15-2", "By the end of this year, we ___ this project.", ["will be finishing", "finish", "will have finished", "finished"], 2, "By + mốc thời gian: việc sẽ xong trước mốc đó, dùng will have + V3."),
    fill("b1-n15-3", "By the time you get home, I will ___ cooked dinner.", ["have"], "Tương lai hoàn thành: will have + V3."),
    fill("b1-n15-4", "Don't call me at nine tonight. I'll be ___ my daughter to her piano lesson. (take)", ["taking"], "Lúc chín giờ việc đưa con đi học đang diễn ra: will be + V-ing."),
    reorder("b1-n15-5", "Will you be using the car tonight?", "Will + chủ ngữ + be + V-ing: hỏi lịch sự về kế hoạch của người khác."),
    reorder("b1-n15-6", "My parents will have been married for thirty years.", "Will have + V3 (been): tính đến một mốc trong tương lai (chẳng hạn ngày kỷ niệm sắp tới), bố mẹ sẽ cưới nhau được tròn ba mươi năm."),
    listen("b1-n15-7", "This time tomorrow, I'll be flying to Seoul.", ["Hôm qua giờ này tôi đang bay đi Seoul.", "Giờ này ngày mai tôi đang bay đi Seoul.", "Tôi đã bay đến Seoul từ sáng nay.", "Ngày mai tôi sẽ đặt vé đi Seoul."], 1, "This time tomorrow + will be + V-ing: việc đang diễn ra vào giờ này ngày mai."),
    listen("b1-n15-8", "By the time we arrive, the film will have started.", ["Đến lúc phim bắt đầu thì chúng ta đã tới nơi rồi.", "Phim sẽ đợi đến lúc chúng ta tới nơi mới bắt đầu.", "Đến lúc chúng ta tới nơi thì phim đã bắt đầu rồi."], 2, "Will have started: phim sẽ bắt đầu trước lúc chúng ta đến."),
    correct("b1-n15-9", "By the time we will get there, the shop will have closed.", "By the time we get there, the shop will have closed.", "Sau by the time dùng hiện tại đơn dù đang nói về tương lai: by the time we get there."),
    correct("b1-n15-10", "By next month, she will have save enough money for the trip.", "By next month, she will have saved enough money for the trip.", "Sau will have phải là V3: saved."),
    fill("b1-n15-11", "This time tomorrow, we ___ over the sea to Japan. (fly)", ["will be flying", "'ll be flying"], "This time tomorrow: việc đang diễn ra tại thời điểm đó trong tương lai, dùng will be + V-ing."),
    fill("b1-n15-12", "By the time she retires next year, she ___ at the bank for forty years. (work)", ["will have worked", "'ll have worked", "will have been working"], "By the time + mốc tương lai, tính tổng thời gian đến mốc đó: will have + V3 (worked)."),
    correct("b1-n15-13", "Don't call me at eight tonight. I will watch the football match then.", ["Don't call me at eight tonight. I will be watching the football match then.", "Don't call me at eight tonight. I'll be watching the football match then."], "Lúc tám giờ trận đấu đang diễn ra, nên dùng will be + V-ing, không dùng will + V."),
    reorder("b1-n15-14", "My sister won't have finished her exams.", "Phủ định của tương lai hoàn thành: won't have + V3."),
  ],
  speaking: [
    say("This time next week, I'll be lying on the beach.", "Giờ này tuần sau, tôi đang nằm trên bãi biển."),
    say("By the end of the year, I'll have saved enough money for a new laptop.", "Đến cuối năm, tôi sẽ tiết kiệm được đủ tiền mua máy tính xách tay mới."),
    say("Will you be using the car tonight?", "Tối nay bạn có định dùng xe không?"),
  ],
  freeSpeaking: free(
    "What will you be doing this time next year, and what will you have achieved by then?",
    "Nói về bản thân một năm nữa: lúc đó bạn đang làm gì (will be + V-ing) và đến lúc đó bạn đã làm xong được những gì (will have + V3).",
    "This time next year, I hope I'll be working for a bigger company. I'll probably be living in Da Nang, near the sea. By then, I'll have finished my English course, and I'll have saved enough money to visit Japan with my family. I also hope I'll have read at least twenty books.",
  ),
  dialogue: dialogue(
    "Hẹn lịch với sếp",
    "Anh Robert, giám đốc người Anh, muốn hẹn gặp Linh để bàn về dự án. Linh sắp đi công tác nên hai người phải tìm thời gian phù hợp.",
    { A: "Anh Robert", B: "Linh" },
    A("Linh, can we meet on Friday morning to talk about the project?", "Linh này, sáng thứ Sáu mình gặp nhau bàn về dự án được không?"),
    B("I'm sorry, I can't. At nine on Friday, I'll be flying to Singapore.", "Xin lỗi anh, em không được. Chín giờ sáng thứ Sáu em đang bay sang Singapore."),
    A("Oh, right. Will you be working while you're there?", "À đúng rồi. Ở bên đó em có làm việc không?"),
    B("Yes, I'll be meeting our partners all day on Saturday.", "Có ạ, cả ngày thứ Bảy em sẽ gặp đối tác."),
    A("Then when can I see the report? I need it for the board meeting.", "Vậy khi nào anh xem được báo cáo? Anh cần nó cho cuộc họp ban giám đốc."),
    B("Don't worry. I'll have finished it by Thursday afternoon.", "Anh đừng lo. Đến chiều thứ Năm em sẽ làm xong."),
    A("Great. By the time you get back, I'll have read it.", "Tốt quá. Đến lúc em về thì anh đã đọc xong rồi."),
    B("Will you be working in the office on Monday? We could discuss it then.", "Thứ Hai anh có làm ở văn phòng không? Mình có thể bàn lúc đó."),
    A("Yes, I will. Let's meet at ten. I'll have spoken to the board by then.", "Có. Mình gặp lúc mười giờ nhé. Đến lúc đó anh đã nói chuyện với ban giám đốc rồi."),
    B("Perfect. See you on Monday at ten.", "Tuyệt ạ. Hẹn gặp anh mười giờ thứ Hai."),
  ),
  dialogueQuestions: [
    listenQ("b1-n15-d1", "What will Linh be doing at nine on Friday?", "I'm sorry, I can't. At nine on Friday, I'll be flying to Singapore.", ["Meeting the partners", "Flying to Singapore", "Writing the report", "Talking to the board"], 1, "At nine on Friday, I'll be flying to Singapore: lúc đó Linh đang ở trên máy bay."),
    mc("b1-n15-d2", "By when will Linh have finished the report?", ["Friday morning", "Monday at ten", "Thursday afternoon", "Saturday evening"], 2, "I'll have finished it by Thursday afternoon."),
    mc("b1-n15-d3", "Why does Linh suggest meeting on Monday?", ["She will be back from Singapore by then.", "Robert won't have read the report before Monday.", "She will be meeting the partners on Thursday.", "She hasn't started the report yet."], 0, "Câu suy luận: Linh bay đi Singapore thứ Sáu và gặp đối tác thứ Bảy, nên đến thứ Hai cô đã về và có thể họp ở văn phòng. Anh Robert sẽ đọc xong báo cáo trước khi cô về."),
  ],
  reading: reading({
    title: "A letter to myself in five years",
    text: `Dear me,

Today is my twenty-fifth birthday, and my English teacher has asked us to write a letter to ourselves in five years. So here it is.

Five years from now, you will be thirty. I hope you will have finished your master's degree by then. You started it this autumn and it takes two years, so you will have got that qualification long before your thirtieth birthday. By the time you read this, you will probably have changed jobs at least once. Maybe you will be working for an international company, and you will be using English every day.

At work, I hope you will be leading a small team. Right now you are the youngest person in the office, and you are still learning. By then, you will have made plenty of mistakes, and that's fine, as long as you have learnt from them.

I also hope you will have saved enough money for a small flat. You won't have paid off the mortgage, of course. That will take twenty years! But you will be living in your own home, not in a rented room with three flatmates.

What about your free time? I hope you will still be running every weekend, and that you will have run at least one marathon. I also hope you will have visited Japan at last. You have been talking about it since you were fifteen! And please don't forget Mum and Dad. This time in five years, they will be celebrating their thirty-fifth wedding anniversary. Plan something special for them.

Finally, be kind to yourself. If you haven't achieved everything, that's fine. Life doesn't always follow a plan.

Love, Me at twenty-five`,
    glossary: [
      ["master's degree", "bằng thạc sĩ"],
      ["paid off", "trả hết (nợ), quá khứ của pay off"],
      ["rented", "đi thuê"],
      ["flatmate", "bạn cùng thuê nhà"],
      ["marathon", "cuộc chạy marathon (42 km)"],
    ],
    questions: [
      mc("b1-n15-r1", "What is the main purpose of the letter?", ["To describe what the writer hopes for", "To ask the teacher for help with a job", "To invite Mum and Dad to a big party", "To explain how to pay for a new flat"], 0, "Người viết gửi thư cho chính mình năm năm sau, nói về những điều mình hy vọng."),
      mc("b1-n15-r2", "How long does the master's degree take?", ["One year", "Two years", "Five years"], 1, "You started it this autumn and it takes two years."),
      fill("b1-n15-r3", "In five years, the writer's parents will be celebrating their thirty-fifth wedding ___.", ["anniversary"], "They will be celebrating their thirty-fifth wedding anniversary."),
      mc("b1-n15-r4", "Where does the writer live now?", ["In a flat that the writer owns", "With Mum and Dad", "In a company flat in another country", "In a rented room with three other people"], 3, "…not in a rented room with three flatmates: hiện giờ người viết ở phòng thuê chung với ba người."),
      mc("b1-n15-r5", "What does the writer mean by \"Life doesn't always follow a plan\"?", ["The writer never makes plans.", "It is fine if some hopes don't come true.", "The teacher made the plan for the class.", "Plans are only useful at work."], 1, "Câu suy luận: người viết tự nhắc mình đừng buồn nếu chưa đạt hết mục tiêu, vì cuộc sống không phải lúc nào cũng theo kế hoạch."),
    ],
  }),
  task: task({
    prompt: "Một người bạn nước ngoài muốn gọi điện cho bạn vào tuần tới. Viết tin nhắn (90–120 từ) kể về lịch của bạn: lúc nào bạn đang bận làm gì, đến khi nào bạn làm xong việc gì, rồi đề nghị một thời gian phù hợp.",
    hints: [
      "Dùng on Monday / at + giờ + will be + V-ing cho việc đang diễn ra.",
      "Dùng by + mốc thời gian + will have + V3 cho việc đã xong.",
      "Có một câu by the time + hiện tại đơn.",
      "Kết thúc bằng một câu hỏi lịch sự: Will you be…?",
    ],
    model: "Hi Tom, thanks for your message. Next week will be really busy for me. On Monday and Tuesday, I'll be attending a training course in Hanoi, so I won't be able to answer the phone. At ten on Wednesday morning, I'll be giving a presentation to our new clients. But by Thursday afternoon, I'll have finished all my important work. By the time you call, I'll have read the documents you sent me. On Friday evening, I'll be having dinner with my parents, so I won't be free then. How about Thursday at five? Will you be working late that day?",
    checklist: [
      "Có ít nhất hai câu will be + V-ing gắn với thời điểm cụ thể.",
      "Có ít nhất hai câu will have + V3.",
      "Sau will have là V3 (finished, read), không phải động từ nguyên mẫu.",
      "Sau by the time dùng hiện tại đơn, không dùng will.",
      "Có một câu hỏi lịch sự Will you be + V-ing?",
    ],
    minWords: 90,
  }),
});
