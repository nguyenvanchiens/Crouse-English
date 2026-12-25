import { askCard, parts, reply } from "../../builders";

export default parts({
  words: { talk: ["anybody"], read: ["order", "manager", "lift"] },
  talk: {
    // what d3 explains about the birthday cake is the answer of d2, so d2 is asked first and both wait for the end
    pieces: [
      { to: 6, ask: ["a2-n20-d1"] },
      { to: 14, ask: ["a2-n20-d2", "a2-n20-d3"] },
    ],
    replies: [
      reply(
        "a2-n20-p1",
        "Why didn't you call me last night?",
        ["Yes, I'll call you this evening.", "Sorry, I can't come tonight. I'm busy.", "Sorry, I couldn't find your number."],
        2,
        "Người kia hỏi: Sao tối qua bạn không gọi cho mình? Hãy nêu lý do: Sorry, I couldn't find your number. (Xin lỗi, mình không tìm thấy số của bạn.) Yes, I'll call you this evening là chuyện sắp tới, còn Sorry, I can't come tonight là lời từ chối khi được rủ đi chơi.",
      ),
      reply(
        "a2-n20-p2",
        "Did you have to wait a long time?",
        ["Yes, almost two hours!", "Yes, I have to go now.", "No, I can't wait here."],
        0,
        "Did you have to…? hỏi việc đã phải làm: Bạn có phải đợi lâu không? Đáp: Yes, almost two hours! (Có, gần hai tiếng liền!) I have to go now (mình phải đi đây) và I can't wait here (mình không đợi ở đây được) đều là chuyện lúc này.",
      ),
      reply(
        "a2-n20-p3",
        "Is there anything to eat in the fridge?",
        ["No, nobody. Everyone's at work.", "No, nothing. Let's go out for dinner.", "No, nowhere. All the hotels are full."],
        1,
        "Câu hỏi là: Trong tủ lạnh có gì ăn không? Hỏi anything thì đáp nothing: No, nothing. Let's go out for dinner. (Không có gì cả. Mình ra ngoài ăn tối đi.) Nobody (không có ai) dùng cho người, còn nowhere (không có chỗ nào) dùng cho nơi chốn.",
      ),
    ],
  },
  drill: { title: "Could, had to và nothing" },
  read: {},
  own: {
    title: "Tuần vừa rồi của bạn",
    ask: [
      askCard(
        "KEYS?",
        "Thứ Sáu tuần trước, Sarah bị mất chìa khóa nhà. Sáng nay, bạn gặp lại cô ấy ở văn phòng. Hãy hỏi xem cô ấy có tìm được không.",
        [
          "Were you able to find your keys?",
          "Were you able to find them?",
          "Were you able to find your house keys?",
          "Were you able to find the keys?",
          "Did you find your keys?",
          "Did you find them?",
          "Did you find your house keys?",
          "Did you find the keys?",
          "Have you found your keys?",
          "Have you found them?",
          "Have you found your keys yet?",
        ],
        "Bạn có tìm được chìa khóa không?",
        "Yes! They were in the fridge, next to the milk!",
        "Có! Hóa ra nó nằm trong tủ lạnh, ngay cạnh hộp sữa!",
      ),
      askCard(
        "WORK YESTERDAY?",
        "Hôm nay mới thứ Hai mà Sarah trông rất mệt. Hãy hỏi xem hôm qua cô ấy có phải đi làm không.",
        [
          "Did you have to work yesterday?",
          "Did you have to go to work yesterday?",
          "Did you have to come to work yesterday?",
          "Did you have to work on Sunday?",
          "Did you have to go to work on Sunday?",
          "Did you work yesterday?",
          "Did you go to work yesterday?",
          "Did you work on Sunday?",
        ],
        "Hôm qua bạn có phải đi làm không?",
        "No, I didn't. But I had to wash the dog. Twice!",
        "Không. Nhưng mình phải tắm cho con chó. Hai lần liền!",
      ),
    ],
    write: {
      prompt: "George, một người bạn nước ngoài, nhắn tin hỏi bạn: “How was your week?” Viết tin nhắn kể cho George nghe về tuần vừa rồi: có lời chào, lời kết và đủ ba ý dưới đây.",
      points: ["Một việc bạn đã phải làm", "Một việc bạn không làm được, vì sao", "Một việc bạn đã làm được"],
      model: "Hi George!\nIt was a busy week! I had to work late on Tuesday and Thursday. I couldn't see my friends because I was too tired. But I was able to visit my parents on Sunday. What about you?\nHave a good week!\nKien",
      minWords: 25,
      help: [
        ["It was a busy week!", "Tuần vừa rồi bận lắm!"],
        ["I had to work late.", "Tôi phải làm việc muộn."],
        ["I had to clean the house.", "Tôi phải dọn nhà."],
        ["I couldn't go out", "Tôi không ra ngoài được"],
        ["I couldn't sleep well", "Tôi không ngủ ngon được"],
        ["because I was ill", "vì tôi bị ốm"],
        ["because it rained a lot", "vì trời mưa nhiều"],
        ["But I was able to", "Nhưng tôi đã … được"],
        ["finish my work", "làm xong việc"],
        ["see my friends", "gặp bạn bè"],
        ["on Saturday evening", "vào tối thứ Bảy"],
        ["Have a good week!", "Chúc bạn một tuần vui vẻ!"],
      ],
    },
    check: [
      "Việc đã phải làm, bạn đã viết là had to chưa (I had to work late, không viết I must work late)?",
      "Sau had to, couldn't, was able to đã là động từ nguyên mẫu chưa (couldn't go, không viết couldn't went)?",
    ],
  },
});
