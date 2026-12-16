# Chấm phát âm tự động · 16/12/2026

## Học thử

1. Mở **Luyện nói**, chọn bài rồi bật **Chấm phát âm tự động**. Lần đầu trình duyệt cần tải khoảng 46 MB, gồm gói tiếng Trung và mã nhận diện. Nên dùng Wi-Fi. Máy cần hỗ trợ WebAssembly, Web Workers, IndexedDB, Web Audio và MediaRecorder.
2. Nghe câu mẫu. Khi loa đã dừng, bấm **Ghi âm**, nói rõ một câu trong tối đa 25 giây rồi bấm **Dừng**. Chỉ cấp quyền micro trên trang mình tin cậy. Có thể dùng tai nghe để tránh thu lẫn âm từ loa.
3. Chọn âm được tô màu kèm nhãn. Bấm **Nghe mình đọc** để nghe lại phần được ước lượng. Nghe mẫu, xem hướng cao độ rồi bấm **Đọc lại và chấm**. Lượt mới thay bản ghi cũ trên màn hình.
4. Muốn luyện riêng một từ, vào **Nhớ từ, nói câu → Nghe mẫu → Luyện phát âm từ này**. Trong bài nhớ câu, hội thoại có ẩn gợi ý và thẻ ôn nói, kết quả chỉ hiện sau khi mở mẫu hoặc lật thẻ. Bài tự đặt câu có nhiều cách diễn đạt nên giữ chế độ nghe lại và tự đánh giá.

## Sổ tay

1. Bật chấm tự động trong tab đang học. Khi phát hiện âm đọc khác, bỏ sót âm hoặc đường cao độ cần sửa, app lưu từ trong **Sổ tay → Cần sửa** ngay từ lần đầu. Mỗi từ chỉ tính một lượt trong cùng một bản ghi. Âm thừa không có từ đích nên chỉ hiện trong phản hồi. Các bản ghi cũ chưa từng đồng bộ không có lịch sử để khôi phục.
2. Lần sau vào **Hôm nay → Sửa phát âm** hoặc **Sổ tay → Cần sửa**. Các từ sai nhiều lần được ưu tiên, tiếp theo là lỗi mới nhất. Tìm bằng chữ Hán, Pinyin hoặc nghĩa, lọc theo lịch sử **Sai âm** và **Sai thanh**. Bấm **Luyện lại**, nghe mẫu rồi đọc từ. Nếu có câu gốc, bấm **Đọc trong câu** để luyện theo ngữ cảnh. Trong lượt luyện này Sổ tay chỉ cập nhật từ đã chọn.
3. Đọc đúng hai lượt liên tiếp để chuyển sang **Đã sửa**. Máy cần nhận ra đủ các âm của từ và xác nhận bạn đã đọc đúng thanh ở những chỗ từng sai trong đợt này. Nếu chưa đo được thanh cần kiểm tra hoặc âm chưa rõ, tiến độ giữ nguyên. Lỗi rõ đưa chuỗi về 0. Một từ đã sửa sẽ trở lại hàng chờ nếu mắc lại lỗi. Khi kết nối bị gián đoạn, giữ trang đang mở và bấm **Lưu lại kết quả**.
4. Nhấn trái tim bên cạnh từ trong bài học, thẻ lật hoặc từ điển. Trong **Sổ tay → Yêu thích**, bấm **Học từ yêu thích** để lật thẻ, đổi chiều, tự đánh giá và ôn riêng các từ vừa chọn **Cần ôn**. Từ từng lưu trước đây vẫn nằm ở đây. Bỏ thích không thay đổi lịch luyện phát âm. Nếu có ghi chú hoặc nhãn, app hỏi lại trước khi xóa.

Danh sách gắn với hồ sơ học. Dùng cùng tài khoản để mở lại trên thiết bị khác. Phiên khách phụ thuộc vào phiên trình duyệt. Chấm âm diễn ra trên máy, đồng bộ Sổ tay cần mạng. Các chữ ngoài từ điển vẫn có thể luyện theo âm tiết nhưng chỉ mục từ có nghĩa đã xuất bản mới có nút trái tim.

## Đọc phản hồi

