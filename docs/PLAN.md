# KineHSK · Kế hoạch triển khai ngày 13/12/2026

## Bản di động cá nhân · 17/12/2026

1. Cố định phiên bản [Expo và React Native](../mobile/package.json), tách React của Next, giữ nguyên bản Android trước. Build cục bộ bằng bộ Android SDK của chủ dự án.
2. Tận dụng phiên Auth.js và API v1, thêm xác nhận mở app trong trình duyệt cho Google. Kiểm tra một lần, chống phát lại, thời hạn, phân tách tài khoản và tiếp tục đúng câu.
3. Viết các màn học chính bằng React Native, dùng dịch vụ chấm bài hiện tại. Giữ màn web chuyên sâu trong app, có nút trở về và tải lại. Chi tiết phạm vi ở [mobile](../mobile/README.md).
4. Đóng gói bản đọc, mẫu âm thanh và dữ liệu nét công khai. Kiểm tra chế độ máy bay, bàn phím Latin, thao tác trên màn cảm ứng giả lập và sáng tối.
5. Cài bản thử chỉ kết nối DB kiểm thử, sau đó build riêng bản HTTPS cho điện thoại. Xác minh chữ ký, dữ liệu đi kèm, mạng, cài đặt và khởi động. Ghi lại [kết quả](TEST_REPORT.md) và các giới hạn.
6. Theo yêu cầu bổ sung của chủ dự án, đưa APK React Native đã ký lên web cùng trang cài đặt Android. Kiểm tra tải không cần tài khoản, đẩy bản đã kiểm tra lên nhánh chính, kiểm tra API kết nối và so mã SHA-256 tải từ tên miền thật.

## Kiểm kê và phạm vi

Đã đọc 80 trang, SHA256 8D14BA98BAFED1C15F12482CB0C2334431FE5C005FEF24D57DDD6833017EC256 khớp tệp của chủ dự án. Tệp V4 chứa hướng dẫn V3 trang 1–24, V2 trang 25–66 và V1 trang 67–80. V3 quyết định kỹ thuật và ngưỡng nội dung, V2 quy định nghiệp vụ, V1 bổ sung. Tên chính thức KineHSK. Không MES, không dùng dịch vụ trả tiền, chỉ phát hành khi có yêu cầu của chủ dự án.

Nhánh main ban đầu có Create Next App, chưa có API, DB, auth, test hay học liệu. Tệp PDF chưa được git theo dõi, giữ nguyên. Node 22.23.5, pnpm 12.29.0, Next 16.5.1, React 19.3.1, TypeScript strict, Tailwind 4.3.3, Docker Desktop hoạt động. Không scaffold lại. Đã đọc các hướng dẫn cục bộ về route, layout, cache, component, auth, PWA và Playwright.

## Trình tự và điều kiện chuyển giai đoạn

|Mã|Phụ thuộc|Công việc và phép thử nghiệm thu|
|---|---|---|
|M0|Kiểm kê|ADR, phiên bản, môi trường, DB local và test riêng, migration từ trống, auth, theme, shell, CI. Cài frozen, tạo 2 tài khoản, thử phân quyền, lint, typecheck, test, build.|
|M1|M0|Học liệu có nguồn, khách học thử, onboarding, đánh giá đầu vào, dashboard, lộ trình, bài học, quiz, kết quả. Đóng và mở đúng câu, thử lại không nhân điểm, đưa từ vào ôn.|
|M2|M1|Từ điển, Hanzi, audio, FSRS, sổ tay. Kiểm dấu, đồng âm, timezone, đổi chữ, thiếu voice, undo, xung đột.|
|M3|M1–2|Bộ câu hỏi, chuyên đề kỹ năng, hội thoại, thi, thống kê, quản trị nhập và duyệt. Kiểm deadline, rollback, version, RBAC, XSS và độ phủ.|
|M4|M1–3|Manifest từng chuẩn HSK, văn phòng, F01–08, PWA, a11y, hiệu năng, backup và restore DB mới. Chạy lại suite, chụp ảnh, ghi giới hạn, không gắn nhãn hoàn chỉnh khi còn thiếu.|
|UI26|M1–2|Yêu cầu bổ sung ngày 15/12/2026. Chọn từ theo lịch sử cá nhân, kiểm tra cách gõ Latin, lưu và chấm lượt có thời hạn trên máy chủ, nối vào phòng học. Thử học nhanh, tải lại, hết giờ, từ sai, giao diện và bàn phím.|

