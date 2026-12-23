# Báo cáo kiểm thử KineHSK · 23/12/2026

Môi trường Windows, PowerShell, Chrome và Node 22.23.5, pnpm 12.29.0. Đối chiếu bằng container Linux Node 22.23.5 bookworm-slim. PostgreSQL 17 chạy cục bộ qua Docker Compose. Các bài kiểm thử DB và trình duyệt dùng cơ sở dữ liệu riêng và bản build production cục bộ.

## Tái cấu trúc và nâng cấp KineHSK Mobile · 23/12/2026

- Tách toàn bộ mã nguồn `mobile/src/` thành các tầng `types/`, `services/`, `state/`, `components/` và `screens/` (giữ nguyên `mobile/src/links.ts` cho bộ kiểm thử web). Không thêm hoặc sửa dependency trong `mobile/package.json`.
- Tối ưu tài nguyên đóng gói trong `mobile/assets.cjs`, `mobile/metro.config.js` và `mobile/build.ps1`: nén ba ảnh nền sang WebP (giảm từ 8,03 MB xuống 399 KB), chuyển dữ liệu viết tay sang tệp nhị phân `generated/handwriting.bin` (949 KB) nạp theo yêu cầu qua `expo-asset` và `expo-file-system` thay cho `ink.json` base64 (1,26 MB) trong JS bundle, và tách kiến trúc release về `arm64-v8a,armeabi-v7a` (giữ `x86_64` riêng cho `-Emulator`).
- Khắc phục các vấn đề trải nghiệm trên Android: bổ sung quyền `RECORD_AUDIO` trong `mobile/app.json` và xin quyền micro + bật `domStorageEnabled` / `mediaPlaybackRequiresUserAction={false}` trong `WebScreen`; cấu hình `softwareKeyboardLayoutMode: "resize"`; hỗ trợ nút Back lùi lịch sử bên trong WebView và nút đóng nhanh trên header; thêm `Linking.addEventListener("url", ...)` kèm khóa chống đổi mã lặp; giữ trạng thái các tab chính khi chuyển tab và reset sạch khi đổi phiên; sửa vòng xoay kéo làm mới (`refreshing` riêng); giữ dữ liệu khi `useLoad` reload để giảm nháy màn hình ở Ôn tập và Làm bài; đồng bộ `settings.audioRate` cho Quiz/Review; đồng bộ state ở `StudyGoals`, `Quiz`, `Notebook` và kiểm tra chính xác origin qua `isSameOriginUrl`.
- Bổ sung 3 nâng cấp mới cho web API v1 và Mobile:
  - API v1 (`src/app/api/v1/[...path]/route.ts`): thêm `GET /api/v1/me/settings`, thêm `GET /api/v1/me/advance/:slug` dùng chung service `advancePage`, và mở rộng `GET /api/v1/mobile` trả thêm `latest` (`version`, `versionCode`) từ `src/lib/android-release.json`. Mobile dùng `GET me/settings` có fallback về `PATCH` cho bản web cũ và hiển thị thẻ cập nhật trong `ProfileScreen` khi `latest.versionCode` lớn hơn bản đang cài.
  - Bàn phím Pinyin Latin tích hợp (`mobile/src/components/pinyin-pad.tsx`) mặc định bật sẵn trong `GameScreen` (kèm hàng số thanh `1–5` ở chế độ số thanh và nút chuyển qua lại với bàn phím hệ thống) để tránh bộ gõ Telex tiếng Việt làm biến dạng ký tự Pinyin.
  - Màn **Học vượt** native (`mobile/src/screens/AdvanceScreen.tsx`) nối từ `LessonScreen` và `QuizScreen`, hỗ trợ lật chữ Hán xem Pinyin, đếm tối đa 2 lỗi (dừng ở lỗi thứ 3), bỏ qua +1 sai, màn kết quả kèm nút thêm từ sai vào lịch ôn FSRS và fallback sang WebView nếu máy chủ chưa có endpoint GET.
- Đạt `node assets.cjs`, `pnpm --dir mobile typecheck`, `pnpm exec eslint --config mobile/eslint.config.mjs mobile/App.tsx mobile/index.ts mobile/src`, Prettier, `pnpm lint`, `pnpm typecheck`, `git diff --check` và `pnpm test` (**69/69**, gồm 3/3 ca trong `tests/unit/mobile.test.ts`).
- `pnpm mobile:build` và `pnpm mobile:prepare-download`: tạo bản phát hành `1.1.0` (`versionCode: 2`), `app.kinehsk.mobile`, dung lượng **39.061.833 byte** (giảm 8.187.925 byte so với bản 1.0.0), SHA-256 `934277DB1509A455EAECD6E05D470A4E881FD9291E8D608EB3A977DA9C5056FE`. Đã xác minh chữ ký v2/v3, `zipalign -c -P 16 4`, HTTPS (`usesCleartextTraffic=false`), không `debuggable`, đủ 496 MP3, trỏ `https://kine-hsk.vercel.app`, cập nhật đồng bộ `public/downloads/KineHSK-Mobile.apk` và `src/lib/android-release.json`.
- `pnpm build`: bước biên dịch Next.js (`Compiled successfully in 5.8s`) và kiểm tra TypeScript (`Finished TypeScript in 8.7s`) đạt; dừng ở bước prerender `/exams` do PostgreSQL cục bộ (`127.0.0.1:55436`) đang tắt (`ECONNREFUSED`).
- Giới hạn đợt này: chưa chạy hoàn tất prerender `pnpm build` với PostgreSQL cục bộ, chưa chạy lại integration/E2E trên DB `_test`, và chưa cài thử bản APK 1.1.0 trực tiếp trên thiết bị Android vật lý (cần xác minh thực tế micro WebView, bàn phím Pinyin, bảng viết tay `.bin`, màn Học vượt native và thẻ báo cập nhật sau khi triển khai).

