import { heard, mc } from "../builders";
import type { RealPassage } from "../types";

export const REAL_C1: Record<string, RealPassage> = {
  "noi-tu-nhien": {
    by: "nasa",
    title: "Có nên thử việc mới?",
    context: "Có nên thử nhận một việc mới trong một, hai năm không? Người dẫn chương trình Deana hỏi Nick và Andrew ở NASA.",
    lines: [
      heard("Deana", "Based on your experience, what advice would you offer to someone who's trying to decide if they want to engage in a developmental assignment?", "Từ kinh nghiệm của mình, hai anh khuyên gì với người đang phân vân có nên nhận một công việc để phát triển bản thân?"),
      heard("Nick", "I would say jump in with both feet.", "Tôi sẽ nói: cứ lao vào hết mình đi."),
      heard("Andrew", "Hear, hear, absolutely. I think learning and development is something that the agency absolutely prizes.", "Chuẩn, chuẩn luôn. Tôi nghĩ học hỏi và phát triển là điều mà cơ quan rất coi trọng."),
      heard("Andrew", "But you also need to be a self-advocate. You need to go after opportunities that you see.", "Nhưng bạn cũng phải biết tự lên tiếng cho mình. Thấy cơ hội thì phải theo đuổi."),
      heard("Andrew", "And I highly recommend poking your head out of your project work and looking around seeing what's available.", "Và tôi rất khuyên bạn ngẩng đầu lên khỏi dự án của mình, nhìn quanh xem có những gì."),
    ],
    pieces: [
      { to: 2, ask: ["c1-1-h1"] },
      { to: 5, ask: ["c1-1-h2"] },
    ],
    questions: [
      mc("c1-1-h1", "What is Nick's advice?", ["Think it over for a year.", "Go for it without holding back.", "Ask your boss to decide."], 1, "Jump in with both feet là lao vào hết mình, không do dự. Tiếng Việt không nói “bằng hai chân”, nên hãy học cả cụm."),
      mc("c1-1-h2", "What does Andrew say people must do for themselves?", ["Look for chances and speak up", "Finish every project first", "Wait until a post is offered"], 0, "Andrew nói You need to go after opportunities, và poking your head out of your project work: ngẩng đầu lên khỏi việc đang làm. Self-advocate là người biết tự lên tiếng cho mình."),
    ],
  },
  "tinh-luoc-va-thay-the": {
    by: "nasa",
    title: "Hai năm trôi vèo",
    context: "Nick là sếp, Andrew là phó của anh trong một công việc tạm một năm, rồi kéo dài thành hai năm.",
    lines: [
      heard("Nick", "But everything I expected from Andrew, I think he provided and more. He really shines in a leadership role.", "Mọi điều tôi mong ở Andrew, anh ấy đều làm được, và còn hơn thế. Anh ấy thật sự tỏa sáng ở vai trò lãnh đạo."),
      heard("Nick", "So yeah, I couldn't be more happy to have a deputy like Andrew.", "Nên tôi không thể vui hơn khi có một người phó như Andrew."),
      heard("Andrew", "And similarly, I was excited to stick around. It's probably been the highlight of my career.", "Tôi cũng vậy, tôi rất hào hứng được ở lại. Có lẽ đó là quãng đẹp nhất trong sự nghiệp của tôi."),
      heard("Nick", "It seemed like two years went by awful quick.", "Cảm giác như hai năm trôi qua nhanh kinh khủng."),
      heard("Andrew", "It did go awful quick.", "Nhanh kinh khủng thật."),
    ],
    pieces: [
      { to: 2, ask: ["c1-n02-h1"] },
      { to: 5, ask: ["c1-n02-h2"] },
    ],
    questions: [
      mc("c1-n02-h1", "How does Nick feel about working with Andrew?", ["As happy as he could be", "Less happy than he expected", "Happy, but with some doubts"], 0, "I couldn't be more happy là vui hết mức, không thể vui hơn. Câu có couldn't nhưng nghĩa rất tích cực. And more là và còn hơn thế: phần sau đã được lược đi."),
      mc("c1-n02-h2", "What is Andrew doing when he says “It did go awful quick”?", ["He corrects Nick.", "He changes the subject.", "He strongly agrees."], 2, "Did ở đây nhấn mạnh: đúng là nhanh thật. Andrew lặp lại lời Nick để tán thành. Awful quick là cách nói thân mật của awfully quickly."),
    ],
  },
  "tuong-lai-nang-cao": {
    by: "nasa",
    title: "Thời đáng làm kỹ sư",
    context: "Woody Hoburg nhớ lại một cảm giác hồi còn là sinh viên kỹ thuật. Giờ anh là phi hành gia, và NASA đang chuẩn bị trở lại Mặt Trăng.",
    lines: [
      heard("Woody", "I remember in college, I was a young engineer, and I remember this moment of sort of having a, feeling a bit sad that I didn't get to work on Apollo.", "Tôi nhớ hồi đại học. Tôi là một kỹ sư trẻ. Tôi nhớ có lúc thấy hơi buồn vì mình không được làm cho Apollo."),
      heard("Woody", "It just felt like, “Wow, that was, if there was a time to be an engineer, it was back when, when we were going to the Moon.”", "Cảm giác như là: “Chà, nếu có thời nào đáng làm kỹ sư thì đó là hồi người ta lên Mặt Trăng.”"),
      heard("Woody", "And I just think now I can work on the next generation of spaceflight, going back to the Moon, and we're doing it differently now than Apollo.", "Còn bây giờ tôi được góp sức vào thế hệ tiếp theo của các chuyến bay vũ trụ, trở lại Mặt Trăng, và lần này làm khác thời Apollo."),
      heard("Woody", "We're going to go back sustainably. We're going to learn so much more.", "Chúng tôi sẽ trở lại một cách bền vững. Chúng tôi sẽ học được nhiều hơn hẳn."),
      heard("Woody", "We're going to set up a permanent presence, sustainable presence there, and we're going to use it as a proving ground to go to Mars.", "Chúng tôi sẽ có mặt lâu dài, bền vững ở đó, và dùng nơi đó làm chỗ thử nghiệm để lên Sao Hỏa."),
    ],
    pieces: [
      { to: 2, ask: ["c1-n03-h1"] },
      { to: 5, ask: ["c1-n03-h2"] },
    ],
    questions: [
      mc("c1-n03-h1", "What made Woody sad when he was a student?", ["Choosing engineering", "Being born too late for Apollo", "Being turned down by NASA"], 1, "Woody nói feeling a bit sad that I didn't get to work on Apollo: buồn vì không kịp dự phần vào chương trình Apollo."),
      mc("c1-n03-h2", "According to Woody, how is the new plan different?", ["People will stay for the long term.", "Only robots will go.", "It will be quicker and cheaper."], 0, "Anh nói tới a permanent presence, sustainable presence: ở lại lâu dài. Mặt Trăng còn là a proving ground, nơi thử nghiệm trước khi lên Sao Hỏa. Be going to dùng cho kế hoạch đã định."),
    ],
  },
  "cau-tao-tu": {
    by: "nasa",
    title: "Không biết cũng có ích",
    context: "Anna McGowan, kỹ sư ở NASA, nói một điều nghe rất lạ: trong một nhóm nhiều ngành, sự thiếu hiểu biết lại có ích.",
    lines: [
      heard("Anna", "Now ignorance, why in the world would ignorance be useful?", "Còn sự thiếu hiểu biết, cớ làm sao mà sự thiếu hiểu biết lại có ích được?"),
      heard("Anna", "Well, the reason why it's inherent is because we can't know everything. We can't know what everybody else in the team knows.", "Nó vốn dĩ phải có, vì chúng ta không thể biết hết mọi thứ. Không thể biết những gì mọi người khác trong nhóm biết."),
      heard("Anna", "So, the reason why ignorance can become useful is people who don't know the other discipline,", "Nó trở nên có ích là vì những người không biết ngành kia"),
      heard("Anna", "they're going to ask some questions that will challenge long-held assumptions in another discipline, and that can spark an idea.", "sẽ hỏi những câu làm lung lay các điều ngành đó vẫn mặc nhiên cho là đúng, và từ đó có thể nảy ra ý mới."),
      heard("Anna", "That can enable a new thought, and some opportunities and new capabilities that you hadn't thought of before.", "Nhờ thế có thể có một suy nghĩ mới, những cơ hội và khả năng mới mà trước đó bạn chưa nghĩ tới."),
    ],
    pieces: [
      { to: 2, ask: ["c1-n04-h1"] },
      { to: 5, ask: ["c1-n04-h2"] },
    ],
    questions: [
      mc("c1-n04-h1", "Why does Anna call ignorance “inherent”?", ["Teams hide information.", "Each field uses its own language.", "Nobody can know everything."], 2, "Anna giải thích ngay sau đó: because we can't know everything. Inherent là vốn có, không tránh được. Ignorance là danh từ của ignorant (không biết), đừng nhầm với ignore (phớt lờ)."),
      mc("c1-n04-h2", "How can people from another field help?", ["Their questions shake old beliefs.", "They work faster than experts.", "They agree more easily."], 0, "Người ngoài ngành hỏi những câu will challenge long-held assumptions, và that can spark an idea. Assumption từ assume: điều cho là đúng mà không kiểm lại."),
    ],
  },
  "tu-de-nham-va-ngon-ngu-uoc-luong": {
    by: "nasa",
    title: "Bao lâu thì khỏe lại?",
    context: "Sau hơn một năm không trọng lượng, cơ thể Frank Rubio mất bao lâu để trở lại bình thường?",
    lines: [
      heard("Frank", "I was very fortunate that I actually adapted really quickly.", "Tôi may mắn là đã thích nghi rất nhanh."),
      heard("Frank", "And so within eight hours, I was feeling much better. And by 24 hours, I was almost feeling normal.", "Chưa đến tám tiếng tôi đã thấy khá hơn nhiều. Đến 24 tiếng thì gần như bình thường."),
      heard("Frank", "It takes about two weeks to start saying like, “Oh, okay, I'm back.”", "Phải khoảng hai tuần mới bắt đầu nói được: “À, ổn rồi, mình đã trở lại.”"),
      heard("Frank", "And honestly, at two months I thought I was fully functional and was 100%.", "Thật lòng thì lúc hai tháng, tôi tưởng mình đã hoàn toàn bình thường, đủ 100%."),
      heard("Frank", "But now looking back, you know, at the seven-month mark, the differences in strength and coordination is quite stark.", "Nhưng giờ nhìn lại, ở mốc bảy tháng, sức lực và khả năng phối hợp động tác khác hẳn, thấy rất rõ."),
      heard("Frank", "And so I think it really takes about six full months to get back to your normal self of what you were before flight.", "Nên tôi nghĩ phải mất chừng sáu tháng trọn mới trở lại đúng là mình như trước chuyến bay."),
    ],
    pieces: [
      { to: 3, ask: ["c1-n17-h1"] },
      { to: 6, ask: ["c1-n17-h2"] },
    ],
    questions: [
      mc("c1-n17-h1", "How did Frank feel one day after landing?", ["Completely normal", "Close to normal", "Worse than at first"], 1, "Frank nói by 24 hours, I was almost feeling normal: gần như bình thường. Within eight hours là trong vòng tám tiếng, by 24 hours là muộn nhất tới lúc đó."),
      mc("c1-n17-h2", "What did he realise later?", ["Two months had been enough.", "He had trained too hard too soon.", "Recovery had taken longer than he thought."], 2, "Lúc hai tháng anh tưởng mình đã 100%, nhưng ở mốc bảy tháng mới thấy khác biệt quite stark (rất rõ). Anh kết luận: about six full months."),
    ],
  },
  "dao-ngu-de-nhan-manh": {
    by: "nasa",
    title: "Kỷ niệm ngoài không gian",
    context: "Tracy Caldwell Dyson kể kỷ niệm đáng nhớ nhất trên trạm vũ trụ: đi bộ ngoài không gian.",
    lines: [
      heard("Tracy", "Although the reason I got to go outside was because something broke and we weren't expecting it and it was a bit of a critical component.", "Dù lý do tôi được ra ngoài là vì có thứ bị hỏng, không ai ngờ tới, mà đó lại là một bộ phận khá quan trọng."),
      heard("Tracy", "So all of that drama aside, that was one of my favorite memories.", "Gác chuyện gay cấn đó sang một bên, thì đấy là một trong những kỷ niệm tôi thích nhất."),
      heard("Tracy", "Not only the moment I realized I got to do them, but just being outside in that environment.", "Không chỉ khoảnh khắc biết mình được làm việc đó, mà cả việc được ở ngoài kia, trong môi trường ấy."),
      heard("Tracy", "I trained for so long to do one of those and I got to do three of them.", "Tôi tập rất lâu để làm được một lần, vậy mà được làm tới ba lần."),
      heard("Tracy", "And it was exciting because this was all very unexpected. It was a contingency spacewalk and it was time-critical.", "Và hồi hộp vì mọi thứ đều bất ngờ. Đó là một chuyến ra ngoài khẩn cấp, và phải làm gấp."),
    ],
    pieces: [
      { to: 1, ask: ["c1-2-h1"] },
      { to: 5, ask: ["c1-2-h2"] },
    ],
    questions: [
      mc("c1-2-h1", "Why did Tracy have to go outside?", ["To take photographs", "Because an important part had failed", "Because it was her turn"], 1, "Tracy nói something broke, và đó là a bit of a critical component. A bit of a … là cách nói nhẹ đi: thật ra bộ phận ấy rất quan trọng."),
      mc("c1-2-h2", "What does she say about her spacewalks?", ["She went out three times instead of once.", "She enjoyed the training more.", "She had plenty of time."], 0, "Chị nói I trained for so long to do one of those and I got to do three of them. Contingency là ngoài kế hoạch, time-critical là gấp, chậm là không kịp."),
    ],
  },
  "cau-che-va-nhan-manh": {
    by: "nasa",
    title: "Điều thật sự quan trọng",
    context: "Woody Hoburg, người tự nhận là hướng nội, nói mình đã học được gì về làm việc nhóm cho một chuyến bay dài.",
    lines: [
      heard("Woody", "But as I've tried to sort of take that to the next level with a really tight-knit team that I'm perhaps going to be in a long-duration mission with,", "Nhưng khi tôi cố tiến thêm một bậc, với một đội rất gắn bó mà có thể tôi sẽ cùng đi một chuyến dài,"),
      heard("Woody", "what I've learned is little things like the value of communication and catching early on little annoyances that I might have, and just being open with people about my feelings.", "điều tôi học được là những việc nhỏ, như giá trị của việc trao đổi, sớm nhận ra những bực mình lặt vặt, và cởi mở với mọi người về cảm xúc của mình."),
      heard("Woody", "For everyone, it's different, but I think on a long-duration mission, what's really key is that there are going to be issues that come up.", "Mỗi người mỗi khác, nhưng trong một chuyến dài, điều thật sự mấu chốt là thế nào cũng có chuyện nảy sinh."),
      heard("Woody", "There's going to be tensions. There's going to be conflict.", "Sẽ có căng thẳng. Sẽ có mâu thuẫn."),
      heard("Woody", "And so being able to surface that early and trust that everyone on the team wants to move past those things, I think that's just incredibly important.", "Nên nói ra được từ sớm, và tin rằng ai trong đội cũng muốn vượt qua, tôi nghĩ điều đó cực kỳ quan trọng."),
    ],
    pieces: [
      { to: 2, ask: ["c1-3-h1"] },
      { to: 5, ask: ["c1-3-h2"] },
    ],
    questions: [
      mc("c1-3-h1", "What did Woody learn to do?", ["Let small annoyances pass", "Speak up about small problems early", "Work more on his own"], 1, "Câu nhấn mạnh của anh là what I've learned is …: catching early on little annoyances và being open with people about my feelings."),
      mc("c1-3-h2", "What does he say about conflict on a long mission?", ["It will certainly happen.", "It can be avoided with training.", "It mostly comes from being tired."], 0, "Woody nói thẳng There's going to be conflict: thế nào cũng có. Việc cần làm là surface that early, tức là nói ra từ sớm."),
    ],
  },
  "dieu-kien-nang-cao": {
    by: "nasa",
    title: "Hai mươi năm hợp tác",
    context: "Người dẫn hỏi Tracy Caldwell Dyson xem sự hợp tác giữa các nước trên trạm vũ trụ đã thay đổi ra sao qua hai mươi năm.",
    lines: [
      heard("Tracy", "Oh, I tell you, I would have never seen it coming.", "Ôi, nói thật là tôi không đời nào ngờ được."),
      heard("Tracy", "If you had asked me when I first got here in 1998 and started, you know, working on the Space Station Program,", "Nếu có ai hỏi tôi hồi tôi mới tới đây năm 1998 và bắt đầu làm cho chương trình Trạm Vũ trụ,"),
      heard("Tracy", "I would have never predicted when I started here where we are today with cooperation and I would have missed the mark.", "thì tôi không đời nào đoán được sự hợp tác sẽ tới mức như ngày nay, và chắc tôi đã đoán trật."),
      heard("Tracy", "I've been delighted to see how far we've come in terms of cooperation, our communication, and I'll even go deeper and say what it's done to our character.", "Tôi rất vui khi thấy chúng tôi đã đi xa tới đâu về hợp tác, về trao đổi, và nói sâu hơn nữa, cả về việc nó đã thay đổi con người chúng tôi."),
    ],
    pieces: [
      { to: 3, ask: ["c1-n07-h1"] },
      { to: 4, ask: ["c1-n07-h2"] },
    ],
    questions: [
      mc("c1-n07-h1", "What would Tracy have said in 1998?", ["Something quite wrong", "Exactly what has happened", "Nothing at all"], 0, "Tracy nói If you had asked me …, I would have missed the mark: nếu hồi đó có ai hỏi thì chị đã đoán trật. Không ai hỏi cả, nên dùng điều kiện loại 3."),
      mc("c1-n07-h2", "How does she feel about the change?", ["Worried", "Not surprised", "Very pleased"], 2, "Chị nói I've been delighted to see how far we've come. How far we've come là đã tiến xa tới đâu, không phải quãng đường."),
    ],
  },
  "bang-thai-cach": {
    by: "nasa",
    title: "Lời khuyên khi lập nhóm",
    context: "Anna McGowan, kỹ sư ở NASA, nói với các trưởng nhóm về một điều dễ làm sai khi lập nhóm dự án.",
    lines: [
      heard("Anna", "The other suggestion I would give our leaders is to be careful not to replace experts with tools.", "Một lời khuyên nữa tôi muốn gửi tới các trưởng nhóm là cẩn thận, đừng lấy công cụ thay cho chuyên gia."),
      heard("Anna", "What I mean here is it's tempting when you're creating a project team to say, “You know what. I just want to buy the software tool that an expert would use in that area,”", "Ý tôi là, khi lập nhóm dự án, người ta dễ muốn nói: “Thôi, tôi chỉ cần mua phần mềm mà chuyên gia ngành đó hay dùng,”"),
      heard("Anna", "instead of actually getting the expert.", "thay vì mời chính chuyên gia."),
      heard("Anna", "But you know what they say, you know. A fool with a tool is still a fool.", "Nhưng người ta nói rồi đấy: kẻ khờ có công cụ trong tay thì vẫn là kẻ khờ."),
      heard("Anna", "So it's okay to have those tools, but you really want to make sure you have some of the disciplinary experts on your teams,", "Cho nên có những công cụ đó cũng được, nhưng bạn phải chắc là trong nhóm có cả chuyên gia của ngành,"),
      heard("Anna", "because they will understand when those tools won't work and when they will.", "vì họ hiểu lúc nào công cụ dùng được và lúc nào không."),
    ],
    pieces: [
      { to: 4, ask: ["c1-n08-h1"] },
      { to: 6, ask: ["c1-n08-h2"] },
    ],
    questions: [
      mc("c1-n08-h1", "What mistake does Anna warn leaders about?", ["Hiring too many experts", "Buying a program instead of finding a person", "Using old software"], 1, "Anna khuyên be careful not to replace experts with tools. Câu nói vần A fool with a tool is still a fool nhắc rằng công cụ không làm người ta giỏi lên."),
      mc("c1-n08-h2", "Why are experts still needed?", ["They work without expensive software.", "They can train the rest of the team.", "They know the limits of the tools."], 2, "Chuyên gia will understand when those tools won't work and when they will: biết lúc nào dùng được, lúc nào không."),
    ],
  },
  "lap-luan-va-phan-bien": {
    by: "nasa",
    title: "Không đo được thì sao?",
    context: "Có câu cửa miệng trong giới quản lý: “Không đo được thì không quản lý được.” Anna McGowan nghĩ gì về câu này?",
    lines: [
      heard("Anna", "This old mantra that says, you know, “If I can't measure it, I can't manage it,” that's just not true.", "Cái câu cửa miệng cũ kỹ “Không đo được thì không quản lý được” đơn giản là không đúng."),
      heard("Anna", "It's certainly easier if you've got numbers to quantify everything,", "Dĩ nhiên có con số để đo mọi thứ thì dễ hơn,"),
      heard("Anna", "but if there's benefits to be obtained, and something as crucial as greater risk recognition,", "nhưng nếu có những cái lợi có thể đạt được, mà lại hệ trọng như nhận ra rủi ro tốt hơn,"),
      heard("Anna", "and as crucial as understanding major interfaces in your system, which can literally make your system go from success to failure,", "hay quan trọng như hiểu những chỗ nối lớn trong hệ thống, thứ có thể khiến hệ thống từ thành công thành thất bại,"),
      heard("Anna", "it would be unwise to focus on just things that you can measure with numbers, right?", "thì chỉ chăm chăm vào những gì đo được bằng con số là không khôn ngoan, đúng không?"),
    ],
    pieces: [
      { to: 2, ask: ["c1-4-h1"] },
      { to: 5, ask: ["c1-4-h2"] },
    ],
    questions: [
      mc("c1-4-h1", "Which point does Anna accept?", ["The saying is completely right.", "Most leaders agree with the saying.", "Numbers make things easier."], 2, "Anna bác câu đó, nhưng vẫn nhượng bộ một điểm: It's certainly easier if you've got numbers, rồi mới phản bác bằng but. Nhận phần đúng của ý kia làm lập luận mạnh hơn."),
      mc("c1-4-h2", "What is her main point?", ["Important things can't always be counted.", "Risk is the hardest thing to manage.", "Systems fail without numbers."], 0, "Chị kết luận it would be unwise to focus on just things that you can measure with numbers. Unwise là cách nói lịch sự hơn của stupid."),
    ],
  },
  "dong-tu-tuong-thuat": {
    by: "nasa",
    title: "Máy tính trong một chiếc xe",
    context: "Anna McGowan kể lại một nghiên cứu về một hãng xe. Xe của họ lúc nào cũng có “n” chiếc máy tính.",
    lines: [
      heard("Anna", "They'd always had this “n” number of computers, and they just assumed that's what it took for that car to operate well.", "Lúc nào họ cũng dùng “n” chiếc máy tính, và họ mặc nhiên cho rằng xe muốn chạy tốt thì phải có chừng đó."),
      heard("Anna", "Well, after some time, they reorganized. And immediately after the reorganization, the next rendition of that car, without a significant change in requirements,", "Rồi ít lâu sau, họ tổ chức lại công ty. Ngay sau đó, đời xe tiếp theo, dù yêu cầu không thay đổi gì đáng kể,"),
      heard("Anna", "the new rendition of the car ended up having “z” number of computers.", "rốt cuộc lại có “z” chiếc máy tính."),
      heard("Anna", "And you're probably guessing where I'm going with this. “Z” is the same number of new organizational pieces that that company had.", "Chắc bạn đoán được tôi định nói gì rồi. “Z” đúng bằng số bộ phận mới của công ty đó."),
      heard("Anna", "So, the structure of the organization actually gets reflected right back into our engineered system.", "Vậy là cơ cấu của tổ chức in ngược trở lại vào chính thứ mà nó làm ra."),
    ],
    pieces: [
      { to: 1, ask: ["c1-n10-h1"] },
      { to: 5, ask: ["c1-n10-h2"] },
    ],
    questions: [
      mc("c1-n10-h1", "Why did the company use “n” computers?", ["The law required it.", "They never questioned that number.", "They had tested other numbers."], 1, "Anna kể they just assumed that's what it took: họ mặc nhiên cho là phải thế, chứ không kiểm lại. Assume khác với prove hay find."),
      mc("c1-n10-h2", "What does the study show?", ["New cars need more computers.", "Smaller teams build better cars.", "A product mirrors how its company is organised."], 2, "Số máy tính mới đúng bằng số bộ phận mới, nên the structure of the organization actually gets reflected right back into our engineered system."),
    ],
  },
  "bi-dong-nang-cao": {
    by: "nasa",
    title: "Ngày con tàu bốc cháy",
    context: "Jon Olansen kể về Morpheus, con tàu thử nghiệm của nhóm anh. Chuyến bay hôm đó được phát trực tiếp cho hàng nghìn người.",
    lines: [
      heard("Jon", "We had a failure that caused our vehicle to crash and burn. Two years of work and it could have been all for naught.", "Có trục trặc khiến con tàu rơi và bốc cháy. Hai năm trời làm việc, suýt nữa thì đổ sông đổ biển."),
      heard("Jon", "So, we gathered at the crash site that day. I pulled the team around and talked to the team, told them that we were not done.", "Hôm đó chúng tôi tụ lại ở chỗ tàu rơi. Tôi gọi cả nhóm lại, nói chuyện, bảo họ rằng chúng ta chưa xong đâu."),
      heard("Jon", "We would persevere. We would pick up the pieces and come back to fly again. We had management's backing.", "Chúng ta sẽ kiên trì. Sẽ nhặt lại từng mảnh và quay lại bay tiếp. Cấp trên ủng hộ chúng ta."),
      heard("Jon", "In another seven months, we did rebuild the Morpheus vehicle. And between the two vehicles, we flew a total of 63 times, including 13 fully successful free flights over the Shuttle Landing Facility at KSC.", "Bảy tháng sau, chúng tôi dựng lại được Morpheus. Tính cả hai con tàu thì đã bay tổng cộng 63 lần, trong đó có 13 chuyến bay tự do thành công trọn vẹn, trên đường băng của tàu con thoi ở Trung tâm Vũ trụ Kennedy (KSC)."),
    ],
    pieces: [
      { to: 3, ask: ["c1-n11-h1"] },
      { to: 4, ask: ["c1-n11-h2"] },
    ],
    questions: [
      mc("c1-n11-h1", "What did Jon tell his team at the crash site?", ["That the project was over", "That someone had to pay for it", "That they would try again"], 2, "Jon told them that we were not done. We would pick up the pieces and come back to fly again. Pick up the pieces vừa là nhặt mảnh vỡ, vừa là gượng dậy sau thất bại."),
      mc("c1-n11-h2", "What had they done after another seven months?", ["Built the vehicle again", "Bought a new vehicle", "Moved to another project"], 0, "Jon nói we did rebuild the Morpheus vehicle. Did nhấn mạnh: đúng là đã dựng lại được. All for naught ở đầu đoạn là công cốc, và cuối cùng thì không phải thế."),
    ],
  },
  "menh-de-quan-he-nang-cao": {
    by: "nasa",
    title: "Nhìn từ ô cửa kính",
    context: "Tracy Caldwell Dyson ngồi ở cupola, khoang có cửa kính nhìn ra ngoài của trạm vũ trụ, và ngắm Trái Đất.",
    lines: [
      heard("Tracy", "But when you're nestled there, and you, in a 90-minute period, as you go from sunset to sunset,", "Nhưng khi bạn thu mình ở đó, trong 90 phút đi từ hoàng hôn này tới hoàng hôn kia,"),
      heard("Tracy", "you're mesmerized by the fantastic view you have, the extraordinary view you have of the Earth and the stars and the Moon,", "bạn như bị thôi miên bởi khung cảnh tuyệt vời, khung cảnh phi thường của Trái Đất, các vì sao và Mặt Trăng,"),
      heard("Tracy", "but then your gaze lands on the space station itself.", "nhưng rồi ánh mắt bạn dừng lại ở chính trạm vũ trụ."),
      heard("Tracy", "And you can't help to be captivated by that alone for everything it is — not just the metal and the cables and the gears and everything that's making it run.", "Và chỉ riêng nó thôi cũng đủ làm bạn say mê, vì tất cả những gì làm nên nó: không chỉ là kim loại, dây cáp, bánh răng và mọi thứ giúp nó chạy."),
      heard("Tracy", "But when you realize the people and the hands that touched it from those who designed it, those who built it to those who are sitting in Mission Control right now commanding to it.", "Mà còn là khi bạn nhận ra những con người, những bàn tay đã chạm vào nó: từ những người thiết kế, những người xây dựng, tới những người lúc này đang ngồi ở trung tâm điều khiển ra lệnh cho nó."),
    ],
    pieces: [
      { to: 3, ask: ["c1-n12-h1"] },
      { to: 5, ask: ["c1-n12-h2"] },
    ],
    questions: [
      mc("c1-n12-h1", "What catches Tracy's eye after the Earth and the stars?", ["The space station itself", "A passing spacecraft", "Her own reflection"], 0, "Tracy nói then your gaze lands on the space station itself. Itself nhấn mạnh: chính cái trạm. Lands on (hạ xuống) ở đây nghĩa là ánh mắt dừng lại ở một chỗ."),
      mc("c1-n12-h2", "What moves her most about the station?", ["Its size and speed", "All the people behind it", "The noise of the machines"], 1, "Chị nói when you realize the people and the hands that touched it, rồi kể ra bằng ba mệnh đề quan hệ: those who designed it, those who built it và those who are sitting in Mission Control."),
    ],
  },
  "ngon-ngu-tinh-te": {
    by: "nasa",
    title: "Góp ý mà không làm ai buồn",
    context: "Johel, chuyên gia kể chuyện, góp ý cho Jon và Jenny về câu chuyện hai người vừa kể. Để ý anh nói giảm ra sao.",
    lines: [
      heard("Johel", "I just want to end my observations here with a few other things that I wanted them to consider.", "Tôi xin kết phần nhận xét bằng vài điều nữa tôi muốn hai bạn ấy cân nhắc."),
      heard("Johel", "I think that maybe one thing that they could consider for next time is maybe having a shorter story or consider the overall length of the story.", "Tôi nghĩ có lẽ lần sau hai bạn ấy có thể cân nhắc kể một câu chuyện ngắn hơn, hoặc để ý tới độ dài chung của câu chuyện."),
      heard("Johel", "There were a lot of parts that were moving in the story, but that also added to the complexity of the story.", "Trong chuyện có nhiều phần diễn biến cùng lúc, nhưng điều đó cũng làm câu chuyện thêm phức tạp."),
      heard("Jenny", "So, a couple of the takeaways, Johel, that I got right away from your feedback were that we went a little too long and overcomplicated it.", "Johel này, vài điều tôi rút ra ngay từ góp ý của anh là chúng tôi kể hơi dài quá, và làm nó rắc rối lên."),
    ],
    pieces: [
      { to: 2, ask: ["c1-5-h1"] },
      { to: 4, ask: ["c1-5-h2"] },
    ],
    questions: [
      mc("c1-5-h1", "What does Johel really mean?", ["The story was too long.", "The story was too short.", "The story needed more examples."], 0, "Johel rào trước đón sau: I think that maybe one thing that they could consider …. Bỏ các từ giảm nhẹ đi thì ý là: chuyện dài quá."),
      mc("c1-5-h2", "How does Jenny put the same message?", ["She makes it sound even softer.", "She turns it into a joke.", "She says it much more directly."], 2, "Jenny nói thẳng we went a little too long and overcomplicated it. Tự nói về mình thì không cần giảm nhẹ nhiều như khi góp ý cho người khác. Takeaway là điều rút ra."),
    ],
  },
  "van-phong-hoc-thuat": {
    by: "nasa",
    title: "Nghiên cứu nói gì?",
    context: "Điều gì khó nhất khi nhiều ngành làm chung một dự án? Anna McGowan dẫn kết quả nghiên cứu.",
    lines: [
      heard("Anna", "Research on actual engineering organizations, including NASA, has shown that some of the biggest challenges of working across disciplines", "Nghiên cứu về các tổ chức kỹ thuật có thật, gồm cả NASA, cho thấy những khó khăn lớn nhất khi làm việc liên ngành"),
      heard("Anna", "are surprisingly not mostly related to engineering or mechanical or hardware and software issues.", "bất ngờ thay, phần lớn lại không nằm ở chuyện kỹ thuật, cơ khí, phần cứng hay phần mềm."),
      heard("Anna", "But the research really has shown that the things that make even a bigger challenge for the research and engineering and operations leader are really related to three main areas.", "Mà nghiên cứu cho thấy những thứ còn khó hơn với người lãnh đạo nghiên cứu, kỹ thuật và vận hành thuộc về ba mảng chính."),
      heard("Anna", "One is cognitive, how we think about things; social, how the teams and organizations are interacting;", "Một là nhận thức, tức là cách chúng ta nghĩ về sự việc; hai là xã hội, tức là các nhóm và tổ chức tương tác với nhau thế nào;"),
      heard("Anna", "and then organizational, how we're structured and incentivized.", "rồi tới tổ chức, tức là chúng ta được sắp xếp và khuyến khích ra sao."),
    ],
    pieces: [
      { to: 2, ask: ["c1-6-h1"] },
      { to: 5, ask: ["c1-6-h2"] },
    ],
    questions: [
      mc("c1-6-h1", "What is surprising about the research?", ["NASA was not included.", "Technical problems are not the hardest part.", "Nobody had studied it before."], 1, "Anna nói surprisingly not mostly related to engineering …: trái với điều người ta tưởng, khó nhất không phải là kỹ thuật."),
      mc("c1-6-h2", "Which of these is one of the three areas?", ["How much time the team is given", "How well the tools work together", "The way people think about a problem"], 2, "Ba mảng là cognitive (how we think about things), social và organizational. Mỗi thuật ngữ được giải thích ngay bằng một mệnh đề how …, một cách viết rất học thuật."),
    ],
  },
  "trang-tu-binh-luan": {
    by: "nasa",
    title: "Vừa học vừa trực cứu nạn",
    context: "Hồi học tiến sĩ, Woody Hoburg vừa làm nghiên cứu vừa trực trong đội cứu nạn ở Yosemite. Làm sao kham được cả hai?",
    lines: [
      heard("Woody", "I, uh, served for a few seasons on the Yosemite Search and Rescue team while I was in grad school. So, it's a seasonal position.", "Tôi làm vài mùa trong Đội Tìm kiếm Cứu nạn Yosemite khi đang học cao học. Đó là việc theo mùa."),
      heard("Woody", "I was doing grad school and computer science at UC Berkeley, and I was spending summers out in Yosemite doing search and rescue.", "Tôi học cao học ngành khoa học máy tính ở Đại học Berkeley, còn mùa hè thì ở Yosemite làm cứu nạn."),
      heard("Woody", "Luckily, my research at the time was mostly software development. So, I was able to – it was very portable.", "May là nghiên cứu của tôi hồi đó chủ yếu là viết phần mềm. Nên tôi có thể… nó rất dễ mang theo."),
      heard("Woody", "I could work on my laptop and do my grad school research while sitting in the SAR cache and awaiting any calls, and then going out on those calls when they came in.", "Tôi làm trên máy tính xách tay, vừa làm nghiên cứu vừa ngồi ở kho của đội chờ báo tin, rồi có tin thì lên đường."),
    ],
    pieces: [
      { to: 2, ask: ["c1-n15-h1"] },
      { to: 4, ask: ["c1-n15-h2"] },
    ],
    questions: [
      mc("c1-n15-h1", "When did Woody work in Yosemite?", ["At weekends", "In the summer", "All year round"], 1, "Woody nói it's a seasonal position và I was spending summers out in Yosemite: việc theo mùa, vào mùa hè."),
      mc("c1-n15-h2", "Why was he lucky?", ["He could do his research anywhere.", "There were very few accidents.", "His professor paid for the trips."], 0, "Luckily đứng đầu câu cho biết anh nghĩ gì về cả câu: may là nghiên cứu của anh was very portable, chỉ cần một chiếc máy tính xách tay."),
    ],
  },
  "viet-luan-va-tom-tat": {
    by: "nasa",
    title: "Kể chuyện như viết bài luận",
    context: "Jenny giải thích vì sao câu chuyện của mình dài thế, bằng cách so với việc viết một bài luận. Johel trả lời.",
    lines: [
      heard("Jenny", "And so part of how the story got more content in it is, you know, just like when you learn to write an essay", "Câu chuyện dài ra một phần cũng giống như khi bạn học viết một bài luận,"),
      heard("Jenny", "and you have a topic sentence and you have supporting material,", "bạn có câu chủ đề và có các ý bổ trợ,"),
      heard("Jenny", "and so I think that was part of how we went about it was to try to provide multiple examples for each of the type of themes that we were covering.", "nên tôi nghĩ chúng tôi cũng làm vậy: cố đưa nhiều ví dụ cho mỗi chủ đề mình nói tới."),
      heard("Jenny", "but it sounds like what you're saying, though, from a receiving side, we would still be better off by breaking those into separate chunks", "nhưng theo ý anh thì với người nghe, chúng tôi vẫn nên tách chúng thành từng khúc riêng,"),
      heard("Jenny", "and then bringing them back together at the end.", "rồi cuối cùng gom lại."),
      heard("Johel", "Yes, Jenny, you're right. That makes a lot of sense.", "Đúng vậy, Jenny. Nói thế rất có lý."),
      heard("Johel", "It's better to chunk the stories, and then in the end you give a summary of the points that you were trying to make with each one of them.", "Nên chia nhỏ các câu chuyện, rồi cuối cùng tóm lại những ý bạn muốn nói qua từng chuyện."),
    ],
    pieces: [
      { to: 3, ask: ["c1-n16-h1"] },
      { to: 7, ask: ["c1-n16-h2"] },
    ],
    questions: [
      mc("c1-n16-h1", "Why did the story become so long?", ["They gave several examples for every theme.", "They forgot the main idea.", "They had no time to prepare."], 0, "Jenny kể cách họ làm là to try to provide multiple examples for each of the type of themes, như bài luận có topic sentence (câu chủ đề) và supporting material (ý bổ trợ)."),
      mc("c1-n16-h2", "What does Johel think should come at the end?", ["A new example", "A question for the audience", "A short summary of the main points"], 2, "Johel nói in the end you give a summary of the points that you were trying to make. To chunk là chia thành từng khúc nhỏ."),
    ],
  },
};
