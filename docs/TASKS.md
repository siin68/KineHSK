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
|26|/games/pinyin|pinyin · PinyinRound ActivityEvent WordSense|học nhanh, gõ Latin, giới hạn thời gian, tiếp tục lượt, kỷ lục, xem từ sai|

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

## Yêu cầu bổ sung về giao diện và Google

- [x] Đưa nhận diện mới vào trang chủ, biểu mẫu tài khoản, trang học, lộ trình, điều hướng theo kích thước màn hình và trang ngoại tuyến.
- [x] Dùng từ thật và các lộ trình đã xuất bản, giữ lối học thử. Kiểm tra giao diện sáng tối ở năm chiều rộng.
- [x] Thêm Google qua Auth.js, ngăn ghép theo email đơn thuần, hỗ trợ giữ tài khoản khách và liên kết tài khoản đã có mật khẩu. Cập nhật [tài liệu cấu hình](UI_REFRESH.md).
- [x] Xác nhận Auth.js nhận OAuth client trên localhost, nút Google hoạt động và trình duyệt mở trang đăng nhập Google thật.
- [ ] Kiểm tra Google chuyển về ứng dụng và cấp phiên KineHSK sau khi người dùng xác thực trên Google.

## Trò chơi bổ sung ngày 15/12/2026

- [x] Chế độ mặc định chỉ dùng từ đã học. Xác minh thẻ đã lưu, đã ôn, hoàn tác, học nhanh và cách ly tài khoản.
- [x] Gõ không dấu bằng bàn phím Latin cho toàn bộ 270 mục, hỗ trợ phím v và số thanh tùy chọn.
- [x] Giới hạn 30, 60, 120 giây, kiểm tra quyền, phiên bản, nộp lặp, bỏ qua, từ chưa kịp gõ và hạn máy chủ.
- [x] Thử [luồng chơi trên Chrome](../tests/e2e/pinyin.spec.ts), kiểm tra sáng tối và năm chiều rộng. Mô phỏng chạm ở 360 × 420 và mất phản hồi sau khi chấm.
- [ ] Kiểm tra trực tiếp với bàn phím ảo iOS và Android, bộ gõ tiếng Việt và trình đọc màn hình.
- [x] Phát được thẻ 我 trong trình duyệt tích hợp, giữ nguyên thẻ 2/5. Phân biệt nút nghe từ với âm hiệu trò chơi.
- [x] [Tắt Web Speech trên Chrome](../tests/e2e/mandarin.spec.ts), nghe 5 thẻ và kiểm tra tín hiệu của 496 tệp. Kiểm tra thông báo khi cả tệp và giọng thiết bị đều không khả dụng.
- [x] [Menu cảm ứng](../tests/e2e/mobile-menu.spec.ts) mở từ dưới, đóng và chuyển vào trò chơi, kiểm tra quyền của khách. Giữ năm lối tắt của phòng học.
- [x] [Gõ trực tiếp trong trò chơi](../tests/e2e/pinyin.spec.ts), đổi bàn phím, thay thế vùng chọn, xóa chữ, gõ số thanh và xoay ngang khi đang chơi. Kiểm tra hiển thị đồng hồ và nút gửi, bỏ qua ở 320 × 568.

## Học theo mục tiêu · 16/12/2026

- [x] Chọn từ một đến bốn mục tiêu. Lưu, mở lại, chọn một lộ trình ưu tiên và thay đổi trong Cài đặt.
- [x] Đồng bộ với bản sao v1, giữ dữ liệu riêng theo tài khoản, kiểm tra theo [dịch vụ](../tests/integration/server.test.ts).
- [x] Kiểm tra gợi ý bài dở, loại lộ trình lặp, chuyển sang mục tiêu khác khi học hết bài bằng [kiểm thử đơn vị](../tests/unit/plan.test.ts).
- [x] Đổi chiều thẻ, ẩn Pinyin, chuyển qua danh sách, tự nhớ từ, học lại nhóm khó và thêm riêng vào lịch ôn trong [kiểm thử trình duyệt](../tests/e2e/plan.spec.ts).
- [x] Đối chiếu đáp án sai khi làm bài và sau khi nộp. Kiểm tra tràn ngang, quét axe và xác nhận nút Tiếp tục hiển thị đầy đủ ở 320 × 660 và 390 × 844.
- [ ] Kiểm thử trên iOS và Android thật.