## Phát hành APK từ web · 17/12/2026

- Sau lần đẩy đầu, GitHub Actions dừng ở bước chạy unit. Tái hiện bằng một thư mục thử độc lập chỉ có thư viện web. Vite không tìm thấy `expo/tsconfig.base` khi nạp hàm kiểm tra đường dẫn. Đã ghi trực tiếp các tùy chọn tương ứng Expo SDK 54 vào `mobile/tsconfig.json`. Hai kiểm thử của module này đạt trong thư mục thử mới, cả 68 kiểm thử đơn vị đạt ở gốc. Kiểm tra kiểu TypeScript ở cả hai dự án và lint web đều đạt. Mã ứng dụng và tệp APK giữ nguyên.

- Codex kiểm tra bản React Native 1.0.0. Chạy `pnpm mobile:prepare-download` với bản HTTPS đã cài trên máy ảo. Tệp [KineHSK-Mobile.apk](../public/downloads/KineHSK-Mobile.apk) có cùng mã SHA-256 và dung lượng với bản ghi bên dưới.
- Đạt `pnpm lint`, `pnpm typecheck`, `pnpm build`, 68/68 kiểm thử đơn vị và 26/26 kiểm thử tích hợp. Playwright 9/9 với `android.spec.ts`, `google.spec.ts`, `mobile-menu.spec.ts` trong Chrome. Vẫn có cảnh báo pg về truy vấn đồng thời. Chưa chạy lại toàn bộ bộ kiểm thử trình duyệt trong đợt này.
- [Kiểm thử tải tệp](../tests/e2e/android.spec.ts) kiểm tra nút ở trang chủ, đăng nhập và cài đặt. Mở hướng dẫn, kiểm tra HTTP 200, loại tệp, tên, dung lượng và so SHA-256 sau khi bấm tải trong phiên chưa đăng nhập. Không tràn ngang khi mở phần mã kiểm tra ở 320, 360, 390, 768, 1024 và 1440 px. [Ảnh chụp trên web](screenshots/README.md). Kết quả này dùng máy chủ cục bộ, chưa kiểm tra cài trực tiếp từ Chrome trên thiết bị thật.

## React Native + Expo · 17/12/2026

- Bản ký cuối `mobile/build/KineHSK-Mobile.apk` có **47.249.758 byte**. SHA-256 `27B160C273E245F0CAFF80D556C2887E3AF48475105EBBBC0CD98AE5497ECD49` khớp tệp base.apk đã cài. Android 7.0 trở lên, target API 36, gói app.kinehsk.mobile, phiên bản 1.0.0. Xác minh v2, v3, zipalign 16 KB, HTTPS, tắt Android backup. Kiểm tra trong bundle có địa chỉ Vercel, không có địa chỉ máy chủ thử, có 496 MP3 và thông báo giấy phép. APK cũ ở android/build giữ nguyên.
- Build Gradle bản release, typecheck strict, ESLint mobile và Prettier đạt. Lần thử đầu bị mất nét dọc do cuộn trang, đã chuyển vùng viết sang Modal và giữ cố định độ cao của phần gợi ý. Bản cuối cài đè và khởi động bằng launcher trên Android 14. Trong chế độ máy bay, vẽ 口 bằng bốn nét rời, chọn gợi ý đầu, thấy 口, 出口 và 入口. Mở lộ trình tối và câu mẫu. Log Android cho thấy ExoPlayer và AudioTrack khởi tạo khi bấm phát mẫu.

- Codex kiểm tra trên Windows, Node 22.23.5, pnpm 12.29.0, Expo SDK 54.0.38, React Native 0.81.5, React 19.1.0, JDK 17, Gradle 8.14.3, SDK 36, NDK 27.1.12297006. Xem [quy trình tạo APK](../mobile/README.md). Cài với strict peer, kiểm tra phiên bản bằng Expo, khóa workspace mobile riêng. Có cảnh báo thư viện phụ thuộc và API Gradle cũ.
- Web đạt build Next.js, lint, typecheck, unit **68/68**, integration **26/26** trong PostgreSQL dành cho test. pg cảnh báo về truy vấn đồng thời trong một client. Playwright **7/7** trong android.spec.ts và google.spec.ts. Kiểm thử mới dùng OIDC mô phỏng, hai phiên độc lập, cùng ID người học, lưu yêu thích bên app, mở bài bên web, lưu con trỏ ở app và đọc lại bên web. Kiểm thử tích hợp từ chối mã sai, mã hết hạn, khách, đổi mã đồng thời chỉ thành công một lần. Không dùng tài khoản Google thật.
- Bản thử x86_64 dùng localhost qua ADB reverse và DB riêng, điện thoại giả lập Pixel 5 Android 14. Đăng nhập khách, học thẻ 你好, lật Pinyin, lưu vào Sổ tay, trả lời đúng câu một, sang câu hai, dừng tiến trình, mở lại đúng câu hai. Sổ tay trong WebView thấy cùng từ. Chọn một từ yêu thích, chơi 60 giây, gõ nihao bằng Latin và nhận kết quả 1/1. Xem [ảnh nghiệm thu](screenshots/README.md). Máy ảo có lúc báo System UI chậm trong lúc khởi động và đã phục hồi.
- Trước khi cập nhật web, thử kết nối Vercel qua HTTPS mà không đăng nhập. Health và bài chào hỏi trả 200. API thông báo hỗ trợ mobile trả 401 trên bản web cũ. Bản web mới bổ sung trang kết nối và đổi mã để hỗ trợ đăng nhập qua trình duyệt hệ thống.
- Phạm vi đã thử không bao phủ toàn bộ tính năng web, mọi màn hình, mọi thiết bị, ghi âm và chấm giọng, dòng thiết bị ARM hay Google thật. Âm thanh kiểm theo đủ tệp và ánh xạ ID, chưa nghe bằng loa vật lý. Bản đọc ngoại tuyến gồm học liệu công khai, chưa tự đồng bộ câu trả lời khi mất mạng. Vào [tài liệu ứng dụng](../mobile/README.md) để phân biệt phần React Native với màn web tích hợp.

