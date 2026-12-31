import { A, B, correct, dialogue, ex, fill, free, habit, lesson, listen, listenQ, mc, mistake, p, reading, reorder, say, summary, table, task, tip, word } from "../../builders";

export default lesson({
  slug: "tu-noi-nang-cao",
  title: "Liên kết ý mạch lạc",
  minutes: 36,
  lecture: {
    title: "Từ nối chỉ đối lập, bổ sung, kết quả và cách đặt dấu câu",
    blocks: [
      p("Bạn viết một bản báo cáo gửi sếp người Úc. Ý nào cũng đúng, từ nào cũng đúng, vậy mà sếp đọc vẫn thấy “rời rạc”. Lý do thường nằm ở **từ nối**: người Việt quen viết một chuỗi câu ngắn nối bằng **and** và **but**, hoặc dùng từ nối sang trọng nhưng đặt sai dấu câu. Hôm nay ta học những từ nối hay gặp nhất trong văn viết công việc và, quan trọng không kém, **dấu phẩy, dấu chấm phẩy đặt ở đâu**."),
      table(
        ["Chức năng", "Từ nối", "Nghĩa", "Vị trí thường gặp"],
        ["Đối lập hai sự thật", "whereas", "trong khi (đó)", "Nối hai mệnh đề: A, whereas B; cũng có thể đứng đầu câu: Whereas A, B."],
        ["Đối lập, trái mong đợi", "however", "tuy nhiên", "Đầu câu mới: A. However, B."],
        ["Đối lập, trái mong đợi (mạnh, trang trọng)", "nevertheless", "tuy vậy, dù vậy", "Đầu câu mới: A. Nevertheless, B."],
        ["Bổ sung", "moreover / furthermore", "hơn nữa, ngoài ra", "Đầu câu mới: A. Moreover, B."],
        ["Kết quả", "therefore", "vì vậy, do đó", "Đầu câu mới hoặc giữa câu: We have therefore decided…"],
        ["Kết quả", "as a result / consequently", "kết quả là, do đó", "Đầu câu mới: A. As a result, B."],
      ),
      p("Điểm mấu chốt: **whereas** là **liên từ**, nó nối hai mệnh đề trong **cùng một câu**, đứng giữa (A, whereas B) hoặc ở đầu câu (Whereas A, B). Còn **however, nevertheless, moreover, therefore, as a result, consequently** là **trạng từ liên kết**, chúng không đủ sức nối hai mệnh đề bằng một dấu phẩy. Muốn dùng chúng, bạn phải **kết thúc câu trước bằng dấu chấm** hoặc dùng **dấu chấm phẩy**, rồi đặt **dấu phẩy sau từ nối**."),
      table(
        ["Cách viết", "Đúng hay sai"],
        ["The price is high. However, the quality is excellent.", "Đúng"],
        ["The price is high; however, the quality is excellent.", "Đúng (trang trọng)"],
        ["The price is high, however the quality is excellent.", "Sai: chỉ có dấu phẩy nối hai câu"],
        ["The price is high, whereas the cost of repairs is low.", "Đúng: whereas là liên từ"],
      ),
      ex("In the north, winters are cold, whereas in the south it is warm all year round.", "Ở miền Bắc, mùa đông lạnh, trong khi ở miền Nam trời ấm quanh năm.", "Whereas so sánh hai sự thật song song, không có ý “trái mong đợi”."),
      ex("The project was difficult. Nevertheless, the team finished it on time.", "Dự án rất khó. Dù vậy, cả nhóm vẫn hoàn thành đúng hạn."),
      ex("The new office is closer to the city centre. Moreover, the rent is lower.", "Văn phòng mới gần trung tâm hơn. Hơn nữa, tiền thuê lại thấp hơn."),
      ex("Demand has fallen. We have, therefore, decided to reduce production.", "Nhu cầu đã giảm. Vì vậy, chúng tôi quyết định giảm sản lượng.", "Therefore có thể đứng giữa câu, sau trợ động từ; khi đó có thể đặt giữa hai dấu phẩy hoặc không."),
      ex("Heavy rain flooded the roads. As a result, many shops closed early.", "Mưa lớn làm ngập đường. Kết quả là nhiều cửa hàng đóng cửa sớm.", "As a result + mệnh đề; còn as a result of + danh từ: as a result of the rain."),
      p("Ở B1, bài **Bày tỏ ý kiến**, các bạn đã học nêu ý kiến, đồng ý và phản đối từng câu một. Ở B2, bạn phải **bảo vệ một quan điểm** bằng cả một đoạn: nêu quan điểm, đưa **mặt lợi** và **mặt hại**, thừa nhận ý kiến trái chiều rồi mới kết luận. Chính các từ nối ở trên là xương sống của đoạn lập luận. Chú ý **On the one hand** và **On the other hand** đi thành cặp để cân hai mặt đối lập, mỗi cụm đứng đầu câu và có dấu phẩy phía sau."),
      table(
        ["Bước lập luận", "Cụm từ", "Ví dụ"],
        ["Nêu quan điểm", "In my view, … / I would argue that…", "I would argue that flexible hours improve productivity."],
        ["Nêu mặt lợi", "One advantage of… is that… / The main benefit is…", "One advantage of working from home is that staff save time."],
        ["Nêu mặt hại", "The main drawback is that… / Another disadvantage is…", "The main drawback is that people can feel lonely."],
        ["Cân hai mặt", "On the one hand, … On the other hand, …", "On the one hand, the plan is cheap. On the other hand, it is slow."],
        ["Thừa nhận rồi phản bác", "While it is true that…, … / I'm not convinced that…", "While it is true that the system is expensive, it will save money in the long run."],
        ["Kết luận", "Overall, … / On balance, I believe…", "On balance, I believe the benefits outweigh the costs."],
      ),
      mistake("Although the room was small, but it was very clean.", "Although the room was small, it was very clean.", "Tiếng Việt nói “Mặc dù… nhưng…” nên người học hay dùng cả although lẫn but. Tiếng Anh chỉ dùng một trong hai: Although A, B hoặc A, but B."),
      mistake("The hotel is near the beach. On the other hand, it has a big pool.", "The hotel is near the beach. Moreover, it has a big pool.", "“Mặt khác” trong tiếng Việt thường mang nghĩa bổ sung, nhưng On the other hand trong tiếng Anh luôn chỉ sự đối lập. Muốn thêm ý, dùng moreover hoặc furthermore."),
      mistake("The flight was delayed, therefore we missed the meeting.", "The flight was delayed. Therefore, we missed the meeting.", "Therefore là trạng từ, không nối hai câu bằng dấu phẩy được. Hãy tách câu, dùng dấu chấm phẩy, hoặc đổi sang liên từ so: …delayed, so we missed…"),
      tip("Mẹo nhớ nhanh: **liên từ** (and, but, so, whereas, although) thì **đi được với dấu phẩy**. **Trạng từ liên kết** (however, moreover, therefore…) thì **cần dấu chấm hoặc chấm phẩy đứng trước**. Đọc to câu văn: chỗ nào bạn phải ngừng hẳn hơi thì đó là chỗ của dấu chấm."),
      habit("Viết xong một email, tô màu từ nối rồi hỏi từng từ: ý sau là **thêm vào, ngược lại** hay **hệ quả** của ý trước? Từ nối khớp câu trả lời thì giữ, không khớp thì đổi hoặc bỏ. Mỗi đoạn một hai từ là đủ; câu nào cũng moreover, therefore thì đọc như diễn văn."),
      summary(
        "whereas là liên từ: nối hai mệnh đề trong cùng một câu bằng dấu phẩy (A, whereas B hoặc Whereas A, B).",
        "however, nevertheless, moreover, therefore, as a result là trạng từ liên kết: cần dấu chấm hoặc chấm phẩy đứng trước, dấu phẩy phía sau.",
        "Chọn từ nối theo chức năng: thêm ý (moreover), ngược lại (however, nevertheless), hệ quả (therefore, as a result).",
        "Đã có although thì không có but; On the other hand luôn chỉ sự đối lập, không dùng để thêm ý.",
        "Đoạn lập luận: nêu quan điểm, mặt lợi, mặt hại, thừa nhận rồi phản bác, kết luận bằng On balance hoặc Overall.",
      ),
    ],
  },
  words: [
    word("coherent", "/kəʊˈhɪə.rənt/", "mạch lạc, chặt chẽ", "Her report was clear and coherent.", "co|her|ent", 1, "Trọng âm ở âm tiết thứ hai: co-HER-ent, âm /ɪə/ đọc gần như “ia”."),
    word("whereas", "/weərˈæz/", "trong khi (đó)", "Tom likes working alone, whereas Lan prefers teamwork.", "where|as", 1, "Nhấn vào âm sau: where-AS, cuối từ là âm /z/, không phải /s/."),
    word("furthermore", "/ˌfɜː.ðəˈmɔː/", "hơn nữa, ngoài ra", "Furthermore, the new model uses less energy.", "fur|ther|more", 2),
    word("nevertheless", "/ˌnev.ə.ðəˈles/", "tuy vậy, dù vậy", "It was a risky plan. Nevertheless, we decided to try it.", "nev|er|the|less", 3, "Bốn âm tiết, trọng âm rơi vào âm cuối: nev-er-the-LESS."),
    word("consequently", "/ˈkɒn.sɪ.kwənt.li/", "do đó, vì thế", "Sales fell. Consequently, the company cut its budget.", "con|se|quent|ly", 0),
    word("contrast", "/ˈkɒn.trɑːst/", "sự tương phản, đối lập", "There is a sharp contrast between the two reports.", "con|trast", 0, "Danh từ nhấn âm đầu: CON-trast. Động từ “to contrast” nhấn âm sau."),
    word("paragraph", "/ˈpær.ə.ɡrɑːf/", "đoạn văn", "Each paragraph should focus on one main idea.", "par|a|graph", 0),
    word("drawback", "/ˈdrɔː.bæk/", "nhược điểm, mặt hạn chế", "The main drawback of the plan is the cost.", "draw|back", 0, "Âm đầu /drɔː/ tròn môi, kéo dài; không đọc thành “đra”."),
  ],
  exercises: [
    mc("b2-n11-1", "The first plan is cheaper, ___ the second plan is much faster.", ["whereas", "moreover", "therefore", "as a result"], 0, "Hai sự thật đặt cạnh nhau để so sánh, nối trong cùng một câu bằng dấu phẩy: chỉ có liên từ whereas làm được."),
    mc("b2-n11-2", "Which sentence is punctuated correctly?", ["The price is high, however the quality is excellent.", "The price is high; however, the quality is excellent.", "The price is high however the quality is excellent."], 1, "However là trạng từ liên kết: trước nó cần dấu chấm hoặc dấu chấm phẩy, sau nó là dấu phẩy."),
    fill("b2-n11-3", "The train was cancelled. As a ___, we arrived two hours late.", ["result", "consequence"], "As a result (hoặc as a consequence): kết quả là. Hai cụm này đứng đầu câu và có dấu phẩy phía sau."),
    fill("b2-n11-4", "Our sales fell sharply last year. We have ___ decided to cut costs. (vì vậy)", ["therefore", "consequently", "thus"], "Therefore đứng được giữa câu, ngay sau trợ động từ have. Consequently và thus cũng đúng ở vị trí này."),
    reorder("b2-n11-5", "The main drawback is that it costs too much.", "The main drawback is that + mệnh đề: cách nêu mặt hại rõ ràng trong đoạn lập luận."),
    reorder("b2-n11-6", "I am not convinced that it will work.", "I'm not convinced that…: phản bác một ý kiến một cách lịch sự, thay cho câu cộc lốc That's wrong."),
    listen("b2-n11-7", "The hotel was expensive. Nevertheless, we enjoyed our stay.", ["Khách sạn đắt nên chúng tôi không thấy vui.", "Khách sạn rẻ nhưng chúng tôi không hề thích.", "Khách sạn đắt vì chúng tôi ở lâu.", "Khách sạn đắt nhưng chúng tôi vẫn rất thích."], 3, "Nevertheless báo hiệu điều trái mong đợi: đắt nhưng vẫn vui."),
    listen("b2-n11-8", "Moreover, the new software is easier to use.", ["Tuy nhiên, phần mềm mới khó dùng hơn.", "Hơn nữa, phần mềm mới dễ sử dụng hơn.", "Vì vậy, chúng ta cần phần mềm mới."], 1, "Moreover dùng để thêm một ý cùng chiều với ý trước."),
    correct("b2-n11-9", "Although the price was high, but we decided to buy it.", ["Although the price was high, we decided to buy it.", "The price was high, but we decided to buy it."], "Although và but không đi cùng nhau trong một câu. Giữ although thì bỏ but, hoặc bỏ although và giữ but."),
    correct("b2-n11-10", "The new laptop is lighter. On the other hand, its battery lasts longer.", ["The new laptop is lighter. Moreover, its battery lasts longer.", "The new laptop is lighter. Furthermore, its battery lasts longer.", "The new laptop is lighter. In addition, its battery lasts longer.", "The new laptop is lighter. Also, its battery lasts longer.", "The new laptop is lighter. What's more, its battery lasts longer.", "The new laptop is lighter. What is more, its battery lasts longer.", "The new laptop is lighter. Besides, its battery lasts longer.", "The new laptop is lighter. Additionally, its battery lasts longer."], "Nhẹ hơn và pin lâu hơn là hai ưu điểm cùng chiều, nên cần từ nối bổ sung (moreover, furthermore). On the other hand chỉ dùng cho ý đối lập."),
    fill("b2-n11-11", "The new system is faster than the old one. ___, it is cheaper to run. (hơn nữa)", ["Moreover", "Furthermore", "In addition", "What's more", "Also", "Besides", "What is more", "Additionally", "On top of that", "Plus"], "Hai ưu điểm cùng chiều: thêm ý bằng moreover, furthermore, in addition hoặc what's more, đặt đầu câu mới và có dấu phẩy phía sau."),
    fill("b2-n11-12", "The main ___ of working from home is that you can feel lonely. (nhược điểm)", ["drawback", "disadvantage", "downside"], "The main drawback / disadvantage of… is that…: cách nêu mặt hại rõ ràng trong bài lập luận."),
    correct("b2-n11-13", "The flat is cheap. In the other hand, it is far from the city centre.", ["The flat is cheap. On the other hand, it is far from the city centre.", "The flat is cheap. However, it is far from the city centre.", "The flat is cheap. On the other hand, it's far from the city centre.", "The flat is cheap. However, it's far from the city centre."], "Cụm cố định là on the other hand (giới từ on), không phải in. Lỗi này đến từ việc dịch “mặt khác” từng chữ."),
    reorder("b2-n11-14", "It is true that the plan has some weaknesses.", "It is true that…: thừa nhận một ý của phía bên kia trước khi phản bác, rất hay dùng trong bài luận."),
  ],
  speaking: [
    say("The project was difficult. Nevertheless, we finished it on time.", "Dự án rất khó. Dù vậy, chúng tôi vẫn hoàn thành đúng hạn."),
    say("On balance, I believe the benefits outweigh the costs.", "Cân nhắc mọi mặt, tôi tin rằng lợi ích lớn hơn chi phí."),
    say("The flight was delayed. As a result, we missed the meeting.", "Chuyến bay bị hoãn. Kết quả là chúng tôi lỡ cuộc họp."),
  ],
  freeSpeaking: free(
    "Is it better to work for a large company or a small one?",
    "Trình bày quan điểm của bạn về việc làm cho công ty lớn hay công ty nhỏ: nêu quan điểm, đưa mặt lợi và mặt hại, thừa nhận ý kiến trái chiều rồi kết luận. Dùng các từ nối trong bài.",
    "In my view, working for a small company is better for young people. One advantage is that you learn many different skills, because everyone has to do a bit of everything. Moreover, your manager actually knows your name. On the other hand, salaries are often lower, whereas large companies usually offer better training and more job security. While it is true that a big firm looks good on a CV, I believe small companies help you grow faster. On balance, I would choose a small one.",
  ),
  dialogue: dialogue(
    "Có nên cho làm việc ở nhà?",
    "Chị Lan, trưởng phòng nhân sự, đề xuất với ông Brown, giám đốc người Anh, cho nhân viên làm việc ở nhà vào thứ Sáu. Hai người cân nhắc lợi và hại.",
    { A: "Chị Lan, trưởng phòng nhân sự", B: "Ông Brown, giám đốc" },
    A("Mr Brown, I'd like to discuss the idea of letting staff work from home on Fridays.", "Thưa ông Brown, tôi muốn bàn về ý tưởng cho nhân viên làm việc ở nhà vào thứ Sáu."),
    B("Go ahead. What's the main benefit?", "Chị cứ nói. Lợi ích chính là gì?"),
    A("Staff would save two hours of travel. Moreover, our survey shows that most of them want it.", "Nhân viên sẽ tiết kiệm được hai tiếng đi lại. Hơn nữa, khảo sát cho thấy phần lớn họ muốn vậy."),
    B("I see. However, I'm worried that teamwork will suffer.", "Tôi hiểu. Tuy nhiên, tôi lo là tinh thần làm việc nhóm sẽ giảm sút."),
    A("That's a fair point. On the one hand, people will meet less. On the other hand, they will be less tired.", "Ý đó hợp lý. Một mặt, mọi người sẽ ít gặp nhau hơn. Mặt khác, họ sẽ bớt mệt mỏi."),
    B("The sales team needs to see clients in person, whereas the IT team can work anywhere.", "Nhóm kinh doanh cần gặp khách trực tiếp, trong khi nhóm IT có thể làm ở bất cứ đâu."),
    A("Exactly. Therefore, we could start with the IT team only.", "Chính xác. Vì vậy, chúng ta có thể bắt đầu chỉ với nhóm IT."),
    B("That sounds reasonable. Nevertheless, I'd like to see some evidence first.", "Nghe có vẻ hợp lý. Dù vậy, tôi muốn thấy bằng chứng trước đã."),
    A("We tried it with one team last year. As a result, productivity rose slightly.", "Năm ngoái chúng ta đã thử với một nhóm. Kết quả là năng suất tăng nhẹ."),
    B("While it is true that one trial isn't enough, I think it's worth trying for three months.", "Dù đúng là một lần thử chưa đủ, tôi nghĩ đáng để thử trong ba tháng."),
    A("Thank you. I'll prepare a plan and share it with the team leaders.", "Cảm ơn ông. Tôi sẽ chuẩn bị kế hoạch và gửi cho các trưởng nhóm."),
  ),
  dialogueQuestions: [
    mc("b2-n11-d1", "What is Mr Brown's main concern about working from home?", ["Teamwork might suffer.", "Staff will waste time travelling.", "The IT team will not agree.", "The survey results are wrong."], 0, "Ông Brown nói: I'm worried that teamwork will suffer."),
    listenQ("b2-n11-d2", "Which team does Lan suggest starting with?", "The sales team needs to see clients in person, whereas the IT team can work anywhere. Exactly. Therefore, we could start with the IT team only.", ["The sales team", "All the team leaders", "The human resources team", "The IT team"], 3, "Nhóm kinh doanh cần gặp khách trực tiếp, còn nhóm IT làm ở đâu cũng được, nên Lan đề xuất bắt đầu với nhóm IT."),
    mc("b2-n11-d3", "What can we infer about Mr Brown's attitude to the plan?", ["He is completely against it.", "He is enthusiastic and wants to start immediately.", "He is cautious but willing to try it.", "He has no opinion and lets Lan decide."], 2, "Câu suy luận: ông lo tinh thần làm nhóm giảm, muốn thấy bằng chứng (Nevertheless, I'd like to see some evidence first), nhưng cuối cùng nói it's worth trying for three months. Vậy ông thận trọng nhưng sẵn sàng thử."),
  ],
  reading: reading({
    title: "A four-day week: bold idea or expensive mistake?",
    text: `The idea of a four-day working week has moved from the edges of the business world to the centre of the debate. Several trials in Europe have reported encouraging results, and a number of technology companies in Asia are now testing it. Nevertheless, most managers remain unconvinced. In my view, the four-day week can work well, but only in certain kinds of organisation.

The main benefit is obvious: staff who work fewer days are less tired. In one British trial, many of the employees said they felt less stressed, and sick days fell significantly. Moreover, companies that offer a shorter week find it easier to attract and keep talented people. In a competitive job market, that alone may justify the change.

Interest is growing in Asia, too. A software company in Ho Chi Minh City that introduced a four-day week for its eighty developers last year reported that the number of staff leaving fell by half. Its director admits, however, that the first three months were difficult. Some clients complained that they could not reach anyone on Fridays, and the company eventually had to create a small team that works a different schedule to answer urgent requests.

However, the picture is not entirely positive. On the one hand, office workers who deal mainly with emails and reports can often finish the same work in four longer days. On the other hand, a hospital, a factory or a restaurant cannot simply close on Fridays. Their staff work in shifts, whereas office workers can plan their own time. For these employers, a four-day week means hiring more people, and their costs consequently rise.

Another drawback is that some employees may simply feel more pressure. When the same amount of work has to be done in less time, days become longer and more intense. As a result, the stress that the scheme was meant to remove may come back in a different form.

Customers are another factor that is often forgotten. A shop or a call centre that reduces its opening hours may lose business to competitors who stay open. Therefore, any company considering the change should ask not only what its staff want, but also what its customers expect.

While it is true that the evidence so far is limited, I would argue that the trials deserve to be taken seriously. Companies should not introduce the change overnight. Instead, they should start with one department, measure the results carefully and ask staff for honest feedback. On balance, I believe that for many office-based businesses, the benefits are likely to outweigh the costs.`,
    glossary: [
      ["trial", "cuộc thử nghiệm"],
      ["unconvinced", "chưa bị thuyết phục"],
      ["justify", "là lý do chính đáng cho"],
      ["shift", "ca làm việc"],
      ["intense", "căng thẳng, dồn dập"],
      ["outweigh", "lớn hơn, nặng hơn (khi cân nhắc)"],
      ["feedback", "ý kiến phản hồi"],
    ],
    questions: [
      mc("b2-n11-r1", "What is the writer's overall opinion?", ["The four-day week should be introduced everywhere as soon as possible.", "The four-day week can suit many office-based firms if tested first.", "The four-day week costs too much for any company to try it.", "The four-day week has not been studied enough to form an opinion."], 1, "Câu nêu quan điểm ở đoạn đầu (only in certain kinds of organisation) và câu kết luận On balance… for many office-based businesses."),
      mc("b2-n11-r2", "Why is a four-day week difficult for hospitals and factories?", ["They work in shifts, so they would need more people.", "Their staff have said that they do not want shorter weeks.", "They have not been allowed to take part in any trials.", "Their workers already have three days off every week."], 0, "Their staff work in shifts… a four-day week means hiring more people, and their costs consequently rise."),
      fill("b2-n11-r3", "Office workers can plan their own time, ___ hospital staff work in shifts. (trong khi)", ["whereas", "while"], "Hai sự thật song song được so sánh trong cùng một câu: whereas (hoặc while)."),
      mc("b2-n11-r4", "According to the writer, what might happen if five days of work are simply squeezed into four?", ["Staff will enjoy more free time and feel less stress.", "The company will be able to manage with fewer people.", "Staff will take even fewer days off because of illness.", "Staff may feel stressed again, as days get longer."], 3, "Days become longer and more intense. As a result, the stress… may come back in a different form."),
      mc("b2-n11-r5", "Why does the writer mention the British trial?", ["To show that the four-day week has already failed once", "To compare the way people work in Britain and Asia", "To support the point that shorter weeks reduce stress", "To criticise the companies that took part in it"], 2, "Thử nghiệm ở Anh là bằng chứng cho lợi ích chính: nhân viên bớt căng thẳng, số ngày nghỉ ốm giảm."),
    ],
  }),
  task: task({
    prompt: "Viết một bài lập luận khoảng 140–180 từ trả lời câu hỏi: “Công ty có nên cấm dùng điện thoại trong các cuộc họp không?” Nêu quan điểm, cân nhắc hai mặt và kết luận.",
    hints: [
      "Câu đầu nêu rõ quan điểm: In my view… hoặc I would argue that…",
      "Đưa ít nhất một mặt lợi và một mặt hại, cân hai mặt bằng On the one hand… On the other hand…",
      "Dùng một từ nối bổ sung, một từ đối lập và một từ chỉ kết quả, đặt đúng dấu câu.",
      "Kết luận bằng On balance hoặc Overall.",
    ],
    model: "In my view, companies should ban mobile phones in most meetings. One advantage of this rule is that people pay more attention to the speaker. Moreover, meetings usually finish earlier when nobody is checking messages or scrolling through social media under the table.\n\nOn the one hand, some staff need to answer urgent calls from clients, and a strict ban could cause problems for them. On the other hand, they can step outside for a moment and come back when the call is over. It is also worth remembering that young employees often see phones as essential tools, whereas older managers tend to find them rude. As a result, a clear rule would prevent misunderstandings between the two groups.\n\nThe main drawback is that phones are sometimes useful in meetings, for example to check a date or share a document. However, a laptop or the screen in the meeting room can do the same job.\n\nWhile it is true that a ban may seem strict at first, it saves everyone time. On balance, I believe the benefits outweigh the drawbacks.",
    checklist: [
      "Có câu nêu quan điểm ở đầu bài và câu kết luận ở cuối bài.",
      "Có ít nhất một từ nối cho mỗi chức năng: bổ sung, đối lập, kết quả.",
      "However, moreover, as a result đứng sau dấu chấm hoặc chấm phẩy và có dấu phẩy phía sau.",
      "On the other hand chỉ dùng để nêu ý đối lập.",
      "Không dùng although và but trong cùng một câu.",
      "Có một câu thừa nhận ý kiến trái chiều bằng While it is true that…",
    ],
    minWords: 140,
  }),
});
