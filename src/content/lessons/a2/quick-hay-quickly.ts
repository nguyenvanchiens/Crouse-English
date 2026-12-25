import { A, B, correct, dialogue, ex, fill, free, lesson, listen, listenQ, mc, mistake, p, reading, reorder, say, summary, table, task, teacher, tip, word } from "../../builders";

export default lesson({
  slug: "quick-hay-quickly",
  title: "Làm như thế nào: quick hay quickly?",
  minutes: 32,
  lecture: {
    title: "Trạng từ chỉ cách làm: quickly, well, fast, more slowly và It smells good",
    blocks: [
      p("Bạn ngồi sau xe máy của một đồng nghiệp người nước ngoài. Xe chạy nhanh quá, bạn muốn nhắc “Chạy chậm thôi, chạy cẩn thận nhé!”, mà trong đầu chỉ có **slow** với **careful**. Hai từ ấy tả **người, vật** thế nào. Muốn nói một việc được **làm như thế nào**, tiếng Anh cần dạng khác: **slowly**, **carefully**."),
      p("Tiếng Việt dùng một chữ cho cả hai: một tài xế **cẩn thận**, lái xe **cẩn thận**. Tiếng Anh thì phân biệt. Đi với danh từ là **tính từ**: a **careful** driver. Đi với động từ là **trạng từ**, phần lớn chỉ là tính từ thêm **-ly**: She drives **carefully**."),
      table(
        ["Cách đổi", "Tính từ", "Trạng từ", "Ví dụ"],
        ["Thêm -ly", "quick, slow, careful, quiet, bad", "quickly, slowly, carefully, quietly, badly", "I slept badly last night."],
        ["Đuôi -y đổi thành -ily", "easy, happy", "easily, happily", "The children played happily."],
        ["Đổi hẳn", "good", "well", "Your son swims well."],
        ["Giữ nguyên", "fast, hard, late, early", "fast, hard, late, early", "Don't drive so fast."],
      ),
      ex("My father works hard and gets up early.", "Bố tôi làm việc chăm chỉ và dậy sớm.", "Đi với động từ, hard, fast, late, early vẫn để nguyên. Không có từ fastly."),
      p("Trạng từ chỉ cách làm thường đứng **sau động từ**. Động từ có **tân ngữ** (người hay vật nhận việc ấy) thì nó đứng **sau cả tân ngữ**: She speaks **English well**, không nói speaks well English. **Very much** cũng vậy: I like **coffee very much**."),
      ex("She closed the door quietly.", "Cô ấy khẽ đóng cửa lại.", "Quietly đứng sau cả cụm closed the door. Bạn cũng có thể gặp She quietly closed the door. Chỉ đừng chen quietly vào giữa closed và the door."),
      p("So sánh hai cách làm: trạng từ có đuôi **-ly** thì thêm **more** ở trước: **more slowly**, **more carefully**. Nhóm giữ nguyên thì thêm **-er**: **faster**, **harder**, **later**, **earlier**. Còn **well** thành **better**, **badly** thành **worse**. Nhắc đến người đem ra so thì vẫn cần **than**."),
      ex("She sings better than me.", "Cô ấy hát hay hơn tôi.", "Khi nói, sau than người ta thường dùng me, him, her. Nói đủ hơn thì là better than I do."),
      ex("Could you walk more slowly, please?", "Bạn đi chậm hơn một chút được không?", "Khi trò chuyện, bạn cũng sẽ nghe người ta dùng slower: Could you walk slower, please?"),
      p("Riêng sau **be, feel, look, sound, smell, taste**, ta dùng **tính từ**, không dùng -ly. Những từ này không kể ai làm việc gì, mà cho biết người hay vật ấy **thế nào**: The soup smells **good** là món canh thơm, chứ món canh có làm gì đâu mà giỏi với dở."),
      ex("This tea smells good, and it tastes sweet.", "Trà này thơm, uống lại có vị ngọt."),
      ex("You look tired. Are you OK?", "Trông bạn mệt quá. Bạn có sao không?", "Look ở đây là “trông có vẻ”, nên đi với tính từ. Khi look là “nhìn”, một việc ta làm, thì vẫn dùng trạng từ: Look carefully."),
      tip("**Hardly** và **lately** là hai từ có thật, nhưng nghĩa khác hẳn: hardly là “hầu như không”, lately là “dạo này”. Vì vậy “làm việc chăm chỉ” là work **hard**, “đến muộn” là arrive **late**, đừng thêm -ly."),
      mistake("She speaks English very good.", "She speaks English very well.", "Tiếng Việt dùng một chữ “tốt” cho cả “tiếng Anh tốt” lẫn “nói tốt”, nên good bật ra trước. Câu này khen cách nói, nên phải là well. Muốn dùng good thì đổi câu: Her English is very good."),
      mistake("He drives careful.", "He drives carefully.", "“Người cẩn thận” và “lái cẩn thận” chung một chữ, nên nhiều bạn để nguyên careful. Careful tả người: He's a careful driver. Tả cách lái thì thêm -ly: carefully."),
      mistake("I like very much coffee.", "I like coffee very much.", "Trong “rất thích cà phê”, chữ “rất” dính liền với “thích”, nên ta đặt very much ngay sau like. Tiếng Anh nói thứ mình thích trước (like coffee), rồi mới đến very much."),
      mistake("This soup smells well.", "This soup smells good.", "Vừa học xong well, nhiều bạn dùng luôn cho cả smell, taste, look. Ở đây ta nói món canh thế nào, không nói ai làm gì, nên dùng tính từ good. Chỉ khi well nghĩa là “khỏe” mới nói I feel well."),
      teacher("Trên lớp tôi hay cho chơi trò đoán cách làm. Một bạn bốc một mảnh giấy, ví dụ **slowly**, rồi mở sách, uống nước, đi ra cửa, việc gì cũng thật chậm. Cả lớp nhìn và nói to: You're opening the book **slowly**! Ở nhà các bạn chơi một mình cũng được: lúc rửa bát, lúc xuống cầu thang, cứ **có một việc thì tự hỏi “mình đang làm thế nào?”** rồi trả lời thành câu: I'm washing the dishes quickly. Mỗi ngày năm câu thôi, đuôi -ly sẽ tự đến."),
      summary(
        "Tả người, vật: tính từ (a careful driver). Tả cách làm: tính từ + -ly (drive carefully); đuôi -y đổi thành -ily (easily, happily).",
        "Good → well. Fast, hard, late, early giữ nguyên: work hard, get up early.",
        "Trạng từ thường đứng sau động từ và tân ngữ: speak English well, like coffee very much.",
        "So sánh: more slowly, more carefully; nhưng faster, harder, better (She sings better than me).",
        "Sau be, feel, look, sound, smell, taste dùng tính từ: It smells good.",
      ),
    ],
  },
  words: [
    word("helmet", "/ˈhel.mət/", "mũ bảo hiểm", "Put on your helmet, please.", "hel|met", 0, "Lúc đội vào là put on a helmet, còn đang đội trên đầu là wear a helmet. Nhớ giữ âm /t/ ở cuối."),
    word("brake", "/breɪk/", "phanh (thắng)", "The brakes on my bike are very old.", "brake", 0, "Đọc giống hệt break (làm vỡ, giờ nghỉ). Xe có phanh trước và phanh sau, nên hay dùng số nhiều: the brakes."),
    word("carefully", "/ˈkeə.fəl.i/", "cẩn thận, kỹ (cách làm)", "Read the question carefully before you answer.", "care|ful|ly", 0, "Trọng âm vẫn ở âm đầu như careful: KE-fờ-li. Khi viết có hai chữ l: careful + ly."),
    word("gently", "/ˈdʒent.li/", "nhẹ tay, nhẹ nhàng", "Open the box gently. There are glasses in it.", "gent|ly", 0, "Chữ g đọc là /dʒ/ như trong gym, không đọc là “g” như trong go."),
    word("mistake", "/mɪˈsteɪk/", "lỗi, chỗ sai", "There are two mistakes in this email.", "mis|take", 1, "“Mắc lỗi” là make a mistake, không nói do a mistake. Nhấn âm sau: mi-XTÊIK."),
    word("voice", "/vɔɪs/", "giọng (nói, hát)", "You have a lovely voice.", "voice", 0, "Nhớ giữ âm /s/ ở cuối, đừng đọc cụt thành “voi”."),
    word("loudly", "/ˈlaʊd.li/", "to, ầm ĩ (nói, hát, cười)", "Please don't talk loudly on the bus.", "loud|ly", 0, "Đọc liền /d/ với /l/, không chèn “ơ” ở giữa: LAUD-li, không phải “lau-đơ-li”."),
    word("badly", "/ˈbæd.li/", "dở, tệ (cách làm)", "I play tennis badly, but I love it.", "bad|ly", 0, "Badly tả cách làm một việc. Sau feel thì dùng bad: I feel bad about it (Tôi thấy áy náy về chuyện đó)."),
  ],
  exercises: [
    mc("a2-n21-1", "Please drive ___. There are a lot of children near the school.", ["careful", "carefully", "care"], 1, "Tả cách lái xe nên dùng trạng từ: drive carefully. Careful đi với danh từ hoặc sau be: a careful driver, be careful."),
    mc("a2-n21-2", "Mmm, your soup smells ___! What's in it?", ["well", "deliciously", "good"], 2, "Sau smell là tính từ, vì ta nói món canh thế nào: smells good. Well và deliciously tả cách làm một việc."),
    fill("a2-n21-3", "My grandmother cooks very ___. Everybody loves her food. (good)", ["well"], "Khen cách nấu nên dùng trạng từ của good: well."),
    fill("a2-n21-4", "Thank you for the map. We found your house very ___. (easy)", ["easily"], "Tả việc tìm nhà diễn ra thế nào: easy đổi y thành i rồi thêm -ly thành easily."),
    fill("a2-n21-5", "The new job is difficult. I have to work ___ than before. (hard)", ["harder"], "Có than nên dùng so sánh hơn. Hard giữ nguyên khi làm trạng từ, so sánh thì thêm -er: harder."),
    fill("a2-n21-6", "You look very ___ today! Did you get good news? (happy)", ["happy"], "Look ở đây là “trông có vẻ”, đi với tính từ: look happy. Happily thì tả cách làm một việc: play happily."),
    reorder("a2-n21-7", "You speak Vietnamese very well!", "Well đứng sau động từ và tân ngữ: speak Vietnamese very well, không nói speak very well Vietnamese."),
    reorder("a2-n21-8", "My sister drives more slowly than me.", "Trạng từ có đuôi -ly so sánh bằng more: more slowly than, đứng sau động từ drives."),
    reorder("a2-n21-9", "We like Vietnamese coffee very much.", "Nói thứ mình thích trước, very much đứng cuối câu. Very much cũng có thể đứng ngay trước like, nhưng không đứng giữa like và coffee.", ["We very much like Vietnamese coffee."]),
    listen("a2-n21-10", "You're speaking too fast. Could you say that again more slowly?", ["Bạn nói nhanh quá. Bạn nói lại chậm hơn được không?", "Bạn nói nhỏ quá. Bạn nói lại to hơn được không?", "Bạn nói chậm quá. Bạn nói lại nhanh hơn được không?"], 0, "Too fast là nhanh quá, more slowly là chậm hơn."),
    listenQ("a2-n21-11", "Hôm qua đội của người thứ hai thắng hay thua, vì sao?", "A: Did your team win yesterday? B: No, we didn't. We played well, but the other team ran faster.", ["Thắng, vì đội mình chơi hay hơn", "Thua, vì đội mình chơi quá dở", "Thắng, dù đội kia chạy rất nhanh", "Thua, vì đội kia chạy nhanh hơn"], 3, "No, we didn't: không thắng. We played well là đội mình chơi tốt, nhưng the other team ran faster: đội kia chạy nhanh hơn."),
    correct("a2-n21-12", "He plays football very good.", ["He plays football very well.", "He plays football really well.", "He plays football well.", "He plays very good football.", "He's a very good football player.", "He is a very good football player.", "He's very good at football.", "He is very good at football."], "Khen cách chơi nên dùng well: plays football very well. Good thì tả người, vật: a very good player."),
    correct("a2-n21-13", "I like very much this song.", ["I like this song very much.", "I very much like this song.", "I like this song a lot.", "I like this song so much.", "I really like this song."], "Nói thứ mình thích ngay sau like, rồi mới đến very much: like this song very much."),
    correct("a2-n21-14", "My brother works hardly every day.", ["My brother works hard every day.", "My brother works very hard every day.", "My brother works really hard every day.", "Every day my brother works hard.", "Every day my brother works very hard.", "Every day my brother works really hard."], "“Chăm chỉ” là work hard: hard giữ nguyên, không thêm -ly. Hardly là từ khác, nghĩa là “hầu như không”."),
  ],
  freeSpeaking: free(
    "What do you do well? What do you want to do better?",
    "Nói 4–5 câu: việc gì bạn làm tốt, việc gì bạn làm còn dở hoặc còn chậm, và việc gì bạn muốn làm tốt hơn. Có thể so sánh với một người trong nhà.",
    "I cook well, and my family likes my food. I sing very badly, so I only sing in the bathroom! I read English easily, but I speak it slowly, and I want to speak it better. My sister speaks English better than me because she works harder.",
  ),
  speaking: [
    say("Could you drive more slowly, please?", "Anh lái chậm hơn một chút được không ạ?"),
    say("My brother cooks much better than me.", "Anh trai tôi nấu ăn giỏi hơn tôi nhiều."),
    say("Something smells good. What are you cooking?", "Có mùi gì thơm quá. Bạn đang nấu món gì thế?"),
  ],
  dialogue: dialogue(
    "Buổi tập xe máy đầu tiên",
    "Chiều Chủ nhật, ở một bãi đỗ xe, chị Hiền dạy Patrick, anh hàng xóm người Ireland, đi xe máy.",
    { A: "Chị Hiền", B: "Patrick, hàng xóm" },
    A("Put on your helmet first, Patrick. How do you feel?", "Anh đội mũ bảo hiểm vào trước đã, Patrick. Anh thấy thế nào?"),
    B("I feel a bit nervous. What do I do now?", "Tôi thấy hơi hồi hộp. Giờ tôi làm gì?"),
    A("Look carefully behind you. Then start very slowly.", "Anh nhìn kỹ phía sau. Rồi bắt đầu đi thật chậm."),
    B("Like this? Oh no! It's going too fast!", "Thế này à? Ôi không! Xe chạy nhanh quá!"),
    A("Stop, stop! Are you OK? You used the brakes too hard.", "Dừng lại, dừng lại! Anh có sao không? Anh bóp phanh mạnh quá."),
    B("I'm fine, thanks. But I'm doing this really badly!", "Tôi không sao, cảm ơn chị. Nhưng tôi đi dở quá!"),
    A("Everybody makes mistakes on the first day. Go more slowly, and use the brakes gently.", "Ngày đầu ai chẳng mắc lỗi. Anh đi chậm hơn, và bóp phanh nhẹ tay thôi."),
    B("OK. Is that better?", "Được rồi. Thế này đỡ hơn chưa?"),
    A("Much better! The car park is empty, so you can turn easily here.", "Đỡ nhiều rồi! Bãi xe đang vắng, nên ở đây anh quay xe dễ lắm."),
    B("This is fun! You teach very well, Hien. Did you learn quickly?", "Vui thật! Chị dạy giỏi quá, chị Hiền. Ngày trước chị học có nhanh không?"),
    A("No, I didn't. My brother taught me, and I fell three times. You're learning faster than I did!", "Không đâu. Anh trai tôi dạy, mà tôi ngã ba lần. Anh học nhanh hơn tôi hồi đó đấy!"),
    B("Thanks! Mmm, something smells good. Is that bread?", "Cảm ơn chị! Ừm, có mùi gì thơm quá. Bánh mì à?"),
    A("Yes, there's a bakery over there. Ride to the gate and back, and then we can eat!", "Ừ, đằng kia có tiệm bánh mì. Anh đi ra cổng rồi quay lại, xong mình đi ăn!"),
    B("Great! I always learn faster when there's food!", "Tuyệt! Cứ có đồ ăn là tôi học nhanh hơn hẳn!"),
  ),
  dialogueQuestions: [
    listenQ("a2-n21-d1", "Lúc mới tập, Patrick làm sai chỗ nào?", "Stop, stop! Are you OK? You used the brakes too hard.", ["Quên đội mũ bảo hiểm", "Bóp phanh quá mạnh", "Không chịu dừng lại", "Rẽ nhầm sang đường khác"], 1, "You used the brakes too hard: anh bóp phanh mạnh quá. Hard ở đây là “mạnh”, đứng sau cả cụm used the brakes."),
    mc("a2-n21-d2", "Sau lần đi thử ấy, chị Hiền dặn Patrick đi thế nào?", ["Nhanh hơn, và nhìn kỹ hơn", "Sát lề, và không dùng phanh", "Chậm hơn, và phanh nhẹ tay"], 2, "Go more slowly, and use the brakes gently: đi chậm hơn và phanh nhẹ tay."),
    mc("a2-n21-d3", "Ngày trước, chị Hiền học đi xe máy ra sao?", ["Anh trai dạy, chị ngã ba lần", "Chị tự học, và học rất nhanh", "Anh trai dạy, chị học rất nhanh", "Chị tự học, và ngã ba lần"], 0, "My brother taught me, and I fell three times. Khi Patrick hỏi có học nhanh không, chị đáp No, I didn't."),
  ],
  reading: reading({
    title: "Bản tin chung cư: Nhóm hát tối thứ Năm",
    text: `Do you sing badly? Come and join us!

Every Thursday evening, twelve people from our building meet in the café on the ground floor and sing together. I started the group last year because I wanted to know my neighbours better.

Nobody in the group sings perfectly. Mr Dinh sings very loudly, but he always forgets the words. My own voice sounds terrible when I'm tired! But Mrs Tam is seventy-four, and she sings beautifully. She learned all the songs quickly, and she works harder than anybody. "Breathe slowly and listen carefully," she always tells us.

We choose easy songs, and nobody gets angry about mistakes. After an hour, we have tea and cake. Last week Mrs Tam made a chocolate cake. It smelled wonderful, and it tasted even better.

Do you want to try? Come at seven this Thursday, and please don't be late. We stop singing at eight, because some children on the first floor go to bed early. And when you leave, please close the door quietly!

Fiona, Flat 805`,
    glossary: [
      ["ground floor", "tầng trệt"],
      ["forgets the words", "quên lời bài hát"],
      ["breathe", "thở, hít thở"],
      ["gets angry", "nổi giận, bực mình"],
      ["even better", "còn ngon hơn nữa"],
      ["first floor", "tầng hai, ngay trên tầng trệt (cách gọi của người Anh)"],
    ],
    questions: [
      mc("a2-n21-r1", "Fiona viết bài này để làm gì?", ["Tìm người dạy hát cho cả nhóm", "Rủ hàng xóm đến hát cùng nhóm", "Nhắc mọi người đừng hát to quá", "Mời cả tòa nhà đi nghe hòa nhạc"], 1, "Come and join us! ... Do you want to try? Come at seven this Thursday."),
      mc("a2-n21-r2", "Ông Định hát thế nào?", ["Hát to, nhưng hay quên lời", "Hát rất hay, nhưng hơi nhỏ", "Hát chậm hơn cả nhóm"], 0, "Mr Dinh sings very loudly, but he always forgets the words."),
      fill("a2-n21-r3", "Hoàn thành câu theo bài đọc: Mrs Tam learned all the songs ___.", ["quickly", "very quickly", "fast", "very fast"], "She learned all the songs quickly. Quickly tả cách học, đứng sau learned all the songs."),
      mc("a2-n21-r4", "Vì sao nhóm nghỉ hát lúc tám giờ?", ["Vì quán cà phê phải đóng cửa", "Vì bà Tâm muốn về nhà sớm", "Vì hát lâu quá thì ai cũng mệt", "Vì có trẻ con ở gần ngủ sớm"], 3, "We stop singing at eight, because some children on the first floor go to bed early."),
      mc("a2-n21-r5", "Người hát dở có nên đến nhóm này không?", ["Không, vì ở đây ai cũng hát rất hay", "Có, vì hát sai cũng không ai giận", "Có, nhưng phải học với bà Tâm trước"], 1, "Do you sing badly? Come and join us! Trong nhóm nobody sings perfectly, và nobody gets angry about mistakes."),
    ],
  }),
  task: task({
    prompt: "Bạn đi vắng một tuần và cho một người bạn nước ngoài ở nhờ nhà mình. Viết cho bạn ấy vài lời dặn, 6–8 câu (ít nhất 45 từ): việc gì cần làm và làm như thế nào (nhẹ tay, khẽ, cẩn thận…), rồi khen một chỗ ăn ngon gần nhà.",
    hints: [
      "Dặn làm việc gì thế nào: Close the door quietly. / Drive slowly in my street.",
      "Trạng từ đứng sau tân ngữ: open the window gently, không viết open gently the window.",
      "So sánh: more slowly, more carefully, nhưng faster, better.",
      "Khen món ăn bằng tính từ: It smells good. It tastes great.",
    ],
    model: "Hi Chris, welcome to my flat! Please close the front door quietly, because my neighbours go to bed early. The bathroom window is old, so open it gently. The shower gets hot very quickly, so be careful. Children often play in my street, so please drive slowly. There's a good café next door. The bread there smells wonderful, and they make coffee better than me! Thao",
    checklist: [
      "Có ít nhất 3 trạng từ đuôi -ly tả cách làm (quietly, gently, slowly...)",
      "Trạng từ đứng sau động từ và tân ngữ (close the door quietly)",
      "Có well hoặc better, không dùng good để tả cách làm",
      "Sau smell, taste, look dùng tính từ (smells good), không dùng -ly hay well",
      "Có lời chào ở đầu và tên bạn ở cuối",
    ],
    minWords: 45,
  }),
});
