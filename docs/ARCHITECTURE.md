# Kiến trúc KineHSK

## Phát hành Android từ web

Trang [cài đặt](../src/app/android/page.tsx) và nút tải ở trang chủ, đăng nhập và cài đặt dùng chung thông tin [bản phát hành](../src/lib/android-release.json). Tệp APK là tài nguyên tĩnh công khai của Next.js, tải thẳng từ cùng tên miền, không qua hàm API, không phụ thuộc phiên hoặc cơ sở dữ liệu. Trình duyệt phải kiểm tra lại bản mới khi dùng URL cố định. [Quy trình chuẩn bị](../mobile/prepare-download.ps1) so chữ ký, mã gói, phiên bản và địa chỉ máy chủ trước khi xuất APK kèm mã SHA-256. Khóa ký nằm ngoài dự án.

## Tra cứu mở rộng và viết tay

- `/dictionary`, `/vocabulary` và `GET /api/v1/words` dùng [search](../src/server/services/catalog.ts). Học liệu đã xuất bản giữ nguyên `items` và `next`. Khi có từ khóa trên trang đầu và không có bộ lọc học liệu, `reference` trả thêm kết quả CVDICT cùng ghi công, trang và tổng số mục. Dùng `source=cvdict` để chỉ tra nguồn mở, `refPage` từ 1 cho từng trang 10 mục. Khớp toàn bộ được ưu tiên rồi đến đầu từ. Loại mục trùng chữ và cách đọc với học liệu trên trang đang hiển thị. Các mục tham khảo không có ID học liệu.
- [Dịch vụ tra từ](../src/server/services/cvdict.ts) chỉ nạp chỉ mục công khai sau lần tra mở rộng đầu tiên trong tiến trình Node. Kiểm tra SHA-256 và cấu trúc trước khi dùng chung. Không lưu từ khóa hay kết quả cá nhân vào bộ nhớ dùng chung. Khi chỉ mục lỗi, giữ kết quả bài học và hiện nút thử lại. Hàm `analyzeChineseText()` dùng chung cùng chỉ mục công khai đó cho `POST /api/v1/reader/analyze` (tách từ tối đa 1.200 ký tự, giới hạn 30 lượt/phút theo người học, không lưu văn bản đã dán).
- [Bảng viết](../src/features/dictionary/ink-input.tsx) tải mẫu lần đầu mở. Sau mỗi lần nhấc bút, [bộ nhận dạng](../src/features/dictionary/handwriting.ts) so hình dạng, độ phủ hai chiều, số nét và thứ tự gần đúng, dành chỗ cho chữ chưa viết xong. Nét chỉ ở bộ nhớ của hộp thoại. Chọn gợi ý để ghép chữ và nhấn Tra từ mới gửi chuỗi đã chọn qua luồng tra từ hiện có. Không gọi API nhận dạng.

## Chấm phát âm

- [Coach](../src/features/pronunciation/coach.tsx) nhận văn bản và Pinyin của câu đã có mẫu. Chỉ sau khi bật mới nạp [engine](../src/features/pronunciation/engine.ts) và vosk-browser bằng import động. Gói model cùng origin được giải nén vào hệ thống tệp ảo và có thể được giữ trong IndexedDB. Hết năm phút không sử dụng, ứng dụng giải phóng worker. Khi rời câu hoặc hủy chấm, bỏ kết quả cũ và gỡ bộ nhận dạng của bản ghi.
- Bản ghi thông thường tối đa 60 giây, tối đa 25 giây khi bật chấm cho bài có mẫu. OfflineAudioContext giải mã về 16 kHz. Vosk trả thời gian và độ tin cậy theo từ. Căn chuỗi Pinyin bằng khoảng cách chỉnh sửa, tách âm theo khoảng giảm năng lượng và đối chiếu [đường cao độ](PRONUNCIATION.md). Chỉ dẫn dựa trên tín hiệu thực và luật ngữ cảnh, không lấy thanh từ văn bản nhận dạng để chấm giọng.
- Trạng thái bật lưu theo tab. Bản thu, thời gian từng âm, đường cao độ và văn bản nhận dạng ở trong trình duyệt. Bộ tự đánh giá và lịch ôn dùng lựa chọn rõ ràng của người học như trước.

## Sổ tay và luyện lại

