# Học xong khóa A1 là lên được A1

- **Ngày:** 2026-12-24
- **Yêu cầu:** "làm full cho tôi, miễn sao bạn thấy nó tốt là được", nói về bốn việc đã đề xuất: đưa hội thoại, bài đọc, nói, viết và từ trong kho vào Luyện nhanh; soạn các bài còn thiếu; ẩn chữ khi nghe và thêm đoạn nghe giọng người; ghi rõ còn thiếu gì ở màn hình đạt 70%. Sau đó mở rộng: "không những về kiến thức cả về giao diện nếu cần gen ảnh tôi có Meta AI". Ràng buộc còn hiệu lực: "đừng sửa gì vào game nông trại nhé".
- **Trạng thái:** đã làm xong trên nhánh `feature/a1-complete`, chưa đưa lên trang. Người dùng giao quyền chọn cách làm. Số đo ghi ở mục 16.

## 1. Vì sao phải sửa

Đánh giá trước đó so khóa A1 với đề thi mẫu telc A1 (đạt từ 60/100). Điểm do AI ước lượng, chưa có người học thật.

| Cách học | Điểm ước lượng |
|---|---|
| Chỉ bấm nút chính (Luyện nhanh) tới khi "Lên cấp A2!" | khoảng 50 |
| Học đủ 18 bài đầy đủ | 63–66 |
| Làm cả sáu bước ở trang Bắt đầu | 70–76 |

Người bấm nút chính không bao giờ gặp hội thoại, bài đọc, phần nói tự do, phần viết, và chỉ gặp 144 từ. Chưa bài nào dạy bảng chữ cái, điền mẫu đơn, câu đáp thường ngày, đi hiệu thuốc, mua vé. Hội thoại hiện sẵn chữ nên người học đọc chứ không nghe. Cả trang không có một giây giọng người thật.

## 2. Mục tiêu và phạm vi

**Mục tiêu**
1. Người chỉ bấm nút chính mỗi ngày cũng gặp đủ mọi phần của bài: từ, hội thoại, người thật nói, bài đọc, tự nói và viết.
2. Mỗi lượt vẫn ngắn (khoảng 5 phút), có tên riêng, có phần mới để mong tới ngày mai.
3. Bốn bài mới lấp các chỗ đề thi A1 hỏi mà khóa chưa dạy; các từ thông dụng còn thiếu được dạy trên đường đi.
4. Màn hình đạt 70% nói thật: bài kiểm tra đo gì, còn thiếu gì, tự kiểm tra bằng đề nào.
5. Trang nhìn vui và rõ hơn: mỗi bài có tranh, nghé có dáng riêng cho từng việc.

**Không làm**
- Không đụng game nông trại, kể cả gián tiếp. Mọi trò chơi nhận đúng dữ liệu như trước (mục 14).
- Không khóa bài nào, không làm ai mất bài đã qua, chứng chỉ, chuỗi ngày hay bài đang học dở.
- Không đổi điểm, xu, trần điểm mỗi ngày, mục tiêu lưu sẵn.
- A2–C1 và khóa phát âm chưa có năm phần. Sau này bật bằng dữ liệu, cùng cách.

## 3. Các cách đã cân nhắc

1. **Nhét hội thoại, bài đọc vào hai lượt đang có.** Lượt dài gấp đôi, mất lời hứa ngắn gọn.
2. **Thêm các lượt tùy chọn bên cạnh.** Nhanh nhất, nhưng người chỉ bấm nút chính sẽ không gặp, tức là không chữa được bệnh.
3. **Mỗi bài thành năm lượt ngắn sau cùng một nút, mỗi lượt một phần của bài.** *(chọn)*

## 4. Năm phần của một bài A1

