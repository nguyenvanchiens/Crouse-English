# Ôn tập đúng ngày, lên cấp bằng bài kiểm tra

- **Ngày:** 2026-12-23
- **Yêu cầu:** "sửa cách ôn tập và lên cấp giúp tôi nhé, bạn hãy làm tốt nhất có thể cho tôi là được". Ràng buộc còn hiệu lực: "đừng sửa gì vào game nông trại nhé".
- **Trạng thái:** đã làm. Người dùng giao quyền chọn cách làm, không duyệt từng bước. Các lựa chọn dưới đây là của người viết, ghi kèm lý do để dễ sửa.

## 1. Vì sao phải sửa

Đo bằng chính mã của trang trước khi sửa, với một người học giả lập: mỗi ngày một lượt luyện nhanh, đúng 85%, trong 90 ngày.

| Hiện tượng | Số đo |
|---|---|
| Từ đã gặp / từ quá hạn ôn | 288 / 278 |
| Từ được hứa ở "Mai có gì?" mà hôm sau có hỏi thật | 12% |
| Bài tập của khóa từng được gặp | 36% |
| Câu làm sai có quay lại ở ngày khác | không bao giờ |
| "Lên cấp A2!" | sau 44 lượt, kể cả khi sai hết |
| Cùng lúc đó "Khóa học của tôi" ghi | 0% |

Nguyên nhân: mỗi lượt chỉ có 2 chỗ cho từ cũ, bốc ngẫu nhiên trong 60 từ gần nhất của đúng khóa đó, trong khi vẫn dạy 4 từ mới. Bài ghép cặp sai một cặp thì cả 5 từ bị coi là quên. Lên cấp chỉ đếm số lượt. Bài kiểm tra cuối khóa có nút "Làm lại" cho làm lại đúng 20 câu vừa xem đáp án.

## 2. Mục tiêu và phạm vi

**Mục tiêu**
1. Từ cũ và câu sai được hỏi lại đúng ngày đến hạn, từ mọi khóa đã học, không dồn đống.
2. Điều gì trang hứa cho ngày mai thì ngày mai hỏi thật.
3. Lên cấp khi qua bài kiểm tra (từ 70%). Người trượt biết phải ôn chương nào.
4. Mọi trang của người học nói cùng một con số về tiến độ và về số từ cần ôn. Lộ trình riêng của chủ trang (`/hom-nay`, `/tong-quan`, `/ban-do-lo-trinh`…) giữ cách đếm của nó: bài học đầy đủ, bài kiểm tra từ 80%.
5. Bài xếp trình độ dừng khi kết quả đã chắc.

**Không làm**
- Không khóa bài nào. Ai muốn học trước, thi sớm hay sang cấp trên luôn đều được.
- Không đụng game nông trại, kể cả gián tiếp: mức mục tiêu lưu sẵn (10 phút), trần điểm mỗi ngày, ý nghĩa của `placement.startLevel` giữ nguyên.
- Không đổi điều kiện chứng chỉ (học đủ mọi bài và đạt từ 70%).
- Không sửa nội dung bài học. Lựa chọn sai quá dễ đoán, thiếu bài nghe dài là việc của gói sau.

## 3. Các cách đã cân nhắc

1. **Chỉ tăng số từ cũ trong mỗi lượt.** Ít việc nhất. Mô phỏng: vẫn dồn 267 từ quá hạn sau 90 ngày, vì mỗi lượt vẫn thêm 4 từ mới.
2. **Lượt ôn riêng, bài mới giữ 4 từ.** Hết dồn, nhưng 64% số lượt là lượt ôn, có lúc 8 lượt ôn liền nhau.
3. **Lượt ôn riêng, bài mới dạy 2–4 từ tùy số từ cũ đang chờ.** *(chọn)* Không dồn, 44% số lượt là lượt ôn, thường không quá 2 lượt liền nhau.

Mô hình trí nhớ dùng để so (thời gian nhớ dài dần sau mỗi lần nhớ đúng) là giả định. Nó dùng để so các cách với nhau, không phải để hứa con số cho người học thật.

| Người học 1 lượt/ngày, sau 90 ngày | Từ còn nhớ / đã gặp | Quá hạn hơn một tuần | Bài đã qua |
|---|---|---|---|
| Trước khi sửa | 8 / 288 | 275 | 45 |
| Sau khi sửa | 104 / 115 | 0 | 18 |

