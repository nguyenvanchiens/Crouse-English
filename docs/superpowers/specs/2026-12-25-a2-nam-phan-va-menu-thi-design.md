# A2 học theo năm phần, hình cho từ mới, và mục "Thi và kiểm tra"

- **Ngày:** 2026-12-25
- **Yêu cầu:** "nếu có cải tiến gì bạn cứ bổ sung nhé, tôi giao bạn hoàn toàn nhé, kể cả từ về giao diện hay kiến thức nhé"; "nó chưa có menu cho mấy phần này" (nói về trang thi thử A1); "làm gì làm đi nhé khi nào xong merge vào master cho tôi". Ràng buộc còn hiệu lực: "đừng sửa gì vào game nông trại nhé".
- **Trạng thái:** mục "Thi và kiểm tra" đã lên trang ngày 2026-12-25 (`fb1ac4f`). A2 học theo năm phần và hình từ mới lên trang cùng ngày (`aed61f6`).
- Đọc trước: `2026-12-24-hoc-xong-la-len-a1-design.md`. Tài liệu này chỉ ghi phần thêm và phần khác đi.

## 1. Vì sao

- Người qua A1 quen mỗi bài năm lượt ngắn, sang A2 lại gặp kiểu cũ: chỉ từ và bài tập. Ai chỉ bấm nút chính thì không gặp hội thoại, bài đọc, nói và viết của A2.
- Trang có năm loại bài thi nhưng chỉ vào được bằng cách học tới nơi hoặc biết địa chỉ.
- Từ mới của A1 chỉ có chữ, nên khó nhớ hơn và nhìn khô.

## 2. Các cách đã cân nhắc

1. **Chép nguyên năm phần của A1, có Nghe người thật.** Phải tìm, cắt và nghe duyệt đoạn phim hợp cho 21 bài. Làm vội thì đoạn phim lạc đề.
2. **Bốn phần, bỏ phần nghe người thật.** Lượt ngắn đi nhưng A2 có nhiều ngữ pháp hơn A1, lại không có lượt nào dành cho nó.
3. **Năm phần, thay Nghe người thật bằng Luyện câu.** *(chọn)* Đúng chỗ A2 cần, dùng lại bài tập đã có. Khi tìm được đoạn phim hợp thì thêm phần thứ sáu bằng dữ liệu.

## 3. Năm phần của một bài A2

| Phần | Tên trên màn hình | Nội dung |
|---|---|---|
| `words` | Từ mới | như A1 |
| `talk` | Hội thoại | như A1, hai giọng đọc máy |
| `drill` | Luyện câu | ba từ mới, mẹo ngữ pháp, tới ba câu chọn và ba câu tự gõ, ghép một câu, nói một câu |
| `read` | Bài đọc | như A1 |
| `own` | Nói và viết | hỏi hai câu, rồi viết một tin nhắn trọn vẹn theo ba ý cho sẵn (A1 viết từng câu theo khung) |

- Khóa nào có phần nào nằm ở một chỗ: `COURSE_PARTS` trong `src/lib/part-marks.ts`. Dữ liệu từng bài: `src/content/parts/a2/`.
- Người đang học dở A2 không bị kéo lại: chỗ họ đứng được nhớ khi mở bản mới lần đầu (`CHANGED_COURSES`).
- Hai bài mới, vì đề A2 và B1 hỏi mà khóa chưa dạy: "quick hay quickly" (A2) và "myself và each other" (B1). Cả hai mang dấu `late`, nên trò chơi không nhận từ của chúng.

## 4. Mỗi câu chỉ hỏi một lần trong một lượt

Trước đây câu để ghép hoặc để nói được bốc riêng, nên 4–21% số lượt (tùy cấp) hỏi lại đúng câu của một bài tập trong cùng lượt. Nay câu ghép tránh câu của các bài tập, câu nói tránh cả hai, và hai bài tập cùng một câu không vào chung một lượt. Bài kiểm: `src/lib/session-sentences.test.ts`, chạy trên mọi bài của mọi khóa.

## 5. Hình của từ mới (A1)

- 251 từ mới của A1 có hình riêng, vẽ bằng Meta AI và Gemini, xem từng tấm bằng mắt. Từ nào hình không nói rõ được nghĩa thì để trống, không vẽ gượng.
- Hình hiện trên thẻ từ mới và ở câu hỏi "Từ tiếng Anh nào nghĩa là", chỉ trong các lượt của chính bài dạy từ đó. Lượt ôn giữ biểu tượng nhỏ như trước, vì mỗi tấm chứa hình của cả một bài và nặng khoảng 85 KB.
- Hình tải trước khi tới lượt hiện. Không tải được thì thẻ vẫn đủ chữ và tiếng.
- Bảng tra: `src/content/pictures/`.

## 6. "Thi và kiểm tra" (`/thi`)

- Một mục trong menu thay cho "Kiểm tra trình độ". Trang gom: kiểm tra trình độ, bài kiểm tra cuối của sáu khóa kèm điểm cao nhất của người học, các bài ôn chương, và đề thi thử A1.
- Mục này sáng cả khi đang ở `/kiem-tra-trinh-do` và `/thi-thu-a1` (`src/lib/site-nav.ts`). Danh sách bài thi lấy từ dữ liệu khóa (`src/lib/exams.ts`), không chép tay.

## 7. Không đổi

Nông trại và mọi trò chơi, điểm, xu, trần điểm mỗi ngày, mục tiêu lưu sẵn, luật qua bài, cách chấm, dữ liệu lưu trên máy người học.

## 8. Còn để lại

- Đề thi thử chỉ có cho A1. Cấp trên cần tìm đề mẫu miễn phí phù hợp trước.
- A2 chưa có đoạn nghe người thật; giọng hội thoại của A2 là giọng máy.
- B1 đến C1: xem `2026-12-26-b1-b2-c1-nam-phan-design.md`. Khóa phát âm vẫn luyện cả bài trong một lượt.
- Chưa đo được điểm của người học thật.
