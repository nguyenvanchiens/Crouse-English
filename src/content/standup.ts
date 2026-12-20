/**
 * The daily stand-up at the Dev Office: each day the team lead asks the three questions of a stand-up, and the
 * learner, given a note of their own day in Vietnamese, picks the English to say (the two others are mistakes
 * a Vietnamese speaker often makes: a tense, a preposition, "I'm blocking", or a tone that does not fit) and then
 * says it out loud. Every line to say is short (twelve words at most) so the browser can hear it whole.
 */
import type { TalkLine } from "./farm-talk";

/** a line not to say, and why */
export interface StandWrong {
  en: string;
  why: string;
}

export type StandPart = "y" | "t" | "b";
export const STAND_PARTS: StandPart[] = ["y", "t", "b"];

export const STAND_PART_NAMES: Record<StandPart, { en: string; vi: string }> = {
  y: { en: "Yesterday", vi: "Hôm qua" },
  t: { en: "Today", vi: "Hôm nay" },
  b: { en: "Blockers", vi: "Vướng mắc" },
};

/** what the team lead asks for each part: one of two, by the day */
export const STAND_QUESTIONS: Record<StandPart, TalkLine[]> = {
  y: [
    { en: "Good morning, everyone. What did you do yesterday?", vi: "Chào buổi sáng cả nhóm. Hôm qua bạn đã làm gì?" },
    { en: "Morning! Let's start. What did you get done yesterday?", vi: "Chào buổi sáng! Bắt đầu nhé. Hôm qua bạn làm xong gì?" },
  ],
  t: [
    { en: "Thanks. What's your plan for today?", vi: "Cảm ơn. Hôm nay bạn định làm gì?" },
    { en: "Great. What are you working on today?", vi: "Tốt. Hôm nay bạn làm việc gì?" },
  ],
  b: [
    { en: "Any blockers?", vi: "Có gì đang làm bạn bị vướng không?" },
    { en: "Is anything blocking you?", vi: "Có gì đang cản trở bạn không?" },
  ],
};

export interface StandLine {
  right: TalkLine;
  wrong: [StandWrong, StandWrong];
}

export interface Standup {
  id: string;
  y: StandLine;
  t: StandLine;
  b: StandLine;
  /** what the team lead says once the three are given */
  reply: TalkLine;
}

const tense = "Hôm qua là việc đã xong: dùng quá khứ";