Cái giá: lộ trình đi chậm hơn, khoảng 3 lượt luyện nhanh một bài thay vì 2, cộng các lượt ôn xen giữa. Bù lại bài được luyện đủ bài tập. Ai muốn nhanh thì học bài đầy đủ hoặc thi sớm.

## 4. Lịch ôn

- **Từ:** nhớ đúng thì cách 1, 2, 4, 7, 15, 30, 60 rồi 120 ngày (thêm hai mốc cuối, để từ đã thuộc thôi chiếm chỗ). Quên thì về đầu, mai gặp lại.
- **Câu bài tập làm sai:** hỏi lại sau 2 rồi 7 ngày, đúng đủ hai lần thì thôi, sai lại thì về mốc 2 ngày. Lấy từ lượt luyện nhanh và từ bước bài tập của bài đầy đủ, kể cả bài ôn chương. Mỗi bài đầy đủ ghi nhiều nhất 3 câu sai mới, phần còn lại chỉ được giải thích tại chỗ. Mốc thứ ba (21 ngày) và ghi hết câu sai đã thử: câu sai dồn nhanh hơn chỗ hỏi. Không lấy câu của bài kiểm tra cuối khóa (sẽ lộ đề), câu hỏi đọc hiểu và hội thoại (tách khỏi bài đọc thì vô nghĩa), câu nghe trên máy không đọc được tiếng (không bao giờ hỏi lại được).
- **Từ của bài đầy đủ:** học xong bài thì các từ chưa có lịch vào hàng chờ, tới lượt mới được hỏi lần đầu, mỗi lượt tối đa 8 từ. Không đặt hạn cho chúng: một bài đầy đủ có 7–8 từ, đặt hạn ngày mai thì người học đều tay lúc nào cũng thấy mình trễ.
- **Từ tự thêm và chủ đề đã thêm:** vào những chỗ còn trống. Lượt ôn: tối đa 4 từ, mỗi từ chiếm hai chỗ (dạy rồi hỏi). Khi từ của bài đầy đủ cũng đang chờ thì vẫn giữ chỗ cho một từ tự thêm: không có luật này, người học 2 bài đầy đủ một tuần mới gặp 4 trên 36 từ của chủ đề sau ba tháng. Lượt bài mới: một chỗ, khi có từ 3 chỗ cho từ mới trở lên. Chúng không gọi lượt ôn ra: chưa học thì chưa thể sắp quên. Bỏ một chủ đề ra thì từ của nó rời hàng chờ và mọi con số, thêm lại thì học tiếp từ chỗ cũ.
- **Thứ tự hỏi:** yếu trước (hộp thấp), rồi đến hạn lâu trước, rồi một thứ tự cố định theo từ. Khi dồn từ 32 từ trở lên thì đổi: từ trễ ít nhất so với khoảng cách của nó được hỏi trước. Từ còn nhớ được kéo ra khỏi đống trước, còn từ quên lâu nếu hỏi trước thì chiếm hết chỗ rồi mai lại quay lại. Cùng dữ liệu thì cùng kết quả, để lời hứa ở mục 7 đúng.
- **Ghép cặp:** chấm từng từ. Từ được chạm trước trong một cặp sai là từ bị tính quên.
- **Từ trùng:** hai từ viết giống nhau (của hai khóa, hoặc từ tự thêm) không cùng vào một lượt. Từ cũ đang chờ hỏi trước, vì có thể hôm trước đã hứa; từ mới của bài viết giống nó nhường sang lượt sau, trừ khi bài không còn từ mới nào khác.

## 5. Hai loại lượt

**Bài mới** `/luyen/<khóa>/<bài>`: tới 14 câu, khoảng 3 phút.

| Số từ cũ đến hạn | Từ mới dạy |
|---|---|
| tới 9 | 4 |
| 10–11 | 3 |
| nhiều hơn | 2 |

Từ cũ nằm ở câu hỏi riêng, bảng ghép cặp (1–2 bảng) và câu viết từ. Bài tập của bài: 3–4 câu, câu từng sai đến hạn thay một câu. Lượt đầu tiên của một bài giữ nguyên luật cũ: dạy trước, hỏi sau. Lượt luyện một chương (sau khi trượt bài kiểm tra) hỏi khoảng 7 câu của chương và vài từ đang đến hạn, không dạy từ tự thêm: từ mới sẽ lấy mất chỗ của câu trong chương.