## APK Android 1.0.0 · 17/12/2026

- Codex kiểm tra trên Windows với JDK 17, Gradle 8.13, Android Gradle Plugin 8.13.2, Android SDK Platform 36 và Build Tools 35.0.0. [Hướng dẫn cài và build](../android/README.md). Không thay đổi máy chủ hoặc cơ sở dữ liệu production.
- `pnpm android:build` tạo `android/build/KineHSK.apk` (570.068 byte), gói `app.kinehsk.android`, mã phiên bản 1, minSdk 24, targetSdk 36. SHA-256 của tệp `D5C8C9CCB3B8A957008C356A466BF0210F4C4575097741AF771C070ACB8DCCB3`. `apksigner verify` xác nhận chữ ký v2 và v3. Vân tay chứng chỉ khớp [assetlinks.json](../public/.well-known/assetlinks.json). `zipalign -c -P 16 4` đạt. `:app:lintRelease` không có lỗi, có một cảnh báo đã có Gradle 8.14.9. Giữ phiên bản tương thích đã thử.
- Máy ảo Pixel 5 Android 14, Google APIs x86_64, Chrome 113. Lần chạy đầu phát hiện Android Browser Helper gọi thành phần quản lý dữ liệu chưa khai báo. Bổ sung `ManageDataLauncherActivity` trong [manifest](../android/app/src/main/AndroidManifest.xml), build và ký lại. Kiểm tra bản cuối bằng ADB, cài mới, mở bằng launcher, cài đè cùng phiên bản rồi dừng hẳn trình duyệt và mở lại. Cả hai lần đều vào [màn hình đăng nhập trên tên miền thật](screenshots/android-emulator.jpg), có Google, email và học thử. Dùng cờ kiểm thử bỏ qua màn hình chào Chrome trên máy ảo, đã gỡ cờ sau khi thử. Lần tải đầu có sự cố đồ họa Chrome trên máy ảo, trình duyệt tự khôi phục.
- Web cục bộ đạt `pnpm lint`, `pnpm typecheck`, `pnpm build`, Prettier trên tệp mã mới và cấu hình liên quan, `git diff --check`, unit **66/66**, integration **25/25** với PostgreSQL thử nghiệm. Có cảnh báo ngừng hỗ trợ truy vấn đồng thời của pg. Playwright **7/7** trong `android.spec.ts`, `google.spec.ts` và `mobile-menu.spec.ts` với Google OIDC mô phỏng. [Luồng Android](../tests/e2e/android.spec.ts) kiểm tra JSON xác minh trả HTTP 200 trực tiếp, [đăng nhập trên mobile](screenshots/android-login.jpg) và phiên khách sau khi tải lại.
- Tại thời điểm thử bản dùng cá nhân, tệp xác minh trên Vercel trả HTTP 404 nên Chrome hiện thanh địa chỉ. Chưa thử đăng nhập Google thật, âm thanh, mic hoặc cài trên thiết bị vật lý.

## Tra chữ viết tay và từ điển mở · 17/12/2026

- Codex kiểm tra kỹ thuật với Chrome, Node và PostgreSQL thử nghiệm riêng. Lint, typecheck, Prettier cho các tệp mã đã sửa trong đợt này, `git diff --check` và build đạt. Tệp nén CVDICT có trong danh sách tệp phụ thuộc của bản build cho /dictionary, /vocabulary và API v1. Xem [nguồn dữ liệu và giới hạn](DATA_SOURCES.md).
- Unit **66/66**, integration **25/25**. [Kiểm thử nhận dạng](../tests/unit/dictionary.test.ts) có 9.574 chữ khác nhau trong bộ mẫu. Với mẫu 水, danh sách thay đổi sau từng nét, có 水 ở nét thứ ba và đứng đầu ở nét thứ tư. Cả ba kiểu viết 口 đều được nhận ra trong ba gợi ý đầu. Các mẫu này chưa đủ để ước tính độ chính xác trên chữ viết tự do.
- [Kiểm thử chữ viết và tra cứu](../tests/e2e/dictionary.spec.ts) gồm vẽ chuột, cảm ứng mô phỏng, hoàn tác, xóa, ghép chữ, tải mẫu một lần khi mở bảng, lọc nguồn, phân trang, tra phồn thể, xóa bộ lọc và kiểm tra API. Khi viết và ghép chữ không phát sinh yêu cầu ghi lên máy chủ. Lượt đầu phát hiện cụm “từ lãnh đạo” khớp nhầm khi tìm `tu lanh`. Đã hạ ưu tiên của phần khớp không trọn nghĩa trong nghĩa phụ khi có kết quả chính xác và bổ sung kiểm thử hồi quy.
- E2E chọn lọc **7/7** trên bản build mới gồm hai kịch bản từ điển, tương tác thẻ, đăng ký, menu cảm ứng, yêu thích từ và ẩn hiện thanh bên. Bật `KINE_AXE=1` và `KINE_DICTIONARY_IMAGES=1` khi chạy. Axe không phát hiện vi phạm WCAG 2.0 và 2.1 mức A, AA trong [sáu trạng thái bảng viết và kết quả](screenshots/README.md) ở 320, 390 và 1440 px. Chưa kiểm tra điện thoại vật lý, trình đọc màn hình hoặc triển khai Vercel. Nghĩa mở rộng có sử dụng dịch máy và chưa qua thẩm định độc lập.

