# Báo cáo kiểm thử KineHSK · 13/12/2026

Môi trường Windows, PowerShell, Chrome và Node 22.23.5, pnpm 12.29.0. Đối chiếu bằng container Linux Node 22.23.5 bookworm-slim. PostgreSQL 17 chạy cục bộ qua Docker Compose. Các bài kiểm thử DB và trình duyệt dùng cơ sở dữ liệu riêng. Ứng dụng chạy production cục bộ, chưa phát hành ra ngoài.

## Kết quả cuối

| Phép kiểm tra | Kết quả | Phạm vi đã xác minh |
|---|---|---|
| Kiểm kê trước lập trình | Đạt | 80/80 trang. SHA256 bản gốc và bản trong thư mục docs khớp. Đã kiểm tra mã ban đầu, cập nhật AGENTS, kế hoạch và ma trận. |
| pnpm install --strict-peer-dependencies --frozen-lockfile | Đạt | Windows và Linux. Cấu hình engine, peer và lockfile. |
| pnpm db:migrate và pnpm db:seed | Đạt | Migration từ DB rỗng, sinh Prisma Client, seed lặp hai lần không tăng bản ghi. Khôi phục tệp nét bằng package đã khóa. |
| pnpm lint | Đạt | Windows và Linux, lần cuối 0 lỗi và 0 cảnh báo lint. |
| pnpm typecheck | Đạt | Next typegen và TypeScript strict trên Windows và Linux. |
| pnpm test | 35/35 | Vitest trên Windows và Linux. 27 bộ bài, chấm và trộn câu hỏi, chuẩn hóa, liên kết câu, FSRS, giờ mùa hè, quyền, component, ước lượng cao độ và adapter trợ giảng. |
| pnpm test:integration | 7/7 | PostgreSQL riêng trên Windows. Sở hữu, retry đồng thời, chốt lượt, phiên bản, hạn thi, tìm kiếm, undo, duyệt, XSS, import, rollback, mapping, hạn mức, khôi phục, xuất và xóa dữ liệu. |
| pnpm build | Đạt | Bản tối ưu trên Windows và Linux. Đường dẫn cá nhân render động. |
| KINE_SCREENSHOTS=1 KINE_AXE=1 pnpm test:e2e | 13/13 | Chrome trên Windows, một worker, không skip. Khách, onboarding, tài khoản và đăng xuất, làm hết bài, reload, bàn phím ôn và undo, lưu từ, chuyển phiên khách, deadline phía máy chủ qua integration, cờ và autosave trong trình duyệt, phân quyền, duyệt, nhập, mobile, dark mode, từ chối mic, mất mạng, ngoại tuyến, dịch và cao độ. |
| UI01–25 | Đạt trong môi trường đo | Không phát sinh pageerror hoặc tràn ngang ngoài viewport ở 360, 390, 768, 1024 và 1440 px, sáng và tối. 100 ảnh chính và 8 ảnh trạng thái. |
| axe-core | 0 vi phạm do công cụ báo | 25 trang × hai giao diện × 390 và 1440 px. Các tag wcag2a, wcag2aa, wcag21a, wcag21aa. [Kết quả](screenshots/accessibility.json). Không thay thế kiểm tra bằng người dùng thực. |
| Hiệu năng | LCP p75 416 ms, CLS p75 0 | Chrome cục bộ, một lượt tải mỗi trang, không giới hạn mạng, cache chung trong ngữ cảnh test, đổi viewport và giao diện sau khi tải. P75 theo hạng 19/25, LCP lớn nhất 584 ms, tổng dịch chuyển bố cục lớn nhất 0,0278. [Mẫu đo](screenshots/timing.json). Đây là chỉ số phòng thử nghiệm trên các trang, chưa phải p75 người dùng thực. |
| pnpm data:coverage | Đạt ngưỡng đếm | [Kết quả](coverage.json) 270 nghĩa có ví dụ, 27 bài, 343 chữ có nét, 195 câu khác nhau, 324 câu hỏi, 27 hội thoại. Chưa thẩm định độc lập. |
| pg_dump và pg_restore | Đạt | Sao lưu dạng custom vào thư mục riêng, khôi phục vào DB mới. Hai bên cùng 27 Lesson, 270 WordSense, 192 văn bản riêng trong Example, 324 Exercise. Báo cáo 195 câu tính thêm 3 câu chỉ có trong Step của bài học. |
| Chạy cục bộ | Đạt | GET / trả 200 và có KineHSK. GET /api/v1/health trả ok. Tìm gongzuo trả về gōng zuò và nghĩa làm việc. |