**Lượt ôn** `/luyen/on-tap`: khoảng 14 câu, gồm tối đa 22 từ và 4 câu từng sai (mỗi câu sai bớt một từ).
- Từ yếu: nhìn từ chọn nghĩa. Từ khá: nhìn nghĩa chọn từ. Từ đã thuộc: tự viết. Từ yếu nhất vào bảng ghép cặp.
- Cứ ba từ hỏi riêng thì một từ hỏi bằng tai: nghe rồi chọn từ, từ khá hơn thì nghe rồi chọn nghĩa. Bấm "Không nghe được" thì câu đó và các câu nghe sau đổi ngay sang câu đọc. Máy không đọc được tiếng thì không có câu nghe.
- Còn chỗ thì hỏi lần đầu từ của bài đầy đủ, rồi dạy từ tự thêm: xem thẻ trước, hỏi sau.
- Vẫn ít quá thì thêm từ sắp đến hạn. Trả lời đúng trước hạn không đẩy lịch đi.
- Chưa gặp từ nào thì mời học bài đầu tiên. Mới có vài từ tự thêm thì lấy từ của A1 làm lựa chọn sai (không tải được thì sáu từ thông dụng có sẵn, và lượt ôn vẫn mở như thường): câu chọn nào cũng đủ bốn lựa chọn. Chỉ câu hỏi lại một từ ghép nhầm là chọn trong các nghĩa của chính bảng đó, nên bảng ba cặp thì có ba.

Trong lượt bài mới, từ cũ mang nhãn "Từ đã học". Câu từng sai luôn mang nhãn "Thử lại câu hôm trước" kèm tên bài.

## 6. Nút chính chọn việc

Một bộ luật duy nhất (`src/lib/learn-path.ts`, `src/lib/due.ts`) cho trang chủ, `/bat-dau`, "Khóa học của tôi", trang khóa học và màn hình cuối lượt:
1. Đang chờ từ 16 trở lên (từ đến hạn, từ bài đầy đủ chưa hỏi, câu sai tính tối đa 4) → **lượt ôn**. Vừa ôn xong một lượt thì chỉ ôn tiếp khi còn từ 32. Không quá 4 lượt ôn liền nhau khi còn bài để học.
2. Cấp đã qua bài kiểm tra → bài chưa qua đầu tiên của cấp kế tiếp chưa qua, thẻ ở trang chủ ghi "Lên cấp A2!" khi chưa học gì ở đó. Người đã ở A2 từ trước (bài xếp trình độ xếp vào) thì không ghi: bài thi không đưa họ tới đó.
3. Còn bài chưa qua → **bài đó**.
4. Vừa trượt bài kiểm tra và còn chương yếu chưa luyện lại từ lần thi đó → **chương đó**.
5. Còn lại → **bài kiểm tra**, "Làm lại" khi đã thi.
6. Đã qua C1 → lượt ôn.

`/luyen` (lời nhắc trên lịch mở vào đây) cũng vậy, riêng bước 5 thay bằng lượt ôn: lời nhắc hẹn 3 phút, không phải một bài thi. Mất mạng thì `/luyen` mở lượt ôn đã lưu, vì bài mới có thể chưa từng mở trên máy.

**Cấp đang học** tìm bằng cách đi lại từng việc người học đã làm, theo đúng thứ tự:

| Việc | Người học ở đâu sau đó |
|---|---|
| Học một bài của cấp chưa qua, hoặc bài xếp trình độ gợi ý một cấp | cấp đó; bài xếp trình độ gợi ý cấp đã qua thì cấp chưa qua kế tiếp |
| Đỗ bài kiểm tra của cấp mình hoặc cấp cao hơn, học một bài của cấp cao hơn đã qua | cấp chưa qua kế tiếp |
| Đỗ bài kiểm tra của cấp thấp hơn, học một bài của cấp thấp hơn đã qua | chỗ cũ |
| Thi trượt, ôn một chương, làm bài kiểm tra của khóa phát âm | chỗ cũ |
| Học một bài phát âm | khóa phát âm, học kèm với cấp. Về lại cấp khi học hết khóa, hoặc làm bất kỳ việc nào ở trên; riêng thi trượt và ôn chương thì phải là của đúng cấp mình |
| Chưa làm việc nào ở trên | khóa ghi danh sau cùng, không có thì A1 |

