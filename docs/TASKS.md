# Ma trận yêu cầu và checklist

Các mã UI tương ứng trang 30–54. Mọi màn cần trạng thái chờ, rỗng khi áp dụng, lỗi và thử lại, nút trở về, hỗ trợ phím, ảnh sáng/tối trên desktop và mobile. Kiểm tra chiều rộng 360, 390, 768, 1024, 1440. Đối chiếu thay đổi bằng git diff và tệp mới. Bằng chứng thực thi trong TEST_REPORT.md. Ô chưa đánh dấu có thể đã có mã nhưng chưa qua đủ tiêu chí.

|ID|Đường dẫn|Service / bảng chính|Kịch bản kiểm tra|
|---|---|---|---|
|01|/|catalog · LessonVersion|FAQ, CTA, khách học thử, số liệu công khai|
|02|/login /register|auth · User Session|email, hiện mật khẩu, khôi phục, redirect, logout, cách ly|
|03|/onboarding|settings, attempts · UserSettings Exam|draft, bỏ qua, 10–15 câu, gợi ý theo kỹ năng, đổi track|
|04|/dashboard|stats · LessonProgress ActivityEvent|người mới, tiếp tục, mục tiêu, đến hạn, 7 ngày|
|05|/learn|catalog · Course Unit|lọc URL, cấp đang soạn, accordion, tách chuyên đề|
|06|/learn/[slug]|catalog · LessonVersion LessonWord Step|mục tiêu, mẫu, chữ, nghe, lưu, chưa lộ đáp án|
|07|/session/[id]|attempts · Attempt Answer|một bước, feedback, bỏ qua, retry, mất mạng, resume|
|08|/session/[id]/result|attempts · LessonProgress|điểm có trọng số, lỗi, xem lại, học tiếp|
|09|/vocabulary|dictionary · WordSense|POS, level, tag, tạo bộ, phân trang|
|10|/words/[id]|dictionary · Example ContentSource|đa âm, chữ, nghĩa, báo lỗi, nguồn|
|11|/hanzi|dictionary · Character|lọc nét, bộ, cấp, lưu khó|
|12|/hanzi/[char]|dictionary · WordCharacter|từng nét, replay, từ ghép, thiếu nét|
|13|/practice/writing|writing · ActivityEvent|xem, tô, viết, tốc độ, hint, reset, đếm lỗi|
|14|/review|reviews · ReviewCard ReviewLog|Space, 1–4, ba hướng, preview, due, undo, xung đột|
|15|/dictionary|dictionary · Word|Hanzi, Việt, pinyin số/dấu, debounce, cursor, copy|
|16|/notebook|notebook · SavedWord Notebook Item|CRUD, tag, ghi chú, ôn bộ, CSV an toàn|
|17|/practice/listening|attempts · Exercise|tốc độ, phát lại, thiếu voice, transcript sau nộp|
|18|/practice/speaking|media · ActivityEvent|mic sau click, từ chối, dừng, nghe, xóa, tự đánh giá|
|19|/practice/reading|catalog · Step Exercise|đọc, chú giải, ẩn Pinyin, cỡ chữ, lưu, trả lời|
|20|/dialogues|work · Step ActivityEvent|vai A/B, nhại, phản hồi, ẩn dịch, lưu tiến độ|
|21|/exams|attempts · Exam ExamItem|đề tự soạn, cờ, autosave, luyện tự do, deadline server|
|22|/progress|stats · ActivityEvent|lọc ngày, lịch, biểu đồ và bảng, lỗi, xuất, DST|
|23|/settings|settings · UserSettings|giao diện, cỡ chữ, giọng, mục tiêu, múi giờ, riêng tư, xuất/nhập, xóa|
|24|/admin|publishing · LessonVersion AuditLog|bảng, CRUD draft, preview, review, publish, archive, xung đột|
|25|/admin/imports|imports · ImportBatch ImportRowError|CSV/JSON, mapping, dry-run, diff, commit, rollback, checksum|

- [x] A00 Đọc toàn bộ V3/V2/V1, kiểm kê, giữ mã người dùng, AGENTS và kế hoạch.
- [x] A01 M0 đã cài frozen strict, kiểm tra engine, migration, seed hai lần, auth và cấu hình CI.
- [x] A02 M1 UI01–08 học trọn bài, điều hướng, tiến độ thật, 360px.
- [x] A03 M2 UI09–16 tìm từ, nét chữ, FSRS, sổ tay, xử lý giọng không khả dụng.
- [x] A04 M3 UI17–25 luyện kỹ năng, thi, thống kê, quản trị theo quyền, nhập và xuất bản theo phiên bản.
- [x] A05a M4 hai phiên bản HSK tách riêng, văn phòng và F01–08, đủ ngưỡng số lượng.
- [ ] A05b Duyệt độc lập Pinyin, câu dịch, đề và ngôn ngữ chuyên ngành. Đối chiếu đầy đủ ma trận mục tiêu trước khi xác nhận trọn cấp. Đưa thêm audio bản ngữ có giấy phép nếu có.
- [x] A06 API trang 23, 62, 78. Kiểm tra dữ liệu đầu vào, chủ sở hữu, CSRF, giới hạn, requestId, transaction và đáp án trước giờ nộp.
- [x] A07a Lint, types, unit, integration, browser, axe, LCP và CLS cục bộ, ảnh 25 màn × 2 kích thước × 2 giao diện.
- [ ] A07b Bổ sung đủ ảnh trạng thái loading, error, empty cho từng màn áp dụng. Kiểm thử thủ công iOS, Android, màn hình cảm ứng, giọng Quan thoại, screen reader và đo p75 thực địa.
- [x] A08 PWA tải bài và thẻ chữ, IndexedDB, gửi lại, cách ly tài khoản, 409, backup và restore, build Windows và Linux.
- [x] A09a P2 biểu đồ cao độ, học thuật, dịch, ôn khi ngoại tuyến và tích hợp trợ giảng tùy chọn có giới hạn.
- [ ] A09b Giáo viên đánh giá phát âm chuyên sâu, xác minh chất lượng AI với mô hình cục bộ được chọn, đồng bộ đầy đủ khi ngoại tuyến kể cả nghiệp vụ sổ tay và cài đặt.
- [x] A10 README, .env.example, migration, script, notices, báo cáo, ảnh và giới hạn.

## Bằng chứng theo nhóm

- [UI01–23](../tests/e2e/learning.spec.ts) gồm học trọn bài, đăng nhập, trạng thái chờ và lỗi, quyền, ôn, offline, micro, dịch, tra cứu, theme và thi. [UI24–25](../tests/e2e/admin.spec.ts) có ba tài khoản tách biệt.
- [Tập ảnh UI01–25](screenshots) theo chỉ số trong bảng, tên tệp ui-NN-WIDTH-THEME.jpg. [Mã đo](../tests/e2e/visual.spec.ts) kiểm tra năm chiều rộng và quét axe khi bật KINE_AXE. [Nhật ký](TEST_REPORT.md) ghi rõ phạm vi tự động và phần còn lại.
- [Kiểm thử DB](../tests/integration/server.test.ts), [kiểm thử đơn vị](../tests/unit), [hợp đồng API và mô hình](ARCHITECTURE.md), [bảng đối chiếu nguồn](DATA_SOURCES.md). Cùng một thay đổi git bao gồm mã, tài liệu và ảnh.