## Học vượt · 16/12/2026

- [x] Chia HSK theo cấp của bài đã công bố, giữ HSK 2.0 riêng, chia ba lộ trình thực hành thành chặng và xác định cấp kế tiếp cho phần nền tảng.
- [x] Truy cập từ lộ trình, trang bài học, câu đang làm. Kiểm tra đề HSK 1, HSK 2, Nhà máy, cấp cuối và độ phủ tích lũy.
- [x] Chấm từng lựa chọn trên máy chủ, chặn trả lời hộ, sai phiên bản, nhảy câu và gửi trùng. Kiểm tra trường hợp sai câu thứ ba ngay cuối đề.
- [x] Tải lại giữa lượt, dừng, quay lại đúng câu của bài cũ, thử lại, ghi nhận vượt với hai lỗi, chuyển tới bài mới và hiển thị trong Phòng học.
- [ ] Thử trên iOS và Android thật. Đánh giá thêm thời gian làm đề dài với học viên.

## Nhớ từ, nói câu · 16/12/2026

- [x] [Đối chiếu nghiên cứu về học ngoại ngữ](MEMORY.md), xác định kỹ năng cần tập và giới hạn phép đo.
- [x] Kiểm tra 27 bài với 270 mục từ, câu nghe, 81 tình huống và khung câu có Pinyin.
- [x] Chấp nhận gõ Latin, Pinyin đánh dấu, số thanh hoặc chữ Hán. Phản hồi riêng khi sai thanh, sai từ hoặc chưa nhớ.
- [x] Giấu mẫu khi nói, có gợi ý, thu và nghe lại cục bộ tùy chọn. Cho phép học khi không có micro và luyện riêng từ khó.
- [x] Tách lịch nói khỏi thẻ đọc, kiểm tra gửi lại, truy cập chéo, ôn trước hạn, khôi phục trong tab, tiến độ và tự đánh giá.
- [ ] Kiểm định ngôn ngữ với giáo viên độc lập, thử trên thiết bị di động thật và đo mức ghi nhớ sau khoảng cách dài với người học.

## Chấm phát âm · 16/12/2026

- [x] Kiểm tra engine, peer, giấy phép và mã băm gói tiếng Trung. Tải khi bật, giữ lựa chọn trong tab.
- [x] Đối chiếu âm đọc, âm thiếu, thừa, khác và đồng âm. Xử lý biến điệu, thanh nhẹ, đuôi âm liền kề, tín hiệu quá ngắn hoặc gián đoạn.
- [x] Gắn vào Luyện nói, Hội thoại, thẻ ôn nói, lượt học từ và luyện nói trong bài Nhớ từ. Giữ mẫu ẩn trước khi đối chiếu.
- [x] Kiểm tra bằng MP3 tiếng Trung trong Chrome, xem góp ý, nghe lại, xóa bản ghi, từ sai và thanh sai. Không tự tạo điểm thi từ nhận diện.
- [ ] Đánh giá tỷ lệ báo sai và bỏ sót với người học thật, thử môi trường nhiều tiếng nền, iOS và Android thật.

## Sổ tay và luyện lại · 16/12/2026

- [x] Bảo toàn từ đã lưu, thêm trái tim trên thẻ từ, hiện số lượng và mở thẻ ôn riêng trong Sổ tay. Xác nhận trước khi xóa ghi chú gắn với từ.
- [x] Lưu theo hồ sơ, tách lỗi âm và thanh, gom nhiều chữ theo từ, ưu tiên từ sai nhiều, lưu cả câu mẫu để luyện lại.
- [x] Kiểm tra chuỗi đúng, lần chưa rõ, sai lại, từ đã sửa, phát lại yêu cầu trùng, khác tài khoản, sai phiên bản và dữ liệu xuất trên PostgreSQL riêng.
- [x] Kiểm tra qua Chrome với âm thanh mẫu, lọc lỗi, tải lại giữa hai lượt đúng, từ đã sửa và học từ yêu thích.
- [ ] Thử với người học trên điện thoại thật và đo mức độ chính xác của nhãn lỗi khi có tiếng nền.