C1 là cấp cuối, không có cấp kế tiếp, nên bài C1 vẫn tính là đang học kể cả khi đã đỗ. Mỗi bài giữ ngày luyện lần đầu và lần cuối, để luyện lại một bài A1 sau khi đỗ A1 không làm lệch thứ tự. Học đầy đủ lại một bài đã học đầy đủ, hay thi lại một bài kiểm tra đã đỗ, thì ngày cũ được giữ, nên không tính là việc mới. Chỉ mở trang một bài là đã ghi danh khóa của bài đó, nên người học hết khóa phát âm mà chưa học cấp nào thì về A1, dù đã mở xem bài của cấp cao hơn.

Bản trước chọn cấp bằng cách so "lần học gần nhất" của từng cấp rồi vá dần các ngoại lệ. Cách đó đưa người từng thử B1 một lượt, rồi học và đỗ A1, thẳng sang B1 thay vì A2.

Lối phụ trên thẻ: dưới lượt ôn có tên bài mới, luyện nhanh hoặc học đầy đủ, kể cả bài đang học dở. Bài học có "Học bài đầy đủ". Bài kiểm tra có "Ôn từ đã học · 3 phút" và "Học A2 luôn, kiểm tra sau" (cấp kế tiếp chưa qua): mở bài học chưa qua đầu tiên ở đó, không mở bài ôn chương, vì ôn chương không đưa ai sang cấp khác.

## 7. "Mai có gì?"

Tính bằng đúng hàm chọn từ của mục 4 cho ngày mai. Nêu tên tối đa 4 từ cũ, cùng số từ và số câu sai mà lượt ôn mai sẽ hỏi (không phải tổng số đang chờ). Từ mới của bài: chỉ nêu những từ chắc chắn được dạy, kể cả khi người học thêm từ của mình trước lượt sau. Từ tự thêm chỉ nói số lượng. Ngày mai là bài khác thì nêu tên bài, ngày mai là bài kiểm tra thì nói là bài kiểm tra. Có từ cũ không tải được thì không hứa gì: không biết từ nào sẽ đứng đầu.

## 8. Qua bài, lên cấp

