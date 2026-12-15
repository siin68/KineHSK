# Kiến trúc KineHSK

## Ứng dụng

Một ứng dụng Next.js App Router dùng Node runtime, React Server Components và PostgreSQL. Các route công khai ở src/app, xác thực ở (auth), học ở (learning), phòng tập trung ở session và công cụ biên tập ở admin. Thi sử dụng cùng trình phát và chấm bài với bài học. Client Components chỉ đảm nhiệm tương tác cần trình duyệt. Tách mô-đun theo nhu cầu tải cho trình viết chữ, biểu đồ, trình soạn thảo. Không có dịch vụ MES.

| Tầng | Trách nhiệm |
|---|---|
| src/app | Layout, route, đọc phiên và tổng hợp dữ liệu, loading, error và not-found |
| src/components | Điều hướng, trạng thái dùng chung, provider, token giao diện và thành phần shadcn |
| src/features | Form, trình phát, kỹ năng, tra cứu, ôn tập, quản trị, IndexedDB |
| src/lib | Zod, chuyển đổi văn bản, ngày theo múi giờ, HTTP client |
| src/server/auth | Credentials, Google OpenID Connect, Prisma Adapter, Argon2id, thu hồi phiên |
| src/server/services | Kiểm quyền, chấm điểm, lịch ôn, truy vấn nội dung, nghiệp vụ xuất bản và thống kê |
| src/server/repositories | Prisma Client, adapter pg, khóa trong transaction |
| prisma và scripts | Migration, seed, quản trị quyền trên máy chủ, nhập học liệu và độ phủ |

### Phiên và quyền

Auth.js tạo JWT có mã phiên ngẫu nhiên, tra lại Session và thời hạn trong DB. Kiểm tra userId và role từ máy chủ ở mỗi thao tác riêng tư. Không suy ra quyền từ menu, dữ liệu POST hoặc client state. Khách có User riêng, có thể chuyển đăng ký mà giữ cùng id. Mã khôi phục sinh ngẫu nhiên, lưu hash, thay sau mỗi lần sử dụng. Cần xác minh email độc lập trước khi cấp quyền quản trị. Chỉ người học có thể tự xóa tài khoản. Xóa theo khóa ngoại và ẩn danh bản ghi audit của người học.

### API

[Route handler v1](../src/app/api/v1/%5B...path%5D/route.ts) trả data và meta.requestId, hoặc error gồm code, message, requestId và fieldErrors hoặc state khi có. Cookie theo môi trường, kiểm tra origin, Content-Type và x-kine cho mutation. JSON mặc định tối đa 100.000 byte, nhập và phục hồi tối đa 2.000.000 byte. Dữ liệu trả về private, no-store. HTTP 400 cho lỗi đầu vào, 401 hết phiên, 403 quyền, 404 không thấy, 409 xung đột, 429 giới hạn, 500 nội bộ, 503 trợ giảng không sẵn sàng. Pino ghi nhận mã yêu cầu, trạng thái và loại lỗi, không ghi payload. Server Component gọi thẳng service dùng chung.

