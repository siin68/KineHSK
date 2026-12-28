# KineHSK Mobile

Ứng dụng React Native dành cho Android. Cài [bản cho điện thoại](https://kine-hsk.vercel.app/android) và tìm **KineHSK Mobile**. Mã gói `app.kinehsk.mobile` cho phép giữ cả bản Trusted Web Activity trong `../android`. Dùng Android 7 trở lên, cập nhật Android System WebView để dùng màn tích hợp. Mở tệp đã tải xuống và xác nhận cài đặt. Nếu Android hỏi, chỉ cấp quyền cho ứng dụng dùng để mở APK, rồi tắt lại sau đó.

## Cách học

- Đăng nhập bằng email và mật khẩu đã dùng trên web. Máy chủ KineHSK giữ lượt học, vị trí câu, lịch ôn, sổ tay và kết quả. Kéo xuống Hôm nay để tải lại. Trở lại từ ứng dụng khác cũng làm mới dữ liệu. Bài thử cho khách thuộc riêng phiên đó. Hãy tạo tài khoản trước khi thoát nếu muốn giữ tiến độ.
- Khi ngoại tuyến, chọn **Học ngoại tuyến** ở màn đăng nhập để xem bài, nghe mẫu, luyện **Luyện giao tiếp (27 hội thoại đóng vai chat & 81 tình huống thực tế)**, dùng **Nghe rảnh tay & Nhại theo (Shadowing)**, luyện **Phản xạ giao tiếp 5 giây**, luyện **Phân biệt âm và thanh dễ nhầm**, xem **Họ chữ theo bộ thủ** và tra trong bộ từ đi kèm. Chế độ này không ghi điểm, không tự gửi câu trả lời khi có mạng. Khi đang đăng nhập mà mất mạng, vào Lộ trình để mở bản đọc trên máy. Màn **Phòng Đọc Thông Minh** cần mạng để tách từ bằng chỉ mục 122.597 từ trên máy chủ.
- Ứng dụng tổ chức theo **4 tab đồng nhất với Web**: **Học** (bài đang học/tiếp theo + 1 lộ trình trọn bộ có học vượt và lọc chủ đề), **Ôn & Luyện** (chấm số thẻ FSRS đến hạn, vá lỗi nhanh, luyện giao tiếp đóng vai + 81 tình huống, phản xạ 5 giây, nghe rảnh tay, phân biệt âm, phòng đọc 122k từ, Thắp đèn Pinyin và thi thử), **Tra cứu** (Từ điển 122k + viết tay · Bộ thủ học 1 biết 5 · Sổ tay) và **Tôi** (Tiến độ + Bản đồ phủ xanh vốn từ · Cài đặt & cập nhật APK).
- Học từ mới mặc định mở ở chế độ **Thẻ lật** cố định khung (không giật): mặt trước hiển thị chữ Hán cỡ gọn ở trên kèm ô chữ điền **tự động viết từng nét đúng thứ tự** (chạy hoàn toàn ngoại tuyến cho đủ 343 chữ trong 27 bài bằng `react-native-svg`), chạm trực tiếp mặt thẻ để **lật đi lật lại** sang Pinyin màu thanh điệu, nghĩa tiếng Việt, bộ thủ và câu ví dụ; khay đáy giữ cố định `[ ← ] [ Cần ôn ] [ Đã nhớ ]` (không có nút *Hiện nghĩa* thừa) và có thể vuốt 1 tay để đánh giá, hoặc chuyển nhanh sang chế độ **Xem nhanh** nếu muốn xem sẵn toàn bộ. Bài tập thường và Phản xạ 5 giây hỗ trợ chế độ tự chuyển câu khi trả lời đúng (tự dừng khi sai để xem giải thích). Trong game **Thắp đèn Pinyin**, màn xem nhanh 5 từ vào thẳng trò chơi chỉ với 1 nút bấm, kèm bàn phím Latin tích hợp mặc định để tránh bộ gõ Telex làm sai ký tự. Tại Tra cứu, vẽ trên bảng viết và nhấc tay để nhận gợi ý từng nét.
- Màn học, danh mục, thẻ đọc, mẫu câu, **Luyện giao tiếp (đóng vai chat & 81 tình huống)**, bài tập, học vượt, đề thi, trò chơi, tìm kiếm, bảng viết, chọn từ trong Sổ tay, tiến độ và kế hoạch dùng thành phần React Native (tổ chức theo `src/types`, `src/services`, `src/state`, `src/components`, `src/screens`, giữ nguyên `src/links.ts`). Màn chuyên sâu dùng web trong app gồm luyện phát âm và thu âm Vosk cục bộ, tô nét, luyện nhớ trong câu, ôn nói, bài đọc dài, tùy chọn chi tiết, quản lý bộ từ, tài khoản và báo cáo. Những màn này cần mạng, cùng phiên đăng nhập, quyền `RECORD_AUDIO` khi luyện nói và khả năng của Android System WebView. Mã chấm bài và quản lý quyền vẫn ở Next.js. Trong mục **Tôi**, ứng dụng tự đối chiếu `versionCode` mới nhất từ `GET /api/v1/mobile` để báo khi có bản APK mới trên `/android`.
- Google cần bản web có `GET /api/v1/mobile`, trang `/mobile/connect` và phần đổi mã trong Auth.js. Bản web cũ chưa có những phần này. App báo rõ và cho phép mở trang web trong trình duyệt, phiên trên Chrome khi đó chỉ dùng trên web. Khi máy chủ đã hỗ trợ, đăng nhập và xác nhận trên trình duyệt hệ thống rồi trở lại app. Chỉ xác nhận nếu vừa yêu cầu trên máy này. Không nhúng Google OAuth trong WebView. Không cần cho Google secret vào app.

## Build trên Windows

Tại thư mục gốc cài dependency của web để có Next và sharp. Sau đó chạy:

```powershell
pnpm --dir mobile install --frozen-lockfile
pnpm mobile:build
```

[Script](build.ps1) dùng JDK 17, SDK 36, Build Tools 36.0.0, NDK 27.1.12297006 và CMake 3.22.1 trong `%LOCALAPPDATA%\KineHSK\tools`. Expo SDK 54.0.38, React Native 0.81.5, React 19.1.0 trong workspace pnpm riêng, dùng đúng bộ thư viện của template SDK 54. Gradle 8.14.3, Hermes. Phiên bản Android trong [app.json](app.json). Tăng versionCode khi phát hành bản sau. Chỉ đưa tệp APK phát hành đã xác minh trong thư mục public vào Git. Giữ thư mục build, mã sinh tự động và khóa ký ngoài Git. Không sửa trực tiếp tệp trong android của Expo.

Chữ ký dùng lại khóa riêng của chủ dự án, lưu ngoài repo theo [hướng dẫn bảo vệ khóa](../android/README.md). Cần giữ khóa và mật khẩu để nâng cấp tại chỗ. Không in hay đưa bí mật vào ứng dụng. Không dùng EAS Build. Bản thường trỏ đến https://kine-hsk.vercel.app qua HTTPS.

## Đưa bản mới lên web

Tăng `versionCode` và phiên bản trong [app.json](app.json), build rồi kiểm thử trên Android. Từ thư mục gốc, chạy `pnpm mobile:prepare-download` để kiểm tra chứng chỉ, mã gói và máy chủ. Lệnh xuất [APK công khai](../public/downloads/KineHSK-Mobile.apk) và [thông tin phiên bản](../src/lib/android-release.json). Luôn cập nhật hai tệp cùng nhau. Sau khi triển khai, tải lại từ [đường dẫn chính thức](https://kine-hsk.vercel.app/downloads/KineHSK-Mobile.apk) và so SHA-256. Mỗi lượt tải dùng băng thông của dự án Vercel.

## Kiểm tra

- Tạo tài nguyên bằng `node assets.cjs` trong mobile trước khi chạy `pnpm typecheck` lần đầu. Chạy từ gốc `pnpm exec eslint --config mobile/eslint.config.mjs mobile/App.tsx mobile/index.ts mobile/src` và các lệnh kiểm thử web hiện có.
- Riêng máy ảo kiểm thử x86_64 có thể chạy `powershell.exe -NoProfile -File mobile/build.ps1 -Emulator`. Dùng `adb reverse tcp:3100 tcp:3100` cho máy ảo riêng và Next.js trên localhost cổng 3100 với DB test. Chỉ APK thử nội bộ trỏ về localhost cho phép HTTP. Không cài bản LocalTest lên điện thoại.
- Xem [báo cáo](../docs/TEST_REPORT.md), [ảnh](../docs/screenshots/README.md), [nguồn và giấy phép](../docs/THIRD_PARTY_NOTICES.md). Không kèm nội dung đề thi hoặc khóa đáp án trong APK.