## Chơi Pinyin từ Sổ tay · 16/12/2026

- [x] Tìm và chọn từng từ hoặc cả kết quả lọc, trộn Yêu thích với Cần sửa, loại mục trùng và chỉnh lại danh sách.
- [x] Kiểm tra chủ sở hữu, nguồn của từng mục, từ đã sửa, từ đã bỏ thích và yêu cầu trùng. Giữ nguyên bộ khi đang chơi, kiểm tra lại trước ván mới.
- [x] Thử chơi với bộ ba từ, tải lại, chơi lại, đổi sang một từ và bật số thanh. Xác minh lịch sử sai và kho từ đã học giữ nguyên.
- [ ] Kiểm tra thao tác chọn danh sách dài với bàn phím và màn hình cảm ứng trên thiết bị thật.

## Gõ lại từ sai · 16/12/2026

- [x] [Khôi phục lịch sử](../prisma/migrations/202612160004_pinyin_mistakes/migration.sql) trong DB cục bộ và kiểm thử trên DB riêng. Không ghi lỗi cho thẻ chưa gặp.
- [x] Lưu ngay khi chấm, kiểm tra nộp lặp, hạn, cách ly tài khoản, bỏ qua, gõ sai chữ, sai thanh, sửa một lần và mắc lỗi trở lại.
- [x] Từ kết quả có thể gõ lại ngay các từ vừa sai. Từ Sổ tay có thể lọc, chọn riêng hoặc kết hợp với hai nguồn cũ. Tự bật số thanh khi chọn lỗi thanh từ mục Gõ lại.
- [x] Thử thoát khi đang chơi, mở lại danh sách, chọn một từ sai thanh rồi gõ đúng các từ còn lại bằng phím Latin.
- [ ] Thử thiết bị di động vật lý với bàn phím tiếng Việt.

## Nút thao tác và màn học · 17/12/2026

- [x] Thống nhất nút chính, nút phụ, trạng thái chờ, âm thanh đang phát, từ yêu thích và phản hồi khi chọn đáp án.
- [x] [Kiểm tra](../tests/e2e/interaction.spec.ts) hiệu ứng nhấn, tùy chọn giảm chuyển động và kích thước nút nghe, lưu trên Chrome từ 320 px đến 1024 px.
- [ ] Kiểm tra trên điện thoại vật lý và trình đọc màn hình.

## Tra chữ viết tay và từ điển mở · 17/12/2026

- [x] Mở bảng viết ở /dictionary và /vocabulary, nhận dạng ngay trên thiết bị mỗi khi nhấc bút. Lùi nét, xóa bảng, chọn chữ, ghép từ, xóa chữ cuối và tra từ.
- [x] [Kiểm tra mẫu nét và từ khóa](../tests/unit/dictionary.test.ts) gồm chữ viết chưa xong, 口 theo ba kiểu viết, 水, 日, 木, 人, 十, chữ phồn thể, Pinyin và nghĩa tiếng Việt.
- [x] [Kiểm tra phân tách nguồn](../tests/integration/dictionary.test.ts) giữa từ đã xuất bản và CVDICT. Ghi công, giấy phép và cách đóng gói trong [hồ sơ nguồn](DATA_SOURCES.md).
- [x] [Thử trên Chrome](../tests/e2e/dictionary.spec.ts) với chuột và cảm ứng mô phỏng. Xem [ảnh giao diện](screenshots/README.md) và [kết quả](TEST_REPORT.md).
- [ ] Đối chiếu thêm với chữ viết tự do của người học trên thiết bị thật và thẩm định ngôn ngữ độc lập các nghĩa mở rộng trước khi dùng làm học liệu.

## Bản APK dùng cá nhân · 17/12/2026

