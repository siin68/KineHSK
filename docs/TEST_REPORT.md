# Báo cáo kiểm thử KineHSK · 13/12/2026

Môi trường Windows, PowerShell, Chrome và Node 22.23.5, pnpm 12.29.0. Đối chiếu bằng container Linux Node 22.23.5 bookworm-slim. PostgreSQL 17 chạy cục bộ qua Docker Compose. Các bài kiểm thử DB và trình duyệt dùng cơ sở dữ liệu riêng. Ứng dụng chạy production cục bộ, chưa phát hành ra ngoài.

## Điều hướng và trò chơi trên màn hình cảm ứng · 15/12/2026

Đã kiểm tra [menu dưới](screenshots/mobile-menu.jpg), [Phòng học](screenshots/ui-04-390-light.jpg), [tiến độ học nhanh](screenshots/game-study.jpg) và nút [nghe phát âm](screenshots/game-audio.jpg). Người học có thể mở trò chơi từ nhóm Thực hành hoặc thẻ ngay dưới Ôn tập. Giữ năm lối tắt dưới màn hình. Không thay đổi thư viện, học liệu hoặc cách máy chủ tính điểm.

- `pnpm lint`, `pnpm typecheck`, `pnpm build` và Prettier cho các tệp mã đã sửa đều đạt. `pnpm test` đạt 43/43, `pnpm test:integration` đạt 11/11 trên DB riêng. Cảnh báo pg về truy vấn đồng thời vẫn xuất hiện.
- [Kiểm thử menu](../tests/e2e/mobile-menu.spec.ts) trên Chrome kiểm tra mở và đóng, điều hướng bằng chạm ở 320 và 390 px, ẩn mục quản trị với khách và quét axe khi menu mở.
- [Kiểm thử bàn phím](../tests/e2e/pinyin.spec.ts) đã phát hiện thao tác chạm bị mất khi chuyển giữa hai bàn phím và nút Bỏ qua nằm một phần ngoài khung ở 320 × 568. Giữ tiêu điểm khi chạm, thu gọn tiêu đề và giữ nút gửi bên cạnh ô nhập. Ở 568 × 320, nhãn điểm và chuỗi xuống dòng khiến thanh thời gian cao hơn dự kiến. Bố cục hẹp giữ biểu tượng, giá trị và nhãn cho trình đọc màn hình.
- Lượt đầy đủ với `KINE_SCREENSHOTS=1 KINE_AXE=1 pnpm test:e2e` đạt 23/24 trong 3,8 phút, còn lỗi 568 × 320 nêu trên. [Kiểm tra 26 màn hình](../tests/e2e/visual.spec.ts) không phát hiện tràn ngang ở 360, 390, 768, 1024 và 1440 px cho hai giao diện sáng tối. [Axe](screenshots/accessibility.json) không báo vi phạm trong 104 lượt quét ở 390 và 1440 px.
- Sau khi sửa, build lại rồi chạy `pnpm test:e2e pinyin.spec.ts mobile-menu.spec.ts mandarin.spec.ts` với cả hai cờ trên. Đạt **6/6 trong 43,2 giây**, bao gồm ca từng lỗi. Đã gõ [không dấu](screenshots/game-pad-latin.jpg) và [kèm số thanh](screenshots/game-pad-390.jpg) bằng thao tác chạm. Xác minh toàn bộ đồng hồ, ô nhập, phím, nút gửi và bỏ qua nằm trong khung ở 320 × 568, 360 × 740, 375 × 667, 390 × 844, 568 × 320, 667 × 375, 768 × 1024 và 1024 × 768.
- Mô phỏng khung nhìn khi mở [bàn phím hệ thống](screenshots/game-touch.jpg) bằng cách thu chiều cao còn 420 px. Chưa xác minh bằng điện thoại iOS, Android hoặc trình đọc màn hình thật.

## Nghe phát âm khi máy thiếu giọng Quan thoại · 15/12/2026

Người học báo lỗi ở thẻ 我 trong phần học nhanh. Máy Windows hiện chỉ có giọng tiếng Anh trong danh sách hệ thống. Trước khi sửa, thẻ này hoàn toàn phụ thuộc vào SpeechSynthesis. Sau khi bổ sung [mẫu phát âm](AUDIO.md), thử nút loa ngay trong trình duyệt tích hợp, nghe được âm thanh đầu ra và thẻ vẫn ở vị trí 2/5. Không chỉnh âm lượng hệ thống.