| Phần | Tên trên màn hình | Nội dung |
|---|---|---|
| `words` | Từ mới | từ của bài, mẹo ngữ pháp, bài tập, ghép câu |
| `talk` | Hội thoại | nghe hội thoại khi chưa thấy chữ, câu hỏi, câu "Bạn đáp lại thế nào?", nói một câu |
| `hear` | Nghe người thật | 25–60 giây phim VOA khi chưa thấy chữ, câu hỏi, nghe lại có chữ |
| `read` | Bài đọc | bài đọc, chạm từ để xem nghĩa, câu hỏi |
| `own` | Nói và viết | trả lời bằng lời, viết đoạn ngắn, xem mẫu, tự chấm |

- Tên, số thứ tự, "5 phút" và mọi câu nói về các phần nằm một chỗ: `src/lib/part-text.ts`. Tên bước kế tiếp: `src/lib/step-text.ts`. Không màn hình nào tự viết lại.
- Bài ôn chương giữ nguyên cách làm. Bài không có phần (`lesson.parts` vắng) chạy như trước.
- Lượt nào cũng mở đầu bằng từ đến hạn. Bốn từ đứng đầu hàng chờ luôn được hỏi, để "Mai có gì?" không hứa suông.
- Không nghe, không nói, không viết được lúc này: có nút bỏ qua, lượt vẫn xong. Chỉ đếm là đã nghe, đã nói, đã viết khi làm thật.

## 5. Khi nào qua bài, nút chính dẫn đi đâu

- Luật qua bài không đổi: hai lượt, gặp đủ từ của bài, có một lượt đúng từ 60% (hoặc bốn lượt).
- Nút chính vẫn dẫn tiếp qua các phần còn lại của bài, rồi mới sang bài sau. Trước khi ôn chương, mời lại tối đa ba phần còn để dở (`owed`).
- "Bỏ qua phần còn lại, học bài sau" chỉ có trong ô của bài trên lộ trình, chỉ khi bài đã qua, và hỏi lại một câu có nêu tên phần còn thiếu.
- "Để sau" chỉ có ở thẻ hôm nay, chỉ khi phần kế tiếp là Nói và viết.
- Người đã qua một bài trước khi bài có năm phần không bị kéo lại: bài vẫn là đã qua, các phần nằm đó cho ai muốn làm.

## 6. Từ

- Mỗi bài có vài từ thêm lấy từ kho A1 và chủ đề mới "Từ hay gặp" (55 từ), dạy ở phần có bài nghe, bài đọc dùng tới chúng. Từ thêm có lịch ôn như mọi từ, không quyết định việc qua bài.
- Từ thêm của bài đã qua mà chưa gặp thì vào dần các lượt ôn. Vì vậy câu chữ gọi chung là "từ mới", không phải "từ bạn đã thêm".

## 7. Bài mới và bài kiểm tra

- Bốn bài: Đánh vần tên và điền mẫu đơn (chương 1); Mời, rủ và đáp lời (chương 2); Nhờ giúp và khi không khỏe (chương 3); Mua vé và đi lại ngày mai (chương 4). Khóa A1 có 22 bài và 4 bài ôn chương.
- Người đã học qua chỗ của bài mới không bị kéo lùi. Trên lộ trình bài mang chữ "Bài mới thêm" và không tính vào "đã qua n/26".
- Kho câu kiểm tra cuối khóa A1: 20 câu mỗi chương (trước là 15), thêm câu đáp lời, tin nhắn thoại, điền mẫu đơn, đúng dạng đề thi thật.

## 8. Âm thanh

- **Hội thoại A1** (22 bài) và các câu ngắn cần nghe: giọng máy tự nhiên Kokoro (giấy phép Apache 2.0, chạy trên máy nhà). Hai vai hai giọng khác nhau, có cả giọng Anh và giọng Mỹ. Trên màn hình ghi rõ "Giọng máy".
- **Người thật:** 22 đoạn cắt từ VOA Learning English, *Let's Learn English, Level 1* (thuộc phạm vi công cộng), ghi nguồn dưới mỗi đoạn.
- File MP3 ở `/du-lieu/nghe/`, tên mang mã băm, tải trọn rồi mới phát. Mốc thời gian từng dòng đi kèm.
- Không tải được file: hội thoại dùng giọng của máy người học; đoạn người thật hiện chữ để đọc thay.
- Hội thoại của các cấp khác chưa có file, vẫn đọc bằng giọng của máy người học, nay mỗi vai một giọng.