Xem trạng thái, ma trận nghiệm thu ở [TASKS](TASKS.md), kết quả ở [TEST_REPORT](TEST_REPORT.md). Mỗi lần tích hợp kiểm tra lỗi và cập nhật bằng chứng. Chỉ đánh dấu đạt khi đã có kiểm chứng. Không dùng số trên mockup làm số liệu.

## Học liệu

Phân biệt kiểm tra biên soạn kỹ thuật và thẩm định sư phạm độc lập. Không tự nhận đã được giáo viên duyệt. Thiếu danh sách chính thức hoặc quyền phân phối thì giữ độ phủ chưa xác minh. Mức phát hành tối thiểu là 200 từ đã duyệt, 20 bài, 60 chữ có nét, 100 ví dụ, 160 câu hỏi, 6 hội thoại. HSK 1–6 cũ và HSK mới có manifest riêng, không suy diễn chứng chỉ. P2 gồm HSK nâng cao, đánh giá nói chuyên sâu, đồng bộ đầy đủ, gia sư AI tùy chọn có cờ tính năng, quota, timeout và kiểm duyệt. Không bật nhà cung cấp ngoài khi chưa được phép.

## Nhật ký tích hợp

| Mốc | Kết quả tại repository | Phần còn cần xác minh |
|---|---|---|
| M0 | Đã kiểm tra và khóa thư viện, thêm migration, PostgreSQL Compose, Auth.js, token sáng tối, UI chung, CI, build trên Windows và Linux. | Chưa chạy workflow GitHub trên hạ tầng từ xa. |
| M1 | Học thử, đăng ký giữ tiến độ, thiết lập, đầu vào 12 câu, dashboard, bản đồ, bài học, chấm trên máy chủ, kết quả và ôn. Đã kiểm tra tải lại giữa bài. | Thẩm định ngôn ngữ độc lập trước khi phát hành. |
| M2 | Tìm kiếm, mẫu câu, bộ từ, nét tự phục vụ, FSRS và undo. Giải quyết trường hợp không có giọng Quan thoại. | Thử viết cảm ứng và nghe giọng thật trên nhiều hệ điều hành. |
| M3 | Hai đề, thống kê, nhập, quyền, lịch sử duyệt và phiên bản. Kiểm tra chống gửi trùng, giữ đề đang mở, khôi phục, cờ và thời hạn. | Thử với tệp lớn thực tế sau khi có nguồn được phép. |
| M4 | Đối chiếu hai chuẩn, tăng từ 22 lên 27 bài, thêm 60 ví dụ, kiểm tra 25 màn sáng tối. Đã sửa lỗi axe, phục hồi DB, thử hàng đợi mất mạng. | Mở rộng nội dung theo từng cấp, kiểm định sư phạm, kiểm tra trên thiết bị thật và đo sau triển khai. |
| P2 | Tự so sánh cao độ, dịch hai chiều, ba đoạn đọc dài, tải và đồng bộ lượt ôn thẻ chữ, adapter AI mặc định tắt. | Chưa có chấm phát âm theo chuẩn giáo viên, đồng bộ tất cả các thao tác khi ngoại tuyến hoặc kiểm thử model thật. |
| UI và Google | Làm mới trang chủ, nhận diện, xác thực, thiết lập, phòng học và giao diện sáng tối. Auth.js nhận cấu hình tại localhost. Đã kiểm tra chuyển hướng đến trang đăng nhập Google thật. | Xác minh phiên sau khi người dùng chọn tài khoản. Vercel để giai đoạn sau. Xem [cấu hình](UI_REFRESH.md). |
| Thắp đèn Pinyin | Thêm [trò chơi](GAME.md) cho phiên khách và người đã đăng ký. Mặc định gõ chữ Latin không dấu, có thể luyện thanh bằng số. | Trò chơi cần kết nối. Cần kiểm tra thêm bàn phím ảo trên điện thoại thật. |
| Phát âm | Bổ sung [MP3 cục bộ](AUDIO.md) và chuyển nguồn khi trình duyệt không có giọng Quan thoại. Kiểm tra thẻ 我 và toàn bộ tệp của bộ bài. | Thẩm định thanh điệu và ngắt câu với giáo viên. |
| Giao diện cảm ứng | Đưa trò chơi lên gần đầu Phòng học, mở menu từ cạnh dưới, làm rõ thẻ học nhanh và điều khiển nghe. Bổ sung [bàn phím Latin](GAME.md) và bố cục theo hướng cầm máy. | Kiểm tra bàn phím hệ thống và thao tác chạm trực tiếp trên iOS, Android. |
| Kế hoạch cá nhân và tự ôn | Chọn nhiều mục tiêu, lưu từng bước, đổi lộ trình ưu tiên, học với thẻ hai chiều và so sánh đáp án. Kiểm tra bản sao cũ, bài dở và lịch ôn riêng. | Kiểm tra trên điện thoại thật và đánh giá khả năng ghi nhớ với người học. |
| Học vượt | Sắp xếp bài theo cấp, cho phép kiểm tra tích lũy ngay trong bài. Dừng tại lỗi thứ ba và lưu tiến độ vượt riêng. | Đánh giá độ khó các chặng thực hành với người học. Quy mô đề phụ thuộc vào học liệu đã xuất bản. |
| [Nhớ từ, nói câu](MEMORY.md) | Học từ trong câu, tự điền, tự nói, vận dụng theo tình huống và ôn câu theo lịch riêng. | Giáo viên kiểm định 81 khung câu. Đánh giá khả năng nhớ và chuyển sang tình huống mới sau một ngày và một tuần. |
| [Chấm phát âm](PRONUNCIATION.md) | Tải theo lựa chọn, nhận dạng cục bộ, so từng âm, đo cao độ, nghe đoạn cần sửa và thử lại. | Thử mic thật, giọng người Việt và thẩm định ngưỡng cảnh báo với giáo viên. |
| [Sổ tay và luyện lại](PRONUNCIATION.md#sổ-tay) | Lưu từ yêu thích và ôn thẻ, xếp ưu tiên theo số lần sai âm hoặc thanh, luyện từ hoặc câu đến khi đúng hai lượt liên tiếp. | Theo dõi khả năng tự sửa của người học thật và xác nhận mức phù hợp của hai lượt đúng. |
| [Chơi Pinyin từ Sổ tay](GAME.md#chọn-từ-trong-sổ-tay) | Chọn từng từ hoặc cả kết quả tìm kiếm, trộn hai nguồn cá nhân, kiểm tra đúng tài khoản rồi chơi lại hoặc đổi bộ. | Kiểm tra thao tác với danh sách dài trên điện thoại thật. |
| [Gõ lại từ sai](GAME.md#gõ-lại-từ-sai) | Khôi phục lỗi từ các ván cũ, ghi từng lượt, cho chọn lại từ sai hoặc bỏ qua, kiểm tra lại thanh nếu từng gõ sai thanh. | Thử thao tác trên điện thoại vật lý và theo dõi kết quả ghi nhớ sau khi gõ lại. |

Kết quả chi tiết và các điều kiện chưa đạt được duy trì trong [báo cáo](TEST_REPORT.md).
