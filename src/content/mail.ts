/**
 * The farm's mailbox: one short letter a day, in English, from the people of the game: the team at the dev office
 * (work messages a developer really gets: a code review, a bug, a moved demo, a server going down), the villagers
 * and the farm's customers. Each comes with its Vietnamese, one phrase worth keeping, and an optional question on
 * what it says: opening the letter pays its small gift, a right answer a little more. Nothing waits on the answer.
 */

export interface Letter {
  id: string;
  from: string;
  /** who they are, in a word or two (English, then Vietnamese) */
  role: { en: string; vi: string };
  subject: string;
  en: string;
  vi: string;
  /** one phrase from the letter worth keeping */
  phrase: { en: string; vi: string };
  /** a question on the letter: three answers, the right one by index */
  q: { en: string; vi: string; options: [string, string, string]; answer: 0 | 1 | 2 };
}

/** what a letter pays: its gift on opening, and more for the right answer */
export const MAIL = { gift: 8, answer: 6 } as const;

export const LETTERS: Letter[] = [
  {
    id: "welcome",
    from: "Anna",
    role: { en: "Team lead", vi: "trưởng nhóm" },
    subject: "Welcome to the team!",
    en: "Hi! Welcome to the team. Tomorrow we have our stand-up at 9:30, so please join a few minutes early. Don't worry if your English isn't perfect yet: just say what you did yesterday and what you'll do today. See you there!",
    vi: "Chào bạn! Chào mừng bạn vào nhóm. Ngày mai có buổi stand-up lúc 9:30, nên bạn vào sớm vài phút nhé. Đừng lo nếu tiếng Anh chưa hoàn hảo: chỉ cần nói hôm qua bạn làm gì và hôm nay sẽ làm gì. Hẹn gặp bạn!",
    phrase: { en: "join a few minutes early", vi: "vào sớm vài phút" },
    q: { en: "What time is the stand-up?", vi: "Buổi stand-up lúc mấy giờ?", options: ["9:00", "9:30", "10:30"], answer: 1 },
  },
  {
    id: "review",
    from: "Minh",
    role: { en: "Developer", vi: "lập trình viên" },
    subject: "Quick review?",
    en: "Hey, could you take a look at my pull request when you have a moment? It's a small fix for the login page. I'm not sure about the variable names, so any comments are welcome. No rush: the end of the day is fine.",
    vi: "Này, khi rảnh bạn xem giúp pull request của mình nhé? Đó là một bản sửa nhỏ cho trang đăng nhập. Mình chưa chắc về tên biến, nên góp ý gì cũng được. Không gấp đâu: cuối ngày cũng được.",
    phrase: { en: "Could you take a look at…?", vi: "Bạn xem giúp … được không?" },
    q: { en: "What does Minh want?", vi: "Minh muốn gì?", options: ["A review of his pull request", "A new login page", "Help with lunch"], answer: 0 },
  },
  {
    id: "bug",
    from: "Tom",
    role: { en: "QA tester", vi: "kiểm thử" },
    subject: "Bug on the checkout page",
    en: "Hi, I found a bug on the checkout page. When I click \"Pay\" twice, the order is created two times. It happens on Chrome and Safari. I've attached a screenshot. Could you check it before the release on Friday?",
    vi: "Chào bạn, mình tìm thấy một lỗi ở trang thanh toán. Khi bấm \"Pay\" hai lần, đơn hàng bị tạo hai lần. Lỗi xảy ra trên Chrome và Safari. Mình đã đính kèm ảnh chụp màn hình. Bạn kiểm tra giúp trước bản phát hành thứ Sáu nhé?",
    phrase: { en: "It happens on…", vi: "Lỗi xảy ra trên…" },
    q: { en: "When does the bug happen?", vi: "Lỗi xảy ra khi nào?", options: ["When the page is slow", "When you click Pay twice", "Only on Safari"], answer: 1 },
  },
  {
    id: "demo",
    from: "Sarah",
    role: { en: "Product manager", vi: "quản lý sản phẩm" },
    subject: "Demo moved to Wednesday",
    en: "Hi team, quick update: the client asked us to move the demo from Thursday to Wednesday afternoon. I know it's one day earlier, so let me know if anything is blocking you. We can cut small features if we need to.",
    vi: "Chào cả nhóm, cập nhật nhanh: khách hàng nhờ dời buổi demo từ thứ Năm sang chiều thứ Tư. Mình biết là sớm hơn một ngày, nên có gì cản trở thì báo mình nhé. Nếu cần, mình có thể bỏ bớt vài tính năng nhỏ.",
    phrase: { en: "let me know if anything is blocking you", vi: "có gì cản trở thì báo mình" },
    q: { en: "When is the demo now?", vi: "Giờ buổi demo là khi nào?", options: ["Thursday morning", "Wednesday afternoon", "Friday"], answer: 1 },
  },
  {
    id: "search",
    from: "David",
    role: { en: "Client", vi: "khách hàng" },
    subject: "Thanks, and one request",
    en: "Dear team, thank you for the great work last sprint. Our users love the new search. One small request: could the results show the newest items first? Please tell me how long this would take. Best regards, David",
    vi: "Gửi cả nhóm, cảm ơn các bạn vì sprint vừa rồi làm rất tốt. Người dùng của chúng tôi rất thích tính năng tìm kiếm mới. Một đề nghị nhỏ: kết quả có thể hiện mục mới nhất trước được không? Hãy cho tôi biết việc này mất bao lâu. Trân trọng, David",
    phrase: { en: "how long this would take", vi: "việc này mất bao lâu" },
    q: { en: "What does David want to change?", vi: "David muốn đổi gì?", options: ["The colour of the page", "The order of the search results", "The price"], answer: 1 },
  },
  {
    id: "design",
    from: "Linh",
    role: { en: "Designer", vi: "thiết kế" },
    subject: "New settings screen",
    en: "Hi! I've finished the new design for the settings screen. The buttons are bigger now, and the colours are easier to read. Could you tell me if anything is hard to build? I'm happy to change it.",
    vi: "Chào bạn! Mình đã làm xong thiết kế mới cho màn hình cài đặt. Các nút giờ to hơn, màu sắc dễ đọc hơn. Bạn cho mình biết có chỗ nào khó làm không nhé? Mình sẵn lòng sửa.",
    phrase: { en: "I'm happy to change it", vi: "mình sẵn lòng sửa" },
    q: { en: "What did Linh finish?", vi: "Linh đã làm xong gì?", options: ["The design of the settings screen", "The database", "The test plan"], answer: 0 },
  },
  {
    id: "server",
    from: "Raj",
    role: { en: "DevOps", vi: "vận hành hệ thống" },
    subject: "Test server down tonight",
    en: "Heads up: the test server will be down tonight from 10 p.m. to midnight for an update. Please push your changes before 9:30. If something breaks tomorrow morning, send me a message and I'll fix it first thing.",
    vi: "Lưu ý: tối nay máy chủ thử nghiệm sẽ tạm dừng từ 10 giờ tối đến nửa đêm để cập nhật. Hãy đẩy thay đổi của bạn lên trước 9:30. Nếu sáng mai có gì hỏng, nhắn mình và mình sẽ sửa ngay việc đầu tiên.",
    phrase: { en: "first thing (in the morning)", vi: "việc đầu tiên (buổi sáng)" },
    q: { en: "When should you push your changes?", vi: "Bạn nên đẩy thay đổi lên trước khi nào?", options: ["Before 9:30 p.m.", "At 10 p.m.", "After midnight"], answer: 0 },
  },
  {
    id: "carrots",
    from: "Leo",
    role: { en: "Villager", vi: "dân làng" },
    subject: "Carrots almost ready",
    en: "Good morning! The carrots in the field are almost ready. If the weather stays sunny, we can pick them on Saturday. I'll bring some baskets. By the way, the cows seem very happy this week!",
    vi: "Chào buổi sáng! Cà rốt ngoài ruộng sắp thu hoạch được rồi. Nếu trời còn nắng, thứ Bảy mình hái được. Mình sẽ mang mấy cái giỏ. Nhân tiện, tuần này mấy con bò có vẻ vui lắm!",
    phrase: { en: "By the way", vi: "Nhân tiện" },
    q: { en: "When can they pick the carrots?", vi: "Khi nào hái được cà rốt?", options: ["Today", "On Saturday", "Next month"], answer: 1 },
  },
  {
    id: "fence",
    from: "Ben",
    role: { en: "Villager", vi: "dân làng" },
    subject: "Fence fixed",
    en: "Hi boss! I fixed the fence near the chicken pen yesterday, so the chickens can't get out anymore. I also need a new hammer, because mine is broken. Could we buy one at the shop next time? Thanks, Ben",
    vi: "Chào chủ! Hôm qua tôi đã sửa hàng rào gần chuồng gà, nên gà không chui ra được nữa. Tôi cũng cần một cái búa mới vì búa của tôi hỏng rồi. Lần tới ta mua một cái ở cửa hàng được không? Cảm ơn, Ben",
    phrase: { en: "can't … anymore", vi: "không … được nữa" },
    q: { en: "What does Ben need?", vi: "Ben cần gì?", options: ["A new hammer", "A new chicken", "A day off"], answer: 0 },
  },
  {
    id: "cake",
    from: "Mia",
    role: { en: "Villager", vi: "dân làng" },
    subject: "Apple cake!",
    en: "Hey! I tried a new recipe last night: apple cake with honey. Everyone at dinner asked for a second piece! I left one for you on the kitchen table. Tell me what you think.",
    vi: "Này! Tối qua mình thử một công thức mới: bánh táo mật ong. Ai ăn tối cũng xin thêm miếng thứ hai! Mình để phần bạn một miếng trên bàn bếp. Cho mình biết bạn thấy thế nào nhé.",
    phrase: { en: "Tell me what you think", vi: "Cho mình biết bạn thấy thế nào" },
    q: { en: "Where is your piece of cake?", vi: "Miếng bánh của bạn ở đâu?", options: ["In the barn", "On the kitchen table", "At the market"], answer: 1 },
  },
  {
    id: "water",
    from: "Leo",
    role: { en: "Villager", vi: "dân làng" },
    subject: "The trees are thirsty",
    en: "Hi! The apple trees need more water this week because it hasn't rained for ten days. I'll water them every morning before it gets hot. Can you check the pond too? The water is getting low.",
    vi: "Chào bạn! Tuần này mấy cây táo cần thêm nước vì mười ngày rồi trời không mưa. Mình sẽ tưới mỗi sáng trước khi trời nóng. Bạn xem giúp cái ao luôn nhé? Nước đang cạn dần.",
    phrase: { en: "before it gets hot", vi: "trước khi trời nóng" },
    q: { en: "Why do the trees need more water?", vi: "Vì sao cây cần thêm nước?", options: ["It hasn't rained for ten days", "They are new trees", "The pond is full"], answer: 0 },
  },
  {
    id: "seeds",
    from: "The gardener",
    role: { en: "Gardener", vi: "người làm vườn" },
    subject: "Flower seeds for you",
    en: "Hello there! Spring is the best time to plant flowers. I've put some seeds by your door. Plant them about two fingers deep and water them a little every day. In a few weeks your garden will be full of colour.",
    vi: "Chào bạn! Mùa xuân là lúc trồng hoa tốt nhất. Tôi đã để ít hạt giống cạnh cửa nhà bạn. Gieo sâu khoảng hai đốt ngón tay và tưới một chút mỗi ngày. Vài tuần nữa vườn của bạn sẽ đầy sắc màu.",
    phrase: { en: "in a few weeks", vi: "vài tuần nữa" },
    q: { en: "How deep should you plant the seeds?", vi: "Nên gieo hạt sâu bao nhiêu?", options: ["As deep as a hand", "About two fingers deep", "On top of the soil"], answer: 1 },
  },
  {
    id: "leave",
    from: "Ms. Hoa",
    role: { en: "HR", vi: "nhân sự" },
    subject: "Your annual leave",
    en: "Hello! Just a reminder that you have five days of annual leave left this year. If you'd like to take a holiday, please send your request at least two weeks before. Have a lovely day!",
    vi: "Xin chào! Nhắc bạn là năm nay bạn còn năm ngày nghỉ phép. Nếu muốn đi nghỉ, hãy gửi đơn trước ít nhất hai tuần. Chúc bạn một ngày tốt lành!",
    phrase: { en: "at least two weeks before", vi: "trước ít nhất hai tuần" },
    q: { en: "How many days of leave are left?", vi: "Còn bao nhiêu ngày phép?", options: ["Two", "Five", "Fourteen"], answer: 1 },
  },
  {
    id: "tests",
    from: "Tom",
    role: { en: "QA tester", vi: "kiểm thử" },
    subject: "All tests passed",
    en: "Good news: all 120 tests passed on the new build! I only found one small problem, a typo on the \"About us\" page (\"teh\" instead of \"the\"). Nothing serious, but it would be nice to fix it before we go live.",
    vi: "Tin vui: cả 120 bài kiểm thử đều qua trên bản build mới! Mình chỉ thấy một lỗi nhỏ, gõ sai chữ ở trang \"About us\" (\"teh\" thay vì \"the\"). Không nghiêm trọng, nhưng sửa trước khi chạy chính thức thì tốt.",
    phrase: { en: "go live", vi: "chạy chính thức" },
    q: { en: "How serious is the problem?", vi: "Lỗi nghiêm trọng đến mức nào?", options: ["Very serious", "Not serious: just a typo", "The site is down"], answer: 1 },
  },
  {
    id: "stuck",
    from: "Minh",
    role: { en: "Developer", vi: "lập trình viên" },
    subject: "Pair on a bug?",
    en: "Hi! I'm stuck on an error: \"Cannot read properties of undefined\". I think the data isn't loaded when the page renders. Do you have ten minutes after lunch to pair on it? I'll buy the coffee!",
    vi: "Chào bạn! Mình đang bí một lỗi: \"Cannot read properties of undefined\". Mình nghĩ dữ liệu chưa tải xong khi trang hiển thị. Sau bữa trưa bạn có mười phút ngồi cùng xem không? Mình mời cà phê!",
    phrase: { en: "I'm stuck on…", vi: "Mình đang bí ở…" },
    q: { en: "What does Minh think is the cause?", vi: "Minh nghĩ nguyên nhân là gì?", options: ["The data isn't loaded yet", "His computer is old", "The coffee machine"], answer: 0 },
  },
  {
    id: "retro",
    from: "Sarah",
    role: { en: "Product manager", vi: "quản lý sản phẩm" },
    subject: "Sprint retro on Friday",
    en: "Hi everyone, our sprint retro is on Friday at 4 p.m. Please think about three things: what went well, what didn't go well, and one thing we should try next sprint. Short answers are perfect.",
    vi: "Chào mọi người, buổi retro của sprint là 4 giờ chiều thứ Sáu. Hãy nghĩ về ba điều: điều gì đã ổn, điều gì chưa ổn, và một điều nên thử ở sprint sau. Trả lời ngắn là tốt nhất.",
    phrase: { en: "what went well", vi: "điều gì đã ổn" },
    q: { en: "How many things should you think about?", vi: "Cần nghĩ về mấy điều?", options: ["One", "Two", "Three"], answer: 2 },
  },
  {
    id: "call",
    from: "David",
    role: { en: "Client", vi: "khách hàng" },
    subject: "Can we move our call?",
    en: "Hello, I'm afraid I can't make our call at 2 p.m. today, because something urgent came up. Would tomorrow at the same time work for you? Sorry for the short notice. Kind regards, David",
    vi: "Xin chào, e là tôi không tham gia được cuộc gọi lúc 2 giờ chiều nay vì có việc gấp. Ngày mai cùng giờ có được không? Xin lỗi vì báo gấp. Trân trọng, David",
    phrase: { en: "Sorry for the short notice", vi: "Xin lỗi vì báo gấp" },
    q: { en: "When does David want to meet?", vi: "David muốn gặp khi nào?", options: ["Today at 4 p.m.", "Tomorrow at 2 p.m.", "Next week"], answer: 1 },
  },
  {
    id: "security",
    from: "Raj",
    role: { en: "DevOps", vi: "vận hành hệ thống" },
    subject: "Turn on two-factor login",
    en: "Reminder: please turn on two-factor login for your work account by the end of the week. It only takes two minutes, and it keeps our servers safe. If you get stuck, I'm at my desk all afternoon.",
    vi: "Nhắc nhở: hãy bật đăng nhập hai lớp cho tài khoản công việc trước cuối tuần. Chỉ mất hai phút và giúp máy chủ của chúng ta an toàn. Nếu bạn vướng, cả chiều mình ngồi ở bàn.",
    phrase: { en: "by the end of the week", vi: "trước cuối tuần" },
    q: { en: "What should you do by the end of the week?", vi: "Bạn cần làm gì trước cuối tuần?", options: ["Buy a new laptop", "Turn on two-factor login", "Move to a new desk"], answer: 1 },
  },
  {
    id: "kitchen",
    from: "Green Kitchen",
    role: { en: "Restaurant", vi: "nhà hàng" },
    subject: "Your carrots were a hit",
    en: "Dear farmer, your vegetables were a big hit last weekend. Our chef says the carrots were the sweetest he has ever tasted! We'd love to order again next week, a little more this time if possible. Warm wishes, Green Kitchen",
    vi: "Gửi bác nông dân, rau của bạn rất được ưa chuộng cuối tuần vừa rồi. Bếp trưởng nói cà rốt ngọt nhất ông từng ăn! Chúng tôi muốn đặt lại vào tuần sau, nếu được thì nhiều hơn một chút. Thân mến, Green Kitchen",
    phrase: { en: "a big hit", vi: "rất được ưa chuộng" },
    q: { en: "Why is Green Kitchen writing?", vi: "Vì sao Green Kitchen viết thư?", options: ["To complain", "To thank you and order again", "To sell you a car"], answer: 1 },
  },
  {
    id: "cafe",
    from: "Sunny Café",
    role: { en: "Café", vi: "quán cà phê" },
    subject: "Early deliveries?",
    en: "Hi! We're opening a second café next month, and we need fresh milk and eggs every morning. Could you deliver before 7 a.m.? We'll pay a little extra for early delivery. Let's talk this week!",
    vi: "Chào bạn! Tháng sau chúng tôi mở quán thứ hai và cần sữa tươi với trứng mỗi sáng. Bạn giao trước 7 giờ sáng được không? Giao sớm chúng tôi sẽ trả thêm một chút. Tuần này mình nói chuyện nhé!",
    phrase: { en: "pay a little extra", vi: "trả thêm một chút" },
    q: { en: "When do they need the delivery?", vi: "Họ cần giao hàng lúc nào?", options: ["Before 7 a.m.", "At noon", "In the evening"], answer: 0 },
  },
  {
    id: "feedback",
    from: "Anna",
    role: { en: "Team lead", vi: "trưởng nhóm" },
    subject: "Great demo today",
    en: "Hi! I wanted to say you did a great job in the demo today. Your explanation was clear and the client understood everything. Next time, try to speak a little slower at the start: that's my only tip. Well done!",
    vi: "Chào bạn! Mình muốn nói là bạn làm rất tốt trong buổi demo hôm nay. Bạn giải thích rõ ràng và khách hàng hiểu hết. Lần sau, thử nói chậm hơn một chút ở đoạn đầu: đó là góp ý duy nhất của mình. Làm tốt lắm!",
    phrase: { en: "Well done!", vi: "Làm tốt lắm!" },
    q: { en: "What is Anna's tip?", vi: "Góp ý của Anna là gì?", options: ["Speak a little slower at the start", "Use more slides", "Talk less in meetings"], answer: 0 },
  },
];
