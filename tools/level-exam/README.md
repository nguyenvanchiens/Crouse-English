# Học xong một cấp thì làm được bao nhiêu phần của đề thi cấp đó

Đo **nội dung** của trang bằng đề thi do người chưa từng thấy trang viết ra. Không đo người học thật: người thật còn quên và nhầm.

1. `npx vite-node --config vitest.config.ts tools/level-exam/syllabus.ts` viết ra `.work/` mọi thứ trang dạy, theo cấp: bài học, từ, truyện, luyện dạng bài thi.
2. `exam.workflow.js` (công cụ Workflow của Claude Code, `args` là các đề cần chạy, ví dụ `["C1-1", "C1-2"]`): mỗi đề có một người viết không được mở kho mã, ra 40 câu theo kiểu Cambridge hoặc telc; rồi một người chấm khác đọc `.work/` và xét từng câu ở ba thời điểm: trước khi học cấp đó, học xong các bài, học xong cả truyện và luyện dạng bài thi. "Làm được" chỉ khi chỉ ra được chỗ trang dạy điều quyết định câu ấy.
3. Lưu kết quả vào `.work/<tên>.json`, rồi `python -X utf8 tools/level-exam/marks.py .work/<tên>.json [đề ...]` đếm điểm, liệt kê câu chưa được và chỗ thiếu.

**Mức đạt**, chốt trước lần thi thứ hai: từ 24/40 câu, trong đó nghe từ 7/11, đọc từ 7/11, từ và ngữ pháp từ 9/14, ít nhất một trong hai bài viết và một trong hai bài nói.

Sửa nội dung theo chỗ thiếu thì lần sau phải dùng **đề mới**: đề đã xem không còn đo được gì. Người viết nội dung không được đọc đề. Khi viết thêm, dạy cả loại (ví dụ cụm giới từ của cấp), không dạy riêng câu đã ra.
