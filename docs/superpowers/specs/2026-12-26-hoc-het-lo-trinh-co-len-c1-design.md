# Học hết lộ trình thì lên tới đâu, và "8 từ mới" trên đường chính

- **Ngày:** 2026-12-26
- **Yêu cầu:** "thử cả khi 1 người không biết gì trải nghiệm hết lộ trình của app thì lên được … C1 hay C2 được không ý, phải trải nghiệm như thế cơ". Phần sửa làm theo quyền đã giao: "Cần cải tiến chỗ nào chưa phù hợp bạn cũng xử lý luôn nhé". Ràng buộc còn hiệu lực: "đừng sửa gì vào game nông trại nhé".
- **Trạng thái:** đã làm xong, đo lại ở mục 8.

## 1. Kết quả thử (trước khi sửa)

Thử bằng `tools/learner-sim/whole.ts`: người học giả bắt đầu từ số không, đi hết đường mà nút chính dẫn, trên chính mã của trang. Trí nhớ của người học giả là đường quên **tự đặt**, chưa có người học thật để đo.

| | Chỉ bấm nút chính | Thêm toàn bộ kho từ |
|---|---|---|
| Từ đã gặp | khoảng 1.200 | khoảng 3.300 |
| Giờ học trên trang | 100–130 | khoảng 270 |
| Số từ hiểu được trong đề C1 mẫu | 87% | 93% |
| Trình độ thật ước chừng | A2 | B1 |

C1 thật cần 730–1.050 giờ (Cambridge) và 3.750–4.500 trong 5.000 từ hay dùng nhất (Milton và Alexiou). Vậy học hết lộ trình **chưa tới C1**; C2 thì không dạy.

Ba lỗ hổng, theo thứ tự nặng nhẹ:

1. **Từ vựng.** Hơn 2.000 từ rất hay dùng không dạy ở đâu; kho từ thì nằm ngoài đường chính, phải tự tìm tới.
2. **Lượng nghe và đọc** quá ít so với số giờ một cấp cần.
3. **Không ai sửa** bài nói và bài viết.

Tài liệu này sửa lỗ hổng thứ nhất.

## 2. Thêm từ

Thêm 82 chủ đề, gần 2.400 từ, chọn từ các danh sách từ hay dùng (NGSL, CEFR-J, Octanove) trừ đi mọi từ trang đã có. Mỗi từ có phiên âm, nghĩa, câu ví dụ, nghĩa của câu, và mẹo khi có điều đáng nói với người Việt. Mỗi mục do một người soạn viết, máy soát (`tools/word-bank/`), rồi một người đọc khác soát lại.

Chủ đề mới mang dấu `late: true` nên **không vào trò chơi nào**, nông trại giữ nguyên bộ từ của nó.

## 3. "8 từ mới": một loại lượt học nữa

Trước đây từ của kho chỉ len vào vài chỗ trống của lượt ôn, mỗi lượt vài từ, không có câu ví dụ. Nay có lượt riêng, khoảng 6 phút, 8 từ.

1. **Chọn từ.** Màn đầu bày 8 từ kế tiếp. Chạm vào từ đã biết thì từ khác thế ngay vào chỗ đó, tối đa 15 từ một lượt; 8 từ còn trên màn là bài học. Người đã biết nhiều thì đi rất nhanh, người mới thì chỉ bấm một nút.
2. **Khởi động** bằng bảng ghép các từ tới ngày ôn, rồi bảng ghép các từ vừa nhận là đã biết. Ghép đúng thì 16 ngày sau mới hỏi lại; ghép sai thì coi như từ mới quên, mai gặp lại.
3. **Hai vòng, mỗi vòng bốn từ:** xem hai thẻ, hỏi hai từ, lại hai thẻ, hỏi hai từ, rồi ghép cả bốn. Hỏi cách một thẻ chứ không hỏi ngay, vì nhớ lại sau một quãng thì chắc hơn.
4. **Nhớ lại trong câu:** mỗi từ được hỏi lần thứ ba, chủ yếu là chọn từ điền vào chính câu ví dụ của nó (câu hỏi loại mới, `gap`); có nghĩa tiếng Việt của câu ở trên để chỉ một đáp án đúng. Vài từ nghe hoặc gõ.

Sau đó từ đi vào lịch ôn như mọi từ khác. Chủ đề nào có lượt đầu tiên thì tự vào lịch ôn; bỏ chủ đề ra bằng tay thì nút chính không mời lại nữa (`state.bunch.off`).

### Khi nào nút chính mời học từ

- Ôn vẫn đứng trước tất cả, như cũ.
- Số từ phải theo kịp số bài: học được một phần ba số phần của A1 thì cũng nên gặp một phần ba số từ của A1. Tụt lại từ 8 từ trở lên thì lượt kế là "8 từ mới".
- Không bao giờ hai lượt từ liền nhau khi còn bài để học; không mời khi còn nhiều từ chờ ôn; chưa mời khi chưa xong bài đầu tiên, và ngay sau khi lên cấp thì bài đầu của cấp mới đi trước.
- Từ của cấp thấp còn thiếu thì học trước, xen vào các bài của cấp sau. Học xong C1 rồi mà còn từ thì nút chính dẫn học nốt.
- Cấp nào bỏ qua nhờ bài kiểm tra thì không hỏi lại từ của cấp đó.
- Thẻ ở trang chủ luôn có đường đi thẳng tới bài học cho ai không muốn học từ lúc này.

### Các cách đã cân nhắc