- Chạy riêng [kiểm thử giao diện](../tests/e2e/visual.spec.ts) **1/1** sau khi sửa tra cứu, gồm 26 màn sáng và tối ở 360, 390, 768, 1024 và 1440 px. Không có tràn ngang hay lỗi JavaScript chưa xử lý. Lượt này không bật Axe. Trình điều khiển PostgreSQL vẫn cảnh báo truy vấn đồng thời trên một client trong kiểm thử tích hợp và giao diện.

## Nút thao tác và màn học · 17/12/2026

- Codex kiểm tra kỹ thuật trên Chrome và PostgreSQL thử nghiệm riêng. Dùng lại nền `public/song-li.png` trong kho qua Next Image. Không thêm bộ tranh, thư viện, dịch vụ ngoài, học liệu hay migration. Giữ nguyên quy tắc chấm và cách lật chữ để xem Pinyin.
- [Kiểm thử tương tác](../tests/e2e/interaction.spec.ts) kiểm tra hiệu ứng di chuột và nhấn, giảm chuyển động, nút kiểm tra trước và sau khi chọn đáp án, vùng chạm nghe và lưu tối thiểu 44 × 44 px tại 320, 390, 640, 768 và 1024 px. [Ảnh đối chiếu](screenshots/README.md).
- Lint, typecheck, Prettier, build và `git diff --check` đạt. Unit **64/64**, integration **24/24**. Trình điều khiển PostgreSQL cảnh báo về truy vấn đồng thời trên cùng client khi chạy kiểm thử. Chưa kiểm tra trên điện thoại vật lý, với trình đọc màn hình hoặc trên Vercel.
- Lượt đầu phát hiện hàng đáp án dịch khoảng 0,84 px khi lật Pinyin lúc câu hỏi đang hiện. Đã bỏ dịch chuyển dọc khi vào câu, giữ hiệu ứng hiện dần. [Kiểm tra lật và tự lưu](../tests/e2e/learning.spec.ts) đạt, gồm so vị trí trước và sau khi lật ở 320, 390, 1440 px và trạng thái cờ sau khi tải lại bài thi 20 câu.
- Build lại và chạy trọn bộ E2E **37/37** đạt. [Ma trận giao diện](../tests/e2e/visual.spec.ts) gồm 26 màn, sáng và tối, ở 360, 390, 768, 1024 và 1440 px. Không ghi nhận tràn ngang và lỗi JavaScript chưa xử lý. Lượt đầu có bật `KINE_AXE=1` ở 390 và 1440 px, không phát hiện vi phạm trong các màn đã quét.

- Chạy lại **2/2** kịch bản trên bản cuối với axe tại 390 px. Cả trạng thái chọn đáp án ở nền tối và tải lại câu đã đánh dấu ở nền sáng đều không có vi phạm được công cụ phát hiện.

## Ẩn và hiện điều hướng · 16/12/2026

- [Menu trái](../tests/e2e/sidebar.spec.ts) có nút cạnh ô tra từ. [Menu cảm ứng](../tests/e2e/mobile-menu.spec.ts) cho phép ẩn và mở lại thanh năm lối tắt từ nút ☰. Hai tùy chọn được lưu độc lập trên trình duyệt bằng cookie giao diện, không chứa thông tin người học. Không thay đổi dữ liệu học tập hay cấu trúc DB.
- Codex kiểm tra kỹ thuật trên Chrome với PostgreSQL riêng. Build, lint, typecheck, unit **64/64**, integration **24/24** đạt. Hai kịch bản menu đạt với KINE_AXE=1, gồm bàn phím, mô phỏng chạm, tải lại, đổi chiều rộng khi menu mở và kiểm tra vùng lọc từ điển. Không ghi nhận vi phạm axe tại các trạng thái đã quét. [Ảnh đối chiếu](screenshots/README.md). Chưa thử thiết bị vật lý hoặc Vercel.

- [Kiểm tra giao diện](../tests/e2e/visual.spec.ts) đạt trên 26 màn hình, hai giao diện sáng tối và năm chiều rộng 360, 390, 768, 1024, 1440 px. Không phát hiện tràn ngang hoặc lỗi JavaScript chưa xử lý. Đợt này chạy ba kịch bản E2E liên quan, chưa chạy lại cả bộ.