| Quyền | Đường dẫn sau /api/v1 | Thao tác |
|---|---|---|
| Công khai | health, courses, courses/:id/units, lessons/:id, words, words/:id, characters/:hanzi | GET chỉ mục đã xuất bản, từ điển cursor mặc định 20 và tối đa 100 |
| Công khai | register, recovery | POST, giới hạn theo phút. Đăng nhập và đăng xuất qua /api/auth của Auth.js |
| Người học | me/dashboard, me/progress, me/export, me/notebooks | GET của tài khoản đang dùng |
| Người học | me/pinyin, me/pinyin/starter, me/pinyin/:id | GET sảnh và lượt gần nhất, thẻ học nhanh, trạng thái lượt của riêng người chơi |
| Người học | me/pinyin | POST study, start hoặc answer, kiểm tra requestId. Bỏ qua bằng guess null |
| Người học | me/settings, me/restore, me/account | PATCH, POST nhập tùy chọn và sổ tay, DELETE với chuỗi xác nhận |
| Người học | me/events, me/notebooks, me/saved-words/:id | POST hoạt động, quản lý bộ, lưu từ. DELETE để bỏ lưu |
| Người học | attempts, attempts/:id, attempts/:id/answers, attempts/:id/submit | POST tạo hoặc tiếp tục, GET lượt, POST đáp án và POST chốt lượt |
| Người học | attempts/:id/progress, me/lessons/:id/progress | PUT con trỏ hoặc cờ trong lượt thuộc người dùng |
| Người học | reviews/due, reviews/:id/rate, reviews/:id/undo | GET hàng đợi, POST đánh giá hoặc hoàn tác |
| Tài khoản đã đăng ký | tutor | POST mã bài và số thứ tự câu, chỉ bật khi cấu hình cục bộ |
| Biên tập, duyệt, quản trị | admin/coverage, admin/{courses,units,lessons,words,exercises} | GET độ phủ, danh sách và nội dung đích. POST draft, PATCH hoặc DELETE nháp theo vai trò |
| Theo vai trò | admin/:entity/:id/{review,approve,reject,publish,archive} | POST với expectedVersion. Người soạn và người duyệt khác nhau. Chỉ ADMIN xuất bản và lưu trữ |
| Biên tập, quản trị | admin/imports/dry-run, admin/imports/:id/{commit,rollback} | POST kiểm tra, ADMIN xác nhận hoặc hoàn tác. GET admin/imports liệt kê lô cho nhóm quản trị |
| Quản trị | admin/sources, admin/roles | POST thông tin nguồn, PATCH phân quyền tài khoản khác và thu hồi phiên |

## Danh tính Google

Khi có đủ hai biến cấu hình trên máy chủ, Auth.js đăng ký Google OIDC cùng Credentials. Sau khi Auth.js xác thực, callback `signIn` kiểm tra Google `sub`, email và trạng thái xác minh. Service `acceptGoogle` dùng giao dịch PostgreSQL và khóa theo danh tính, email và người học để tạo mới hoặc liên kết. Prisma Adapter đọc lại Account đã có. Luồng liên kết ngầm bị chặn. Khi chuyển từ khách hoặc liên kết chủ tài khoản mật khẩu, thu hồi phiên cũ trước khi phát hành phiên mới. Xem [cách vận hành và giới hạn](UI_REFRESH.md).

## Tính nhất quán

- Course → Unit → Lesson → LessonVersion → Step, Exercise và LessonWord. Từ lưu Word, WordSense và Example. WordCharacter nối từng vị trí với Character. Các manifest HSK là bảng tra theo chữ viết riêng từng chuẩn. [Nguồn và số liệu](DATA_SOURCES.md).
- Khóa giao dịch PostgreSQL theo phạm vi để tránh hai lệnh song song cùng thay đổi phiên, lượt làm, lịch ôn hoặc nội dung. Attempt tham chiếu phiên bản bài hoặc đề đã lưu. Đề khởi tạo không chỉnh sửa tại chỗ. Câu hỏi đảo phương án theo lượt. Server bỏ answerJson, lời giải và định danh nghĩa khỏi câu chưa được phép xem. TTS trên trình duyệt cần chuỗi để phát âm, vì thế có thể đọc chuỗi nghe bằng công cụ phát triển. Đây là bài luyện cá nhân.
- Mỗi lần nộp có requestId. AttemptAnswer chỉ thêm. Điểm cuối tính đáp án sau cùng của từng câu có trọng số, câu bỏ qua bằng 0, hoạt động tự đánh giá và nghe không khả dụng không tham gia mẫu số. Thống kê chính xác theo lần đầu. Bài thường chốt tiến độ, cấp thẻ và ghi sự kiện trong cùng transaction. Đề có deadline máy chủ, từ chối trả lời muộn, chốt khi hết giờ ở client hoặc khi truy cập lại. Không có tác vụ nền chấm đề đã đóng trình duyệt.
- FSRS 5.4.2 dùng thời gian máy chủ và tắt fuzz. ReviewCard giữ trạng thái, dueAt và phiên bản. ReviewLog lưu trước và sau, rating, requestId, version. Kiểm tra chủ sở hữu, chống lặp, so phiên bản trước khi cập nhật. Hoàn tác tạo log bù, chỉ áp dụng lần mới nhất. Giới hạn thẻ mới tính theo múi giờ tài khoản. Các hoạt động đã ghi xây lịch và streak. Thời lượng ước tính bằng khoảng cách giữa thao tác trong lượt học, tối đa 90 giây mỗi lần.
- Biên tập dùng Revision, Tiptap JSON với đoạn văn và dấu định dạng giới hạn. Xuất bản bài hoặc sửa câu tạo phiên bản bài mới, đổi currentVersionId và ghi AuditLog. Từ điển dùng chung nghĩa. Sửa nghĩa hiện tại ảnh hưởng thẻ liên quan. Đề đã mở vẫn giữ bản câu hỏi và đáp án tại thời điểm xuất bản. Nguồn nhập có bản gốc cục bộ và checksum. Thao tác lưu trữ và xuất bản làm mới route liên quan.