- `pnpm lint`, `pnpm typecheck`, `pnpm build`, kiểm tra định dạng các tệp đã sửa, 43/43 unit và 11/11 integration đạt. Không thay đổi thư viện chạy Next.js hoặc cấu trúc DB.
- `pnpm test:e2e` đạt 22/22 trong 2,7 phút trên Chrome với `KINE_SCREENSHOTS=0` và `KINE_AXE=0`. Trình điều khiển PostgreSQL cảnh báo về các truy vấn đồng thời trên cùng một kết nối khi chạy bộ kiểm thử.
- [Hai kịch bản âm thanh](../tests/e2e/mandarin.spec.ts) đạt trên Chrome. Vô hiệu hóa Web Speech, nhấn loa trên năm thẻ và đợi từng lượt phát kết thúc. [Ảnh đang nghe 我](screenshots/game-audio.jpg). Thử tệp lỗi khi thiết bị thiếu giọng trong bài luyện nói. Kiểm tra dừng, chuyển mẫu và giọng không phản hồi ở cấp đơn vị.
- Chrome giải mã 496/496 tệp có tín hiệu, mỗi mẫu dài ít nhất 250 ms và RMS trên 0,001. Phép đo không chứng nhận cách đọc. Đã nghe thử một số từ, chưa thẩm định toàn bộ thanh điệu với giáo viên hoặc kiểm tra trên điện thoại thật.

## Thắp đèn Pinyin · 15/12/2026

Chạy trên Windows, Node 22 và Chrome. Đã áp dụng migration bổ sung bảng PinyinRound trên PostgreSQL cục bộ. Toàn bộ kiểm thử tạo người chơi, chấm điểm và sửa hạn dùng DB riêng có đuôi `_test`. Không thêm package. [Cách chơi và nguồn hình](GAME.md).

- `pnpm exec prisma validate`, `pnpm typecheck`, `pnpm lint` và `pnpm build` thành công. [Unit](../tests/unit/pinyin.test.ts) trong bộ 39/39 kiểm tra gõ Latin, thanh bằng số và Pinyin chuẩn trên 270 mục của 27 bài, thanh nhẹ, chữ hoa, ü, chuỗi điểm và bỏ qua. Đây là kiểm tra quy tắc nhập, chưa có thẩm định sư phạm độc lập.
- [Integration](../tests/integration/pinyin.test.ts) trong bộ 11/11 kiểm tra nguồn thẻ, hoàn tác, quyền giữa hai tài khoản, dữ liệu xuất, khóa lượt chơi, gửi trùng, gửi câu cũ và gửi sau hạn. Cảnh báo pg 8 đã ghi ở đợt trước vẫn xuất hiện.
- [Trình duyệt](../tests/e2e/pinyin.spec.ts) thử cả ba mốc thời gian, dùng giờ máy chủ và rút ngắn một lượt trong DB test để kiểm tra tự chốt. Đã sửa nút khách cho lúc trang chưa sẵn sàng, giữ tiêu điểm ô nhập khi chạm nút gửi, khóa thao tác khi có lỗi mạng. Thử cắt phản hồi sau khi máy chủ đã nhận yêu cầu rồi gửi lại, chỉ chuyển một từ.
- [Ảnh cảm ứng](screenshots/game-touch.jpg) dùng Chrome mô phỏng màn hình 360 × 780, thu xuống 360 × 420 để thử khung nhìn khi gõ. Chưa kiểm tra thiết bị iOS, Android hoặc bộ gõ Telex thật. Trình duyệt cần kết nối máy chủ để chơi và có giọng Quan thoại để nghe.
- Localhost cổng 3000 trả health 200, API trò chơi trả 401 khi chưa xác thực. Chrome mở trang đăng nhập với đường quay lại trò chơi.
- Kiểm tra riêng `pnpm test:e2e pinyin.spec.ts google.spec.ts` với KINE_SCREENSHOTS và KINE_AXE bật đạt 7/7. Đã sửa hai phép thử chọn nhầm phần tử khi nội dung HTML còn ẩn. Ca JavaScript tắt kiểm tra thuộc tính disabled trong HTML. Khi chụp nền trò chơi chỉ chọn ảnh trong vùng main đang hiển thị.
- Lượt chụp [26 màn hình](screenshots/README.md) hoàn thành trước khi sửa tiêu điểm trên thiết bị cảm ứng. Một lần chụp lại sau đó gặp lỗi mở tệp UI24 ở Windows. Tệp cũ còn nguyên, đã kiểm tra đầy đủ 119 tệp JPEG gồm 104 ảnh chính và 15 trạng thái. Ảnh trò chơi bổ sung lấy từ lượt kiểm tra riêng sau khi sửa.
- Lần cuối `KINE_AXE=1 KINE_SCREENSHOTS=0 pnpm test:e2e` đạt **20/20** sau 2,8 phút. Kiểm tra 26 màn hình ở 360, 390, 768, 1024 và 1440 px, sáng và tối. Không tràn ngang. [Axe](screenshots/accessibility.json) trả về 0 vi phạm trong 104 lượt quét tại 390 và 1440 px. [Số liệu Chrome cục bộ](screenshots/timing.json) ghi nhận LCP p75 bằng 404 ms và CLS p75 bằng 0. Riêng sảnh trò chơi có LCP 412 ms và CLS 0 trong lần đo này. Không đại diện cho tốc độ trên mạng thực tế.

