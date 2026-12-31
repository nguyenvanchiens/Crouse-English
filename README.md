# Crouse English

Khóa học tiếng Anh miễn phí cho người Việt: Bước 0 (phát âm với IPA) rồi lộ trình A1 → C1. Mỗi bài có bài giảng tiếng Việt, từ vựng có IPA và trọng âm, hội thoại đóng vai được, đọc hiểu, bài tập chấm ngay (kể cả sửa lỗi sai), luyện nói bằng nhận diện giọng nói và một nhiệm vụ viết tự chấm theo tiêu chí. Cuối mỗi chương có bài ôn tập; cuối khóa có đề kiểm tra riêng để nhận chứng chỉ.

## Chạy dự án

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # kiểm tra logic và toàn bộ nội dung bài học
npm run lint
npm run build    # xuất trang tĩnh ra thư mục out/
npm run deploy   # build rồi đẩy lên Cloudflare (cần đăng nhập wrangler)
```

Next.js 16 (App Router) với `output: "export"`: mọi trang được dựng sẵn thành HTML tĩnh, không có máy chủ. Tiến độ học lưu trong `localStorage` của trình duyệt (không có tài khoản).

Trước khi deploy, điền địa chỉ công khai của trang vào `src/site.json` (ví dụ `{ "url": "https://hoc.example.com" }`).
Còn để trống thì link chia sẻ lên Facebook, Zalo không có ảnh, và lời nhắc học trong lịch điện thoại không có link để bấm vào học.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `src/content/types.ts` | Kiểu dữ liệu của khóa học, bài học, các bước và dạng bài tập |
| `src/content/builders.ts` | Hàm viết nội dung: `lesson()`, `reading()`, `mc()`, `fill()`, `reorder()`, `listen()`, `listenQ()`, `correct()`… |
| `src/content/courses/` | Mỗi file một khóa: thông tin khóa, chương, bài viết trực tiếp và đề cuối khóa `finalTest` |
| `src/content/lessons/<cấp>/` | Mỗi file một bài học |
| `src/content/review.ts` | Sinh bài ôn tập chương và bài kiểm tra cuối khóa |
| `src/content/placement.ts` | Ngân hàng câu hỏi kiểm tra trình độ (A1 → C1). Mỗi lần làm rút tối đa 40 câu và dừng khi đã chắc cấp (`src/lib/placement.ts`) |
| `src/content/wordbanks/` | Kho từ vựng thêm theo chủ đề cho từng cấp (khoảng 450 từ mỗi cấp, IPA và cấp CEFR đối chiếu Cambridge Dictionary) |
| `src/content/self-study.ts` | Kế hoạch tự học ngoài khóa và tài liệu miễn phí cho từng cấp |
| `src/lib/` | Chấm điểm, tiến độ, lịch ôn, giọng nói |
| `src/lib/due.ts` | Luật ôn tập: từ và câu sai nào đến hạn, khi nào ôn trước bài mới, một lượt hỏi bao nhiêu |
| `src/lib/practice-build.ts` | Ghép một lượt luyện 5 phút, của một bài hoặc của cả sổ ôn |
| `src/lib/learn-path.ts` | Bước học tiếp theo: bài mới, bài kiểm tra cuối cấp, chương cần học lại, lên cấp |
| `src/lib/step-text.ts` | Câu chữ của các bước đó, dùng chung cho mọi trang và mọi nút |
| `src/app/du-lieu/on-tap/` | Từ và bài tập của từng khóa, xuất thành file JSON lúc build để lượt ôn tải về |
| `tools/learner-sim/` | Người học giả lập, học nhiều tháng bằng chính mã của trang. Chạy lại khi sửa luật ôn: `npx vite-node --config vitest.config.ts tools/learner-sim/run.ts` |
| `tools/browser-check/` | Kiểm tra bản vừa build bằng trình duyệt thật: thẻ chính của 30 người học ở nhiều cỡ màn hình, một lượt luyện, năm phần của bài, bài học đầy đủ, một bài kiểm tra, cập nhật từ bản đang chạy, mất mạng, nông trại. Mở `node tools/browser-check/serve.mjs` ở cửa sổ khác rồi chạy `node tools/browser-check/run.mjs` |
| `tools/game-data/` | So dữ liệu các trò chơi nhận được với một commit trước, từng byte, từ của nông trại in riêng. Chạy khi sửa nội dung bài học: `node tools/game-data/same.mjs [commit]` |
| `src/content/stories/` | 40 truyện đọc và nghe, mỗi cấp tám truyện: `data/<slug>.json` là bản gốc, `shelf.ts` là danh sách, tiếng ở `public/du-lieu/truyen/`. Sửa truyện thì sửa thẳng file JSON |
| `src/content/exam-sets/` | 57 bộ luyện dạng bài thi, A2 đến C1: `data/<slug>.json` là bản gốc, `shelf.ts` là danh sách, tiếng ở `public/du-lieu/luyen-thi/`. Sửa thì sửa thẳng file JSON |
| `src/lib/slips.ts` | Máy chỉ lỗi thường gặp trong bài viết của người học |
| `tools/stories/` | Cách làm ra các truyện: lấy bản ghi, khớp chữ với tiếng, soát lỗi, dựng (xem `BRIEF.md`) |
| `tools/exam-sets/` | Cách làm ra các bộ luyện dạng bài thi (`/luyen-thi`): đề bài cho người viết, soát lỗi, thu âm, nghe lại, dựng (xem `BRIEF.md`) |
| `tools/level-exam/` | Đề thi do người chưa thấy trang viết, và học xong mỗi cấp thì làm được bao nhiêu câu (xem `README.md` ở đó) |
| `tools/writing-check/` | Thử máy chỉ lỗi trên các bài viết có sẵn lời sửa: nhận ra bao nhiêu phần trăm, báo nhầm mấy câu |
| `src/components/lesson/` | Giao diện từng bước của bài học |

## Viết nội dung

Đọc `docs/superpowers/content-authoring-brief.md` trước khi viết hoặc sửa bài. Test `src/lib/content.test.ts` kiểm tra chuẩn của mọi bài: đủ 7 bước, số câu và dạng bài tập, độ dài bài đọc và bài viết theo cấp, IPA kiểu Anh-Anh, không dạy lại từ vựng của cấp dưới, và đề cuối khóa không chép câu hỏi trong bài.

Mỗi cấp từ A1 đến C1 có khoảng 11–13 giờ bài học. Cambridge English ước tính cần 90–100 giờ học để đạt A1 và 700–800 giờ để đạt C1 (tính từ đầu), nên trang khóa học ghi rõ số giờ đó kèm kế hoạch tự học ngoài khóa.

Giáo viên của mỗi khóa là nhân vật dẫn dắt; trang không hiển thị đánh giá hay số liệu học viên chưa có thật.