## Diễn tiến và khắc phục

1. **M0.** Cấu hình ESLint 10 với bộ plugin do Next kéo vào xung đột khi kiểm tra peer chặt. Đã dùng 9.39.5 và ghi rõ cảnh báo deprecated trong ADR. Phiên bản Prisma Client CommonJS chạy được cả trong Playwright và Next.
2. **M1.** Đợt đầu có 22 bài và 220 nghĩa từ. Đã điều chỉnh đăng nhập để người dùng kịp lưu mã khôi phục. Kiểm tra quay lại đúng câu, không gửi trùng, giữ phiên khách khi đăng ký và chỉ cấp thẻ một lần.
3. **M2.** Kiểm tra Hanzi Writer với dữ liệu nét thật, dừng khi chuyển màn, tìm Pinyin và Việt không dấu, undo, lịch theo múi giờ. Dùng tín hiệu 200 Hz qua Web Audio để kiểm tra đường cao độ, không dùng giọng nói riêng tư.
4. **M3.** Phép thử đầu phát hiện dòng CSV lỗi bị lệch. Đã dùng vị trí parser, cho sửa mapping lỗi. Ẩn trạng thái đúng sai trong bản xuất của đề đang thi. Kiểm tra ba vai trò trên ba phiên trình duyệt. Việc thay câu hỏi sinh phiên bản mới, lượt đang làm vẫn giữ đề cũ.
5. **M4.** Thêm năm bài, tách phiên bản HSK, 60 câu liên kết 96 nghĩa còn thiếu. Axe ghi nhận 24 trường hợp lặp của ba lỗi ở tên nút, vùng luyện viết và biểu đồ. Đã sửa và quét lại đủ 100 tổ hợp. Bổ sung kiểm tra đọc ngoại tuyến, hàng đợi đáp án, đồng bộ thẻ đúng một lần. Đã sửa lint liên quan phím tắt qua useEffectEvent.

## Ảnh và cách tái hiện

Mã UI theo [ma trận](TASKS.md), vị trí ảnh theo [chỉ mục ảnh](screenshots/README.md). Mỗi ảnh là viewport đã hiển thị, không phải ảnh cuộn toàn trang. Ảnh dùng dữ liệu test tách biệt, một số vùng riêng được che. Chạy các lệnh trong [README](../README.md). Khi Playwright thất bại có trace và ảnh trong test-results. Không công bố các tệp chứa cookie hoặc dữ liệu phiên.

## Phần chưa nghiệm thu

- Thiếu xác nhận giáo viên, bộ thu âm bản ngữ có giấy phép, độ phủ toàn bộ mục tiêu HSK và đánh giá phát âm chuẩn hóa. [Nguồn](DATA_SOURCES.md) nêu ranh giới từng bộ.
- Chưa có ảnh cho mọi tổ hợp loading, error và empty của từng trang. Chưa kiểm tra thủ công với screen reader, bút cảm ứng, Safari hoặc Android thật, chưa đo tải đồng thời hoặc số liệu production.
- Hỗ trợ đọc và ôn thẻ đã tải, khôi phục đáp án chờ khi mở lại đúng phiên. Sổ tay, cài đặt, nhập, quản trị và chốt điểm vẫn cần kết nối. Chưa kiểm thử với mô hình Ollama thật hoặc chạy CI trên GitHub.
- Driver pg 8 cảnh báo lời gọi query song song khi xử lý một số transaction Prisma. Chưa quan sát lỗi kết quả trong bài thử đồng thời, cần kiểm tra trước khi nâng pg 9. Chrome test server cũng phát cảnh báo môi trường màu của runner và log lỗi xác thực cho lần cố ý nhập sai mật khẩu.
- Chưa có dịch vụ email, quy trình xác minh danh tính qua email, tự dọn phiên khách hết hạn hoặc chính sách sao lưu production. Cần xác nhận các điều kiện vận hành trước khi đưa lên Internet.
