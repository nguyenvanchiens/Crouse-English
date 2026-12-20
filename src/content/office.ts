/**
 * The office by the farm: the messages a software developer gets at work (the stand-up, tickets, code review,
 * chat, email with a client, meetings), each with one reply that is natural and professional and two that are
 * not, with why: the mistakes Vietnamese speakers often make (tense, grammar, an idiom taken word for word) and
 * replies that are rude, defensive or off the point. Each also teaches one useful phrase.
 */
import type { TalkLine, WrongLine } from "./farm-talk";

export type OfficeKind = "standup" | "ticket" | "review" | "chat" | "email" | "meeting";

export const OFFICE_KINDS: Record<OfficeKind, { en: string; vi: string; emoji: string }> = {
  standup: { en: "Stand-up", vi: "Họp đầu ngày", emoji: "🧍" },
  ticket: { en: "Ticket", vi: "Phiếu việc", emoji: "🎫" },
  review: { en: "Code review", vi: "Duyệt code", emoji: "👀" },
  chat: { en: "Chat", vi: "Tin nhắn", emoji: "💬" },
  email: { en: "Email", vi: "Thư", emoji: "✉️" },
  meeting: { en: "Meeting", vi: "Cuộc họp", emoji: "📅" },
};

/** the people at work: who sends what */
export const COLLEAGUES = {
  anna: { name: "Anna", role: "Team lead", vi: "trưởng nhóm" },
  minh: { name: "Minh", role: "Developer", vi: "lập trình viên" },
  tom: { name: "Tom", role: "QA tester", vi: "kiểm thử" },
  sarah: { name: "Sarah", role: "Product manager", vi: "quản lý sản phẩm" },
  david: { name: "David", role: "Client", vi: "khách hàng" },
  linh: { name: "Linh", role: "Designer", vi: "thiết kế" },
  raj: { name: "Raj", role: "DevOps", vi: "vận hành hệ thống" },
} as const;
export type ColleagueId = keyof typeof COLLEAGUES;

export interface OfficeTask {
  id: string;
  kind: OfficeKind;
  from: ColleagueId;
  msg: TalkLine;
  right: TalkLine;
  wrong: [WrongLine, WrongLine];
  /** a phrase worth keeping from it */
  phrase: TalkLine;
}

const t = (id: string, kind: OfficeKind, from: ColleagueId, msg: TalkLine, right: TalkLine, wrong: [WrongLine, WrongLine], phrase: TalkLine): OfficeTask => ({
  id,
  kind,
  from,
  msg,
  right,
  wrong,
  phrase,
});

