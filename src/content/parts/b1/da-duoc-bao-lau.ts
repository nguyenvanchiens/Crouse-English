import { askCard, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["seem"], read: ["tiny", "whole", "textbook"] },
  talk: {
    // the talk turns from Hoa to her friend and Mark after line 4
    pieces: [
      { to: 4, ask: ["b1-2-d1", "b1-2-d2"] },
      { to: 12, ask: ["b1-2-d3"] },
    ],
    replies: [
      reply(
        "b1-2-p1",
        "How long have you been at this hotel?",
        ["Since Sunday. The food's wonderful!", "Until Friday. Then we're flying home.", "Yes, twice. We always come in June."],
        0,
        "Người kia hỏi: Bạn ở khách sạn này được bao lâu rồi? Hỏi từ lúc đến tới giờ thì đáp: Since Sunday. The food's wonderful! (Từ Chủ nhật. Đồ ăn ở đây tuyệt lắm!) Until Friday đáp cho câu hỏi bao giờ về, How long are you staying?, còn Yes, twice đáp cho câu hỏi Have you ever…?",
      ),
      reply(
        "b1-2-p2",
        "Hi! I haven't seen you for ages!",
        ["I'm thirty-two. And how old are you?", "It's been months! How have you been?", "Sorry, I don't know where she is."],
        1,
        "For ages là lâu lắm rồi, không phải tuổi tác: Chào bạn! Lâu lắm rồi mình không gặp bạn! Hãy hưởng ứng rồi hỏi thăm: It's been months! How have you been? (Mấy tháng rồi đấy! Dạo này bạn thế nào?) I'm thirty-two là nói tuổi, còn Sorry, I don't know where she is đáp cho người đang tìm ai đó.",
      ),
      reply(
        "b1-2-p3",
        "I've worked here for twenty years, and Friday's my last day.",
        ["Welcome! I hope you'll be happy here.", "Great! Then I'll see you on Monday.", "Really? We're all going to miss you!"],
        2,
        "Người kia báo tin: Tôi làm ở đây hai mươi năm rồi, và thứ Sáu là ngày cuối cùng. Hãy đáp: Really? We're all going to miss you! (Thật à? Mọi người sẽ nhớ bạn lắm!) Welcome! là lời chào người mới đến, còn Then I'll see you on Monday thì không hợp, vì thứ Hai người ấy đã nghỉ rồi.",
      ),
    ],
  },
  drill: { title: "Hiện tại hoàn thành, for và since" },
  read: {},
  own: {
    title: "Món đồ gắn bó với bạn",
    ask: [
      askCard(
        "KNOW THE BRIDE?",
        "Ở một đám cưới, bạn ngồi cạnh một người bạn của cô dâu. Hãy hỏi xem hai người quen nhau được bao lâu rồi.",
        [
          "How long have you known the bride?",
          "How long have you known her?",
          "How long have you known each other?",
          "How long have you two known each other?",
          "How long have you and the bride known each other?",
          "How long have you been friends?",
          "How long have you two been friends?",
          "How long have you been friends with the bride?",
          "How long have you been friends with her?",
        ],
        "Bạn quen cô dâu được bao lâu rồi?",
        "Since we were six. She still has my bicycle!",
        "Từ hồi sáu tuổi. Đến giờ cô ấy vẫn giữ cái xe đạp của tôi!",
      ),
      askCard(
        "THIS CAR?",
        "Một đồng nghiệp chở bạn về bằng chiếc ô tô rất cũ của anh ấy. Hãy hỏi xem anh ấy có chiếc xe này được bao lâu rồi.",
        [
          "How long have you had this car?",
          "How long have you had it?",
          "How long have you had your car?",
          "How long have you had the car?",
          "How long have you owned this car?",
          "How long have you owned it?",
          "How long have you driven this car?",
          "How long have you been driving this car?",
        ],
        "Anh có chiếc xe này được bao lâu rồi?",
        "For twenty-five years. It only stops when it rains!",
        "Hai mươi lăm năm rồi. Nó chỉ chết máy khi trời mưa thôi!",
      ),
    ],
    write: {
      prompt: "Ben, một đồng nghiệp người nước ngoài, đang viết một bài về những món đồ cũ mà mọi người vẫn giữ. Nghĩ đến một món đồ của bạn (cái túi, chiếc xe, chiếc đồng hồ…), rồi viết cho Ben một email: có lời chào, lời kết và đủ ba ý dưới đây.",
      points: ["Đó là món đồ gì, bạn có nó được bao lâu rồi", "Ai tặng bạn, hoặc bạn mua ở đâu, khi nào", "Vì sao bạn vẫn giữ nó"],
      model: "Hi Ben,\nI've had my watch for twelve years. My father gave it to me when I got my first job. I've worn it every day since then, and it has never stopped. It isn't expensive, but I've kept it because it makes me think of him.\nSee you at work,\nGiang",
      minWords: 30,
      help: [
        ["I've had my bike for", "Tôi có chiếc xe đạp này được…"],
        ["I've had this bag since", "Tôi có cái túi này từ…"],
        ["My mother gave it to me", "Mẹ tôi tặng tôi"],
        ["when I was at school.", "hồi tôi còn đi học."],
        ["a few years ago.", "cách đây mấy năm."],
        ["I bought it in", "Tôi mua nó ở… (hoặc năm…)"],
        ["I've used it every day", "Ngày nào tôi cũng dùng nó"],
        ["since then.", "từ đó đến nay."],
        ["It's old, but it still works.", "Nó cũ rồi nhưng vẫn dùng được."],
        ["I've kept it because", "Tôi vẫn giữ nó vì…"],
        ["it makes me think of", "nó làm tôi nhớ đến…"],
        ["See you at work,", "Hẹn gặp bạn ở chỗ làm,"],
      ],
    },
    check: [
      "Việc kéo dài đến bây giờ, bạn đã dùng have hoặc has và V3 chưa (I've had this bag for ten years, không viết I have this bag for ten years)?",
      "Khoảng thời gian đi với for, mốc thời gian đi với since: bạn đã chọn đúng chưa (for five years, since 2020, không viết since five years)?",
    ],
  },
});