- `/notebook` dùng bảng SavedWord hiện có cho Yêu thích. Trái tim dùng chung truy vấn danh sách mã nghĩa từ `GET /api/v1/me/saved-words`. POST và DELETE theo mã nghĩa kiểm tra người học từ phiên. Nếu từ có nhãn hay ghi chú, DELETE yêu cầu xác nhận. Thẻ lật dùng cùng thành phần với bài học. Đánh dấu thích và sửa phát âm độc lập với nhau.
- [Dịch vụ phát âm](../src/server/services/pronunciation.ts) xử lý GET và POST `/api/v1/me/pronunciation`. [Schema](../src/features/pronunciation/progress.ts) giới hạn đầu vào ở requestId, nguồn từ, ví dụ, câu bài học hoặc lượt ôn cá nhân, phiên bản văn bản mẫu và các nhãn âm, thanh của từng âm tiết đích. Máy chủ kiểm tra học liệu đã xuất bản hoặc mục ôn thuộc tài khoản, số âm tiết và phiên bản. Không chấp nhận bản ghi hay văn bản nhận dạng. Phân loại do trình duyệt gửi phục vụ tự luyện, không dùng để tính điểm, đạt cấp hoặc thay đổi lịch FSRS.
- [Migration](../prisma/migrations/202612160003_pronunciation_practice/migration.sql) thêm PronunciationItem duy nhất theo người, chữ và Pinyin. Ưu tiên nhóm dài nhất khớp từ điển, dừng ở dấu câu và dùng từng âm tiết khi chưa có mục từ. Một từ lặp trong một câu chỉ được tính một lần. Lưu lần sai gần nhất, tổng lượt sai, số lượt sai từng loại, vị trí thanh cần xác nhận, ngữ cảnh từ học liệu và chuỗi đọc đúng. Hai lần đúng chuyển sang Đã sửa, lỗi mới đưa về Cần sửa. Khi luyện theo câu trong Sổ tay chỉ tính từ đang chọn. Khóa giao dịch theo người dùng và kiểm tra mã yêu cầu qua ActivityEvent để tránh tính lặp. Xuất dữ liệu cá nhân gồm lịch sử này. Khôi phục chỉ nhập phần cài đặt, từ và bộ từ như trước. Khi xóa tài khoản, dữ liệu luyện được xóa theo.

## Nhớ từ, nói câu

- Trang `/memory/[slug]` kiểm tra phiên học, đọc bản hiện tại và chỉ chọn nghĩa đã công bố có ví dụ. Các câu có từ đích được xếp theo độ dài và mức phù hợp. Tận dụng ví dụ thứ hai khi có. [Tình huống](../content/speaking.json) được ghép theo slug và từ trong nhóm, chỉ chuyển học liệu đang dùng sang trình duyệt. Phiên bản mới hoặc tài khoản khác có vị trí học riêng.
- `POST /api/v1/me/memory` dùng schema phân biệt `recall` và `speak`. Dịch vụ kiểm tra quan hệ nghĩa, phiên bản đang dùng, tình trạng xuất bản và chủ sở hữu. Máy chủ so Pinyin hay chữ Hán với dữ liệu gốc. Sự kiện nhớ chỉ lưu kết quả và phiên bản. Sự kiện nói tham chiếu lượt nhớ, lưu mức tự đánh giá, trạng thái gợi ý và hạn ôn. Một lượt nhớ chỉ nhận một lần đánh giá. Gửi lại cùng lựa chọn trả về kết quả cũ.
- Cùng khóa giao dịch với ôn tập, tạo thẻ hướng `SAY` và ghi lần ôn đầu hoặc lượt đến hạn qua FSRS. Mức 1 nếu chưa nói được, mức 2 nếu cần gợi ý hoặc điền chưa đúng, tối đa mức 3 khi điền đúng và tự nói được. Luyện sớm giữ nguyên lịch. Không sửa thẻ đọc, điểm thi, trạng thái bài hay cấp. Phiên bản thẻ dùng để luân phiên câu khi ôn. Thẻ nói không nằm trong gói thẻ chữ ngoại tuyến.
- Vị trí trong nhóm, mã lượt nhớ, đánh giá và trạng thái gợi ý lưu trong `sessionStorage` theo người và phiên bản. Xóa cùng bản nháp khi dọn dữ liệu phiên. Không lưu câu vừa gõ vào bản nháp hoặc sự kiện. Bản ghi dùng MediaRecorder và URL blob trong trang, giải phóng khi đổi câu, xóa hoặc thoát. Tắt mic vẫn tự nói, tự đối chiếu được.