- **Qua bài:** học xong bài đầy đủ; hoặc luyện ít nhất 2 lượt, đã gặp hết từ của bài, có lượt đúng từ 60%; hoặc đã luyện 4 lượt (không bao giờ thành bức tường). Thẻ bài, lộ trình và màn hình kết quả ghi điều còn thiếu: "Đã gặp 6/8 từ của bài", "Thêm một lượt nữa là qua bài" hoặc "Cần một lượt đúng từ 60% là qua bài". Chưa có lượt nào từ 60% thì không hứa "Gặp đủ là qua bài". Chỉ mời bài tiếp khi bài đã qua.
- **Qua cấp:** điểm cao nhất của bài kiểm tra cuối khóa từ 70%. Khóa phát âm không phải một cấp: học hết bài thì về cấp đang học trước đó, chưa có thì A1. Ngày của bài kiểm tra (in trên chứng chỉ, có trong mã chứng chỉ) là ngày đạt lần đầu, không phải ngày thi lần đầu.
- **Thi sớm:** qua bài kiểm tra khi còn bài chưa học vẫn lên cấp, các bài bỏ qua vẫn mở.
- **Trong bài kiểm tra:** bỏ nút "Làm lại" cùng đề. Muốn làm lại phải kết thúc bài, lần sau là đề mới. Điểm được ghi khi bấm "Xem kết quả" sau câu cuối; đóng trang trước đó thì bài làm vẫn còn, mở lại là tới đúng nút ấy.
- **Trượt:** màn hình kết quả liệt kê từng chương đúng mấy trên năm câu. Chương yếu có nút "Ôn", hoặc "Học" khi chương đó còn bài chưa học. Nút chính là chương yếu của chính bài vừa thi, kể cả khi đang học cấp khác. Trang chủ dẫn qua từng chương yếu rồi mời thi lại. Vẫn thi lại ngay được.
- **Đạt:** màn hình chúc mừng, nút chính mở bài đầu của cấp sau. Dòng lớn nói đúng điều trang thi đã hứa: hứa "Đạt 70% là lên A2" thì ghi "Lên cấp A2!", kể cả khi từng học thử vài bài A2; hứa "là qua A1" thì ghi "Bạn đã qua A1!". Nút dẫn sang cấp khác thì nêu tên cấp ("Ôn chương 2 của A2 · 3 phút"). Chứng chỉ vẫn cần học đủ bài, ghi rõ còn mấy bài. Học đầy đủ một bài của cấp đã qua thì nút cuối bài mở bài kế tiếp chưa học đầy đủ.
- **Dải cấp độ** A1 → C1 ở đầu lộ trình: cấp đã qua (bằng bài kiểm tra, hoặc theo cấp cao hơn hay bài xếp trình độ), cấp đang học, luật lên cấp bằng một câu. "Đạt 70% là lên A2" chỉ ghi khi đỗ thật sự mở ra A2; đã qua A2 hoặc đang học cao hơn thì ghi "Đạt 70% là qua A1". Thẻ của riêng một khóa không biết người học đang ở cấp nào nên luôn ghi "là qua A1". Đang học khóa phát âm thì nói khóa phát âm và xong sẽ tới cấp nào. Cấp bên dưới chưa qua thì ghi điểm bài kiểm tra của nó và mời làm thử hoặc làm lại.
- **Một cách đếm tiến độ:** nút trên thẻ khóa và trang khóa học lấy từ cùng hàm với nút chính. Mục lục, ô đếm và lộ trình dùng chung dấu đã qua / học đủ. Bài kiểm tra không tính là bài, ghi riêng "55%, cần 70%". Trang chứng chỉ đếm bài đầy đủ. Riêng huy hiệu số bài vẫn đếm cả bài kiểm tra như trước: huy hiệu đã hiện ra thì không lấy lại.
- **Số từ cần ôn** cũng một nguồn: chỗ nào ghi "Ôn N từ" thì lấy cùng hàm với nút chính và mở `/luyen/on-tap`, kể cả lối tắt của ứng dụng. Ô ôn ở trang chủ ẩn khi thẻ chính đã là lượt ôn. `/on-tap-tu-vung` giữ làm sổ từ, nơi thêm từ của mình và ôn bằng thẻ từ, không ghi số từ. Từ mà không khóa, chủ đề đã thêm hay danh sách của người học nào còn dạy thì không đếm.
- **Nhiệm vụ mỗi ngày:** "Nhớ 10 từ" thành "Nhớ 20 từ", vì riêng một lượt ôn đã hỏi 22 từ. "Xong 1 lượt luyện hoặc ôn 3 phút" không tính thẻ từ. Điểm thưởng giữ nguyên.
- **Điểm:** lượt ôn trả như một lượt luyện (10, đúng hết thêm 5, trần 60 mỗi ngày). Việc ôn từ ở `/hom-nay` tự xong khi hôm nay đã có một lượt ôn.

## 9. Bài xếp trình độ

Sau mỗi câu, chấm hai lần: coi các câu còn lại đúng hết, rồi sai hết. Hai kết quả giống nhau thì dừng, vì câu còn lại không đổi được gì. Kết quả luôn bằng kết quả khi làm đủ 40 câu. Người mới bắt đầu thường chỉ cần 8 câu (6–13), A1 khoảng 16, A2 khoảng 24, từ B1 trở lên khoảng 32–38.

Trang kết quả ghi số câu đúng trên số câu đã hỏi, cấp chưa hỏi ghi "Chưa hỏi". Điểm lưu vẫn tính trên 40 câu như cũ.

## 10. Dữ liệu

**Tiến độ** (`ce:progress:v1`, vẫn phiên bản 1, đọc được dữ liệu cũ):
- `mistakes`: `<khóa>/<mã câu>` → `{ box, due }`
- `reviews`: số lượt ôn, lượt tốt nhất, lần cuối, số lượt ôn liền nhau
- `tests`: lần thi gần nhất của từng khóa: lúc nào, điểm, các chương yếu, những chương đã luyện lại
- `practiced[bài].covered`: đã qua bài chưa. Dữ liệu cũ không có trường này: từ 2 lượt trở lên coi như đã qua, để không ai bị kéo lùi.
- `practiced[bài].first`: ngày luyện lần đầu. Dữ liệu cũ chỉ có ngày luyện lần cuối: lấy ngày đó.

Ba mục đầu được giữ thêm một bản ở `ce:review:v1`. Một trang mở từ trước khi cập nhật (tab để quên, bản lưu lúc mất mạng) ghi tiến độ mà không biết ba mục này; lần đọc sau lấy lại từ bản thứ hai.

