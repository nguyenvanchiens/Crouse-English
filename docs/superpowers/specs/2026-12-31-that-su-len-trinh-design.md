# Học hết lộ trình có thật sự lên trình không: rà toàn bộ, thi thử, và 40 truyện

- **Ngày:** 2026-12-31
- **Yêu cầu:** "hãy vào vai 1 master đi dò lại hết các khóa học, các kiến thức của dự án, xem có gì cần cải tiến cái nào chưa đúng thì sửa đổi, tự cho học thử với lộ trình đầy đủ thì trình độ có lên thực sự hay không … hãy làm cho website phải đạt chuẩn của 1 khóa học giúp được thật sự". Về nông trại: "cần sửa cứ sửa, tùy bạn, bạn quyết định hết".
- **Trạng thái:** đã làm xong.

## 1. Rà kiến thức

Mọi khóa (A1 đến C1, phát âm), kho từ, bài luyện, đề cuối khóa, thi thử, kiểm tra trình độ, sổ tay ngữ pháp được đọc lại từng câu; mỗi chỗ nghi sai có một lượt đọc khác thử bác lại rồi mới sửa (cả hai lượt do AI làm). Đã sửa khoảng 285 chỗ: đáp án thứ hai cũng đúng mà không nhận, giải thích sai luật, nghĩa lệch, phiên âm, câu tiếng Anh gượng. Đề thi thử B1, B2, C1 chấm điểm nói và viết theo nấc như phiếu chấm của telc.

Từ của nông trại đổi theo bài học: hai câu ví dụ A2 (member, swimsuit) và năm mục C1 (beneficiary, foreshadow, degrade, etymology, saola). Luật chơi và phần thưởng giữ nguyên.

## 2. Thi thử trước và sau khi học

Mỗi cấp một đề 40 câu viết mới, không lấy từ trang. Người chấm (AI) chỉ được tính một câu là làm được khi những gì trang dạy đủ để làm câu ấy. Đây là phép đo **nội dung**, không phải kết quả của người học thật: người thật còn quên và nhầm.

| Cấp | Trước khi học cấp đó | Học xong các bài của cấp |
|---|---|---|
| A1 | 3/40 | 34/40 |
| A2 | 9/40 | 32/40 |
| B1 | 5/40 | 32/40 |
| B2 | 8/40 | 29/40 |
| C1 | 2/40 | 25/40 |

Vậy lộ trình dạy đúng thứ cần học và trình độ có lên ở từng cấp, nhưng càng lên cao càng thiếu. Thiếu giống nhau ở mọi cấp: đọc và nghe **dài**, nói liền 1–3 phút, câu hỏi hỏi bằng tiếng Anh với lời diễn đạt khác bài, và vài chục điểm chưa bài nào dạy.

## 3. 40 truyện

Mỗi cấp tám truyện, xếp rải theo các bài. A1 và A2 là truyện tự viết, đọc bằng giọng máy (trang nói rõ). B1 đến C1 là truyện và phóng sự của VOA Learning English (tài sản công), và truyện ngắn nguyên bản đã hết bản quyền, người thật đọc.

Mỗi truyện có bốn phần, không phần nào khóa:

1. **Đọc và nghe**: đoạn đang đọc sáng lên, chạm vào từ thì hiện nghĩa và thêm được vào sổ ôn, dịch từng đoạn, nghe chậm, nhớ chỗ đọc dở.
2. **Câu hỏi** bằng tiếng Anh, lựa chọn diễn đạt khác bài.
3. **Điểm mới**: một điểm mà đề thi thử cho thấy chưa bài nào dạy, có bài làm thử.
4. **Kể lại**: nói 1–2 phút theo đồng hồ rồi viết, so với bài mẫu, máy chỉ lỗi thường gặp.

Trang chủ mời một truyện mỗi ngày khi đã học đủ số bài của cấp, sau lượt ôn và lượt từ mới; bài kiểm tra cuối cấp không phải chờ truyện nào; "Để sau" thì không hỏi lại truyện đó. "Luyện nhanh" vẫn là một lượt ngắn. Đọc một truyện tính là một buổi học.

Làm và soát: `tools/stories/` (BRIEF.md). Sau lần dựng này, `src/content/stories/data/<slug>.json` là bản gốc của từng truyện: sửa thẳng ở đó rồi chạy `npx vitest run src/lib/stories.test.ts`. Chỉ chạy lại `build.ts` khi còn đủ `tools/stories/.work/`.

## 4. Cả lộ trình, đo lại

Người học giả bắt đầu từ số không, chỉ bấm nút chính (`tools/learner-sim/whole.ts`), tới bài thi C1:

| Bốn lượt mỗi ngày | Trước | Có truyện |
|---|---|---|
| Ngày | 765 | 786 |
| Giờ học trên trang | 310 | 334 |
| Từ đã gặp | 4.107 | 4.137 |
| Phút nghe | 961 | 1.315 |
| Từ tiếng Anh đã đọc | 27.770 | 71.006 |
| Từ đã nói | 7.939 | 13.105 |
| Từ đã viết | 3.802 | 7.951 |

Ba lượt mỗi ngày: 916 ngày, 293 giờ. Trí nhớ của người học giả là đường quên tự đặt.

## 5. Máy chỉ lỗi trong bài viết

`src/lib/slips.ts` nhận ra các lỗi người Việt hay mắc (thiếu be, thiếu s, mạo từ, giới từ…). Thử trên bài viết chưa từng dùng để viết luật: nhận ra **26%** số lỗi (A1 49%, A2 29%, B1 20%, B2 14%), không báo nhầm câu nào. Trang nói thẳng con số "khoảng một phần tư" và mời so với bài mẫu hoặc nhờ AI. Các bài viết đó do AI viết theo lối người học, chưa phải bài của người thật. Chạy lại: `tools/writing-check/blind.ts`.

## 6. Đo tiến bộ thật của từng người

Trang nhớ mọi lần kiểm tra trình độ, đặt lần này cạnh lần trước ("Từ A1 lên A2 sau 40 ngày") ở `/cua-toi`, và mời đo lại sau 30 ngày.

## 7. Còn thiếu gì

- Chưa có số liệu của người học thật nào.
- Khoảng 330 giờ là chưa bằng nửa số giờ Cambridge ước tính để đạt C1 (700–800). Trang không hứa "học xong là đạt C1".
- Không ai nghe và sửa bài nói; bài viết chỉ được chỉ khoảng một phần tư số lỗi.