## Học vượt

Quy tắc trong [stages.ts](../src/lib/stages.ts) sắp xếp bài HSK 3.0 theo cấp của khóa học rồi theo thứ tự biên soạn trong cấp. Cấp 7–9 là một nhóm. HSK 2.0 dùng danh sách từ riêng. Đời sống có ba chặng và Văn phòng có hai chặng, mỗi chặng một bài. Nhà máy có bốn chặng, mỗi chặng hai bài. Lộ trình nền tảng đi từ Phát âm đến Chữ Hán rồi HSK 1. Các chặng thực hành thể hiện thứ tự bài học của KineHSK, không quy đổi sang chứng chỉ HSK.

Người học có thể mở bài ở cấp khác để tự học. Chọn cấp trên giao diện không cấp trạng thái đã vượt. Từ lộ trình, chi tiết bài hoặc phiên làm bài thường, người học có thể tới `/advance/[slug]`. Mỗi đề lấy toàn bộ nghĩa từ đã xuất bản từ đầu lộ trình hiện tại đến hết cấp được chọn, bao gồm cả bài chưa học trong phần xin vượt. Các lộ trình độc lập, nên từ ở Nhà máy không xuất hiện do người học đang kiểm tra HSK. Mỗi nghĩa được kiểm tra một lần bằng cách chọn nghĩa, chữ hoặc Pinyin. Cấp cuối không có thao tác vượt. Không có giới hạn thời gian.

[Dịch vụ](../src/server/services/advance.ts) dùng `AdvanceRound` trong migration `202612160002_advance_round`. `POST /api/v1/me/advance` nhận `start` với slug và revision, hoặc `answer` với roundId, index và choice. Cả hai thao tác dùng requestId. Các lượt được khóa trong transaction theo người học. Máy chủ kiểm tra chủ sở hữu, thứ tự câu và yêu cầu lặp. Bộ đề và khóa chấm không có trong JSON xuất cho người học. Dữ liệu trả về chỉ có câu hiện tại, phản hồi câu trước và danh sách từ sai sau khi kết thúc.

Chọn sai hoặc bỏ qua đều tính một lỗi. Lỗi thứ ba luôn kết thúc lượt, kể cả ở câu cuối. Nếu trả lời hết với ít hơn ba lỗi, máy chủ kiểm tra lại phiên bản học liệu và ghi `ADVANCED` cho các bài chưa hoàn thành. Giữ nguyên bài đã hoàn thành, vị trí bài đang làm và lịch FSRS. Phòng học ưu tiên bài mới thay cho phiên cũ đã vượt. Người học có thể trở lại bài cũ, hoàn tất như thường hoặc chủ động thêm từ sai vào lịch ôn. Các bài chỉ vượt không có `completedAt` và không tự cộng vào số từ đã gặp hay đã nhớ.

## Kế hoạch cá nhân và thẻ tự ôn

- Migration `202612160001_learning_goals` thêm `UserSettings.goals` và sao chép các mục tiêu cũ trong bốn lựa chọn của ứng dụng. Mặc định là Giao tiếp. Cột `goal` cũ vẫn còn. `PATCH /api/v1/me/settings` và nhập JSON v1 dùng chung schema Zod, yêu cầu từ một đến bốn mục tiêu khác nhau. Khi có cả hai trường, `goals` quyết định giá trị `goal`. Trường `track` lưu lộ trình ưu tiên riêng.
- Bước thiết lập ghi tuần tự các thay đổi hợp lệ và chờ lưu trước khi chuyển bước. [Phòng học](../src/lib/learning-plan.ts) ưu tiên phiên bài học đang mở. Sau đó, hệ thống lần lượt xét lộ trình ưu tiên và từng mục tiêu theo thứ tự chọn. Mỗi lộ trình chỉ xuất hiện một lần. Số bài đã học dựa trên bài có `completedAt` trong danh mục đã xuất bản. Đổi mục tiêu không làm thay đổi lịch ôn hoặc lịch sử.
- [Thẻ lật](../src/features/lesson/recall.tsx) dùng từ và âm thanh của phiên bản bài hiện hành. Danh sách từ cần ôn chỉ tồn tại khi trang còn mở. Người học có thể thêm các từ đó vào lịch ôn bằng thao tác riêng. Việc lật thẻ không tạo sự kiện chấm điểm, thay đổi lịch FSRS hoặc đánh dấu xong bài. Phản hồi khi làm bài và sau khi nộp chỉ đối chiếu lựa chọn khi máy chủ trả về kết quả.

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

