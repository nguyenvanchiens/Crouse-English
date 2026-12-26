# Đo vốn từ

Trả lời hai câu: học tới đây thì biết bao nhiêu trong 5.000 từ hay dùng nhất, và hiểu bao nhiêu phần trăm số chữ của một đề thi thật.

Dữ liệu nằm trong `.data/` (không đưa vào kho mã, vì là của người khác):

- `lists/`: `NGSLwithSFI-31K.xlsx` và `NGSL_12_lemmatized_for_research.csv` (newgeneralservicelist.com), `cefrj-vocabulary-profile-1.5.csv` và `octanove-vocabulary-profile-c1c2-1.0.csv` (github.com/openlanguageprofiles/olp-en-cefrj);
- `exam/`: đề mẫu của telc dạng chữ, `<cấp>-test.txt` và `<cấp>-script.txt`;
- `site.json`: `npx vite-node --config vitest.config.ts tools/word-bank/measure/site.ts tools/word-bank/measure/.data/site.json`.

Rồi chạy bằng `python -X utf8`:

- `sizes.py`: vốn từ sau mỗi cấp nếu học mọi bài (và mọi chủ đề của kho từ);
- `exam.py`: phần trăm số chữ hiểu được trong đề của từng cấp;
- `after.py <thư mục>`: cũng như vậy cho những người học giả đã đi cả đường (`OUT=<thư mục>` khi chạy `tools/learner-sim/whole.ts`);
- `order.py`: thứ tự các chủ đề của kho từ, từ hay gặp tới hiếm.