## 9. Màn hình Luyện nhanh

- Nghe trước, chữ sau. Sân khấu có hai người, thanh chạy, nút Nghe, nút Chậm. "Khó quá, cho xem chữ" luôn có.
- Nút trả lời luôn nằm trong màn hình đầu tiên của điện thoại 320×640. Lời giải dài cuộn trong khung của nó.
- Câu sai về hội thoại, đoạn nghe, bài đọc: hỏi lại cuối lượt kèm đúng đoạn cần nghe.
- Lượt bỏ dở được giữ tới hết ngày ("Tiếp từ chỗ bạn dừng").
- Lượt ôn kết thúc bằng tai: vài dòng của một hội thoại hoặc đoạn người thật từ bài đã qua, và câu hỏi về chúng. Chọn đoạn chưa nghe bao giờ trước, rồi đoạn đã hỏi lâu nhất (`src/lib/listen-again.ts`). Câu này không vào lịch ôn từ, không vào hàng câu sai.

## 10. Thẻ hôm nay, lộ trình, màn hình kết thúc

**Trang học trên điện thoại.** Từ trên xuống: lời chào một dòng kèm điểm; một dòng về chuỗi ngày; thẻ hôm nay; nhiệm vụ; hai ô phụ; lộ trình; phần còn lại. Chuỗi ngày chỉ hiện một lần (đầu trang đã có). Nút chính nằm trong màn hình đầu tiên 360×640, trên thanh tab.

**Thẻ hôm nay (một bài có phần):**
1. Tranh của bài, cao khoảng 120 px (bài có tranh).
2. Dòng nhỏ: "Bài hôm nay · A1 · Chương 2 · Bài 8/26".
3. Tên bài.
4. Dải năm đoạn (`PartStrip`), dưới là "Phần 3/5: Nghe người thật" và tựa của phần đó.
5. Nút chính: "Học phần 3 · 5 phút"; đang dở lượt đó trong ngày: "Làm tiếp · còn 7 câu".
6. Đường phụ, nhỏ hơn nút chính: "Học bài đầy đủ"; khi phần kế tiếp là Nói và viết thì thêm "Để sau".

Bài không có phần, ôn chương, bài kiểm tra, ôn tập: như trước, "3 phút" thành "5 phút".

**Lộ trình.** Mỗi bài một hình riêng trong nút tròn, trạng thái vẫn đọc bằng màu và một huy hiệu nhỏ ở góc (dấu tích, vương miện). Bài có phần: vòng năm đoạn quanh nút. Mở nút ra: năm dòng, mỗi dòng một phần (biểu tượng, tên, tựa, đã xong hay chưa), bấm dòng nào học phần đó; nút chính "Học phần n · 5 phút"; "Học bài đầy đủ"; và đường bỏ qua của mục 5. Bài nút chính đang chỉ tới mà còn phần chưa xong không bao giờ bị gọi là "Ôn rồi làm lại bài kiểm tra".

**Màn hình kết thúc một phần.** Tiêu đề "Xong phần 2/5!", tên bài, dải năm đoạn với đoạn vừa xong sáng lên, một dòng vừa lớn thêm (`grewLine`, ví dụ "Đoạn người thật đã nghe: 1/22"), rồi điểm, chính xác, thời gian, từ. Đủ năm phần: "Đủ 5 phần!". Đường phụ: "Học luôn phần 3: Nghe người thật" thay cho "Luyện thêm một lượt". Ai mới đọc lời chứ chưa nghe: "Bạn mới đọc lời. Khi có tai nghe, nghe lại đoạn này nhé." kèm đường dẫn.

