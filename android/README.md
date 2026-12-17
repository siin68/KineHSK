# KineHSK trên Android

Bản cài riêng cho điện thoại Android 7.0 trở lên (API 24). Biểu tượng KineHSK mở [Phòng học](https://kine-hsk.vercel.app/dashboard) bằng [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start) với trình duyệt trên thiết bị. Nên cập nhật Chrome trước khi dùng. Tài khoản, dữ liệu và xác thực Google dùng hệ thống web hiện tại. Kết nối Internet để đăng nhập, chấm bài và đồng bộ. Việc xem lại ngoại tuyến phụ thuộc vào dữ liệu đã tải trên thiết bị.

## Cài trên điện thoại

1. Chép **android/build/KineHSK.apk** qua USB vào thư mục Download trên điện thoại. Chỉ cần chép tệp APK.
2. Mở tệp bằng ứng dụng quản lý tệp. Nếu Android yêu cầu quyền cài ứng dụng từ nguồn này, chỉ cấp cho trình quản lý tệp bạn dùng rồi tắt lại sau khi cài. Giữ Play Protect hoạt động.
3. Mở KineHSK. Đăng nhập đúng tài khoản đã dùng trên web để học tiếp. Khi cập nhật bằng APK cùng chữ ký, chọn cập nhật ứng dụng hiện có.

## Build trên máy Windows hiện tại

Từ thư mục chứa `package.json` chạy `pnpm android:build`. Script [build.ps1](build.ps1) gọi Gradle Wrapper, tạo bản release, ký bằng apksigner và kiểm tra chữ ký cùng căn lề trước khi sao chép sang `android/build/KineHSK.apk`. Khi cập nhật phần Android, tăng `versionCode` và `versionName` trong [app/build.gradle](app/build.gradle). Thay đổi nội dung web trên cùng tên miền có hiệu lực sau khi cập nhật website.

- JDK 17 và Android SDK đặt trong `%LOCALAPPDATA%\KineHSK\tools`. Gradle dùng bộ nhớ đệm `%LOCALAPPDATA%\KineHSK\gradle`. Không cần cài Android Studio. Nếu chuyển môi trường, đặt JAVA_HOME và ANDROID_HOME cho JDK 17, Android SDK Platform 36, Build Tools 35.0.0 và Platform Tools. Xem [ma trận tương thích](https://developer.android.com/build/releases/agp-8-13-0-release-notes).
- Có thể mở thư mục `android` bằng Android Studio. Lệnh `gradlew.bat :app:assembleRelease` chỉ tạo bản chưa ký. Bản debug dùng khóa riêng nên có thể không cài đè được lên bản release.
- Giữ bí mật thư mục `%LOCALAPPDATA%\KineHSK\signing`. Mật khẩu của `KineHSK.p12` được bảo vệ bằng DPAPI gắn với hồ sơ Windows hiện tại. Chép riêng hai tệp sang máy khác không bảo đảm giải mã được. Trước khi cài lại Windows hoặc đổi máy cần sao lưu khóa và mật khẩu vào nơi an toàn trong lúc hồ sơ cũ còn hoạt động. Mất khóa có thể buộc phải gỡ ứng dụng cũ và cập nhật liên kết tin cậy. Trình build dừng nếu mất khóa hoặc chữ ký khác với tệp xác minh hiện có.
- Tệp công khai [assetlinks.json](../public/.well-known/assetlinks.json) chỉ chứa tên gói và vân tay chứng chỉ. Muốn ẩn thanh địa chỉ cần phục vụ tệp tại [đúng đường dẫn HTTPS](https://kine-hsk.vercel.app/.well-known/assetlinks.json) với HTTP 200, JSON và không chuyển hướng. Trước khi xác minh thành công, trình duyệt có thể hiện thanh địa chỉ. Khi đổi tên miền, cập nhật cả hai giá trị trong [strings.xml](app/src/main/res/values/strings.xml), vị trí tệp xác minh, cấu hình Google OAuth và build lại.