**Bài đang làm dở** (`ce:lesson:v1:…`) giữ thêm câu trả lời đầu tiên của từng câu, để biết câu nào sai và chương nào yếu. Bài kiểm tra làm dở từ trước khi cập nhật thiếu dữ liệu này thì kết quả không liệt kê chương.

**Dữ liệu ôn** sinh lúc dựng trang, tải khi cần, tên file mang mã nội dung nên bản lưu không bao giờ cũ: `/du-lieu/on-tap/<khóa>.<mã>.json` (từ của khóa và kho từ, mỗi cấp 9–14 KB nén) và `/du-lieu/on-tap/<khóa>-bai-tap.<mã>.json` (bài tập, mỗi cấp 17–28 KB nén, chỉ tải khi có câu sai đến hạn). Chậm quá thì lượt học dùng từ có sẵn trong bài. Lượt ôn thiếu một file thì chỉ hỏi những từ đang chờ đã tải được, không lấy từ chưa đến hạn thế chỗ, và cuối lượt mời về trang học; không có từ nào thì nói rõ, mời thử lại hoặc học bài mới. Trang chủ tải trước để lượt ôn mở ra là có. Yêu cầu nào quá 4 giây chưa về, dù của trang chủ hay của lượt trước, thì lần cần kế tiếp hỏi máy chủ lần nữa mà vẫn chờ lần cũ, cái nào về trước thì dùng: mạng chậm và mạng làm mất yêu cầu đều qua được.

**Khi mất mạng:** lần mở trang đầu tiên, và mỗi khi file `public/sw.js` đổi, máy lưu sẵn trang chủ, trang ôn và vài trang hay dùng cùng mọi file chúng cần. Mỗi lần mở một trang trong số đó khi có mạng, bản mới chỉ thay bản cũ khi mọi file của nó đã về đủ, nên mạng đứt giữa chừng không để lại một trang mà nút bấm không chạy. Việc giữ đó đợi 5 giây cho trang tự tải xong: làm ngay thì 13 file bị hỏi hai lần và trang chủ hiện chậm thêm nửa giây trên mạng 1,6 Mbps (đo thật: 2,8 giây so với 2,3). Lần đầu vào trang tải thêm khoảng 215 KB ở nền so với trước. Cuối mỗi lượt, trang chủ, trang ôn và dữ liệu cho lượt ôn sau cũng được giữ như thế, và giữ ngay, không đợi. Các trang khác được giữ đúng như lần mở cuối. Nhờ vậy hôm sau vẫn ôn được, kể cả khi mới vào trang lần đầu, kể cả khi mở từ lời nhắc trên lịch (`/luyen`). Bài chưa từng mở thì trang "Không có kết nối mạng" nói rõ và mời ôn từ đã học.

## 11. Kiểm chứng

- Test viết trước cho mọi luật ở mục 4–10.
- Người học giả lập chạy bằng mã thật của trang, đặt trong `tools/learner-sim/`: 20 kiểu, mỗi kiểu 4 người, nửa năm. Có người bắt đầu từ khóa phát âm, học cách ngày, nghỉ 20 ngày, đúng 65%, học dồn hai tuần rồi thôi, cứ hai lượt ôn bỏ một, thêm từ mỗi tuần, mang đống 278 từ quá hạn từ bản cũ, và người sai hết. Điều kiện đạt: điều "Mai có gì?" hứa được giữ 100%, không quá 4 lượt ôn liền nhau, số từ và câu sai quá hạn không tăng mãi (trừ người sai hết: từ và câu sai của người này dồn lên), chủ đề đã thêm không bị bỏ quên, không ai lên cấp mà chưa qua bài kiểm tra.
- Cấp đang học, và khi nào ghi "Lên cấp": thử mọi thứ tự của ba việc trên ba cấp và bốn việc trên hai cấp (học, ôn chương, đỗ, trượt, bài và bài kiểm tra phát âm, bài xếp trình độ), hơn 20.000 bước, và so với một mô hình đi từng bước viết riêng trong test theo bảng ở mục 6.
- Mở trình duyệt thật, đặt trong `tools/browser-check/`: 21 người học (người mới, người đang học, người có dữ liệu cũ, người trượt và người đạt bài kiểm tra) trên màn hình rộng 320, 360 và 1280 px, làm trọn một lượt luyện và một bài kiểm tra, cập nhật từ bản đang chạy, mất mạng, và nông trại ở bản đang chạy và ở bản mới với cùng một bản lưu.
- Phá từng luật một trong mã (340 chỗ) xem có test nào đỏ không; chỗ nào không thì viết thêm test. Còn 4 chỗ phá mà test vẫn xanh, vì chúng không đổi điều gì người học gặp.
- `git diff` không có file nào của nông trại.
- Mọi câu nói về số lượt của một bài, số ngày giãn cách và số từ mới mỗi ngày phải đúng luật mới: `/bat-dau`, `/on-tap-tu-vung`, kho từ, Từ của tôi, `/hom-nay`, `/doi-qua`.