**"Mai có gì?"** gọi tên phần sắp tới trước (`comingText`), rồi tới từ cũ. Có ở cuối mọi lượt: trong màn hình chuỗi ngày nếu hôm nay vừa thêm một ngày, không thì ở màn hình nhiệm vụ.

**Một lần sau khi lên bản mới**, cho người đã học từ trước: "Mỗi bài nay có thêm nghe người thật, bài đọc, nói và viết. Bài bạn đã qua vẫn là đã qua."

## 11. Bài học đầy đủ (A1)

- Vẫn bảy bước. Bước hội thoại: nghe khi chưa có chữ, "Bạn nghe được gì?", "Lời thoại", "Đáp lại người khác", "Đóng vai", rồi thẻ "Nghe người thật" ở cuối bước. Thẻ cuối không chặn bước sau.
- Chữ hiện khi đã nghe hết một lần, hoặc đã trả lời các câu hỏi, hoặc bấm "Hiện chữ". Trước đó lời thoại không có trong trang, kể cả với trình đọc màn hình; khi hiện thì báo "Đã hiện lời thoại". Lần sau mở lại bài thì chữ có sẵn.
- Không có file và máy không đọc được tiếng: chữ hiện ngay.
- Dùng chung thành phần với Luyện nhanh: `SceneStage`, `SceneLines`, `useScenePlayer`. Bước bài tập có "Nghe lại đoạn này" ở câu hỏi về hội thoại. Các cấp khác như trước, trừ hai giọng cho hai vai.
- Các phần đã luyện nhanh được kể ở đầu bài (`practisedLine`), kèm đường "Luyện nhanh".
- Bài đang học dở lưu ở một câu không còn nữa thì mở lại bước đó từ câu 1, không hỏng trang.

## 12. Đạt 70%, trang hoàn thành, thi thử ở nhà

- **Màn hình đạt 70%**, từ trên xuống: nghé cầm cờ (nhỏ hơn hiện nay), "Lên cấp A2!", điểm, nút "Bắt đầu A2" và "Nhận chứng chỉ"; một câu nói thật: bài này đo từ, ngữ pháp và nghe câu ngắn, chưa đo nói và viết; "A1 của bạn": chỉ những dòng còn thiếu, mỗi dòng một đường tới phần thiếu đầu tiên (`?phan=…`; hội thoại và người thật đếm bằng `heard`); kết quả từng chương; điểm thưởng; "Thi thử A1 ở nhà".
- **Trang hoàn thành khóa:** cùng các dòng còn thiếu, chỉ khi có thiếu, không in kèm chứng chỉ.
- **Trang `/thi-thu-a1`** (tiếng Việt): đề mẫu miễn phí của telc, làm trang nào, mỗi phần bao lâu, file nghe ở đâu, mười một từ trong lời dặn của đề, tự chấm thế nào, đạt từ 60/100, và nên xem lại gì khi yếu phần nào. Bảng tự chấm cộng điểm sáu phần (15 + 17 + 14 + 24 + 10 + 20), rồi dẫn tới đúng phần bài nên xem lại (`src/content/mock-exam.ts`, `src/lib/mock-exam.ts`). Không chép câu nào của đề; trang ghi rõ không liên kết với telc.

## 13. Tranh và nghé

- Vẽ bằng Meta AI theo lời mô tả ở `tools/pictures/prompts.py`, từng tấm được xem bằng mắt. Giữ hệ "clay" đang có.
- 22 cảnh hội thoại A1 (thẻ hôm nay, màn hình nghe, lời thoại, đầu trang bài học), biểu tượng cho 109 bài của mọi khóa (lộ trình), dáng nghé: thẻ từ, trò chuyện, tai nghe, đọc sách, viết, cầm cờ, đội mũ cử nhân, ngơ ngác.
- File ở `/du-lieu/tranh/`, tên mang mã băm. Bảng tra: `src/content/pictures/`. Thiếu tranh thì màn hình vẫn đủ, dùng biểu tượng cũ.