export const OFFICE_TASKS: OfficeTask[] = [
  /* ---- the stand-up */
  t(
    "su-yesterday",
    "standup",
    "anna",
    { en: "Morning! What did you work on yesterday, and what's your plan for today?", vi: "Chào buổi sáng! Hôm qua bạn làm gì, và hôm nay định làm gì?" },
    { en: "Yesterday I finished the login page. Today I'll start on the password reset flow.", vi: "Hôm qua mình làm xong trang đăng nhập. Hôm nay mình sẽ bắt đầu phần đặt lại mật khẩu." },
    [
      { en: "Yesterday I finish the login page. Today I will started the reset.", vi: "(Hôm qua tôi xong trang đăng nhập. Hôm nay tôi sẽ bắt đầu phần đặt lại.)", why: "Sai thì: hôm qua phải dùng quá khứ (finished), sau will là động từ nguyên mẫu (will start)." },
      { en: "Why do you always ask me that?", vi: "(Sao lúc nào chị cũng hỏi tôi câu đó?)", why: "Gay gắt và phòng thủ. Họp đầu ngày ai cũng báo cáo như vậy, cứ trả lời ngắn gọn là được." },
    ],
    { en: "start on something", vi: "bắt tay vào làm việc gì" },
  ),
  t(
    "su-blockers",
    "standup",
    "anna",
    { en: "Thanks. Any blockers?", vi: "Cảm ơn. Có gì đang làm bạn bị kẹt không?" },
    { en: "Yes, I'm blocked on the API. I need access to the staging database.", vi: "Có, mình đang kẹt ở phần API. Mình cần quyền truy cập cơ sở dữ liệu staging." },
    [
      { en: "A blocker is a position in football, right?", vi: "(Blocker là một vị trí trong bóng đá phải không?)", why: "Hiểu lạc đề: blocker ở đây là thứ đang chặn công việc của bạn, không phải bóng đá." },
      { en: "I have no blockers, but I can't do anything.", vi: "(Tôi không bị kẹt gì, nhưng tôi chẳng làm được gì.)", why: "Tự mâu thuẫn: không làm được gì tức là đang bị kẹt. Hãy nói rõ kẹt ở đâu, cần gì." },
    ],
    { en: "be blocked on something", vi: "bị kẹt ở việc gì, không làm tiếp được" },
  ),
  t(
    "su-progress",
    "standup",
    "anna",
    { en: "How's the payment feature going?", vi: "Tính năng thanh toán đến đâu rồi?" },
    { en: "It's going well. I should have it ready for review by Thursday.", vi: "Đang ổn. Chắc thứ Năm là mình có bản để duyệt." },
    [
      { en: "It went well tomorrow.", vi: "(Ngày mai nó đã tốt rồi.)", why: "Sai thì: went là quá khứ, không đi với tomorrow (ngày mai)." },
      { en: "Payment? Not my business.", vi: "(Thanh toán á? Không phải việc của tôi.)", why: "Thờ ơ và cộc. Nếu không phải việc của bạn, hãy nói lịch sự ai đang làm." },
    ],
    { en: "ready for review", vi: "sẵn sàng để người khác duyệt" },
  ),
  t(
    "su-catch-up",
    "standup",
    "anna",
    { en: "You were off yesterday. Can you catch us up?", vi: "Hôm qua bạn nghỉ. Bạn cập nhật cho mọi người được không?" },
    { en: "Sure. Before I left I fixed the search bug, and today I'm back on the export feature.", vi: "Được chứ. Trước khi nghỉ mình đã sửa lỗi tìm kiếm, hôm nay mình quay lại làm tính năng xuất file." },
    [
      { en: "Catch? But I don't have a ball.", vi: "(Bắt á? Nhưng tôi không có quả bóng.)", why: "Hiểu từng chữ: catch someone up là cập nhật cho ai những gì họ bỏ lỡ." },
      { en: "I was off yesterday, so I'm off today too.", vi: "(Hôm qua tôi nghỉ nên hôm nay tôi cũng nghỉ.)", why: "Vô lý và không trả lời câu hỏi: trưởng nhóm muốn nghe tiến độ của bạn." },
    ],
    { en: "catch someone up", vi: "cập nhật cho ai những gì họ đã bỏ lỡ" },
  ),
  t(
    "su-short",
    "standup",
    "anna",
    { en: "Let's keep updates short today, we're running late.", vi: "Hôm nay báo cáo ngắn thôi nhé, mình đang trễ giờ." },
    { en: "Got it. Quick update: the bug is fixed and I'm writing tests now.", vi: "Rõ. Cập nhật nhanh: lỗi đã sửa xong và mình đang viết test." },
    [
      { en: "Okay. So first, let me tell you about my weekend...", vi: "(Được. Vậy trước hết để tôi kể về cuối tuần của tôi...)", why: "Lờ đi lời nhắc: trưởng nhóm vừa xin báo cáo ngắn, đừng kể chuyện ngoài lề." },
      { en: "I am agree. My update is short.", vi: "(Tôi đồng ý. Báo cáo của tôi ngắn.)", why: "Sai ngữ pháp: nói I agree, không có am. Và vẫn chưa báo cáo gì cả." },
    ],
    { en: "we're running late", vi: "chúng ta đang bị trễ giờ" },
  ),
  t(
    "su-take-over",
    "standup",
    "minh",
    { en: "Could you take over my tickets while I'm on leave next week?", vi: "Tuần sau mình nghỉ phép, bạn nhận giúp các việc của mình được không?" },
    { en: "Of course. Can we go through them together before you leave?", vi: "Tất nhiên rồi. Trước khi bạn nghỉ, mình xem qua chúng cùng nhau nhé?" },
    [
      { en: "Take over? You mean steal them?", vi: "(Take over? Ý bạn là cướp chúng à?)", why: "Hiểu sai: take over ở đây là nhận lại, làm thay việc của ai." },
      { en: "No. Your tickets, your problem.", vi: "(Không. Việc của bạn thì bạn tự lo.)", why: "Thiếu tinh thần đồng đội và cộc. Nếu bận, hãy nói rõ lý do và đề xuất cách khác." },
    ],
    { en: "take over something", vi: "tiếp quản, nhận làm thay việc gì" },
  ),
  t(
    "su-on-track",
    "standup",
    "anna",
    { en: "Are you on track to finish the sprint goal?", vi: "Bạn có kịp hoàn thành mục tiêu của sprint không?" },
    { en: "Mostly, but the reporting task might slip. I'll know by tomorrow.", vi: "Phần lớn là kịp, nhưng việc báo cáo có thể bị trễ. Mai mình sẽ biết chắc." },
    [
      { en: "Yes, I'm on the track, running very fast!", vi: "(Vâng, tôi đang ở trên đường đua, chạy rất nhanh!)", why: "Hiểu từng chữ: on track là đúng tiến độ, không phải đường chạy." },
      { en: "The sprint goal finished already yesterday tomorrow.", vi: "(Mục tiêu sprint đã xong rồi hôm qua ngày mai.)", why: "Câu rối: yesterday và tomorrow không đi cùng nhau, người nghe không hiểu bạn kịp hay không." },
    ],
    { en: "on track", vi: "đúng tiến độ" },
  ),

  /* ---- tickets */
  t(
    "tk-reopened",
    "ticket",
    "tom",
    { en: "I reopened BUG-142. The fix doesn't work on Safari.", vi: "Mình đã mở lại BUG-142. Bản sửa không chạy trên Safari." },
    { en: "Thanks for catching that. I'll look into the Safari issue today.", vi: "Cảm ơn bạn đã phát hiện. Hôm nay mình sẽ xem lỗi trên Safari." },
    [
      { en: "It works on my machine, so it's not a bug.", vi: "(Máy tôi chạy được, vậy không phải lỗi.)", why: "Câu đổ lỗi kinh điển. Người dùng Safari vẫn gặp lỗi, cần kiểm tra chứ không gạt đi." },
      { en: "I reopen it yesterday.", vi: "(Tôi mở lại nó hôm qua.)", why: "Sai thì (phải là reopened) và sai người: chính Tom mở lại, bạn chỉ cần nhận và xử lý." },
    ],
    { en: "look into something", vi: "xem xét, tìm hiểu một vấn đề" },
  ),
  t(
    "tk-estimate",
    "ticket",
    "sarah",
    { en: "Can you estimate this ticket? We need it for sprint planning.", vi: "Bạn ước lượng giúp việc này được không? Mình cần để lên kế hoạch sprint." },
    { en: "Sure. I think it's about three story points, but let me check the API first.", vi: "Được. Mình nghĩ khoảng ba điểm, nhưng để mình xem API trước đã." },
    [
      { en: "It costs three dollars.", vi: "(Nó giá ba đô la.)", why: "Hiểu sai: estimate ở đây là ước lượng công sức, không phải giá tiền." },
      { en: "Estimates are never exact, so I won't do it.", vi: "(Ước lượng chẳng bao giờ chính xác nên tôi không làm.)", why: "Từ chối thẳng, không hợp tác. Ước lượng tương đối cũng giúp nhóm lên kế hoạch." },
    ],
    { en: "let me check first", vi: "để mình kiểm tra trước đã" },
  ),
  t(
    "tk-reproduce",
    "ticket",
    "tom",
    { en: "Steps to reproduce: log in, open Settings, click Save twice. Can you reproduce it?", vi: "Các bước tái hiện: đăng nhập, mở Cài đặt, bấm Lưu hai lần. Bạn tái hiện được không?" },
    { en: "Yes, I can reproduce it. Clicking Save twice sends two requests. I'll fix it.", vi: "Có, mình tái hiện được. Bấm Lưu hai lần thì gửi hai yêu cầu. Mình sẽ sửa." },
    [
      { en: "Reproduce? Like having babies?", vi: "(Reproduce? Như sinh con à?)", why: "Sai nghĩa: trong phần mềm, reproduce a bug là làm lại để thấy lỗi xảy ra." },
      { en: "I couldn't reproduce it, so I closed it without asking.", vi: "(Tôi không tái hiện được nên đóng luôn, không hỏi.)", why: "Thiếu phối hợp: không tái hiện được thì hỏi thêm thông tin, đừng tự ý đóng." },
    ],
    { en: "steps to reproduce", vi: "các bước để làm lỗi xuất hiện lại" },
  ),
  t(
    "tk-unclear",
    "ticket",
    "sarah",
    { en: "This ticket isn't clear to me. What exactly will change for users?", vi: "Mình chưa rõ việc này. Cụ thể người dùng sẽ thấy gì thay đổi?" },
    { en: "Good point. Users will be able to export reports as CSV. I'll update the description.", vi: "Ý hay. Người dùng sẽ xuất được báo cáo ra file CSV. Mình sẽ cập nhật mô tả." },
    [
      { en: "Just read the code, it's clear.", vi: "(Cứ đọc code đi, rõ mà.)", why: "Coi thường: quản lý sản phẩm không đọc code. Hãy giải thích bằng lời của người dùng." },
      { en: "Users will changed the export.", vi: "(Người dùng sẽ đã thay đổi việc xuất.)", why: "Sai ngữ pháp: sau will là động từ nguyên mẫu (will change). Và nghĩa vẫn chưa rõ." },
    ],
    { en: "good point", vi: "ý hay, bạn nói đúng" },
  ),
  t(
    "tk-ready-qa",
    "ticket",
    "tom",
    { en: "Is this ticket ready for testing?", vi: "Việc này sẵn sàng để kiểm thử chưa?" },
    { en: "Not yet. It's still in code review. I'll move it to QA once it's merged.", vi: "Chưa. Nó vẫn đang được duyệt code. Gộp xong mình sẽ chuyển sang QA." },
    [
      { en: "Yes, but I didn't test it at all and it doesn't build.", vi: "(Rồi, nhưng tôi chưa thử chút nào và nó còn không build được.)", why: "Thiếu chuyên nghiệp: chưa build được thì chưa thể đưa cho QA." },
      { en: "Testing is your job, don't ask me.", vi: "(Kiểm thử là việc của bạn, đừng hỏi tôi.)", why: "Cộc và sai: Tom hỏi để biết khi nào bắt đầu, hãy cho anh ấy biết tình trạng." },
    ],
    { en: "once it's merged", vi: "khi nó đã được gộp vào nhánh chính" },
  ),
  t(
    "tk-friday",
    "ticket",
    "sarah",
    { en: "The client wants this by Friday. Is that realistic?", vi: "Khách muốn có cái này trước thứ Sáu. Liệu có kịp không?" },
    { en: "It's tight. I can deliver the core part by Friday and the rest early next week.", vi: "Hơi gấp. Mình có thể giao phần chính trước thứ Sáu, phần còn lại đầu tuần sau." },
    [
      { en: "Realistic is a style of painting.", vi: "(Hiện thực là một trường phái hội họa.)", why: "Lạc đề: realistic ở đây là có làm kịp được không." },
      { en: "Friday? Impossible. Never ask me again.", vi: "(Thứ Sáu á? Không thể. Đừng bao giờ hỏi lại.)", why: "Cộc và không giúp gì. Nếu không kịp, hãy đề xuất phương án: làm phần nào trước, khi nào xong." },
    ],
    { en: "it's tight", vi: "hơi gấp, sát giờ" },
  ),
  t(
    "tk-environment",
    "ticket",
    "tom",
    { en: "Which environment did you deploy the fix to?", vi: "Bạn đã triển khai bản sửa lên môi trường nào?" },
    { en: "I deployed it to staging about an hour ago.", vi: "Mình đã đưa lên staging khoảng một tiếng trước." },
    [
      { en: "I deploy it on staging since one hour.", vi: "(Tôi triển khai nó trên staging từ một giờ.)", why: "Sai thì và giới từ: nói I deployed it to staging an hour ago (hoặc I've deployed it)." },
      { en: "The environment is very green today.", vi: "(Môi trường hôm nay rất xanh.)", why: "Hiểu sai: environment ở đây là môi trường máy chủ (dev, staging, production), không phải thiên nhiên." },
    ],
    { en: "deploy to staging", vi: "triển khai lên môi trường thử nghiệm" },
  ),

  /* ---- code review */
  t(
    "cr-rename",
    "review",
    "minh",
    { en: "Nice work! One small thing: could you rename this variable to something clearer?", vi: "Làm tốt lắm! Một điểm nhỏ: bạn đổi tên biến này cho rõ hơn được không?" },
    { en: "Good call. I'll rename it to userCount.", vi: "Ý hay. Mình sẽ đổi thành userCount." },
    [
      { en: "The name is fine. You just don't understand it.", vi: "(Tên ổn mà. Chỉ là bạn không hiểu thôi.)", why: "Phòng thủ: nếu người duyệt thấy khó hiểu thì người khác cũng vậy." },
      { en: "I will renamed it.", vi: "(Tôi sẽ đã đổi tên nó.)", why: "Sai ngữ pháp: sau will là động từ nguyên mẫu, nói I'll rename it." },
    ],
    { en: "good call", vi: "quyết định đúng, ý hay" },
  ),
  t(
    "cr-why-loop",
    "review",
    "minh",
    { en: "Why did you use a for loop here instead of map()?", vi: "Sao chỗ này bạn dùng vòng for mà không dùng map()?" },
    { en: "I needed to stop early, but you're right, I'll add a comment explaining why.", vi: "Mình cần dừng sớm, nhưng bạn nói đúng, mình sẽ thêm chú thích giải thích lý do." },
    [
      { en: "Because I want. Stop asking.", vi: "(Vì tôi thích. Đừng hỏi nữa.)", why: "Cộc. Câu hỏi khi duyệt code là để hiểu, hãy giải thích lý do." },
      { en: "A loop is more better.", vi: "(Vòng lặp tốt hơn hơn.)", why: "Sai ngữ pháp: nói better, không có more better. Và chưa nói vì sao." },
    ],
    { en: "explain why", vi: "giải thích lý do" },
  ),
  t(
    "cr-split",
    "review",
    "anna",
    { en: "This function is getting long. Could you split it up?", vi: "Hàm này dài quá rồi. Bạn tách nó ra được không?" },
    { en: "Agreed. I'll split it into smaller functions for validation and saving.", vi: "Đồng ý. Mình sẽ tách thành các hàm nhỏ hơn cho phần kiểm tra và phần lưu." },
    [
      { en: "Split? Okay, I'll just delete half of it.", vi: "(Tách á? Được, tôi xóa một nửa đi.)", why: "Hiểu sai: split it up là chia thành các phần nhỏ hơn, không phải xóa bớt." },
      { en: "Long function is not problem for me.", vi: "(Hàm dài không phải vấn đề với tôi.)", why: "Sai ngữ pháp (a long function, isn't a problem) và gạt đi góp ý." },
    ],
    { en: "split something up", vi: "chia nhỏ cái gì ra" },
  ),
  t(
    "cr-address",
    "review",
    "minh",
    { en: "I left a few comments, nothing major. I'll approve once they're addressed.", vi: "Mình để lại vài bình luận, không có gì lớn. Xử lý xong là mình duyệt." },
    { en: "Thanks for the review! I'll address them this afternoon.", vi: "Cảm ơn bạn đã duyệt! Chiều nay mình sẽ xử lý chúng." },
    [
      { en: "Address? My address is 12 Tran Hung Dao Street.", vi: "(Địa chỉ á? Địa chỉ tôi là 12 Trần Hưng Đạo.)", why: "Hiểu sai: address a comment là xử lý, giải quyết góp ý đó." },
      { en: "Nothing major, so I'll ignore them all.", vi: "(Không có gì lớn nên tôi bỏ qua hết.)", why: "Không lớn vẫn cần xử lý, không thì sẽ không được duyệt." },
    ],
    { en: "address a comment", vi: "xử lý một góp ý" },
  ),
  t(
    "cr-my-pr",
    "review",
    "minh",
    { en: "Could you review my PR when you have a moment?", vi: "Khi nào rảnh bạn duyệt giúp PR của mình nhé?" },
    { en: "Sure, I'll take a look after lunch.", vi: "Được, sau bữa trưa mình sẽ xem." },
    [
      { en: "Sure, I'll take a look on yesterday.", vi: "(Được, tôi sẽ xem vào hôm qua.)", why: "Sai: will (tương lai) không đi với yesterday, và không dùng on trước yesterday." },
      { en: "No time. Just merge it without a review.", vi: "(Không có thời gian. Cứ gộp đi, khỏi duyệt.)", why: "Thói quen nguy hiểm: code chưa duyệt dễ mang lỗi lên. Nếu bận, hãy hẹn lúc khác." },
    ],
    { en: "take a look", vi: "xem qua" },
  ),
  t(
    "cr-failing",
    "review",
    "anna",
    { en: "The tests are failing on your branch.", vi: "Test trên nhánh của bạn đang bị lỗi." },
    { en: "Thanks, I see it. One test depends on today's date. I'll fix it now.", vi: "Cảm ơn, mình thấy rồi. Một test phụ thuộc vào ngày hôm nay. Mình sửa ngay." },
    [
      { en: "Failing tests are normal, just ignore them.", vi: "(Test lỗi là bình thường, cứ kệ nó.)", why: "Thói quen xấu: test lỗi là dấu hiệu có vấn đề, phải sửa trước khi gộp." },
      { en: "My branch? Like a tree branch?", vi: "(Nhánh của tôi? Như cành cây à?)", why: "Hiểu sai: branch ở đây là nhánh code trong git." },
    ],
    { en: "I'll fix it now", vi: "mình sửa ngay" },
  ),
  t(
    "cr-nit",
    "review",
    "minh",
    { en: "Nit: there's a typo in the error message.", vi: "Góp ý nhỏ: thông báo lỗi có một lỗi chính tả." },
    { en: "Oops, good catch. Fixed!", vi: "Ối, bạn tinh mắt thật. Sửa rồi!" },
    [
      { en: "What is nit? I won't fix it.", vi: "(Nit là gì? Tôi không sửa đâu.)", why: "Nit là góp ý rất nhỏ. Không biết từ thì hỏi lịch sự, nhưng lỗi chính tả vẫn nên sửa." },
      { en: "Typos aren't important. Users don't read.", vi: "(Lỗi chính tả không quan trọng. Người dùng không đọc đâu.)", why: "Gạt đi góp ý. Người dùng có đọc thông báo lỗi, sai chính tả trông thiếu chuyên nghiệp." },
    ],
    { en: "good catch", vi: "bạn tinh mắt thật, phát hiện hay" },
  ),

  /* ---- chat */
  t(
    "ch-quick-call",
    "chat",
    "sarah",
    { en: "Hey, do you have a minute for a quick call?", vi: "Này, bạn có rảnh một chút để gọi nhanh không?" },
    { en: "Sure, give me two minutes to finish this and I'll call you.", vi: "Được, cho mình hai phút làm xong việc này rồi mình gọi bạn." },
    [
      { en: "I have exactly sixty seconds.", vi: "(Tôi có đúng sáu mươi giây.)", why: "Hiểu từng chữ: have a minute là có rảnh một lúc ngắn, không phải đúng một phút." },
      { en: "Why you want call me?", vi: "(Sao bạn muốn gọi tôi?)", why: "Sai ngữ pháp (Why do you want to call me?) và nghe hơi khó chịu." },
    ],
    { en: "do you have a minute?", vi: "bạn rảnh một chút không?" },
  ),
  t(
    "ch-heads-up",
    "chat",
    "raj",
    { en: "Heads-up: the staging server will be down for maintenance from 3 to 4 pm.", vi: "Báo trước: máy chủ staging sẽ ngừng để bảo trì từ 3 đến 4 giờ chiều." },
    { en: "Thanks for the heads-up! I'll hold off on deploying until then.", vi: "Cảm ơn đã báo trước! Mình sẽ đợi đến lúc đó rồi mới triển khai." },
    [
      { en: "Heads up? Okay, I'm looking at the ceiling now.", vi: "(Ngẩng đầu lên á? Được, tôi đang nhìn trần nhà.)", why: "Hiểu từng chữ: a heads-up là lời báo trước." },
      { en: "Thanks. I'll deploy at 3:30 then.", vi: "(Cảm ơn. Vậy tôi sẽ triển khai lúc 3 rưỡi.)", why: "Mâu thuẫn: 3 rưỡi máy chủ đang bảo trì, không triển khai được." },
    ],
    { en: "a heads-up", vi: "lời báo trước" },
  ),
  t(
    "ch-doable",
    "chat",
    "linh",
    { en: "I've updated the designs. Could you check if the new layout is doable?", vi: "Mình đã cập nhật bản thiết kế. Bạn xem bố cục mới có làm được không?" },
    { en: "Thanks! I'll check it this afternoon and let you know if anything is tricky.", vi: "Cảm ơn! Chiều nay mình xem và báo bạn nếu có chỗ nào khó." },
    [
      { en: "Everything is doable if you pay me more.", vi: "(Cái gì cũng làm được nếu trả tôi thêm tiền.)", why: "Thiếu chuyên nghiệp với đồng nghiệp. Hãy trả lời về chuyện kỹ thuật." },
      { en: "I checked it tomorrow.", vi: "(Ngày mai tôi đã xem nó.)", why: "Sai thì: checked là quá khứ, không đi với tomorrow. Nói I'll check it tomorrow." },
    ],
    { en: "let you know", vi: "báo cho bạn biết" },
  ),
  t(
    "ch-pair",
    "chat",
    "anna",
    { en: "Are you free to pair on this bug later?", vi: "Lát nữa bạn rảnh làm cặp với mình xử lý lỗi này không?" },
    { en: "Yes, I'm free after 2. Does that work for you?", vi: "Có, sau 2 giờ mình rảnh. Giờ đó được không chị?" },
    [
      { en: "A pair? Like a pear, the fruit?", vi: "(Một cặp? Như quả lê à?)", why: "Hiểu sai: pair on something là làm cặp (pair programming): hai người cùng làm một việc." },
      { en: "I'm free, but I'm busy.", vi: "(Tôi rảnh, nhưng tôi bận.)", why: "Tự mâu thuẫn. Nói rõ giờ nào bạn rảnh." },
    ],
    { en: "does that work for you?", vi: "như vậy có tiện cho bạn không?" },
  ),
  t(
    "ch-pushed-main",
    "chat",
    "minh",
    { en: "Sorry, I pushed to main by mistake 😬", vi: "Xin lỗi, mình lỡ đẩy thẳng lên main 😬" },
    { en: "No worries, it happens. Let's revert it and open a PR instead.", vi: "Không sao, ai cũng có lúc vậy. Mình hoàn tác rồi mở PR thay thế nhé." },
    [
      { en: "You are so stupid.", vi: "(Bạn ngu thật.)", why: "Xúc phạm đồng nghiệp. Lỗi đã xảy ra, hãy cùng sửa." },
      { en: "Don't worry, just push more to main.", vi: "(Đừng lo, cứ đẩy thêm lên main.)", why: "Lời khuyên sai: đẩy thêm lên main làm mọi chuyện tệ hơn." },
    ],
    { en: "no worries, it happens", vi: "không sao, chuyện thường mà" },
  ),
  t(
    "ch-link",
    "chat",
    "sarah",
    { en: "Can you send me the link to the test build?", vi: "Bạn gửi mình đường dẫn bản build thử nghiệm được không?" },
    { en: "Sure, here's the link. Let me know if it doesn't open.", vi: "Được, đường dẫn đây. Không mở được thì báo mình nhé." },
    [
      { en: "I sended it to you already.", vi: "(Tôi gửi cho bạn rồi.)", why: "Sai: quá khứ của send là sent, không phải sended." },
      { en: "Find it yourself.", vi: "(Tự đi mà tìm.)", why: "Cộc. Gửi một đường dẫn chỉ mất vài giây." },
    ],
    { en: "here's the link", vi: "đường dẫn đây" },
  ),
  t(
    "ch-build-broken",
    "chat",
    "raj",
    { en: "The build is broken again. Did anyone change the config?", vi: "Build lại hỏng rồi. Có ai sửa cấu hình không?" },
    { en: "I changed it this morning. Let me check, I might have broken it.", vi: "Sáng nay mình có sửa. Để mình kiểm tra, có thể mình làm hỏng." },
    [
      { en: "Config broken, build broken, everything broken.", vi: "(Cấu hình hỏng, build hỏng, cái gì cũng hỏng.)", why: "Không có thông tin gì giúp được. Hãy nói bạn có sửa gì không." },
      { en: "I changed it, but I won't say what.", vi: "(Tôi có sửa, nhưng không nói sửa gì đâu.)", why: "Không hợp tác: biết mình đã sửa gì sẽ giúp tìm lỗi nhanh." },
    ],
    { en: "I might have broken it", vi: "có thể mình đã làm hỏng" },
  ),

  /* ---- email with the client */
  t(
    "em-update",
    "email",
    "david",
    { en: "Could you give us an update on the login bug?", vi: "Bạn cập nhật cho chúng tôi về lỗi đăng nhập được không?" },
    { en: "Hi David, we've found the cause and a fix is being tested. We expect to release it tomorrow.", vi: "Chào David, chúng tôi đã tìm ra nguyên nhân và bản sửa đang được kiểm thử. Dự kiến mai sẽ phát hành." },
    [
      { en: "Hi David, a bug is a bug. We fix it when we fix it.", vi: "(Chào David, lỗi là lỗi. Khi nào sửa thì sửa.)", why: "Thiếu chuyên nghiệp với khách. Hãy nói đang làm gì và khi nào xong." },
      { en: "Hi David, we have fixed it tomorrow.", vi: "(Chào David, chúng tôi đã sửa nó ngày mai.)", why: "Sai thì: have fixed (đã xong) không đi với tomorrow. Nói We'll fix it by tomorrow." },
    ],
    { en: "give someone an update", vi: "cập nhật tình hình cho ai" },
  ),
  t(
    "em-dark-mode",
    "email",
    "david",
    { en: "We'd like to add a dark mode. Is it possible before the launch?", vi: "Chúng tôi muốn thêm chế độ tối. Có kịp trước ngày ra mắt không?" },
    { en: "Thanks for the idea! It's possible, but it would push the launch back about a week. Shall we plan it for the next release?", vi: "Cảm ơn ý tưởng! Làm được, nhưng sẽ lùi ngày ra mắt khoảng một tuần. Mình đưa nó vào bản tiếp theo nhé?" },
    [
      { en: "No.", vi: "(Không.)", why: "Quá cộc với khách. Hãy giải thích ảnh hưởng và đưa ra lựa chọn." },
      { en: "Yes, we can do everything before the launch with no extra time!", vi: "(Có, chúng tôi làm được hết trước ngày ra mắt mà không tốn thêm thời gian!)", why: "Hứa quá sức: thêm tính năng luôn tốn thời gian, hứa rồi trễ còn tệ hơn." },
    ],
    { en: "push something back", vi: "lùi cái gì lại (lịch, ngày)" },
  ),
  t(
    "em-resend",
    "email",
    "david",
    { en: "I didn't receive the weekly report. Could you resend it?", vi: "Tôi chưa nhận được báo cáo tuần. Bạn gửi lại được không?" },
    { en: "Apologies for that. I've resent it. Please let me know if it doesn't arrive.", vi: "Xin lỗi về chuyện đó. Tôi đã gửi lại rồi. Nếu vẫn chưa nhận được, anh báo tôi nhé." },
    [
      { en: "You didn't check your email carefully.", vi: "(Anh không kiểm tra thư cẩn thận.)", why: "Đổ lỗi cho khách. Cứ gửi lại và xin lỗi cho nhẹ nhàng." },
      { en: "I resended it.", vi: "(Tôi đã gửi lại.)", why: "Sai: quá khứ của resend là resent." },
    ],
    { en: "apologies for that", vi: "xin lỗi về điều đó (trang trọng)" },
  ),
  t(
    "em-demo",
    "email",
    "david",
    { en: "Can we schedule a demo next week?", vi: "Tuần sau mình hẹn một buổi trình diễn được không?" },
    { en: "Of course. Would Tuesday at 10 am or Wednesday afternoon work for you?", vi: "Tất nhiên. Thứ Ba lúc 10 giờ sáng hoặc chiều thứ Tư có tiện cho anh không?" },
    [
      { en: "A demo? We don't have time for that.", vi: "(Trình diễn á? Chúng tôi không có thời gian.)", why: "Không hợp tác với khách. Hãy đề xuất vài khung giờ." },
      { en: "Yes, next week on last Monday.", vi: "(Vâng, tuần sau vào thứ Hai tuần trước.)", why: "Mâu thuẫn thời gian: next week và last Monday không đi cùng nhau." },
    ],
    { en: "would ... work for you?", vi: "... có tiện cho bạn không?" },
  ),
  t(
    "em-slow",
    "email",
    "david",
    { en: "The app was very slow this morning. What happened?", vi: "Sáng nay ứng dụng rất chậm. Có chuyện gì vậy?" },
    { en: "Sorry for the trouble. A database job ran longer than usual. We've fixed it and are monitoring closely.", vi: "Xin lỗi vì sự bất tiện. Một tác vụ cơ sở dữ liệu chạy lâu hơn bình thường. Chúng tôi đã sửa và đang theo dõi sát." },
    [
      { en: "It's your internet.", vi: "(Do mạng của anh đấy.)", why: "Đổ lỗi khi chưa kiểm tra. Hãy tìm hiểu nguyên nhân và giải thích." },
      { en: "The app is slow because it is slow.", vi: "(Ứng dụng chậm vì nó chậm.)", why: "Nói vòng vo, không có thông tin gì." },
    ],
    { en: "sorry for the trouble", vi: "xin lỗi vì sự bất tiện" },
  ),
  t(
    "em-requirements",
    "email",
    "david",
    { en: "Please find attached the new requirements.", vi: "Gửi anh/chị yêu cầu mới trong tệp đính kèm." },
    { en: "Thanks, David. I'll review them and get back to you with any questions by Friday.", vi: "Cảm ơn David. Tôi sẽ xem và phản hồi anh các câu hỏi trước thứ Sáu." },
    [
      { en: "Thanks, I'll read it when I'm free. Maybe never.", vi: "(Cảm ơn, rảnh thì tôi đọc. Có khi chẳng bao giờ.)", why: "Thiếu chuyên nghiệp với khách. Hãy hẹn một thời điểm cụ thể." },
      { en: "Thanks, I'll get back you soon.", vi: "(Cảm ơn, tôi sẽ phản hồi anh sớm.)", why: "Thiếu giới từ: nói get back to you." },
    ],
    { en: "get back to someone", vi: "phản hồi lại ai sau" },
  ),
  t(
    "em-thanks",
    "email",
    "david",
    { en: "Thank you for the quick fix!", vi: "Cảm ơn bạn đã sửa nhanh!" },
    { en: "You're welcome! Glad it's working now. Let us know if anything else comes up.", vi: "Không có gì! Mừng là giờ chạy ổn rồi. Có gì phát sinh anh cứ báo nhé." },
    [
      { en: "Yes, we are very fast, not like other company.", vi: "(Vâng, chúng tôi rất nhanh, không như công ty khác.)", why: "Khoe khoang và sai ngữ pháp (other companies)." },
      { en: "Welcome to you too.", vi: "(Chào mừng anh luôn.)", why: "Sai cách đáp: cảm ơn thì đáp You're welcome, không phải Welcome to you." },
    ],
    { en: "if anything else comes up", vi: "nếu có gì khác phát sinh" },
  ),

  /* ---- meetings */
  t(
    "mt-cut-out",
    "meeting",
    "sarah",
    { en: "Sorry, could you repeat that? You cut out for a second.", vi: "Xin lỗi, bạn nhắc lại được không? Tiếng bạn bị mất một chút." },
    { en: "Sure. I said the release is ready for testing.", vi: "Được. Mình nói là bản phát hành đã sẵn sàng để kiểm thử." },
    [
      { en: "I didn't cut anything, I don't have scissors.", vi: "(Tôi có cắt gì đâu, tôi không có kéo.)", why: "Hiểu từng chữ: cut out là tiếng bị mất, bị ngắt khi gọi." },
      { en: "Why you don't listen?", vi: "(Sao bạn không nghe?)", why: "Sai ngữ pháp (Why don't you listen?) và trách người khác khi lỗi là do đường truyền." },
    ],
    { en: "you cut out", vi: "tiếng của bạn bị mất" },
  ),
  t(
    "mt-wrap-up",
    "meeting",
    "anna",
    { en: "Does anyone have questions before we wrap up?", vi: "Có ai còn câu hỏi trước khi mình kết thúc không?" },
    { en: "Just one: who's going to update the documentation?", vi: "Chỉ một câu thôi: ai sẽ cập nhật tài liệu?" },
    [
      { en: "Wrap up? Like wrapping a gift?", vi: "(Gói lại á? Như gói quà?)", why: "Hiểu từng chữ: wrap up là kết thúc cuộc họp." },
      { en: "I have many questions, but I won't ask them.", vi: "(Tôi có nhiều câu hỏi nhưng sẽ không hỏi.)", why: "Kỳ lạ: có câu hỏi thì đây đúng là lúc để hỏi." },
    ],
    { en: "wrap up", vi: "kết thúc, chốt lại" },
  ),
  t(
    "mt-deadline",
    "meeting",
    "sarah",
    { en: "What do you think about moving the deadline?", vi: "Bạn nghĩ sao về việc dời hạn chót?" },
    { en: "I think it's a good idea. It gives us time to test properly.", vi: "Mình nghĩ đó là ý hay. Nó cho mình thêm thời gian kiểm thử cẩn thận." },
    [
      { en: "I think about it yesterday.", vi: "(Tôi nghĩ về nó hôm qua.)", why: "Sai thì (thought) và không nói bạn nghĩ gì." },
      { en: "I don't think. Thinking isn't my job.", vi: "(Tôi không nghĩ. Suy nghĩ không phải việc của tôi.)", why: "Cộc và bỏ lỡ cơ hội góp ý." },
    ],
    { en: "what do you think about...?", vi: "bạn nghĩ sao về...?" },
  ),
  t(
    "mt-share-screen",
    "meeting",
    "anna",
    { en: "Can you share your screen?", vi: "Bạn chia sẻ màn hình được không?" },
    { en: "Sure, one moment... Can everyone see my screen now?", vi: "Được, chờ chút... Giờ mọi người thấy màn hình của mình chưa?" },
    [
      { en: "I can't share it, the screen is mine.", vi: "(Tôi không chia được, màn hình là của tôi.)", why: "Hiểu sai: share your screen là chiếu màn hình cho mọi người cùng xem." },
      { en: "Yes I share now my screen for you see.", vi: "(Vâng tôi chia sẻ giờ màn hình tôi cho bạn xem.)", why: "Sai trật tự từ: nói I'm sharing my screen now so you can see it." },
    ],
    { en: "can everyone see my screen?", vi: "mọi người thấy màn hình của mình chưa?" },
  ),
  t(
    "mt-offline",
    "meeting",
    "sarah",
    { en: "This is a big topic. Let's take it offline.", vi: "Chủ đề này lớn. Mình bàn riêng sau nhé." },
    { en: "Sure, I'll message you after the meeting so we can discuss it.", vi: "Được, họp xong mình nhắn bạn để bàn tiếp." },
    [
      { en: "Okay, I'll turn off my Wi-Fi.", vi: "(Được, tôi sẽ tắt Wi-Fi.)", why: "Hiểu từng chữ: take it offline là bàn riêng sau, ngoài cuộc họp." },
      { en: "No, let's discuss it for one more hour now.", vi: "(Không, bàn thêm một tiếng nữa ngay bây giờ đi.)", why: "Lờ đi đề nghị và làm mất thời gian của cả nhóm." },
    ],
    { en: "take it offline", vi: "bàn riêng sau, ngoài cuộc họp" },
  ),
  t(
    "mt-walk-through",
    "meeting",
    "anna",
    { en: "Could you walk us through your solution?", vi: "Bạn trình bày từng bước giải pháp của bạn được không?" },
    { en: "Of course. First I'll show the new data flow, then the changes to the API.", vi: "Tất nhiên. Đầu tiên mình trình bày luồng dữ liệu mới, sau đó là các thay đổi ở API." },
    [
      { en: "Walk? But the office is very small.", vi: "(Đi bộ á? Nhưng văn phòng nhỏ lắm.)", why: "Hiểu từng chữ: walk someone through là giải thích từng bước." },
      { en: "My solution is good. Next.", vi: "(Giải pháp của tôi tốt. Tiếp.)", why: "Không giải thích gì: mọi người muốn hiểu cách bạn làm." },
    ],
    { en: "walk someone through something", vi: "giải thích từng bước cho ai" },
  ),
  t(
    "mt-disagree",
    "meeting",
    "sarah",
    { en: "I'm afraid I have to disagree. I think users want a simpler screen.", vi: "E là mình không đồng ý. Mình nghĩ người dùng muốn màn hình đơn giản hơn." },
    { en: "That's fair. Could we test both versions with a few users and decide?", vi: "Cũng hợp lý. Mình thử cả hai bản với vài người dùng rồi quyết định nhé?" },
    [
      { en: "You are wrong and you know nothing.", vi: "(Bạn sai rồi và bạn chẳng biết gì.)", why: "Thô lỗ. Bất đồng thì đưa lý do hoặc đề xuất cách thử." },
      { en: "I'm afraid too. What are you scared of?", vi: "(Tôi cũng sợ. Bạn sợ gì vậy?)", why: "Hiểu sai: I'm afraid... ở đây là cách nói lịch sự (e là, rất tiếc), không phải sợ." },
    ],
    { en: "I'm afraid I have to disagree", vi: "e là mình không đồng ý (lịch sự)" },
  ),
];

export const officeTask = (id: string) => OFFICE_TASKS.find((x) => x.id === id);

/** how many tasks the office has a day, and what each pays: right the first time, or after a wrong reply */
export const OFFICE_PER_DAY = 4;
export const OFFICE_PAY = { first: { coins: 15, xp: 8 }, later: { coins: 5, xp: 3 } };
/**
 * The meeting room: each day a few lines to hear and fill in the missing word, and a few replies to say out
 * loud (the browser listens where it can; elsewhere the learner says it and marks it done, for less).
 */
export const MEETING = {
  listen: 5,
  speak: 3,
  pay: {
    listenFirst: { coins: 4, xp: 2 },
    listenLater: { coins: 1, xp: 1 },
    speak: { coins: 6, xp: 3 },
    speakSelf: { coins: 2, xp: 2 },
  },
  /** the share of a reply's words the browser must hear to count it said */
  pass: 70,
};