- [x] Tạo [dự án Android](../android/README.md) và biểu tượng, cấu hình mở Phòng học qua trình duyệt, khóa phiên bản thư viện, cài bộ công cụ cục bộ.
- [x] Build bản release, ký bằng khóa ngoài Git, đối chiếu vân tay với tệp xác minh, kiểm tra chữ ký và căn chỉnh APK.
- [x] Cài mới, mở từ launcher và cài đè trên Android 14 giả lập. [Kiểm thử web](../tests/e2e/android.spec.ts) kiểm tra tệp liên kết và luồng khách. Xem [kết quả](TEST_REPORT.md) và [ảnh](screenshots/README.md).
- [ ] Kiểm tra chế độ ẩn thanh địa chỉ, đăng nhập tài khoản Google thật, micro và nghe trên điện thoại vật lý.

## React Native + Expo · 17/12/2026

- [x] [Dự án mobile](../mobile/README.md), khóa phiên bản pnpm, quy trình Expo Prebuild, ký ngoài Git. Giữ nguyên APK Trusted Web Activity trước đó.
- [x] Bài tập gửi lên API hiện có, đồng bộ mở lại đúng câu và tài khoản. Kiểm thử Google mô phỏng hai phiên riêng, bảo vệ mã dùng một lần, khách, mã hết hạn và tranh chấp. Xem [kiểm thử](../tests/e2e/google.spec.ts) và [tích hợp](../tests/integration/mobile.test.ts).
- [x] Chạy máy ảo Android 14 với bản thử riêng. Lật thẻ, lưu từ, làm bài, tắt mở, truy cập Sổ tay ở cả hai giao diện, chọn 你好 và chơi game.
- [x] Xác minh đúng bản release HTTPS trên máy ảo, thử bảng viết 口, tra từ trên máy và mở mẫu câu khi tắt mạng. Kiểm tra chữ ký và đối chiếu mã SHA-256 của tệp đã cài.
- [ ] Kiểm tra trên điện thoại thật, đăng nhập Google production, kiểm định đủ màn hình, file tải xuống, mic, chấm giọng, đồng bộ ngoại tuyến và quản trị trên thiết bị. Một số màn dùng giao diện web tích hợp.

## Tải APK từ web · 17/12/2026

- [x] Nút tải ở trang chủ, đăng nhập và cài đặt. Trang hướng dẫn chung tại `/android`, hiển thị phiên bản, kích thước và mã SHA-256 từ cùng bản ký React Native.
- [x] Chỉ xuất bản HTTPS, kiểm tra đúng chứng chỉ và gói `app.kinehsk.mobile`. Không đưa khóa ký, bản chạy thử hoặc bộ công cụ vào repository.
- [x] Kiểm tra tải thật bằng Chrome trên máy chủ cục bộ và so mã SHA-256. Thử trang hướng dẫn tại sáu độ rộng, kể cả khi mở phần kiểm tra tệp.
- [ ] Kiểm tra tải và cài trực tiếp từ trình duyệt trên điện thoại Android thật.

## Bằng chứng theo nhóm

- [UI01–23](../tests/e2e/learning.spec.ts) gồm học trọn bài, đăng nhập, trạng thái chờ và lỗi, quyền, ôn, offline, micro, dịch, tra cứu, theme và thi. [UI24–25](../tests/e2e/admin.spec.ts) có ba tài khoản tách biệt.
- [Tập ảnh UI01–26](screenshots) theo chỉ số trong bảng, tên tệp ui-NN-WIDTH-THEME.jpg. [Mã đo](../tests/e2e/visual.spec.ts) kiểm tra năm chiều rộng và quét axe khi bật KINE_AXE. [Nhật ký](TEST_REPORT.md) ghi rõ phạm vi tự động và phần còn lại.
- [Kiểm thử DB](../tests/integration/server.test.ts), [kiểm thử đơn vị](../tests/unit), [hợp đồng API và mô hình](ARCHITECTURE.md), [bảng đối chiếu nguồn](DATA_SOURCES.md). Cùng một thay đổi git bao gồm mã, tài liệu và ảnh.
