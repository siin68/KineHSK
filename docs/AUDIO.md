# Nghe phát âm Quan thoại · 15/12/2026

## Cách dùng

Nhấn nút loa trên thẻ, cạnh từ hoặc câu. Nhấn lần nữa để dừng. Ở bài nghe có thể chọn tốc độ. Chuyển thẻ hoặc nhấn loa khác sẽ dừng mẫu đang phát. Trong Thắp đèn Pinyin, nút âm hiệu ở góc trên chỉ điều khiển nhạc hiệu của trò chơi.

Mặc định KineHSK tải từng MP3 từ chính máy chủ khi người học nhấn loa. Người dùng không cần bộ giọng tiếng Trung trên máy để nghe bộ bài đóng gói. Mỗi thiết bị vẫn cần phát được âm thanh trình duyệt và truy cập được tệp. Không bảo đảm phát khi ngoại tuyến.

## Cơ chế phát

- [AudioButton](../src/features/lesson/audio.tsx) dùng [bộ phát chung](../src/features/lesson/mandarin.ts). Ưu tiên tệp riêng của học liệu nếu có, giọng thiết bị do người học chọn cụ thể, mẫu cục bộ rồi một giọng Quan thoại khả dụng khác. Bỏ qua bước không có nguồn. Giọng thiết bị không bắt đầu sau 3 giây sẽ nhường cho nguồn tiếp theo.
- Ghi nhận nghe lại sau khi có tín hiệu bắt đầu phát. Nếu mọi nguồn thất bại, thông báo cho người học và giữ lựa chọn đổi câu trong bài nghe. Việc dừng hoặc chuyển thẻ không gây lỗi phát giả.
- [Danh sách mã](../content/mandarin.json) chỉ chứa số định danh công khai. Dùng FNV-1a theo mã Unicode sau khi cắt khoảng trắng hai đầu và chuẩn hóa NFC, kiểm tra không trùng khi tạo bộ. Mã này dùng để chọn tệp. Quyền đọc dữ liệu cá nhân được kiểm tra trên máy chủ. Không thêm câu trả lời riêng của người học vào bộ MP3.
- Từ nhập thêm ngoài bộ này cần tệp riêng hoặc giọng trình duyệt. Không gọi API tổng hợp trả phí. Với giọng hệ thống do người dùng chọn, việc tổng hợp phụ thuộc vào trình duyệt và nhà cung cấp giọng đó.

## Nguồn, phiên bản và giới hạn

| Nội dung | Số mẫu | Nguồn |
|---|---:|---|
| Từ vựng thông dụng | 263 | [cedict-tts của Christopher J. Howard](https://github.com/cjhoward/cedict-tts/blob/0155512096a645dd0cfbd88f8d135648c7beb286/README.md), MP3 tổng hợp giọng nữ, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Giữ nguyên byte. 见 và 件 dùng chung nguồn jian4. |
| Từ vựng còn lại | 7 | 对不起, 入职, 排班表, 位置, 不合格, 尺寸, 逻辑 được tổng hợp cục bộ. |
| Câu ví dụ và luyện đọc | 199 | 135 câu bài học, 60 câu bổ sung, 3 đoạn đọc và 1 câu xin nhắc lại. |
| Nghe toàn bài | 27 | Mỗi bài ghép 4 lượt thoại, cách nhau 250 ms. |

KineHSK dùng [Kokoro-82M v1.1-zh của hexgrad](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) theo Apache-2.0 qua [sherpa-onnx](https://k2-fsa.github.io/sherpa/onnx/tts/all/Chinese-English/kokoro-multi-lang-v1_1.html). Tệp mô hình và công cụ tạo giọng không thuộc ứng dụng Next.js. Xem [nguồn văn bản](DATA_SOURCES.md). Mẫu tổng hợp có thể sai về thanh, chữ đa âm hoặc ngắt câu. Codex kiểm tra kỹ thuật và nghe thử một số mẫu. Chưa có giáo viên kiểm tra toàn bộ âm thanh.

Bộ phát hành nội bộ zh-v1 có 496 tệp với tổng dung lượng 9.389.160 byte. SHA-256 tính trên toàn bộ nội dung MP3 nối theo thứ tự mã số trong danh sách là `b7d506be1fcda0bcbfbf1f8aa91ce2db95791eb4aa813f66cb3479f17727187f`.

## Tái tạo tùy chọn

Các tệp trong [public/audio/zh-v1](../public/audio/zh-v1) đã sẵn sàng để phục vụ. Không cần chạy Python hay tải mô hình khi cài, build hoặc dùng ứng dụng. Để tái tạo nội dung, dùng Python 3.12 và môi trường ảo riêng. Đã kiểm tra bộ công cụ trên Windows x64 bằng pip dry-run và pip check.

1. Tải [gói Kokoro](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_1.tar.bz2) và đối chiếu SHA-256 `B78E1AC42B852E839CCEAAFBE88F66806BF5860992D1D7B9A3F2AD1198427AED`. Giải nén vào `tmp/mandarin`.
2. Chạy các lệnh dưới đây từ gốc dự án. `--fetch-words` chỉ tải tệp MP3 công khai còn thiếu từ revision đã ghi. Mặc định bỏ qua các tệp đã tồn tại. Dùng `--replace` chỉ khi chủ động tạo lại các tệp. Có thể lọc bằng `--group word`, `--group line` hoặc `--group dialogue`.

```powershell
python -m venv tmp/mandarin/tools
& tmp/mandarin/tools/Scripts/python.exe -m pip install --only-binary=:all: sherpa-onnx==2.0.4 sherpa-onnx-core==2.0.4 numpy==2.5.5 lameenc==1.9.0
& tmp/mandarin/tools/Scripts/python.exe -m pip check
& tmp/mandarin/tools/Scripts/python.exe -X utf8 scripts/mandarin.py tmp/mandarin/kokoro-multi-lang-v1_1 --pcm tmp/mandarin/pcm --fetch-words
```

sherpa-onnx và sherpa-onnx-core dùng Apache-2.0, NumPy dùng BSD-3-Clause cùng các giấy phép phụ thuộc đi kèm và lameenc dùng LGPL-3.0-or-later. Mã hóa đầu ra tổng hợp cục bộ thành MP3 mono 24 kHz, 80 kbit/s. Đầu ra tổng hợp lại có thể khác nhau giữa các lần chạy.

Xem [kiểm thử logic](../tests/unit/mandarin.test.ts), [kiểm thử trình duyệt](../tests/e2e/mandarin.spec.ts) và [báo cáo](TEST_REPORT.md).