### Thắp đèn Pinyin

Trang `/games/pinyin` và API v1 dùng chung [dịch vụ Pinyin](../src/server/services/pinyin.ts). Dùng WordSense đã xuất bản, nối tới LessonVersion có lượt học hoàn thành hoặc ActivityEvent loại review và pinyin-study. Khi học nhanh, máy chủ so khớp phiên bản và danh sách thứ tự năm thẻ, chống trùng theo người học và nghĩa. Thao tác hoàn tác ôn thẻ xóa sự kiện ôn tương ứng. Xem thêm [quy tắc](GAME.md).

[PinyinRound](../prisma/migrations/202612150001_pinyin_round/migration.sql) lưu thứ tự thẻ được xáo trộn và cách đọc tại thời điểm bắt đầu. Khóa giao dịch theo người chơi, chỉ cho một lượt đang chạy. Máy chủ so sánh thời hạn và số đáp án đã nhận với expectedVersion, chấm theo nghĩa hiện tại, lưu trạng thái từng câu cùng điểm và mã yêu cầu. Gửi lại cùng mã đã ghi trả về trạng thái mới nhất. Không lưu chuỗi gõ. Đề hiện tại chỉ có nghĩa và số âm tiết. Phản hồi sau khi gửi có chữ Hán, Pinyin và cách gõ của từ vừa trả lời. Kết quả cuối cùng chỉ có những từ đã mở.

Khi mở lại hoặc chuyển về thẻ trình duyệt, đồng hồ đồng bộ với thời gian còn lại trên máy chủ. Bản xuất dữ liệu cá nhân gồm thời gian, chế độ, điểm và trạng thái từng câu, loại trừ bộ đề. Không nhập điểm từ tệp khôi phục. Quan hệ User xóa theo cascade khi xóa tài khoản.

## Thiết bị và quyền riêng tư

- SW chỉ cache trang ngoại tuyến, tài nguyên tĩnh và dữ liệu nét. Dexie lưu bản đọc đã chọn, thẻ chữ và nghĩa, cùng câu trả lời chờ gửi theo tài khoản. Có retry tăng dần đến 30 giây, giữ phiên bản khi đồng bộ và giao diện xử lý xung đột. Đáp án gửi lại khi mở đúng lượt, thẻ gửi lại khi về khu vực học. Đăng xuất xóa dữ liệu ứng dụng ngoại tuyến. Dữ liệu tải xuống không mã hóa riêng trên thiết bị. Hạn chế dùng máy chung.
- [AudioButton](AUDIO.md) phát tệp của bài nếu có, giọng thiết bị khi người học chọn cụ thể, MP3 đã đóng gói rồi đến giọng dự phòng. Mỗi lần chỉ phát một mẫu. Trình duyệt không gửi văn bản học tới API tổng hợp bên ngoài của KineHSK. MediaRecorder chỉ xin quyền khi bấm, tự dừng tối đa 60 giây, thu hồi URL đối tượng và dừng track khi rời trang. Web Audio giải mã blob trong trình duyệt, ước lượng cao độ từ tự tương quan chuẩn hóa. Không tải lên âm thanh, bản dịch nháp hoặc điểm phát âm giả.
- Học liệu cốt lõi độc lập với AI. Endpoint trợ giảng chỉ gọi loopback khi bật, kiểm tra đầu vào và sàng lọc cơ bản đầu ra, giới hạn theo tài khoản. Nhà vận hành phải chọn mô hình cục bộ phù hợp và tắt chế độ cloud. Kiểm tra bằng adapter trong unit test, chưa kiểm định nội dung của một mô hình thật.

Xem [ADR nền tảng](adr/001-stack.md), [từng thư viện](adr/002-dependencies.md), [kịch bản nghiệm thu](TASKS.md) và [kết quả](TEST_REPORT.md).