## 14. Trò chơi

Nông trại lấy 120 từ của mỗi cấp từ danh sách từ của khóa. Bài và chủ đề mang dấu `late` bị bỏ qua khi gom dữ liệu cho mọi trò chơi. Nghiệm thu: toàn bộ dữ liệu 5 cấp của các trò chơi trước và sau giống nhau từng byte, và không file nào của nông trại đổi. Chạy lại: `node tools/game-data/same.mjs [commit]`.

**Khác đi có chủ ý:** ba câu nghĩa tiếng Việt dịch sai trong bài A1 đã được sửa ("trà sữa" thành "trà pha sữa"; "chị" thành "anh" ở hai câu của hội thoại mua áo). Chúng hiện ở 7 chỗ trong trò chơi câu và điền từ của A1. Từ nông trại dùng giống hệt ở cả năm cấp; A2–C1 giống từng byte.

## 15. Dữ liệu lưu trên máy người học

- Các phần đã làm: khóa riêng `ce:parts:v1`, chỉ thêm dấu, không bớt. Trang cũ còn mở (tab chưa tải lại) không xóa được chúng.
- Câu tự viết `ce:own:v1`, lượt bỏ dở `ce:session:v1`. Không đổi phiên bản dữ liệu, không đổi `VERSION` của service worker.

## 16. Kiểm tra và số đo

Đo ngày 2026-12-24.

**Mã.** `tsc` và `eslint` không lỗi; 94 file, 1507 bài kiểm tra đều đạt; build ra 574 trang.

**Người học giả lập** (`tools/learner-sim/`, 112 người, 35 giây; mọi lời hứa của trang đều được giữ):

| Chỉ bấm nút chính | 1 lượt mỗi ngày | 2 lượt mỗi ngày |
|---|---|---|
| Tới bài kiểm tra A1 vào ngày | 208–216 | 106–109 |
| Số lượt | 207–215 | 211–217 |
| Tổng thời gian | 20,0 giờ | 19,2 giờ |

- Một lượt dài 4,8 phút theo ước tính của trang, 5,7 phút khi chơi. 44% số câu là ôn lại. Gặp 281–282 trong 282 từ.
- Các cách học khác còn một số từ chưa gặp khi tới bài kiểm tra: học bằng bài đầy đủ 47–96 từ, "bỏ qua phần còn lại" 47–60, nửa này nửa kia 33–50. Chúng vào dần các lượt ôn sau đó (mục 6).
- Người học cách ngày gặp lại từ trong 3 ngày thay vì 2. Có hay không có đoạn "nghe lại" ở cuối lượt ôn thì tỷ lệ này như nhau (89,8% và 90,3% trong 2 ngày), nên đó là nhịp học của họ, không phải lỗi của lượt ôn.

**Trình duyệt thật** trên bản đã build (`node tools/browser-check/run.mjs`): các trang ở nhiều cỡ màn hình, thẻ hôm nay, một lượt luyện, năm phần, bài đầy đủ, bài kiểm tra, cập nhật từ bản đang chạy đều đạt.

**Nông trại và bản đang chạy.** Trong lúc làm, `master` có thêm `4a87f84` (bảng nhân vật, túi đồ, trang bị của nông trại). Hai bên không sửa chung file nào. Gộp thử nhánh này với commit đó ở một bản sao: 95 file, 1524 bài kiểm tra đạt, build được, cả tám kiểm tra trình duyệt đạt; nông trại cho cùng chữ, cùng dữ liệu lưu, cùng điểm với trang đang chạy. Chưa gộp vào nhánh: phải lấy `origin/master` về trước khi đưa lên trang.

**Chưa đo được:** điểm của người học thật. Bảng ở mục 1 là ước lượng của AI cho bản cũ; chưa có ước lượng hay số đo nào cho bản mới.