| Cách | Vì sao không chọn |
|---|---|
| Giữ như cũ, mỗi lượt ôn chèn thêm vài từ | Không đủ chỗ: gần 5.000 từ mà mỗi lượt vài từ thì không bao giờ hết; từ không có câu ví dụ |
| Thêm từ vào chính các bài học | Bài đã cân đủ 5 phút mỗi phần; thêm là vỡ nhịp của 111 bài |
| Bắt học hết từ mới cho thi lên cấp | Trang này không khóa gì cả; người học bỏ ngay ở bức tường đầu tiên |
| **Lượt riêng, xen vào giữa các phần bài** | Chọn cách này |

## 4. Trang từ vựng

- Mỗi chủ đề một trang (`/tu-vung/<khóa>/<chủ đề>`): đủ từ, phiên âm, nghĩa, ví dụ có dịch, nút "Học 8 từ của chủ đề này" (lối duy nhất để đưa từ của một chủ đề vào lịch học; nút "thêm cả chủ đề" cũ đã bỏ). Người tìm "từ vựng tiếng Anh về gia đình" trên Google có chỗ để tới.
- Trang của một cấp chỉ còn danh sách chủ đề và đã gặp bao nhiêu từ; ô tìm từ tải dữ liệu khi gõ. Trước đây trang này mang theo mọi từ của cấp (86 KB sau nén); thêm từ mà giữ kiểu cũ thì gấp đôi.
- `/on-tap-tu-vung` cũng chỉ tải từ của khóa đã học (trước: mọi từ của mọi khóa, 249 KB sau nén, tải sẵn cho mọi người vào trang lần đầu).

## 4b. Giãn lịch ôn

Thêm gần 2.400 từ mà giữ lịch cũ (1, 2, 4, 7, 15, 30, 60, 120 ngày) thì phần lớn lượt học là ôn. Lịch mới: **1, 3, 7, 16, 35, 80, 180, 365 ngày**. Đi thử cả đường, tới bài thi C1:

| | Lịch cũ | Lịch mới |
|---|---|---|
| 2 lượt mỗi ngày | ngày 1.245, 2.535 từ | ngày 1.130, 2.743 từ |
| 4 lượt mỗi ngày | ngày 743, 3.589 từ | ngày 757, 4.056 từ |
| Học hết 5.672 từ, 4 lượt mỗi ngày | ngày 1.343, 521 giờ | ngày 1.082, 437 giờ |

Số từ còn nhớ ở cuối: 5.648 so với 5.504. Bớt lịch khi quên theo cách khác (lùi nửa quãng) không khá hơn nên không dùng.

## 5. Lời hứa cho đúng

- Trang học, lộ trình và màn cuối lượt nói rõ đã gặp bao nhiêu trên tổng số từ của cấp.
- Lên cấp mà còn thiếu từ thì nói thẳng còn bao nhiêu, và rằng chúng sẽ xen vào các bài sau.
- Không chỗ nào nói học xong lộ trình là đạt C1.

## 6. Không đổi

Nông trại và mọi trò chơi, bộ từ của chúng, điểm, xu, trần điểm mỗi ngày, mục tiêu lưu sẵn, luật qua bài, bài kiểm tra cuối khóa, cách chấm.

## 7. Cách kiểm

- Bộ mô phỏng: người học 1, 2, 4 lượt mỗi ngày; mọi lời hứa "Mai có gì?" phải giữ; không lượt nào quá dài.
- Đi lại cả đường (`whole.ts`), so số từ và độ phủ đề thi trước và sau.
- Kiểm nội dung: `src/lib/content.test.ts`, bộ soát từ, người đọc thứ hai.
- Bộ từ của trò chơi so với bản đang chạy: `tools/game-data/same.mjs origin/master` phải ra "như nhau".
- Trình duyệt thật ở bề ngang 320, 360, 1280.

## 8. Đo lại sau khi sửa

Người học giả, từ số không, chỉ bấm nút chính. "Hiểu" là phần trăm số chữ trong đề mẫu C1 của telc (bài thi / lời nghe).

| | Trước | 2 lượt/ngày | 3 lượt/ngày | 4 lượt/ngày | Học tới hết từ |
|---|---|---|---|---|---|
| Tới bài thi C1 | | ngày 1.130, 227 giờ | ngày 877, 267 giờ | ngày 757, 307 giờ | ngày 1.082 (4 lượt), 437 giờ |
| Từ đã gặp | khoảng 1.200 | 2.743 | 3.392 | 4.056 | 5.672 |
| Trong 5.000 từ hay dùng | 1.100–1.340 | khoảng 2.700 | khoảng 3.250 | khoảng 3.700 | 4.890 |
| Hiểu | 87% / 89% | 94% / 95% | 96% / 97% | 96% / 97% | 98,5% / 98,7% |

Số từ như vậy là ngang mức C1 (Milton và Alexiou: 3.750–4.500) cho ai học đều bốn lượt mỗi ngày, hoặc học nốt sau bài thi C1. **Số từ không phải là trình độ:** giờ nghe và đọc trên trang vẫn chưa bằng một nửa số giờ Cambridge nêu, và nói, viết vẫn chưa có ai sửa. Đó là hai lỗ hổng còn lại ở mục 1.

Điều phép đo này không thấy: trí nhớ của người học giả là đường quên tự đặt; "biết từ" ở đây là nhận ra nghĩa, chưa phải dùng được; danh sách từ thêm vào được chọn từ chính các danh sách dùng để đo, nên cột cuối đẹp hơn thực tế.