## Lật chữ Hán để xem Pinyin ở câu chọn nghĩa · 16/12/2026

- Codex kiểm tra kỹ thuật với [học liệu KineHSK 2026.12.2 và nguồn cách đọc](DATA_SOURCES.md). Dịch vụ lấy Pinyin theo mã nghĩa đã xuất bản và đối chiếu chữ giản thể với đề. Học vượt dùng cách đọc trong bộ đề đã lưu. Không sửa học liệu, tạo migration hay thay đổi cách chấm.
- Lint, typecheck, build, Prettier và kiểm tra khoảng trắng đạt. Unit **64/64**, integration **24/24** trên PostgreSQL riêng. Kiểm tra ba câu nhận diện của đề đầu vào, giữ kín mã nghĩa và không cung cấp gợi ý cho câu hỏi Pinyin, thanh điệu hay nghe.
- Chạy **3/3** kịch bản Chrome liên quan trong [bài học](../tests/e2e/learning.spec.ts) và [học vượt](../tests/e2e/advance.spec.ts). Thẻ ban đầu hiện 你好. Bấm chữ hoặc dùng Enter, Space để lật qua nǐ hǎo và lật lại. Vị trí đáp án không thay đổi. Kiểm tra khi giảm chuyển động, đổi câu, trở lại câu trước, tải lại, thử lại, xem kết quả và học vượt. Không có nút lật ở câu hỏi cách đọc.
- Ảnh trước và sau khi lật ở 1440 px [chữ](screenshots/state-placement-1440.jpg) / [Pinyin](screenshots/state-placement-pinyin-1440.jpg), 390 px [chữ](screenshots/state-placement-390.jpg) / [Pinyin](screenshots/state-placement-pinyin-390.jpg) và 320 px [chữ](screenshots/state-placement-320.jpg) / [Pinyin](screenshots/state-placement-pinyin-320.jpg). Ở 320 × 660 cần cuộn để xem hết lựa chọn. Chưa chạy lại toàn bộ E2E, thử điện thoại thật hay triển khai Vercel.

## Gõ lại từ sai trong Sổ tay · 16/12/2026

- Codex kiểm tra kỹ thuật với [học liệu, nguồn và giấy phép hiện có](DATA_SOURCES.md). Không thêm gói, dịch vụ ngoài hay nội dung mới cho bộ bài. Đã áp dụng [migration](../prisma/migrations/202612160004_pinyin_mistakes/migration.sql) trên PostgreSQL `_test`, sau đó ở môi trường phát triển localhost. `prisma validate` và `prisma migrate status` xác nhận schema hợp lệ và sáu migration đã được áp dụng cục bộ. Chưa tác động môi trường sản xuất.
- `pnpm test` đạt **64/64**, gồm kiểm tra hướng dẫn phím Latin có hoặc không số thanh cho 270 từ và tham chiếu nguồn mới. `pnpm test:integration` đạt **23/23** trên DB riêng. [Kịch bản PostgreSQL](../tests/integration/pinyin.test.ts) chạy câu lệnh khôi phục lịch sử trên bảng tạm, kiểm tra bỏ qua thẻ chưa chơi, cờ xác minh thanh, không đếm trùng, không thêm lỗi quá hạn, không trộn tài khoản và xuất dữ liệu không có nội dung gõ. Đã thử sửa đúng rồi sai lại. Còn cảnh báo tương thích pg khi dùng truy vấn đồng thời.
- `pnpm build`, `pnpm lint`, `pnpm typecheck`, kiểm tra Prettier và `git diff --check` đạt. Máy chủ localhost trả HTTP 200 tại đường dẫn health. [Chrome](../tests/e2e/notebook-game.spec.ts) kiểm tra mở Sổ tay giữa ván, quay lại đúng câu, lọc các lỗi sai chữ, sai thanh và bỏ qua, thử gõ lại từ màn kết quả và từ Sổ tay, xác nhận danh sách trống sau khi sửa hết. [Ảnh ở 320, 390 và 1280 px](screenshots/README.md). Chưa thử trực tiếp trên điện thoại vật lý.

- Bộ `pnpm test:e2e` trên bản build cuối đạt **34/34 trong 5,0 phút**, với `KINE_AXE=1`, `KINE_PICK_IMAGES=1` và `KINE_NOTEBOOK_IMAGES=1`. Đã kiểm tra cả luồng phát âm và thẻ yêu thích, 26 màn hình sáng tối qua năm chiều rộng. Quét axe tự động không báo vi phạm trong phạm vi đã kiểm tra.

## Chọn từ chơi Pinyin · 16/12/2026