### KineHSK Mobile

Ứng dụng [React Native + Expo](../mobile/README.md) là một client độc lập. Dùng cùng cookie HttpOnly do Auth.js cấp qua trình quản lý cookie của Android cho cả fetch và màn tích hợp WebView trên cùng tên miền. Không chia sẻ cookie Chrome với app. Phía ứng dụng không giữ mật khẩu hoặc khóa API. Thư mục mobile là workspace pnpm tách riêng để tránh nạp React 19.3.1 vào React Native 0.81.5.

- Đăng ký, đặt lại mật khẩu, đăng nhập bằng mật khẩu hoặc khách qua luồng CSRF và credentials hiện có. Mở lại xác minh phiên, tải dashboard, ID yêu thích và cài đặt. Với web cũ, PATCH me/settings truyền đối tượng trống để lấy tùy chọn, không đổi trường nào. Dữ liệu cá nhân chỉ giữ trong bộ nhớ ứng dụng khi dùng phiên hiện tại.
- [Kết nối qua trình duyệt](../src/app/mobile/connect/page.tsx) dùng thử thách SHA-256 từ chuỗi ngẫu nhiên 32 byte của app, đăng nhập bằng luồng web hiện có và yêu cầu xác nhận tài khoản. [Máy chủ](../src/server/auth/mobile.ts) chỉ lưu băm của mã dùng một lần kèm thử thách trong VerificationToken, hết hạn sau 90 giây. App giữ bí mật đối chiếu tối đa 10 phút trong SecureStore, nhận mã qua liên kết kinehskmobile, đổi bằng credentials có CSRF. Chỉ một lệnh xóa có điều kiện được phép cấp phiên. Khách không thể đổi mã. Không gửi JWT qua liên kết. Không đổi cấu hình callback Google.
- GET /api/v1/mobile thông báo tính năng kết nối và thông tin phiên bản phát hành mới nhất (`latest.version`, `latest.versionCode`) từ `src/lib/android-release.json`. GET /api/v1/me/settings đọc tùy chọn hiện tại (app tự fallback về PATCH rỗng khi gọi bản web cũ). GET /api/v1/me/advance/:slug dùng chung service `advancePage` với trang web để chạy màn Học vượt native trên app. GET /api/v1/me/mobile tổng hợp Sổ tay thuộc chủ phiên. Khi web cũ chưa hỗ trợ, chỉ khi mở Sổ tay app mới đọc bản xuất của chính người học, giữ các phần cần thiết trong bộ nhớ và tra mã từ gõ sai theo nhóm năm từ. Trang quản lý Sổ tay vẫn cho phép xem bộ từ và các lỗi chi tiết.
- Bài tập, lưu đáp án, cờ, con trỏ, chấm điểm, kỳ hạn, game và ôn tập dùng dịch vụ hiện có. Cập nhật lại khi vào app, sau các tác vụ liên quan và khi kéo để làm mới. Chỉ đọc học liệu công khai đã đóng gói khi học ngoại tuyến. Không tự chấm bài offline.

## Tính nhất quán

