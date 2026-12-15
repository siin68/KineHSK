# KineHSK

Ứng dụng Next.js fullstack giúp người Việt học Quan thoại từ thanh điệu và chữ Hán đến HSK, hội thoại đời sống, văn phòng và giao tiếp nhà máy. Có thể vào bài đầu tiên với phiên khách. Khi tạo tài khoản từ phiên khách, tiến độ đã gửi lên máy chủ được giữ nguyên.

![Trang chủ KineHSK](docs/screenshots/ui-01-1440-light.jpg)

## Thắp đèn Pinyin

Mở [trò chơi trong phòng học](http://localhost:3000/games/pinyin), đọc nghĩa tiếng Việt rồi gõ Pinyin bằng bàn phím Latin. Gõ `nihao` và nhấn Enter để mở 你好. Lượt đầu kéo dài tối đa 60 giây và dùng từ đã học. Nếu mới bắt đầu, chọn **Học nhanh 5 từ**. Xem [cách chơi và cách gõ](docs/GAME.md).

## Chạy trên Windows

Cần Node 22.23.5, pnpm 12.29.0 và Docker Desktop chạy Linux containers. Nếu chưa có pnpm, dùng `npm install --global pnpm@12.29.0`. Các lệnh dưới đây chạy từ thư mục chứa package.json bằng PowerShell. Cấu hình mẫu chỉ dành cho máy cá nhân. Lệnh tạo .env một lần và thay cả hai mật khẩu PostgreSQL trong URL lẫn POSTGRES_PASSWORD bằng cùng một giá trị.

```powershell
pnpm install --frozen-lockfile --strict-peer-dependencies
node scripts/setup.mjs
docker compose up -d --wait db
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Mở [KineHSK](http://localhost:3000). Dùng đúng hostname cài trong AUTH_URL để kiểm tra nguồn gửi và cookie hoạt động. [Health](http://localhost:3000/api/v1/health) xác minh kết nối DB. Với Docker Desktop chưa nằm trong PATH, mở PowerShell mới hoặc thêm tạm `$env:PATH = "C:\Program Files\Docker\Docker\resources\bin;$env:PATH"`.

PostgreSQL chỉ mở trên 127.0.0.1:55436. Lần khởi tạo volume đầu tiên tạo cả kinehsk và kinehsk_test. Với volume đã tồn tại và thiếu DB test, dùng `docker compose exec -T db createdb -U kine kinehsk_test`. Không đổi mật khẩu .env một cách độc lập sau khi khởi tạo volume. Với DB bên ngoài, đặt hai URL khác tên database, tạo DB trước và bỏ qua lệnh Docker. Không lưu bí mật vào git.

Để chạy bản tối ưu và dùng ngoại tuyến, dừng dev, chạy `pnpm build` rồi `pnpm start`. Trong bài, chọn “Tải bài để đọc ngoại tuyến”. Ở Ôn tập có thể tải các thẻ chữ và nghĩa đang đến hạn. Mở lại cùng trình duyệt khi không có mạng. Đăng xuất xóa bản lưu cục bộ. Thi có giờ tính theo đồng hồ máy chủ kể cả khi ngắt kết nối. Điểm chỉ ghi cho đáp án máy chủ nhận trước hạn.

## Đăng nhập Google

Trong [Google Cloud](https://console.cloud.google.com/auth/clients), tạo OAuth client loại **Web application**. Thêm `http://localhost:3000/api/auth/callback/google` vào **Authorized redirect URIs**. Nếu ứng dụng còn ở chế độ thử nghiệm, thêm email được phép thử. Xem [hướng dẫn Auth.js](https://authjs.dev/getting-started/providers/google).

Điền `AUTH_GOOGLE_ID` và `AUTH_GOOGLE_SECRET` trong `.env.local` ở thư mục gốc rồi khởi động lại Next.js. Giữ bí mật trên máy chủ. Khi thiếu một trong hai giá trị, đăng nhập email và phiên khách vẫn dùng được. [Chi tiết cấu hình và kiểm thử](docs/UI_REFRESH.md).

## Kiểm tra

```powershell
pnpm data:coverage
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
pnpm test:e2e
```

Trên Windows cần Chrome. Trên Linux dùng `pnpm exec playwright install --with-deps chromium`. Playwright chạy bản build bằng cổng 3100 với DB test. Script tự áp migration, seed và từ chối dùng DB không có hậu tố _test hoặc trùng tên DB chính. Lịch sử test có thể tích lũy phiên bản. Dùng DB mới nếu cần đối chiếu số lượng tuyệt đối. Cấu hình CI trong [.github/workflows/check.yml](.github/workflows/check.yml).

```powershell
$env:KINE_SCREENSHOTS = '1'
$env:KINE_AXE = '1'
pnpm test:e2e visual.spec.ts
```

Có [100 ảnh kiểm tra](docs/screenshots), [báo cáo](docs/TEST_REPORT.md), [kế hoạch](docs/PLAN.md), [ma trận UI và checklist](docs/TASKS.md), [kiến trúc](docs/ARCHITECTURE.md), [học liệu](docs/DATA_SOURCES.md) và [giấy phép](docs/THIRD_PARTY_NOTICES.md).

## Tài khoản và quản trị

- Đăng ký bằng email và mật khẩu. Sao chép mã khôi phục một lần vào nơi riêng tư. Khôi phục bằng mã tại /recovery thay mật khẩu, thu hồi các phiên và cấp mã mới. Chưa có dịch vụ gửi thư hay xác minh quyền sở hữu email.
- Không có tài khoản quản trị mặc định. Trên máy chủ do bạn kiểm soát, sau khi xác minh danh tính người đăng ký, dùng `pnpm user:role EMAIL_DA_DANG_KY ADMIN` để cấp quyền ban đầu. Các quyền là LEARNER, EDITOR, REVIEWER và ADMIN. Trong /admin, quản trị viên có thể đổi quyền email đã biết. Không cấp quyền chỉ dựa vào tên hiển thị.
- Chọn khóa học, chương, bài, nghĩa từ hoặc câu hỏi. Chọn nội dung gốc hoặc tạo mới. Chỉnh JSON theo lược đồ trong src/server/services/admin.ts và xem trước. Gửi duyệt, dùng tài khoản khác có quyền kiểm duyệt để duyệt hoặc trả lại. ADMIN mới xuất bản. Tạo phiên bản bài mới khi thay câu hỏi. Bài và lịch sử đã dùng không bị xóa.
- Trang /admin/imports hỗ trợ CSV hoặc JSON, nguồn HTTPS, thông tin giấy phép, ghi công, ánh xạ cột và lỗi từng dòng. Nhập hợp lệ tạo bản nháp. [Quy trình dữ liệu](docs/DATA_SOURCES.md) mô tả CLI, quy tắc trùng và rollback. Thư mục .storage chứa tệp nhập gốc và không được phục vụ công khai.

## Sao lưu và phục hồi

Lưu cả DB, .storage và bí mật vận hành tại nơi được bảo vệ. Tránh chuyển tệp nhị phân qua toán tử chuyển hướng của Windows PowerShell. Script dưới đây tạo bản sao mới và kiểm tra trong DB riêng, không ghi đè DB đang phục vụ.

```powershell
$stamp = Get-Date -Format yyyyMMddHHmmss
$target = "kinehsk_restore_$stamp"
New-Item -ItemType Directory -Force .storage/backups | Out-Null
docker compose exec -T db pg_dump -U kine -d kinehsk -Fc -f "/tmp/$stamp.dump"
docker compose cp "db:/tmp/$stamp.dump" ".storage/backups/$stamp.dump"
docker compose exec -T db createdb -U kine $target
docker compose cp ".storage/backups/$stamp.dump" "db:/tmp/restore-$stamp.dump"
docker compose exec -T db pg_restore --exit-on-error -U kine -d $target "/tmp/restore-$stamp.dump"
docker compose exec -T db psql -U kine -d $target -c 'SELECT count(*) FROM "Lesson"; SELECT count(*) FROM "WordSense";'
```

## Học liệu và giới hạn

Kho khởi tạo gồm 27 bài, 270 nghĩa từ có câu ví dụ, 343 chữ có dữ liệu nét, 195 câu ví dụ khác nhau, 324 bài tập, 27 hội thoại, hai đề luyện và một bài đầu vào. Dữ liệu được đối chiếu kỹ thuật, chưa được giáo viên độc lập thẩm định. HSK 3.0 có bài mẫu ở các nhóm cấp. HSK 2.0 có bộ từ và ôn theo cấp riêng. Chưa có cấp nào được xác nhận bao phủ trọn vẹn.

Nút loa ưu tiên [tệp phát âm của KineHSK](docs/AUDIO.md). Bộ bài có sẵn dùng được cả trên trình duyệt thiếu giọng Quan thoại. Có thể chọn giọng hệ thống trong Cài đặt. Bản ghi mic ở trong trình duyệt, tự hủy khi rời màn hình. Đường cao độ chỉ hỗ trợ tự so sánh. Chưa có kho thu âm bản ngữ. Chưa triển khai production, không tích hợp MES hoặc API trả phí.

Tùy chọn trợ giảng mặc định tắt. Chỉ khi có mô hình cục bộ tự quản với quyền sử dụng hợp lệ mới đặt KINE_AI=local và KINE_AI_MODEL trong .env rồi khởi động lại. Dùng Ollama ở loopback 11434 với cloud đã tắt ở máy chủ mô hình. Không tự tải mô hình. Mỗi tài khoản đã đăng ký được yêu cầu tối đa bốn giải thích mỗi phút, timeout 15 giây. Chỉ gửi câu của bài công khai và nghĩa tiếng Việt. Kết quả ghi nhãn AI, không tự xuất bản. Đã kiểm tra hợp đồng qua phản hồi mô phỏng trong test, chưa chạy model thực.