export const STANDUPS: Standup[] = [
  {
    id: "login",
    y: {
      right: { en: "Yesterday I fixed the login bug on Safari.", vi: "Hôm qua mình đã sửa lỗi đăng nhập trên Safari." },
      wrong: [
        { en: "Yesterday I fix the login bug on Safari.", why: `${tense} (fixed), không phải fix.` },
        { en: "Yesterday I have fixed the login bug on Safari.", why: "Có mốc yesterday thì dùng quá khứ đơn (fixed), không dùng have fixed." },
      ],
    },
    t: {
      right: { en: "Today I'm going to write tests for the fix.", vi: "Hôm nay mình sẽ viết test cho bản sửa." },
      wrong: [
        { en: "Today I going to write tests for the fix.", why: "Thiếu am: I'm going to + động từ." },
        { en: "Today I wrote tests for the fix.", why: "wrote là quá khứ. Việc hôm nay sẽ làm: I'm going to write / I'll write." },
      ],
    },
    b: {
      right: { en: "No blockers for me.", vi: "Mình không bị vướng gì." },
      wrong: [
        { en: "I don't have any blocking.", why: "Danh từ là blocker: No blockers / I don't have any blockers." },
        { en: "Nothing blocks me, everything is perfect forever.", why: "Nghe khoa trương. Chỉ cần: No blockers for me." },
      ],
    },
    reply: { en: "Great work. Thanks, everyone, that's it for today.", vi: "Làm tốt lắm. Cảm ơn mọi người, hôm nay vậy thôi." },
  },
  {
    id: "api-key",
    y: {
      right: { en: "Yesterday I set up the new payment API.", vi: "Hôm qua mình đã cài đặt API thanh toán mới." },
      wrong: [
        { en: "Yesterday I setted up the new payment API.", why: "set là động từ bất quy tắc: quá khứ vẫn là set, không có setted." },
        { en: "Yesterday I am setting up the new payment API.", why: "am setting là đang làm bây giờ. Hôm qua thì dùng quá khứ: set up." },
      ],
    },
    t: {
      right: { en: "Today I'll connect it to the checkout page.", vi: "Hôm nay mình sẽ nối nó vào trang thanh toán." },
      wrong: [
        { en: "Today I'll connecting it to the checkout page.", why: "Sau will là động từ nguyên mẫu: I'll connect." },
        { en: "Today I connected it to the checkout page.", why: "connected là quá khứ. Kế hoạch hôm nay: I'll connect." },
      ],
    },
    b: {
      right: { en: "I'm blocked. I need the API key from Raj.", vi: "Mình đang bị vướng. Mình cần API key từ Raj." },
      wrong: [
        { en: "I'm blocking. I need the API key from Raj.", why: "I'm blocking là mình đang chặn người khác. Bị chặn là I'm blocked." },
        { en: "Raj never gives me anything.", why: "Đổ lỗi trước cả nhóm. Nói rõ cần gì: I need the API key from Raj." },
      ],
    },
    reply: { en: "Thanks. Raj, can you send the key after the call?", vi: "Cảm ơn. Raj, sau buổi họp bạn gửi key được không?" },
  },
  {
    id: "review",
    y: {
      right: { en: "Yesterday I reviewed Minh's pull request.", vi: "Hôm qua mình đã review pull request của Minh." },
      wrong: [
        { en: "Yesterday I review Minh pull request.", why: "Thiếu quá khứ (reviewed) và sở hữu cách: Minh's pull request." },
        { en: "Yesterday I was review Minh's pull request.", why: "was đi với -ing (was reviewing), hoặc bỏ was: I reviewed." },
      ],
    },
    t: {
      right: { en: "Today I'm working on the search filter.", vi: "Hôm nay mình làm phần bộ lọc tìm kiếm." },
      wrong: [
        { en: "Today I'm work on the search filter.", why: "Sau I'm cần động từ -ing: I'm working." },
        { en: "Today I worked on the search filter.", why: "worked là quá khứ. Việc hôm nay: I'm working on / I'll work on." },
      ],
    },
    b: {
      right: { en: "Not really, but I may need help with testing.", vi: "Không hẳn, nhưng có thể mình cần giúp phần kiểm thử." },
      wrong: [
        { en: "Not really, but I may need help for test.", why: "Nói need help with testing (with + V-ing), không phải help for test." },
        { en: "Not really. Also, testing is not my job.", why: "Nghe thiếu tinh thần đồng đội. Nhờ giúp lịch sự thì tốt hơn." },
      ],
    },
    reply: { en: "Sure. Tom, can you help with the testing today?", vi: "Được. Tom, hôm nay bạn giúp phần kiểm thử nhé?" },
  },
  {
    id: "hotfix",
    y: {
      right: { en: "Yesterday I deployed the hotfix to production.", vi: "Hôm qua mình đã đưa bản sửa gấp lên production." },
      wrong: [
        { en: "Yesterday I deploy the hotfix to production.", why: `${tense} (deployed), không phải deploy.` },
        { en: "Yesterday I did deploy hotfix production.", why: "Thiếu từ và không tự nhiên: I deployed the hotfix to production." },
      ],
    },
    t: {
      right: { en: "Today I'll keep an eye on the error logs.", vi: "Hôm nay mình sẽ theo dõi log lỗi." },
      wrong: [
        { en: "Today I'll keep an eye at the error logs.", why: "Cụm cố định là keep an eye on (để mắt tới), không dùng at." },
        { en: "Today I'll watch the error logs with my eyes.", why: "Thừa và kỳ quặc. Dùng cụm keep an eye on." },
      ],
    },
    b: {
      right: { en: "No blockers. Everything looks stable so far.", vi: "Không vướng gì. Đến giờ mọi thứ có vẻ ổn định." },
      wrong: [
        { en: "No blockers. Everything look stable so far.", why: "Everything là số ít: everything looks." },
        { en: "No blockers. Nothing will ever break, I promise.", why: "Hứa chắc chắn tuyệt đối là rủi ro. So far (đến giờ) nghe chuyên nghiệp hơn." },
      ],
    },
    reply: { en: "Nice. Let us know if anything breaks.", vi: "Tốt. Có gì hỏng thì báo nhóm nhé." },
  },
  {
    id: "design",
    y: {
      right: { en: "Yesterday I talked to Linh about the new design.", vi: "Hôm qua mình đã trao đổi với Linh về thiết kế mới." },
      wrong: [
        { en: "Yesterday I discussed about the new design with Linh.", why: "discuss không đi với about: I discussed the new design with Linh." },
        { en: "Yesterday I talk to Linh about the new design.", why: `${tense} (talked), không phải talk.` },
      ],
    },
    t: {
      right: { en: "Today I'll start building the profile page.", vi: "Hôm nay mình sẽ bắt đầu làm trang hồ sơ." },
      wrong: [
        { en: "Today I'll start build the profile page.", why: "start + V-ing hoặc to V: start building / start to build." },
        { en: "Today I'll start building profile page.", why: "Thiếu mạo từ: the profile page." },
      ],
    },
    b: {
      right: { en: "I'm waiting for the final icons from Linh.", vi: "Mình đang chờ bộ icon cuối cùng từ Linh." },
      wrong: [
        { en: "I'm waiting the final icons from Linh.", why: "wait đi với for: I'm waiting for." },
        { en: "Linh is slow, so I can't do anything.", why: "Đổ lỗi trước nhóm. Nói rõ đang chờ gì là đủ." },
      ],
    },
    reply: { en: "Linh, can you share the icons by noon?", vi: "Linh, bạn gửi bộ icon trước trưa được không?" },
  },
  {
    id: "repro",
    y: {
      right: { en: "Yesterday I couldn't reproduce the bug Tom reported.", vi: "Hôm qua mình chưa tái hiện được lỗi Tom báo." },
      wrong: [
        { en: "Yesterday I can't reproduce the bug Tom reported.", why: "Quá khứ của can't là couldn't." },
        { en: "Yesterday I couldn't reproduce the bug Tom was reported.", why: "Tom báo là chủ động: the bug Tom reported, không dùng was." },
      ],
    },
    t: {
      right: { en: "Today I'll pair with Tom to look into it.", vi: "Hôm nay mình sẽ làm cùng Tom để tìm hiểu nó." },
      wrong: [
        { en: "Today I'll pair with Tom to look it.", why: "Tìm hiểu, điều tra là look into it: cần into." },
        { en: "Today Tom must show me, because it's his bug.", why: "Nghe như ra lệnh và đổ lỗi. Rủ làm cùng (pair with) thì tốt hơn." },
      ],
    },
    b: {
      right: { en: "I need more details, like the browser version.", vi: "Mình cần thêm chi tiết, ví dụ phiên bản trình duyệt." },
      wrong: [
        { en: "I need more detail informations.", why: "information không đếm được, không thêm -s: more details / more information." },
        { en: "I need more details, like the browser version, ok?", why: "Thêm ok? ở cuối nghe gắt. Câu không có nó là đủ lịch sự." },
      ],
    },
    reply: { en: "Good idea. Tom, please add the steps to the ticket.", vi: "Ý hay. Tom, thêm các bước vào ticket nhé." },
  },
  {
    id: "refactor",
    y: {
      right: { en: "Yesterday I refactored the user service.", vi: "Hôm qua mình đã refactor service người dùng." },
      wrong: [
        { en: "Yesterday I refactor the user service.", why: `${tense} (refactored), không phải refactor.` },
        { en: "Yesterday I was refactored the user service.", why: "was + V3 là bị động (bị refactor). Mình làm thì: I refactored." },
      ],
    },
    t: {
      right: { en: "Today I'm going to update the unit tests.", vi: "Hôm nay mình sẽ cập nhật unit test." },
      wrong: [
        { en: "Today I'm going to updating the unit tests.", why: "going to + động từ nguyên mẫu: going to update." },
        { en: "Today I updated the unit tests.", why: "updated là quá khứ. Việc hôm nay: I'm going to update." },
      ],
    },
    b: {
      right: { en: "No blockers, but it's taking longer than expected.", vi: "Không vướng gì, nhưng việc này lâu hơn dự kiến." },
      wrong: [
        { en: "No blockers, but it's taking longer than expect.", why: "Nói than expected (dạng V3), không phải than expect." },
        { en: "No blockers, but it's taking more long than expected.", why: "So sánh hơn của long là longer, không nói more long." },
      ],
    },
    reply: { en: "Thanks for the heads-up. Let's check again tomorrow.", vi: "Cảm ơn đã báo trước. Mai mình xem lại nhé." },
  },
  {
    id: "demo",
    y: {
      right: { en: "Yesterday I prepared the demo for the client.", vi: "Hôm qua mình đã chuẩn bị bản demo cho khách hàng." },
      wrong: [
        { en: "Yesterday I prepared the demo to the client.", why: "Chuẩn bị cho ai: prepare something for someone." },
        { en: "Yesterday I prepare the demo for the client.", why: `${tense} (prepared), không phải prepare.` },
      ],
    },
    t: {
      right: { en: "Today I'll run through it with Sarah first.", vi: "Hôm nay mình sẽ chạy thử với Sarah trước." },
      wrong: [
        { en: "Today I'll running through it with Sarah first.", why: "Sau will là động từ nguyên mẫu: I'll run." },
        { en: "Today I'll show Sarah after the client sees it.", why: "Nên duyệt nội bộ trước khi khách xem, không phải sau." },
      ],
    },
    b: {
      right: { en: "I'm worried the test data isn't ready yet.", vi: "Mình lo dữ liệu test chưa sẵn sàng." },
      wrong: [
        { en: "I'm worry the test data isn't ready yet.", why: "worry là động từ; tính từ là worried: I'm worried." },
        { en: "I'm worried the test data don't ready yet.", why: "Dùng be + ready: the test data isn't ready." },
      ],
    },
    reply: { en: "Raj, can you load the test data this morning?", vi: "Raj, sáng nay bạn nạp dữ liệu test được không?" },
  },
  {
    id: "back",
    y: {
      right: { en: "I was off yesterday, so no updates from me.", vi: "Hôm qua mình nghỉ, nên không có cập nhật gì." },
      wrong: [
        { en: "I am off yesterday, so no updates from me.", why: "Hôm qua thì dùng was: I was off yesterday." },
        { en: "Yesterday I relaxed all day, it was amazing.", why: "Không cần kể chuyện riêng. Báo ngắn: I was off yesterday." },
      ],
    },
    t: {
      right: { en: "Today I'm catching up on messages and tickets.", vi: "Hôm nay mình đọc lại tin nhắn và các ticket." },
      wrong: [
        { en: "Today I'm catching up messages and tickets.", why: "Theo kịp việc gì là catch up on something: cần on." },
        { en: "Today I'm catching on the messages.", why: "catch on là hiểu ra. Bắt kịp việc là catch up on." },
      ],
    },
    b: {
      right: { en: "Not yet. I'll let you know if something comes up.", vi: "Chưa có. Có gì phát sinh mình sẽ báo." },
      wrong: [
        { en: "Not yet. I'll let you know if something will come up.", why: "Sau if dùng hiện tại đơn: if something comes up." },
        { en: "Not yet. I'll let you knew if something comes up.", why: "let you know (nguyên mẫu), không dùng knew." },
      ],
    },
    reply: { en: "Welcome back! Minh can fill you in after the call.", vi: "Chào mừng trở lại! Sau buổi họp Minh sẽ kể lại cho bạn." },
  },
  {
    id: "slow",
    y: {
      right: { en: "Yesterday I found out why the dashboard was slow.", vi: "Hôm qua mình đã tìm ra vì sao dashboard chạy chậm." },
      wrong: [
        { en: "Yesterday I found out why was the dashboard slow.", why: "Sau why trong câu kể không đảo ngữ: why the dashboard was slow." },
        { en: "Yesterday I finded out why the dashboard was slow.", why: "find bất quy tắc: quá khứ là found." },
      ],
    },
    t: {
      right: { en: "Today I'll add caching to fix it.", vi: "Hôm nay mình sẽ thêm bộ nhớ đệm để sửa." },
      wrong: [
        { en: "Today I'll add caching for fix it.", why: "Chỉ mục đích dùng to + động từ: to fix it." },
        { en: "Today I'll add caching to fixing it.", why: "to + động từ nguyên mẫu: to fix." },
      ],
    },
    b: {
      right: { en: "I might need Raj to check the server settings.", vi: "Có thể mình cần Raj kiểm tra cấu hình server." },
      wrong: [
        { en: "I might need Raj checks the server settings.", why: "need someone to do something: need Raj to check." },
        { en: "Raj must check the server settings now.", why: "Ra lệnh cho đồng nghiệp nghe gay gắt. Dùng I might need Raj to…" },
      ],
    },
    reply: { en: "Sure. Raj, can you join them after this?", vi: "Được. Raj, sau buổi này bạn vào cùng nhé?" },
  },
  {
    id: "estimate",
    y: {
      right: { en: "Yesterday I broke the feature into smaller tasks.", vi: "Hôm qua mình đã chia tính năng thành các việc nhỏ hơn." },
      wrong: [
        { en: "Yesterday I breaked the feature into smaller tasks.", why: "break bất quy tắc: quá khứ là broke." },
        { en: "Yesterday I broke the feature.", why: "Nghe như làm hỏng tính năng! Chia việc là break it into smaller tasks." },
      ],
    },
    t: {
      right: { en: "Today I'll estimate them with the team.", vi: "Hôm nay mình sẽ ước lượng chúng cùng cả nhóm." },
      wrong: [
        { en: "Today I'll estimate them together with team.", why: "Thiếu mạo từ: with the team." },
        { en: "Today I'll set the deadline alone and tell the team.", why: "Ước lượng nên làm cùng nhóm, không tự áp hạn chót." },
      ],
    },
    b: {
      right: { en: "No blockers right now.", vi: "Hiện chưa vướng gì." },
      wrong: [
        { en: "Not blockers right now.", why: "Dùng No blockers, không phải Not blockers." },
        { en: "No blockers right now, I am fine everything.", why: "Sai ngữ pháp và thừa. No blockers right now là đủ." },
      ],
    },
    reply: { en: "Perfect. Let's do the estimates at two o'clock.", vi: "Tuyệt. Hai giờ mình cùng ước lượng nhé." },
  },
  {
    id: "merge",
    y: {
      right: { en: "Yesterday I fixed a big merge conflict on main.", vi: "Hôm qua mình đã gỡ một xung đột merge lớn trên nhánh main." },
      wrong: [
        { en: "Yesterday I fixed a big merge conflict at main.", why: "Trên một nhánh nói on: on main / on the main branch." },
        { en: "Yesterday I fixing a big merge conflict on main.", why: `${tense} (fixed), không phải fixing.` },
      ],
    },
    t: {
      right: { en: "Today I'm finishing the export feature.", vi: "Hôm nay mình hoàn thành tính năng xuất file." },
      wrong: [
        { en: "Today I'm finish the export feature.", why: "Sau I'm cần động từ -ing: I'm finishing." },
        { en: "Today I finished the export feature.", why: "finished là quá khứ. Việc hôm nay: I'm finishing / I'll finish." },
      ],
    },
    b: {
      right: { en: "Could someone review my pull request today?", vi: "Hôm nay ai đó review pull request của mình được không?" },
      wrong: [
        { en: "Someone review my pull request today.", why: "Nghe như ra lệnh. Nhờ lịch sự: Could someone review…?" },
        { en: "Could someone reviews my pull request today?", why: "Sau could là động từ nguyên mẫu: review." },
      ],
    },
    reply: { en: "I can take a look after lunch.", vi: "Sau bữa trưa mình xem cho." },
  },
];

/** the patterns behind the three answers, shown once the stand-up is over */
export const STAND_TIPS: { part: StandPart; en: string; vi: string }[] = [
  { part: "y", en: "Yesterday I + past verb: fixed, reviewed, set up", vi: "Hôm qua: động từ quá khứ" },
  { part: "t", en: "Today I'll… / I'm going to… / I'm working on…", vi: "Hôm nay: kế hoạch" },
  { part: "b", en: "I'm blocked on… / I'm waiting for… / No blockers.", vi: "Vướng mắc: nói rõ cần gì" },
];

/** what each step pays: picking the right line (first try or after a miss), and saying it */
export const STAND_PAY = {
  pickFirst: { coins: 3, xp: 2 },
  pickLater: { coins: 1, xp: 1 },
  say: { coins: 5, xp: 3 },
  saySelf: { coins: 2, xp: 1 },
};