- Course → Unit → Lesson → LessonVersion → Step, Exercise và LessonWord. Từ lưu Word, WordSense và Example. WordCharacter nối từng vị trí với Character. Các manifest HSK là bảng tra theo chữ viết riêng từng chuẩn. [Nguồn và số liệu](DATA_SOURCES.md).
- Khóa giao dịch PostgreSQL theo phạm vi để tránh hai lệnh song song cùng thay đổi phiên, lượt làm, lịch ôn hoặc nội dung. Attempt tham chiếu phiên bản bài hoặc đề đã lưu. Đề khởi tạo không chỉnh sửa tại chỗ. Câu hỏi đảo phương án theo lượt. Server bỏ answerJson, lời giải và định danh nghĩa khỏi câu chưa được phép xem. TTS trên trình duyệt cần chuỗi để phát âm, vì thế có thể đọc chuỗi nghe bằng công cụ phát triển. Đây là bài luyện cá nhân.
- Mỗi lần nộp có requestId. AttemptAnswer chỉ thêm. Điểm cuối tính đáp án sau cùng của từng câu có trọng số, câu bỏ qua bằng 0, hoạt động tự đánh giá và nghe không khả dụng không tham gia mẫu số. Thống kê chính xác theo lần đầu. Bài thường chốt tiến độ, cấp thẻ và ghi sự kiện trong cùng transaction. Đề có deadline máy chủ, từ chối trả lời muộn, chốt khi hết giờ ở client hoặc khi truy cập lại. Không có tác vụ nền chấm đề đã đóng trình duyệt.
- FSRS 5.4.2 dùng thời gian máy chủ và tắt fuzz. ReviewCard giữ trạng thái, dueAt và phiên bản. ReviewLog lưu trước và sau, rating, requestId, version. Kiểm tra chủ sở hữu, chống lặp, so phiên bản trước khi cập nhật. Hoàn tác tạo log bù, chỉ áp dụng lần mới nhất. Giới hạn thẻ mới tính theo múi giờ tài khoản. Các hoạt động đã ghi xây lịch và streak. Thời lượng ước tính bằng khoảng cách giữa thao tác trong lượt học, tối đa 90 giây mỗi lần.
- Biên tập dùng Revision, Tiptap JSON với đoạn văn và dấu định dạng giới hạn. Xuất bản bài hoặc sửa câu tạo phiên bản bài mới, đổi currentVersionId và ghi AuditLog. Từ điển dùng chung nghĩa. Sửa nghĩa hiện tại ảnh hưởng thẻ liên quan. Đề đã mở vẫn giữ bản câu hỏi và đáp án tại thời điểm xuất bản. Nguồn nhập có bản gốc cục bộ và checksum. Thao tác lưu trữ và xuất bản làm mới route liên quan.

### Thắp đèn Pinyin

Trang `/games/pinyin` và API v1 dùng chung [dịch vụ Pinyin](../src/server/services/pinyin.ts). Dùng WordSense đã xuất bản, nối tới LessonVersion có lượt học hoàn thành hoặc ActivityEvent loại review và pinyin-study. Khi học nhanh, máy chủ so khớp phiên bản và danh sách thứ tự năm thẻ, chống trùng theo người học và nghĩa. Thao tác hoàn tác ôn thẻ xóa sự kiện ôn tương ứng. Xem thêm [quy tắc](GAME.md).

[Bộ chọn](../src/features/dictionary/game-picker.tsx) gửi `POST /api/v1/me/pinyin` với action `select`, requestId và tối đa 500 tham chiếu tới SavedWord, PronunciationItem hoặc PinyinMistake. Khóa giao dịch theo người chơi. Dịch vụ xác minh chủ sở hữu, trạng thái xuất bản, lỗi chưa sửa và tính duy nhất. ActivityEvent loại `pinyin-set` lưu các tham chiếu với khóa yêu cầu riêng. URL chỉ mang UUID của bộ. Trang chơi nhận mã bộ, số lượng và số lỗi gõ cần xác nhận thanh. Cùng mã với danh sách khác bị từ chối. Lượt chọn không được tính là đã học, hoàn thành bài hay hoạt động ôn phát âm.

[PinyinMistake](../prisma/migrations/202612160004_pinyin_mistakes/migration.sql) có khóa chính theo người học và mã thẻ. Mã thẻ là mã nghĩa hoặc mã âm tiết riêng từ PronunciationItem của chính người học. [Dịch vụ](../src/server/services/pinyin-mistakes.ts) cập nhật trong giao dịch ghi lượt chơi sau khi kiểm tra hạn, mã lặp và phiên bản. Sai chữ, bỏ qua và sai thanh có bộ đếm riêng. Cờ needsTone giữ nguyên qua lỗi khác, chỉ xóa khi cùng bộ chấm xác nhận đúng cả thanh. Lượt đúng có thể ghi nhãn cleared hoặc still-tone. Thời điểm resolvedAt ẩn thẻ đã sửa khỏi danh sách. Mắc lỗi mới sẽ mở lại thẻ. Khi tạo bộ chọn mới chỉ nhận lỗi đang mở. Khi chơi lại bộ đã lưu, có thể tiếp tục luyện cả thẻ gõ đã sửa, sau khi xác minh lịch sử thuộc hồ sơ và học liệu còn hợp lệ. Dữ liệu được xuất cùng hồ sơ và xóa theo tài khoản.