## Kiểm tra Google tại localhost · 15/12/2026

- Khởi động lại PostgreSQL và Next.js cục bộ. Health trả thành công, Auth.js công bố Google và Credentials. Git bỏ qua tệp cấu hình cục bộ, hai biến trong tệp mẫu vẫn trống.
- Mở Chrome bằng Playwright trong phiên riêng. Cả `/login` và `/register` đều trả HTTP 200 và bật nút Google. Không tìm thấy giá trị Client Secret trong HTML hai trang hay URL chuyển hướng.
- Bấm đăng nhập trên `/login`. Yêu cầu đến Google dùng đúng Client ID, callback `http://localhost:3000/api/auth/callback/google`, state, nonce và PKCE S256. Trang Google thật hiển thị trường nhập email. Không ghi lại URL cấp quyền hoặc thông tin cá nhân.
- Cần người dùng tự xác thực với Google để kiểm tra bước đổi mã và cấp phiên. Đợt này chỉ xác minh cấu hình và cập nhật tài liệu. Không thay đổi mã ứng dụng, không chạy lại bộ kiểm thử toàn dự án và không triển khai Vercel.

## Giao diện và Google · 13/12/2026

Đợt bổ sung chạy trên Windows và Chrome. Không đổi dependencies, migration hoặc dữ liệu học. [Cấu hình Google và hình minh họa](UI_REFRESH.md).

- `pnpm lint`, `pnpm typecheck` và `pnpm build` đều thành công. `pnpm test` đạt 35/35. `pnpm test:integration` trên PostgreSQL riêng đạt 9/9, gồm quyền liên kết danh tính, email trùng và hai yêu cầu đồng thời.
- `KINE_SCREENSHOTS=1 KINE_AXE=1 pnpm test:e2e` đạt 18/18, một worker trong 3,5 phút. Kiểm tra 25 trang ở 360, 390, 768, 1024 và 1440 px trong cả hai giao diện. Không thấy lỗi JavaScript hay tràn ngang. Lưu 100 ảnh chính và 9 ảnh trạng thái, gồm một ảnh thiếu cấu hình từ máy chủ cục bộ. [Axe](screenshots/accessibility.json) không ghi nhận vi phạm trong 100 lượt quét ở 390 và 1440 px. Vẫn có cảnh báo pg 8 được ghi bên dưới.
- [Kết quả đo cục bộ](screenshots/timing.json) trên 25 trang có LCP p75 bằng 456 ms, cao nhất 628 ms. CLS p75 bằng 0, cao nhất 0,0265. Một lượt tải mỗi trang trên Chrome, không giới hạn mạng. Chưa đo trên người dùng thực.
- [Kiểm thử đăng nhập](../tests/e2e/google.spec.ts) đạt cả năm tình huống. Gồm biểu mẫu khi JavaScript tắt, tạo mới và đăng nhập lại, giữ tiến độ khách, liên kết từ tài khoản có mật khẩu và từ chối khi hủy, state sai hoặc Google chưa xác nhận email. Playwright chặn chuyển hướng đến Google, máy chủ thử ký ID token tại chỗ. Các request đi qua Auth.js và CSDL thử nghiệm của ứng dụng.
- Đã sửa trường hợp Auth.js nhận lại tham số lỗi từ URL cũ khi đăng nhập bằng mật khẩu sau lỗi liên kết Google. Biểu mẫu xác thực dùng POST và khóa trường nhập cho tới khi React Hook Form sẵn sàng. Đã kiểm tra lại hiện tượng gửi biểu mẫu quá sớm với dữ liệu thử.
- Điều chỉnh bài kiểm thử để chờ đúng trang đích, khởi tạo phím tắt và xác nhận lưu bước thiết lập trước khi tải lại. Không hạ ngưỡng kiểm tra.
- Ở cổng 3000, trang chủ, đăng nhập và health trả HTTP 200. Không có cấu hình OAuth thật, Auth.js chỉ công bố Credentials. Đã kiểm tra cả ba biểu mẫu, chuyển sáng tối và [phần giải thích Google chưa bật](screenshots/state-google-off.jpg). Còn thiếu nghiệm thu với tài khoản Google thật.

## Kết quả đợt triển khai trước khi đổi giao diện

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