**So với cách cũ.** Cùng 20 người học giả lập, cùng một đường cong quên, mỗi ngày một lượt bấm từ nút chính, trong 90 ngày. "Cách cũ" là mã ở commit `321c505`.

| Trí nhớ: từ mới gặp, sau bao lâu thì quên một nửa | Cách cũ: còn nhớ / đã gặp | Cách mới: còn nhớ / đã gặp |
|---|---|---|
| 0,9 ngày, làm bài tập đúng 65% | 5 / 288 | 77 / 94 |
| 1,3 ngày (người học thường dùng trong mô phỏng) | 10 / 288 | 103 / 113 |
| 5 ngày | 51 / 288 | 134 / 141 |
| 14 ngày | 125 / 288 | 157 / 158 |
| 45 ngày | 207 / 288 | 163 / 163 |

Mỗi lượt dài gần như nhau: 12,4 câu trước đây, 13,6 câu bây giờ. Đổi lại là đi chậm hơn: 90 ngày qua 17 bài (người nhớ tốt 22–25 bài), trước đây 45. Chỉ người gần như không quên mới nhớ được nhiều từ hơn với cách cũ. Đây là mô phỏng: nó cho biết cách nào hơn, không cho biết một người thật nhớ đúng bao nhiêu từ.

## 12. Đã thử và không dùng

Mỗi ý dưới đây đã chạy thử bằng mô phỏng, không tốt hơn hoặc làm hại chỗ khác.

- Tính thêm công cho từ trả lời đúng khi đã trễ hạn.
- Luôn xếp theo độ trễ, kể cả khi không dồn đống.
- Giữ chỗ riêng trong lượt ôn cho từ chưa hỏi lần nào: từ đến hạn dồn lên 182.
- Hỏi lần đầu 6 hoặc 14 từ mỗi lượt thay vì 8; coi là đống từ 24 thay vì 32.
- Dạy một từ mới thay vì hai khi dồn từ 32 từ: chỉ giúp người hay bỏ lượt ôn, đổi lại bài qua mà còn từ chưa gặp.
- Tối đa 2 lượt ôn liền nhau thay vì 4: người học 2 bài đầy đủ một tuần còn khoảng 120 từ chưa hỏi lần nào sau nửa năm, với 4 lượt còn 73.

## 13. Giới hạn đã biết

- Đống cũ 278 từ cần khoảng nửa năm, mỗi ngày một lượt, để còn dưới 50. Ôn thêm khi trang mời thì nhanh hơn.
- Người bỏ một nửa số lượt ôn còn khoảng 60 từ đến hạn sau một năm; người bỏ hết còn khoảng 570.
- Học nhiều bài đầy đủ mà mỗi ngày chỉ một lượt luyện thì từ mới học nhanh hơn chỗ hỏi. 2 bài đầy đủ một tuần: sau nửa năm còn 73 từ chưa hỏi lần nào, ôn thêm khi trang mời thì còn 13. Mỗi ngày một bài đầy đủ: còn khoảng 480 từ.
- Lộ trình đi chậm lại: người học giả lập qua bài kiểm tra A1 vào khoảng ngày 119 nếu mỗi ngày một lượt, ngày 49 nếu hai lượt, ngày 29 nếu ba lượt; trước đây "Lên cấp A2!" hiện sau 44 lượt. Ai muốn nhanh hơn thì mở bài sau bất cứ lúc nào, không có gì bị khóa.
- Lượt ôn đi trước nên bài đầy đủ đi chậm lại: mỗi ngày chỉ làm một việc trang mời thì được khoảng 1,5 bài đầy đủ một tuần, thay vì 2,5.
- Đồng hồ của máy chạy sai về tương lai rồi chỉnh lại: các mốc đã ghi trong tương lai được coi là mới nhất cho tới khi qua ngày đó.
- Tiến độ nằm trong trình duyệt của từng máy, như trước.