- **Khớp âm** so phần âm đọc theo Pinyin chưa tính thanh. Chữ đồng âm có thể được chấp nhận. Mẫu số gồm âm đích đã xác định hoặc có thể thiếu. Âm thừa được đánh dấu riêng. Chỗ máy nghe không chắc được loại khỏi tỷ lệ.
- **Khớp thanh** chỉ tính các âm có thể đối chiếu cao độ. Ví dụ 2/2 trên câu sáu âm nghĩa là hai âm đo được có dạng phù hợp. Bốn âm còn lại chưa được xác nhận. Đường vẽ biểu thị cao độ thực ước tính theo thời gian, ở thang tương đối với giọng của chính người nói.
- **Khác âm** cho biết máy nghe gần với một âm khác. **Sửa thanh** cho biết hướng cao độ lệch rõ so với thanh dự kiến. Nếu âm đơn chưa nhận dạng chắc, đôi khi vẫn có thể góp ý về đường giọng. Máy không dùng thanh của chữ nhận diện làm kết quả đo.
- Nếu câu mẫu là “你家有几口人？” và bạn đọc “我家有四口人。”, ứng dụng có thể chỉ vị trí 1 và 4. Nếu đọc 妈 (mā) với đường giọng rơi mạnh như 骂 (mà), hãy thử giữ ngang thay vì hạ nhanh.
- **Chưa rõ** thường do âm quá ngắn, tiếng nền hoặc máy nghe nhầm. Nói tự nhiên, gần micro và chậm hơn một chút. Nếu câu dài, luyện từng từ rồi trở lại câu. Kết quả chỉ dùng để tự sửa, không tính điểm thi, số từ đã nhớ hay kết quả học vượt.

## Cách hoạt động và giới hạn

[Thư viện chạy trong trình duyệt](https://github.com/ccoreilly/vosk-browser) dùng WebAssembly trong worker để nhận dạng đoạn PCM mono 16 kHz và trả mốc thời gian theo từ. [So khớp](../src/features/pronunciation/compare.ts) ước lượng ranh giới âm tiết trong từ nhiều chữ dựa trên khoảng giảm năng lượng. Khoảng được phát lại có thể lẫn một phần âm bên cạnh. Thuật toán căn theo chuỗi âm, phân biệt thiếu, thừa và thay thế. Nếu xảy ra sai khác và có MP3 đi kèm, ứng dụng chạy lại mô hình trên mẫu để giảm báo sai do chính mô hình. Chỗ mô hình cũng chưa nhận rõ ở mẫu được hạ mức tin cậy.

[Pinyin](../src/features/pronunciation/reading.ts) dùng cách đọc trong học liệu khi kiểm tra khớp phần âm. Tách âm theo pinyin-pro, giữ trợ từ nhẹ và một số trường hợp 儿 hóa. Xét cặp thanh 3 liên tiếp, 一 và 不 trong ngữ cảnh thông dụng. Thanh 3 trong câu có thể chỉ hạ thấp. Bỏ qua kết luận thanh khi gặp chuỗi thanh 3 có nhiều cách ngắt hoặc âm nhẹ. Xem [quy tắc biến thanh của Trinity University](https://faculty.trinity.edu/sfield/chin1501/ToneChange.html) và [minh họa thanh điệu của MIT](https://web.mit.edu/jinzhang/www/pinyin/tones/).

[Đo cao độ](../src/features/pronunciation/tone.ts) dùng tự tương quan trên khung 45 ms với bước 10 ms, lọc điểm bất thường, chọn phần có tiếng rõ, đổi sang bán cung so với trung vị bản ghi rồi xem hướng, độ dốc, độ võng và độ ổn định. Các ngưỡng là quy tắc kỹ thuật thận trọng, chưa được hiệu chỉnh trên tập giọng người Việt học Quan thoại. Chưa chấm riêng phụ âm đầu, khẩu hình, độ bật hơi hay ngữ pháp. Mô hình có thể nghe nhầm đồng âm, tên riêng, giọng địa phương và âm đơn. Kết quả có thể bỏ sót hoặc báo sai ngay cả khi nói đúng.

## Dữ liệu, chi phí và kiểm tra

- Không cần tài khoản bên thứ ba, khóa bí mật, API trả phí hoặc GPU máy chủ. Lượt chấm chạy cục bộ. Tải lần đầu vẫn dùng băng thông của trang, có thể tải lại khi trình duyệt dọn bộ nhớ. Bản ghi, đường cao độ và bản chép lời chỉ ở trình duyệt. API KineHSK nhận mã lượt, nguồn bài, chữ và Pinyin của mẫu cùng nhãn kết quả âm và thanh trên từng âm tiết đích. Máy chủ lưu từ, ngữ cảnh mẫu, lịch sử lỗi và tiến độ sửa. Các nút tự đánh giá vẫn hoạt động riêng.
- Gói [Vosk small CN 0.22](https://alphacephei.com/vosk/models) theo Apache-2.0, đóng lại thành [tar.gz](../public/speech/vosk-model-small-cn-0.22.tar.gz) trong repo. [Bản quyền](../public/speech/NOTICE.txt), [nguồn và mã băm](DATA_SOURCES.md). Nếu cần tạo lại, tải [ZIP gốc](https://alphacephei.com/vosk/models/vosk-model-small-cn-0.22.zip) và chạy `python scripts/pack-mandarin-asr.py <duong-dan-zip>`. Script kiểm tra SHA-256, giữ cả thư mục trong tệp nén cho hệ thống tệp ảo. Không cần Python khi chạy web.
- [Kiểm thử tín hiệu](../tests/unit/pronunciation.test.ts), [kiểm thử với Chrome](../tests/e2e/pronunciation.spec.ts), [ảnh kiểm thử](screenshots/README.md) và [báo cáo](TEST_REPORT.md).
