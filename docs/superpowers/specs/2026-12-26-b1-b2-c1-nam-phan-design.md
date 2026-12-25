# B1, B2 và C1 học theo năm phần ngắn

- **Ngày:** 2026-12-26
- **Yêu cầu:** "làm tiếp B1 đi, xong merge vào master cho tôi nhé"; "làm đủ luôn hết nhé"; "bạn cứ làm hết các phần mà chưa làm đi". Ràng buộc còn hiệu lực: "đừng sửa gì vào game nông trại nhé".
- **Trạng thái:** B1, rồi B2 và C1 cùng đề thi thử cho cả năm cấp lên trang ngày 2026-12-26. 29 hội thoại của B2 và C1 chưa có tranh lúc lên trang (danh sách `TO_DRAW` trong `src/content/pictures/index.test.ts`), vẽ xong bài nào thì thêm bài đó.
- Đọc trước: `2026-12-25-a2-nam-phan-va-menu-thi-design.md`. Tài liệu này chỉ ghi phần thêm và phần khác đi.

## 1. Năm phần, giống A2

Từ mới, Hội thoại, Luyện câu, Bài đọc, Nói và viết. Không thêm loại phần mới: người học lên cấp gặp đúng cách học đã quen. Dữ liệu từng bài nằm ở `src/content/parts/<cấp>/`, khóa nào có phần nào vẫn khai báo ở `COURSE_PARTS` trong `src/lib/part-marks.ts`.

| | A2 | B1 | B2 | C1 |
|---|---|---|---|---|
| Bài mẫu của tin nhắn (số từ) | 30–50 | 45–60 | 55–70 | 65–80 |
| Người học viết ít nhất (số từ) | 25 | 30 | 35 | 40 |

## 2. Dài bao lâu

- Chữ ở cấp cao khó và dài hơn, nên một lượt được lên kế hoạch theo tốc độ đọc và viết của từng cấp (`PACES` trong `src/lib/practice-time.ts`). Các con số này là ước lượng thận trọng: 109, 125 và 143 từ một phút cho B1, B2 và C1. Người bản ngữ đọc 238 từ một phút; sinh viên học tiếng Anh sáu năm đọc 139 từ nếu hiểu bài, 61 từ nếu chưa hiểu (Hirai 1999, dẫn lại trong Brysbaert 2019). Chưa tìm được nghiên cứu nào cho số theo từng cấp. Có người học thật thì đo lại.
- Từ B1, khi phần bắt buộc đã gần đầy lượt thì nhường chỗ theo thứ tự: vài từ lẻ còn lại, một câu bài tập, bảng ghép cặp thứ ba, rồi bảng cuối có từ vừa học. Bốn từ mà mục "Mai có gì?" có thể đã nêu tên thì luôn được hỏi (`sureOf` trong `src/lib/due.ts`). A1 và A2 giữ nguyên như trước.
- Bộ mô phỏng (`tools/learner-sim/run.ts`) có thêm người học B1, B2 và C1, mỗi ngày một và hai lượt. Mỗi ngày hai lượt thì mỗi cấp mất khoảng 110–120 ngày. Mỗi ngày một lượt thì B1 mất khoảng 315 ngày, B2 khoảng 380, C1 khoảng 400: từ cũ phải ôn đã nhiều, nên năm lượt thì gần bốn lượt là ôn. Trang Bắt đầu nói rõ điều này và khuyên giữ hai lượt mỗi ngày.

## 3. Nghĩa của từ trong bài đọc

Chạm vào một từ trong bài đọc thì hiện nghĩa. Bảng từ của khóa chỉ biết nghĩa của từ khi đứng riêng, nên trong câu hay lệch ("at all" hiện "tất cả"). `src/content/in-text/` ghi nghĩa của từ và cụm từ đúng trong từng bài; bài kiểm bắt buộc mọi từ của bài đọc đều có nghĩa.

## 4. Từ mới gặp trong hội thoại và bài đọc

Từ mà bài dùng nhưng khóa chưa dạy được gom vào chủ đề "Từ hay gặp" của kho từ, mang dấu `late: true`, nên trò chơi không nhận chúng.

## 5. Không đổi

Nông trại và mọi trò chơi, điểm, xu, trần điểm mỗi ngày, mục tiêu lưu sẵn, luật qua bài, cách chấm. Người đang học dở không bị kéo lại: chỗ họ đứng được nhớ khi mở bản mới lần đầu (`CHANGED_COURSES`). Riêng một lượt B1 đang bỏ dở đúng ngày đổi thì bắt đầu lại lượt đó. Các trò chơi khác ngoài nông trại lấy câu từ bài học, nên đổi theo một câu B1 đã sửa trong bài "Quy định và mục đích".

## 6. Còn để lại

- Giọng hội thoại của A2 trở lên là giọng máy. Đoạn nghe người thật mới chỉ có ở A1.
- Đề thi thử mới chỉ có cho A1.
- Khóa phát âm vẫn luyện cả bài trong một lượt.
- Chưa đo được điểm và thời gian của người học thật.