- Chạy trên Windows với PostgreSQL riêng có đuôi `_test`. Tận dụng ActivityEvent và PinyinRound. Không bổ sung migration, thư viện, dịch vụ ngoài hay học liệu trong đợt này. Codex kiểm tra kỹ thuật với [dữ liệu và giấy phép hiện có](DATA_SOURCES.md). Có [hướng dẫn chọn từ](GAME.md#chọn-từ-trong-sổ-tay) và [ảnh ở 320, 390, 1280 px](screenshots/README.md).
- `pnpm test` đạt **64/64**. [Kiểm thử đơn vị](../tests/unit/pinyin.test.ts) từ chối danh sách rỗng, quá giới hạn, sai nguồn hoặc gửi kèm đáp án. [Kiểm thử tích hợp](../tests/integration/pinyin.test.ts) phát hiện hướng dẫn phím cho 女 hiển thị nü3 dù máy chấm nhận nv3. Đã chuẩn hóa hướng dẫn về nv3. Chạy lại `pnpm test:integration` đạt **21/21**, gồm truy cập khác tài khoản, từ trùng, hai yêu cầu cùng mã, thay đổi lựa chọn, từ đã sửa, từ đã bỏ thích, giữ bộ khi đang chơi và âm tiết chưa có mục từ. Còn cảnh báo pg về truy vấn đồng thời.
- [Chrome](../tests/e2e/notebook-game.spec.ts) dùng phiên thử riêng, tạo dữ liệu đầu vào qua API trên DB test. Chọn 你好 và 我 từ Yêu thích rồi thêm 叫 từ Cần sửa. Kiểm tra 我 không bị tính hai lần, gõ không dấu, tải lại, chơi lại, chọn lại từ 叫 và gõ jiao4. Đối chiếu lịch sử lỗi phát âm trước và sau các ván, xác nhận kho từ đã học chưa phát sinh thẻ. Kiểm thử đã được sửa để đọc nội dung nghĩa gốc khi CSS viết hoa chữ đầu. Chưa thử bàn phím điện thoại vật lý.

- `pnpm build`, `pnpm lint`, `pnpm typecheck`, kiểm tra định dạng Prettier của các tệp mã thay đổi và `git diff --check` đều đạt. Bật `KINE_AXE=1`, `KINE_PICK_IMAGES=1` và chạy `pnpm test:e2e` trên bản build cuối, **33/33 trong 6,1 phút**. Quét 26 màn hình, giao diện sáng và tối, cùng bộ chọn và màn hình thiết lập ván mới. Máy chủ phát triển trả HTTP 200 tại đường dẫn health.

## Sổ tay và luyện lại · 16/12/2026

- Đã áp dụng migration `202612160003_pronunciation_practice` cục bộ và trên DB kiểm thử riêng. Phần Yêu thích dùng lại SavedWord. Không cài gói, đổi học liệu hay gọi dịch vụ bên ngoài trong đợt này. Codex kiểm tra kỹ thuật trên Windows bằng [nguồn âm thanh đã ghi nhận](DATA_SOURCES.md). Chưa có đánh giá từ giáo viên hoặc thử với micro điện thoại thật.
- `pnpm test` đạt **63/63**. [Kiểm thử đơn vị](../tests/unit/pronunciation.test.ts) phát hiện trường hợp chữ đa âm 行 bị gán cho mục từ háng khi mẫu yêu cầu xíng. Đã sửa cách chọn âm có trong từ điển và kiểm tra ranh giới dấu câu, vị trí thanh cần sửa cùng dữ liệu được phép gửi.
- [Kiểm thử PostgreSQL](../tests/integration/pronunciation.test.ts) gồm hai tài khoản, đua hai yêu cầu cùng mã, khác phiên bản, nhãn sai cấu trúc, lưu đúng từ trong câu, đặt lại chuỗi sau lỗi, bỏ qua lần chưa rõ, tái xuất hiện và xuất dữ liệu cá nhân. `pnpm test:integration` đạt **19/19**. Còn cảnh báo của pg về truy vấn đồng thời.
- `pnpm build` và `KINE_AXE=1 KINE_NOTEBOOK_IMAGES=1 pnpm test:e2e` đạt **32/32 trong 6,3 phút**. Kiểm tra 26 màn hình sáng và tối, 5 chiều rộng. [Kịch bản Chrome](../tests/e2e/pronunciation.spec.ts) nhận diện MP3 qua mic mô phỏng. Chỉ mã lượt, thông tin mẫu và nhãn âm, thanh của các âm tiết đích được gửi khi chấm. Đối chiếu lỗi 你, 几 và thanh của 妈. Cắt phản hồi sau khi DB đã ghi lượt đúng đầu tiên, bấm lưu lại và kiểm tra sau khi tải lại trang. Chỉ từ đang luyện chuyển sang Đã sửa sau lượt đúng thứ hai. Đã thử lưu từ từ thẻ học và từ điển, lật thẻ, bỏ thích, mở lại Sổ tay.
- Sau đợt kiểm tra toàn bộ, đã tinh chỉnh xử lý chữ đa âm, cập nhật trái tim sau khi sửa ghi chú và tiếp nhận kết quả lưu bất đồng bộ. `pnpm lint`, `pnpm typecheck`, kiểm tra Prettier các tệp mã thay đổi và build lại đều đạt. [Ảnh nghiệm thu](screenshots/README.md) và [cách sử dụng](PRONUNCIATION.md#sổ-tay).

- Chạy lại trên bản build cuối với `KINE_AXE=1`, `KINE_SPEECH_IMAGES=1`, `KINE_NOTEBOOK_IMAGES=1`. PostgreSQL **19/19**, Chrome `pnpm test:e2e pronunciation.spec.ts` **2/2 trong 58 giây**. Đã xác nhận thêm quá trình sửa thanh của 妈 qua hai trang, kiểm tra 320 px và 1440 px, hủy bỏ thích giữ nguyên ghi chú rồi xác nhận bỏ thích. Các màn quét axe trong hai kịch bản không báo vi phạm. Máy chủ phát triển trả HTTP 200 tại đường dẫn health.

## Chấm phát âm trước khi tích hợp Sổ tay · 16/12/2026

- Đã kiểm tra Node, peer, giấy phép trước cài đặt. Thêm `vosk-browser@0.0.8` theo Apache-2.0 và lockfile của pnpm. Thư viện cùng phụ thuộc gián tiếp `uuid@9.0.0` (MIT) không khai báo ràng buộc engines hoặc peer. pnpm cảnh báo bản uuid đã bị đánh dấu deprecated. Không mua API, không gửi giọng sang nhà cung cấp, không thay đổi lược đồ DB.
- [Kiểm thử đơn vị](../tests/unit/pronunciation.test.ts) khớp toàn bộ Pinyin của 270 từ và 195 câu. Kiểm tra thanh nhẹ, biến điệu, chữ đồng âm, bỏ sót, thay thế và chèn âm, nhóm từ nhiều âm tiết, khoảng im lặng, đường đi lên, đi xuống, ngang và võng trên hai quãng giọng tổng hợp. `pnpm test` đạt **60/60**. `pnpm lint`, `pnpm typecheck` và `git diff --check` đạt. `pnpm test:integration` đạt **17/17** trên DB riêng, còn cảnh báo pg về truy vấn đồng thời.
- `pnpm build` và `KINE_AXE=1`, `KINE_SPEECH_IMAGES=1`, `pnpm test:e2e` đạt **31/31 trong 5,6 phút** trước tinh chỉnh tách phần hữu thanh và nút đọc lại. [Chrome](../tests/e2e/pronunciation.spec.ts) đưa MP3 của bài vào luồng mic mô phỏng, chạy MediaRecorder và model Vosk thật. Câu “你家有几口人？” khớp 6/6 âm, đọc “我家有四口人。” khớp 4/6 và chỉ đúng vị trí 1, 4. Kiểm tra nghe đoạn, chuyển lỗi, xóa bản ghi, không có yêu cầu gửi dữ liệu trong lượt chấm câu, nhớ lựa chọn qua điều hướng. Với đích 妈, tệp 骂 bị nhắc sửa thanh và tệp 妈 khớp thanh 1. Có [ảnh ở 390 px và 320 px](screenshots/README.md).
- Đối chiếu thăm dò riêng bằng Chrome với MP3 câu đầu của từng bài được giải mã 16 kHz và chuẩn hóa biên độ. Đầu ra Vosk khớp nguyên chuỗi chữ ở 21/27 câu sau khi bỏ dấu câu. Đối chiếu theo âm trên 215 âm tiết có 207 khớp âm, 8 chưa chắc. Phần thanh ban đầu đối chiếu được 80 âm. Sau khi tách những phần âm ngắn lẫn từ ranh giới bên cạnh, 103 âm có đường cao độ phù hợp, 27 âm nhẹ và 85 âm chưa đủ căn cứ. Không ép chấm phần còn lại. Đây là kiểm tra trên giọng tổng hợp của bài, chưa đo độ chính xác, tỷ lệ báo sai hoặc bỏ sót trên người thật.
- Sau tinh chỉnh, build lại thành công. Năm kịch bản Chrome về phát MP3, Nhớ từ và chấm phát âm đạt **5/5 trong 59,2 giây** với axe, gồm thu lại ngay từ nút Đọc lại và chấm. Trang Luyện nói, luyện từ thanh điệu và health của máy chủ local đều trả HTTP 200.
- Chưa kiểm thử mic điện thoại vật lý, giọng vùng miền, tiếng nền xưởng hoặc thiết bị ít RAM. Mô hình có thể nhầm từ, đặc biệt khi nói một âm đơn. Đánh giá phát âm chưa được giáo viên kiểm định. Xem [phạm vi và hướng dẫn](PRONUNCIATION.md).

## Nhớ từ, nói câu · 16/12/2026

- [Kiểm thử đơn vị](../tests/unit/memory.test.ts) xác minh 27 bài, 270 mục từ có ví dụ và mã âm thanh, 81 tình huống đúng nhóm với khung câu chứa từ đích. Có kiểm tra gõ không dấu, chữ Hán, số thanh, phản hồi sai thanh, ôn có gợi ý và khôi phục bản nháp. `pnpm test` đạt 53/53. Prettier, `pnpm lint`, `pnpm typecheck` và `git diff --check` đạt.
- [Hai kiểm thử tích hợp](../tests/integration/memory.test.ts) đọc bộ bài trong PostgreSQL riêng, kiểm tra phiên bản, chủ sở hữu, liên kết lượt nhớ, xung đột đánh giá, gửi đồng thời, hạn ôn cũ và thẻ đọc. Đã sửa cách tính lịch hoạt động khi cùng một lượt nói vừa có sự kiện đánh giá vừa ghi lịch ôn. Xác minh hai lượt điền và hai lượt nói cho đúng bốn hoạt động. `pnpm test:integration` đạt 17/17. Thư viện pg còn cảnh báo truy vấn trên cùng kết nối đang bận.
- `pnpm build` đạt. Với `KINE_AXE=1` và `KINE_MEMORY_IMAGES=1`, `pnpm test:e2e` đạt **30/30 trong 4,8 phút** trước chỉnh sửa cách đếm lịch. Báo cáo axe của 26 màn hình chung trả về danh sách rỗng. [Hai kịch bản mới](../tests/e2e/memory.spec.ts) bao gồm bài chào hỏi, học cả ba nhóm của bài ca làm, duy trì bản ghi khi lật mẫu, xóa bản ghi, tắt mic, gợi ý, luyện lại từ khó, xem tiến độ và lật thẻ nói đến hạn. Sáu [ảnh](screenshots/README.md) của luồng mới ở 320, 390 và 1280 px đều qua kiểm tra tràn ngang và axe.
- Sau chỉnh sửa cách đếm lịch, đã chạy lại build và `KINE_AXE=1 pnpm test:e2e memory.spec.ts` đạt **2/2 trong 21 giây**. Máy chủ phát triển trả HTTP 200 cho kiểm tra sức khỏe và trang học. Chrome dùng tín hiệu thử cho micro và kích thước mô phỏng cho màn hình di động. Chưa thử micro điện thoại thật, chưa đo hiệu quả ghi nhớ dài hạn với người học và chưa có giáo viên độc lập kiểm định khung câu. Không thêm thư viện, migration, API trả phí hoặc triển khai production.

## Học vượt · 16/12/2026

- `pnpm build`, `pnpm typecheck`, `pnpm lint` và kiểm tra Prettier đạt. `pnpm test` đạt 48/48. `pnpm test:integration` đạt 15/15. Có cảnh báo pg về truy vấn đồng thời trên cùng kết nối. Không thêm gói, nguồn học liệu hoặc chi phí API. Chỉ áp dụng migration trên máy phát triển và DB kiểm thử.
- [Kiểm thử dịch vụ](../tests/integration/advance.test.ts) xác nhận sai hai lần vẫn qua, sai lần ba ở câu cuối vẫn dừng, kiểm tra quyền, phiên bản và gửi trùng. Việc học vượt giữ bài dở, trạng thái bài đã học và số thẻ ôn. Phạm vi đề được xác minh với học liệu hiện có, bao gồm 60 nghĩa từ cho HSK 1, 70 nghĩa từ đến hết HSK 2 và 40 nghĩa từ đến hết chặng 2 Nhà máy. Đây là nội dung đã xuất bản trong ứng dụng, chưa phủ trọn đề cương HSK.
- [Kiểm thử Chrome](../tests/e2e/advance.spec.ts) phát hiện đổi sang HSK 2 rồi bấm Học vượt nhanh có thể mở đề HSK 1. Đã khóa tương tác với danh mục cũ trong lúc chờ điều hướng và kiểm tra lại thao tác này. Lượt đầy đủ `KINE_AXE=1`, `KINE_ADVANCE_IMAGES=1` và `pnpm test:e2e` đạt **28/28 trong 4,7 phút**, gồm 26 màn hình sáng tối ở năm chiều rộng và bảy trạng thái riêng của học vượt có quét axe. Xem [ảnh kiểm thử](screenshots/README.md).
- Bổ sung kiểm tra danh sách model khi hot reload ở môi trường phát triển. Đã mô phỏng client cũ, xác nhận client mới truy vấn được bảng trên DB test, và kiểm tra máy chủ local trả HTTP 200. Chưa thử trên điện thoại thật hay Vercel.

## Học theo mục tiêu · 16/12/2026

- `pnpm test:e2e` với `KINE_AXE=1` và `KINE_PLAN_IMAGES=1` đạt **26/26 trong 4,3 phút**. [Kiểm tra giao diện](../tests/e2e/visual.spec.ts) không ghi nhận tràn ngang trên 26 màn hình ở 360, 390, 768, 1024 và 1440 px, cả sáng và tối. Tệp `test-results/screens/accessibility.json` trả về `[]` cho 104 lượt quét axe tại 390 và 1440 px. Đã quét thêm trạng thái lật thẻ. Đăng nhập Google trong bộ E2E dùng máy chủ OIDC cục bộ của dự án.
- Đã chạy migration bổ sung cột mục tiêu trên PostgreSQL cục bộ và DB kiểm thử riêng. Không cài thêm gói, không sửa học liệu, nguồn, giấy phép hoặc trạng thái duyệt. Dùng lại tranh minh họa và âm thanh đi kèm dự án.
- `pnpm typecheck`, `pnpm lint`, Prettier cho mã đã sửa và `pnpm build` đạt. `pnpm test` đạt 46/46. `pnpm test:integration` đạt 12/12, bao gồm nhập lại bản sao và kiểm tra mục tiêu của tài khoản khác. Vẫn có cảnh báo của pg về truy vấn trên kết nối đang bận.
- [Hai kịch bản mới](../tests/e2e/plan.spec.ts) chạy với Chrome và người học thử trên DB test. Kiểm tra ba mục tiêu, lưu nháp, tải lại, đổi lộ trình, thẻ hai chiều, ôn một từ khó và ghi đúng một thẻ vào lịch ôn. Đã sửa cách định vị nút Giao tiếp vì phần mô tả của lựa chọn Nhà máy cũng chứa cụm này.
- [Ảnh thực tế của đợt này](screenshots/README.md) lấy từ các kịch bản trên và [bài tập có đáp án sai](../tests/e2e/learning.spec.ts). Đã thu gọn khoảng cách ở chiều cao nhỏ và kiểm tra toàn bộ nút Tiếp tục nằm trong khung 320 × 660. Đặt `KINE_PLAN_IMAGES=1` khi chạy E2E để ghi lại ảnh. Chưa đo trên điện thoại vật lý hoặc đánh giá hiệu quả ghi nhớ dài hạn.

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
