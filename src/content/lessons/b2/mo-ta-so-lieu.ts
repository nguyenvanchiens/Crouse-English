import { A, B, correct, dialogue, ex, fill, free, lesson, listen, listenQ, mc, mistake, p, reading, reorder, say, summary, table, task, teacher, tip, word } from "../../builders";

export default lesson({
  slug: "mo-ta-so-lieu",
  title: "Mô tả số liệu và biểu đồ",
  minutes: 36,
  lecture: {
    title: "Động từ, danh từ chỉ xu hướng, trạng từ mức độ và giới từ đi với số liệu",
    blocks: [
      p("Báo cáo doanh số hằng tháng, bài thi IELTS Writing Task 1, buổi trình bày kết quả kinh doanh: ở đâu cũng phải **nói về con số**. Người Việt thường chỉ quen một chữ **increase** và nói **Sales increase ten per cent**, thiếu giới từ và sai thì. Muốn mô tả số liệu cho chuyên nghiệp, bạn cần bốn thứ: **từ chỉ xu hướng**, **từ chỉ mức độ**, **giới từ đi kèm con số** và **cách nói xấp xỉ**."),
      table(
        ["Xu hướng", "Động từ", "Danh từ"],
        ["Tăng", "rise, increase, grow, climb", "a rise, an increase, growth"],
        ["Giảm", "fall, drop, decrease, decline", "a fall, a drop, a decrease, a decline"],
        ["Đạt đỉnh", "peak (at)", "a peak"],
        ["Chững lại, đi ngang", "level off, remain stable", "(thường dùng động từ)"],
        ["Lên xuống thất thường", "fluctuate", "a fluctuation"],
      ),
      p("Có hai cách viết cùng một ý. Cách một: **động từ + trạng từ** (rose sharply). Cách hai: **There was / There has been + tính từ + danh từ** (a sharp rise). Dùng xen kẽ hai cách để bài viết không bị lặp."),
      ex("Sales rose sharply in March.", "Doanh số tăng mạnh vào tháng Ba.", "Rise là động từ bất quy tắc: rise, rose, risen."),
      ex("There was a sharp rise in sales in March.", "Doanh số có một đợt tăng mạnh vào tháng Ba.", "Sau danh từ rise dùng in để nói tăng cái gì: a rise in sales."),
      table(
        ["Mức độ", "Trạng từ (đi với động từ)", "Tính từ (đi với danh từ)"],
        ["Rất mạnh", "dramatically", "dramatic"],
        ["Mạnh, nhanh", "sharply", "sharp"],
        ["Đều đặn", "steadily", "steady"],
        ["Từ từ", "gradually", "gradual"],
        ["Nhẹ", "slightly", "slight"],
      ),
      mistake("Sales increased sharp last month.", "Sales increased sharply last month.", "Tiếng Việt nói “tăng mạnh”, chữ “mạnh” không đổi hình thức dù đứng sau động từ hay danh từ. Tiếng Anh thì bổ nghĩa cho động từ phải dùng trạng từ có đuôi -ly."),
      p("Giới từ là chỗ người Việt sai nhiều nhất, vì tiếng Việt chỉ nói “tăng mười phần trăm”, “tăng lên hai trăm”. Hãy phân biệt rõ: **by** là **mức thay đổi**, **to** là **con số sau khi thay đổi**, **from… to** là điểm đầu và điểm cuối, **of** đi sau danh từ, **at** là mức đứng tại một thời điểm."),
      table(
        ["Giới từ", "Dùng khi", "Ví dụ"],
        ["by", "lượng tăng hoặc giảm", "Prices rose by five per cent."],
        ["to", "con số đạt được sau khi thay đổi", "Prices rose to two hundred dollars."],
        ["from… to", "điểm đầu và điểm cuối", "Unemployment fell from eight to six per cent."],
        ["of", "sau danh từ chỉ sự thay đổi", "There was a rise of five per cent."],
        ["at", "mức tại một thời điểm, mức đỉnh", "Sales peaked at nine thousand units in July."],
      ),
      ex("The number of visitors fell by a third, to about two million.", "Lượng khách giảm một phần ba, xuống còn khoảng hai triệu.", "By a third là mức giảm, to about two million là con số còn lại. Một câu dùng được cả hai."),
      mistake("There was an increase by ten per cent.", "There was an increase of ten per cent.", "By đi với động từ (increased by). Khi đã đổi sang danh từ (an increase), phải dùng of."),
      mistake("Sales were risen in May.", "Sales rose in May.", "Tiếng Việt hay nói “doanh số được tăng lên” nên học trò dùng bị động. Rise và fall là nội động từ, không có dạng bị động. Nếu có người làm cho giá tăng, dùng raise: The company raised its prices."),
      p("Không phải lúc nào cũng cần con số chính xác. Người bản xứ rất hay dùng từ **xấp xỉ**: **about, around, roughly, approximately** (khoảng), **just over** (nhỉnh hơn một chút), **just under** (hụt một chút), **nearly, almost** (gần), **well over** (hơn hẳn). Khi nói về **tương lai của số liệu** (dự báo), dùng **be expected to / be likely to / be forecast to + V**: **Sales are expected to rise slightly next year.** Cách nói này cho thấy bạn đang dự đoán, không phải hứa chắc."),
      ex("Just under half of the staff said they preferred working from home.", "Gần một nửa (hụt một chút) số nhân viên nói họ thích làm việc ở nhà hơn.", "Just under half: khoảng bốn mươi tám, bốn mươi chín phần trăm."),
      tip("Chú ý trọng âm: danh từ **increase** nhấn âm đầu /ˈɪn.kriːs/, động từ **increase** nhấn âm sau /ɪnˈkriːs/. Và **per cent** /pə ˈsent/ nhấn vào **cent**, nhớ bật âm /t/ ở cuối."),
      teacher("Học trò của tôi thi IELTS, ai cũng thuộc mấy chục động từ tăng giảm, nhưng khi viết vẫn sai giới từ. Tôi luôn dặn: **viết xong một câu có con số, hãy hỏi lại con số đó là “mức thay đổi” hay “chỗ dừng lại”**. Mức thay đổi thì by, chỗ dừng lại thì to. Mỗi sáng mở một biểu đồ bất kỳ trên báo, giá xăng, tỷ giá, số ca bệnh, và nói to ba câu mô tả nó. Một tháng sau các bạn sẽ nói về số liệu trôi chảy như đọc bản tin."),
      summary(
        "Một ý có hai cách nói: động từ + trạng từ (rose sharply) hoặc There was + tính từ + danh từ (a sharp rise).",
        "Động từ đi với trạng từ đuôi -ly (increased sharply); danh từ đi với tính từ (a sharp increase).",
        "by là mức thay đổi, to là con số đạt được, from… to là điểm đầu và điểm cuối, of đi sau danh từ, at là mức tại một thời điểm.",
        "Rise và fall là nội động từ, không có bị động; ai đó làm cho cái gì tăng thì dùng raise.",
        "Xấp xỉ: about, roughly, just over, just under, nearly; dự báo: be expected to + V.",
      ),
    ],
  },
  words: [
    word("fluctuate", "/ˈflʌk.tʃu.eɪt/", "dao động, lên xuống thất thường", "Oil prices fluctuated throughout the year.", "fluc|tu|ate", 0, "Trọng âm ở âm tiết đầu: FLUC-tu-ate."),
    word("decline", "/dɪˈklaɪn/", "sự suy giảm; suy giảm", "There has been a steady decline in newspaper sales.", "de|cline", 1),
    word("peak", "/piːk/", "đạt đỉnh; đỉnh cao nhất", "Visitor numbers peaked at two million in August.", "peak", 0, "Bật âm /k/ ở cuối, nếu không sẽ nghe giống “pea”."),
    word("approximately", "/əˈprɒk.sɪ.mət.li/", "xấp xỉ, khoảng", "Approximately sixty per cent of users are under thirty.", "ap|prox|i|mate|ly", 1, "Trọng âm ở âm tiết thứ hai: ap-PROX-i-mate-ly."),
    word("proportion", "/prəˈpɔː.ʃən/", "tỷ lệ, phần", "A large proportion of our customers live in the south.", "pro|por|tion", 1),
    word("figure", "/ˈfɪɡ.ə/", "con số, số liệu", "The latest figures show a slight fall in unemployment.", "fig|ure", 0, "Đọc là /ˈfɪɡ.ə/, không đọc thành “phi-gơ-rơ”."),
    word("significant", "/sɪɡˈnɪf.ɪ.kənt/", "đáng kể", "There was a significant increase in online orders.", "sig|nif|i|cant", 1),
    word("gradual", "/ˈɡrædʒ.u.əl/", "dần dần, từ từ", "We expect a gradual recovery next year.", "grad|u|al", 0),
  ],
  exercises: [
    mc("b2-n10-1", "Profits fell ___ ten per cent, from two million to one point eight million dollars.", ["to", "by", "of", "at"], 1, "Mười phần trăm là mức giảm, nên dùng by. To đi với con số còn lại sau khi giảm."),
    mc("b2-n10-2", "There was a ___ increase in sales after the advertising campaign.", ["sharply", "sharpness", "sharp"], 2, "Trước danh từ increase phải là tính từ: a sharp increase."),
    fill("b2-n10-3", "Unemployment rose ___ five per cent in January to six per cent in June. (từ)", ["from"], "From… to: nêu điểm đầu và điểm cuối của sự thay đổi."),
    fill("b2-n10-4", "Sales ___ at twelve thousand units in August and then began to fall. (đạt đỉnh)", ["peaked"], "Peak at + con số: đạt đỉnh ở mức nào. Chuyện đã qua nên dùng quá khứ đơn."),
    reorder("b2-n10-5", "There was a slight fall in prices.", "There was + a + tính từ + danh từ + in + thứ thay đổi."),
    reorder("b2-n10-6", "The number of users rose to nine million.", "Rose to + con số: tăng lên đến mức nào."),
    listen("b2-n10-7", "Sales levelled off in the second half of the year.", ["Doanh số chững lại trong nửa cuối năm.", "Doanh số giảm mạnh trong nửa cuối năm.", "Doanh số tăng gấp đôi trong nửa cuối năm."], 0, "Level off: chững lại, đi ngang sau một thời gian tăng hoặc giảm."),
    listen("b2-n10-8", "Just over a third of the staff work from home.", ["Gần một phần ba số nhân viên làm việc ở nhà.", "Chỉ một phần ba số nhân viên đến văn phòng.", "Đúng một phần ba số nhân viên làm việc ở nhà.", "Nhỉnh hơn một phần ba số nhân viên làm việc ở nhà."], 3, "Just over: hơn một chút. Ngược lại là just under: hụt một chút."),
    correct("b2-n10-9", "Sales increased dramatic in the second quarter.", ["Sales increased dramatically in the second quarter."], "Bổ nghĩa cho động từ increased phải là trạng từ có đuôi -ly: dramatically. Tính từ dramatic chỉ đứng trước danh từ: a dramatic increase."),
    correct("b2-n10-10", "There was a rise by twelve per cent in online orders.", ["There was a rise of twelve per cent in online orders.", "There was a twelve per cent rise in online orders."], "Sau danh từ a rise dùng of để nêu mức thay đổi. By chỉ đi với động từ: Online orders rose by twelve per cent."),
    fill("b2-n10-11", "The price of rice remained ___ at around twenty thousand dong a kilo all year. (không thay đổi, ổn định)", ["stable", "steady", "constant", "unchanged", "flat"], "Remain + tính từ: remained stable / steady / constant / unchanged: giữ nguyên, không lên không xuống."),
    fill("b2-n10-12", "There was a gradual ___ in the number of visitors, from five hundred to eight hundred a day. (sự tăng lên)", ["increase", "rise", "growth"], "Sau a gradual cần một danh từ: a gradual increase / rise. Không dùng động từ increased."),
    correct("b2-n10-13", "The number of tourists have doubled since twenty twenty.", ["The number of tourists has doubled since twenty twenty."], "Chủ ngữ là the number (con số), số ít, nên dùng has. Đừng để danh từ tourists đứng gần làm bạn chia theo số nhiều. Ngược lại: A number of tourists have… (nhiều du khách)."),
    reorder("b2-n10-14", "The price of petrol has almost doubled.", "Almost đứng giữa has và V3: has almost doubled, nghĩa là tăng gần gấp đôi."),
  ],
  speaking: [
    say("Sales rose sharply in the first quarter.", "Doanh số tăng mạnh trong quý một."),
    say("There was a slight fall of two per cent in May.", "Tháng Năm có một đợt giảm nhẹ hai phần trăm."),
    say("The figure peaked at about nine thousand in July.", "Con số đạt đỉnh vào khoảng chín nghìn trong tháng Bảy."),
  ],
  freeSpeaking: free(
    "Think of a cost in your life that has changed over the last few years, such as rent, petrol or food. How has it changed?",
    "Mô tả sự thay đổi của một khoản chi trong cuộc sống của bạn qua vài năm: tăng hay giảm, bao nhiêu, vì sao, và dự báo sắp tới. Dùng từ chỉ xu hướng, by và to, từ xấp xỉ và be expected to.",
    "Over the last five years, the rent for flats in my area has risen steadily. In twenty twenty, a small flat cost about five million dong a month. Now the same flat costs roughly seven million, so the rent has gone up by around forty per cent. My salary has increased too, but only slightly. As a result, a much larger proportion of my income goes on rent. Prices are expected to keep rising next year, so I'm thinking of sharing a flat with a friend.",
  ),
  dialogue: dialogue(
    "Báo cáo doanh số quý hai",
    "Trong buổi họp đầu tuần, chị Clark, giám đốc kinh doanh người Anh, hỏi Minh, nhân viên phân tích, về số liệu bán hàng của quý vừa qua.",
    { A: "Chị Clark, giám đốc kinh doanh", B: "Minh, nhân viên phân tích" },
    A("So, Minh, how did our online sales do in the second quarter?", "Nào Minh, doanh số bán hàng trực tuyến quý hai của chúng ta thế nào?"),
    B("They rose steadily from April to June, by about fifteen per cent in total.", "Doanh số tăng đều từ tháng Tư đến tháng Sáu, tổng cộng khoảng mười lăm phần trăm."),
    A("That's good news. What about the shops?", "Tin tốt đấy. Còn các cửa hàng thì sao?"),
    B("Not so good, I'm afraid. There was a sharp fall in May, from nine thousand to just under seven thousand units.", "E là không tốt lắm. Tháng Năm có một đợt giảm mạnh, từ chín nghìn xuống còn chưa đến bảy nghìn sản phẩm."),
    A("Why was that?", "Sao lại thế?"),
    B("Mainly because of the heavy rain. Sales levelled off in June, though.", "Chủ yếu do mưa lớn. Tuy vậy, doanh số đã chững lại vào tháng Sáu."),
    A("And did the price increase affect our customers?", "Việc tăng giá có ảnh hưởng đến khách hàng không?"),
    B("Only slightly. We raised prices by three per cent, and demand dropped by roughly one per cent.", "Chỉ một chút thôi. Chúng ta tăng giá ba phần trăm, và nhu cầu giảm khoảng một phần trăm."),
    A("What's the forecast for the next quarter?", "Dự báo cho quý tới thế nào?"),
    B("Online sales are expected to peak at around twelve thousand units in September.", "Doanh số trực tuyến dự kiến sẽ đạt đỉnh vào khoảng mười hai nghìn sản phẩm trong tháng Chín."),
    A("Great. Please put those figures in a chart for Friday's meeting.", "Tốt lắm. Em đưa các số liệu đó vào biểu đồ cho buổi họp thứ Sáu nhé."),
    B("Sure. I'll send it to you by Thursday afternoon.", "Vâng. Em sẽ gửi chị trước chiều thứ Năm."),
  ),
  dialogueQuestions: [
    listenQ("b2-n10-d1", "What happened to sales in the shops in May?", "There was a sharp fall in May, from nine thousand to just under seven thousand units.", ["They rose steadily to nine thousand units.", "They fell slightly by seven hundred units.", "They levelled off at around seven thousand units.", "They fell sharply to just under seven thousand units."], 3, "A sharp fall… from nine thousand to just under seven thousand: giảm mạnh, xuống còn chưa đến bảy nghìn."),
    mc("b2-n10-d2", "According to Minh, what was the main reason for the fall?", ["The price increase", "Heavy rain", "Problems with the website", "Fewer shop staff"], 1, "Mainly because of the heavy rain. Việc tăng giá chỉ ảnh hưởng một chút."),
    mc("b2-n10-d3", "What can we infer about the price increase?", ["It caused most of the fall in shop sales.", "It did not seriously hurt demand.", "It will be cancelled next quarter.", "It made online sales fall."], 1, "Câu suy luận: giá tăng ba phần trăm mà nhu cầu chỉ giảm khoảng một phần trăm (Only slightly), và lý do chính của đợt giảm tháng Năm là mưa lớn. Vậy việc tăng giá không ảnh hưởng nhiều."),
  ],
  reading: reading({
    title: "Annual report extract: Lantern Leaf Coffee in 2025",
    text: `Lantern Leaf Coffee, a chain of forty cafés in Hanoi and Ho Chi Minh City, had a mixed year in 2025. Total revenue rose by eight per cent, to approximately 320 billion dong, but the figures behind this growth tell a more complicated story.

Sales in the cafés themselves were fairly flat. In the first quarter, the number of customers fluctuated between 210,000 and 240,000 a month, mainly because of the Lunar New Year holiday, when many regular customers leave the cities. Numbers then rose gradually during the spring and peaked at just over 260,000 in July, helped by a hot summer and a popular new range of iced drinks. However, there was a sharp fall in September and October, when heavy rain and flooding kept people at home. By December, monthly visits had recovered to around 245,000, roughly the same level as in December 2024. The chain also opened three new cafés during the year, all in new residential areas on the edge of Ho Chi Minh City.

A closer look at the menu shows how customer tastes are changing. Traditional drinks such as black coffee and coffee with condensed milk still accounted for around forty per cent of café sales, but this share has been falling slowly for three years. Tea-based drinks, by contrast, grew by almost a fifth and are especially popular with customers under twenty-five. Cold brew, introduced in only ten cafés in March, sold so well that it was available in all forty branches by the end of August.

The real growth came from online orders. Deliveries through food apps increased dramatically, from about 30,000 orders a month in January to nearly 75,000 in December. As a result, online sales now make up a significant proportion of the business: just under a quarter of total revenue, compared with only twelve per cent a year earlier.

This change has not been entirely positive. Delivery apps charge a commission of up to twenty-five per cent, so each online order is less profitable than a sale in a café. Profits therefore grew by only three per cent, far less than revenue.

Looking ahead, the company expects in-store sales to remain stable in 2026, while online orders are likely to continue rising, although probably more slowly. The management team is considering launching its own delivery app in order to reduce its dependence on the large platforms. A final decision is expected before the end of the first quarter, and investors will be watching closely.`,
    glossary: [
      ["revenue", "doanh thu"],
      ["flat", "đi ngang, hầu như không đổi"],
      ["range", "dòng sản phẩm"],
      ["recover", "phục hồi"],
      ["commission", "phí hoa hồng"],
      ["profitable", "có lãi"],
      ["dependence", "sự phụ thuộc"],
      ["condensed milk", "sữa đặc"],
    ],
    questions: [
      mc("b2-n10-r1", "What is the main point of the report?", ["The chain's growth in 2025 came mostly from online orders.", "The chain lost money in 2025 because of heavy rain and floods.", "The chain's customers now prefer iced drinks to hot drinks.", "The chain saved money by selling coffee through delivery apps."], 0, "Doanh thu tăng nhưng khách tại quán gần như đi ngang: The real growth came from online orders."),
      mc("b2-n10-r2", "What proportion of total revenue came from online sales at the end of 2025?", ["About twelve per cent", "Just under a quarter", "Just over two fifths", "Around eight per cent"], 1, "Just under a quarter of total revenue: hụt một chút so với hai mươi lăm phần trăm. Mười hai phần trăm là con số của năm trước."),
      fill("b2-n10-r3", "Café visits ___ at just over 260,000 in July. (đạt đỉnh)", ["peaked"], "Peak at + con số: đạt đỉnh ở mức nào; chuyện năm 2025 đã qua nên dùng quá khứ."),
      mc("b2-n10-r4", "Why might the company want its own delivery app?", ["To reach customers who dislike ordering online", "To be able to close some of its older cafés", "To stop paying high commissions to other apps", "To replace food apps that have stopped working"], 2, "Các ứng dụng giao đồ ăn thu phí đến hai mươi lăm phần trăm, và công ty muốn reduce its dependence on the large platforms."),
      mc("b2-n10-r5", "Which description best matches café visits from January to December 2025?", ["A steady rise from the start of the year to the end", "A dramatic fall in autumn with no recovery", "Almost no change at all from month to month", "Ups and downs, but no real growth over the year"], 3, "Lượng khách dao động, đạt đỉnh tháng Bảy, giảm mạnh tháng Chín, Mười rồi phục hồi về roughly the same level as in December 2024."),
    ],
  }),
  task: task({
    prompt: "Viết một bài báo cáo khoảng 140–180 từ mô tả tình hình của một quán cà phê trong sáu tháng đầu năm. Lượng khách: tháng Một khoảng 2.000 khách, tăng đều đến tháng Tư thì đạt đỉnh 3.000, tháng Năm giảm mạnh còn 2.400 vì sửa đường, tháng Sáu chững lại. Đơn mang đi: tăng từ khoảng 300 đơn mỗi tháng (tháng Một) lên 600 đơn (tháng Sáu). Dự báo tháng Bảy lượng khách tăng nhẹ.",
    hints: [
      "Mở bằng một câu giới thiệu: The chart shows…",
      "Dùng cả hai cách: động từ + trạng từ, và There was + tính từ + danh từ.",
      "Chú ý by (mức thay đổi) và to (con số đạt được); các tháng đã qua dùng thì quá khứ.",
      "Kết bằng một câu dự báo với be expected to.",
    ],
    model: "The charts show the number of customers at our café, and the number of takeaway orders, from January to June.\n\nIn January, we had about two thousand customers. The figure then rose steadily for three months and peaked at three thousand in April, helped by the warmer weather and our new menu. However, there was a sharp fall in May, when numbers dropped by six hundred, to two thousand four hundred. This was mainly because of roadworks outside the café, which made it difficult for customers to park. In June, the number of customers levelled off at just over two thousand four hundred.\n\nTakeaway orders, on the other hand, grew dramatically during the same period. They rose from roughly three hundred a month in January to six hundred in June, so they doubled in just six months. Takeaways now make up a significant proportion of our business.\n\nThe roadworks will finish at the end of June, so customer numbers are expected to rise slightly in July.",
    checklist: [
      "Có ít nhất ba từ chỉ xu hướng khác nhau (rise, fall, peak, level off…).",
      "Trạng từ đuôi -ly đi với động từ, tính từ đi với danh từ.",
      "Dùng đúng by và to, mỗi giới từ ít nhất một lần.",
      "Có ít nhất một từ xấp xỉ như about, just over, roughly.",
      "Không dùng bị động với rise hoặc fall.",
      "Có một câu dự báo với be expected to hoặc be likely to.",
    ],
    minWords: 140,
  }),
});