Migration ghép từng phần tử turns với thẻ deck ở cùng vị trí rồi tổng hợp lịch sử theo tài khoản và thẻ. Các ván cũ chỉ có cờ chế độ, nên lượt đúng trong ván thường không được dùng làm bằng chứng sửa thanh. Thẻ không có lượt trả lời được loại ra. Không thay đổi điểm, thời gian, lịch ôn hay tiến độ phát âm.

Lệnh `start` nhận thêm setId tùy chọn. Máy chủ đọc lại đúng bộ của tài khoản, kiểm tra lại từng nguồn và từ chối khi bộ không còn hợp lệ. Nếu không có setId, dùng kho đã học. [PinyinRound](../prisma/migrations/202612150001_pinyin_round/migration.sql) lưu thứ tự thẻ được xáo trộn và cách đọc tại thời điểm bắt đầu, kèm mã bộ trên thẻ đầu nếu chơi từ Sổ tay. Các lượt cũ không có mã bộ vẫn hoạt động. Chỉ một lượt được chạy tại một thời điểm. Máy chủ so sánh thời hạn và số đáp án đã nhận với expectedVersion, chấm theo nghĩa hiện tại, lưu trạng thái từng câu cùng điểm và mã yêu cầu. Gửi lại cùng mã đã ghi trả về trạng thái mới nhất. Không lưu chuỗi gõ. Đề hiện tại có nghĩa và số âm tiết hoặc chữ Hán cho âm tiết chưa có nghĩa. Phản hồi sau khi gửi có chữ Hán, Pinyin và cách gõ của từ vừa trả lời. Kết quả cuối cùng chỉ có những từ đã mở.

Khi mở lại hoặc chuyển về thẻ trình duyệt, đồng hồ đồng bộ với thời gian còn lại trên máy chủ. Bản xuất dữ liệu cá nhân gồm thời gian, chế độ, điểm và trạng thái từng câu, loại trừ bộ đề. Không nhập điểm từ tệp khôi phục. Quan hệ User xóa theo cascade khi xóa tài khoản.

## Thiết bị và quyền riêng tư

- SW chỉ cache trang ngoại tuyến, tài nguyên tĩnh và dữ liệu nét. Dexie lưu bản đọc đã chọn, thẻ chữ và nghĩa, cùng câu trả lời chờ gửi theo tài khoản. Có retry tăng dần đến 30 giây, giữ phiên bản khi đồng bộ và giao diện xử lý xung đột. Đáp án gửi lại khi mở đúng lượt, thẻ gửi lại khi về khu vực học. Đăng xuất xóa dữ liệu ứng dụng ngoại tuyến. Dữ liệu tải xuống không mã hóa riêng trên thiết bị. Hạn chế dùng máy chung.
- [AudioButton](AUDIO.md) phát tệp của bài nếu có, giọng thiết bị khi người học chọn cụ thể, MP3 đã đóng gói rồi đến giọng dự phòng. Mỗi lần chỉ phát một mẫu. Trình duyệt không gửi văn bản học tới API tổng hợp bên ngoài của KineHSK. MediaRecorder chỉ xin quyền khi bấm, tự dừng tối đa 60 giây, thu hồi URL đối tượng và dừng track khi rời trang. Web Audio giải mã blob trong trình duyệt, ước lượng cao độ từ tự tương quan chuẩn hóa. Không tải lên âm thanh, bản dịch nháp hoặc điểm phát âm giả.
- Học liệu cốt lõi độc lập với AI. Endpoint trợ giảng chỉ gọi loopback khi bật, kiểm tra đầu vào và sàng lọc cơ bản đầu ra, giới hạn theo tài khoản. Nhà vận hành phải chọn mô hình cục bộ phù hợp và tắt chế độ cloud. Kiểm tra bằng adapter trong unit test, chưa kiểm định nội dung của một mô hình thật.

Xem [ADR nền tảng](adr/001-stack.md), [từng thư viện](adr/002-dependencies.md), [kịch bản nghiệm thu](TASKS.md) và [kết quả](TEST_REPORT.md).
