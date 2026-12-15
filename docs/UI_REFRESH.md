# KineHSK · Giao diện và đăng nhập Google

Ngày 13/12/2026. Thay đổi theo yêu cầu chủ dự án. Dùng Next.js, Auth.js, Prisma, Lucide và bộ phông đã khóa trong dự án. Không cài thư viện, đổi schema hay sử dụng API trả phí.

## Các màn hình chính

- [Trang chủ](screenshots/ui-01-1440-light.jpg) có tranh Vạn Lý Trường Thành, thẻ từ nghe được, bốn nhóm học và bài mẫu. Nội dung thẻ lấy từ bài chào hỏi và số bài lấy từ danh mục đã công bố. Khi thiết bị thiếu giọng Quan thoại, nút nghe hiển thị thông báo.
- [Đăng nhập](screenshots/ui-02-1440-light.jpg) và [điện thoại](screenshots/ui-02-390-dark.jpg) dùng cùng biểu mẫu với đăng ký và khôi phục. Ảnh kiểm thử sử dụng OAuth client cục bộ. [Ảnh trạng thái thiếu cấu hình](screenshots/state-google-off.jpg) được chụp ở cổng 3000. Khi thiếu cấu hình, mục Google ghi **Chưa bật** và mở phần giải thích. Người dùng có thể chọn tài khoản email hoặc học thử.
- [Phòng học](screenshots/ui-04-1440-light.jpg) hiển thị bài dở, lịch bảy ngày, mục tiêu theo thời gian đã học và số từ. Trên máy tính, Ctrl K hoặc ⌘ K đưa con trỏ vào ô tra cứu. [Lộ trình](screenshots/ui-05-390-dark.jpg) có các nhóm chủ đề và trạng thái hoàn thành. Giao diện [làm bài](screenshots/ui-07-390-light.jpg) có nút chuyển sáng tối.
- Cách tính tiến độ, lịch ôn, điểm và phân quyền học liệu giữ nguyên. Màu nền giấy, chữ mực, điểm nhấn đỏ son dùng chung cho trang công khai, khu vực học, quản trị và trang ngoại tuyến. Tôn trọng tùy chọn giảm chuyển động của thiết bị.

## Bật Google trên máy cá nhân

1. Mở [Google Auth Platform](https://console.cloud.google.com/auth/clients), chọn dự án và cấu hình tên ứng dụng KineHSK cùng đối tượng sử dụng. Nếu dự án Google ở trạng thái thử nghiệm cho người ngoài tổ chức, thêm địa chỉ thử vào danh sách người dùng thử.
2. Tạo OAuth client loại **Web application**. Trong **Authorized redirect URIs** thêm chính xác `http://localhost:3000/api/auth/callback/google`. Dùng cùng hostname với `AUTH_URL`. Hướng dẫn [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) và [Auth.js Google](https://authjs.dev/getting-started/providers/google).
3. Đặt hai giá trị do Google cấp vào `.env.local` cùng thư mục với package.json. Giữ nguyên các thiết lập DB, `AUTH_SECRET` và `AUTH_URL` trong môi trường hiện có. Không đưa Client Secret vào chat, mã nguồn, biến `NEXT_PUBLIC_*` hay ảnh chụp.

```dotenv
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
```

4. Khởi động lại Next.js bằng `pnpm dev` và mở [đăng nhập](http://localhost:3000/login). Chọn **Tiếp tục với Google**. Nếu dùng cổng khác, đổi đồng thời URL gốc và địa chỉ chuyển hướng đã đăng ký. Kiểm tra lại trên trình duyệt sau khi thay đổi cấu hình.

## Quy tắc tài khoản

- Khóa định danh là cặp provider và Google `sub`. Chỉ chấp nhận email có `email_verified` bằng true. Auth.js xử lý luồng authorization code, state, PKCE và nonce. Phạm vi yêu cầu là openid, email và profile. Nút Google theo [hướng dẫn nhận diện](https://developers.google.com/identity/branding-guidelines).
- Tạo User, UserSettings và Account trong một giao dịch. Không lưu access token, ID token, refresh token hoặc ảnh Google. Phiên ứng dụng vẫn kiểm tra được và thu hồi được qua bảng Session.
- Nếu đã dùng mật khẩu với email đó, đăng nhập bằng mật khẩu rồi mở **Cài đặt → Đăng nhập Google** và chọn đúng địa chỉ. Email trùng khi chưa đăng nhập không đủ để liên kết. Khi liên kết thành công, các phiên cũ bị thu hồi.
- Tạo mới bằng Google khi đang học thử sẽ giữ cùng mã người học, cài đặt và dữ liệu đã lưu. Nếu Google đã gắn với người khác, ứng dụng từ chối chuyển hoặc gộp tiến độ tự động. Có thể lưu phiên khách vào tài khoản riêng trước khi đăng xuất.
- Tài khoản chỉ dùng Google khôi phục qua Google. Mã khôi phục nội bộ áp dụng cho tài khoản tạo bằng mật khẩu.

## Cách kiểm tra

Chạy `pnpm test:integration` và `pnpm build`, sau đó `pnpm test:e2e google.spec.ts`. [Kiểm thử DB](../tests/integration/google.test.ts) kiểm tra liên kết cùng email và yêu cầu đồng thời. [Playwright](../tests/e2e/google.spec.ts) chạy qua trình duyệt và callback thật của ứng dụng với [máy cấp danh tính cục bộ](../tests/e2e/oidc-server.mjs) chỉ nạp trong tiến trình test, cổng 3100, DB có đuôi `_test`. Khóa ký và bí mật thử tạo tại chỗ. Việc cấp quyền trên Google thật cần OAuth client của chủ dự án. [Kết quả và giới hạn](TEST_REPORT.md).

## Nguồn minh họa

Hai minh họa mới được tạo bằng ImageGen tích hợp, chế độ built-in. Không sử dụng hình làm nguồn học liệu. Các lời nhắc nguyên bản được lưu dưới đây.

### [Vạn Lý Trường Thành](../public/great-wall.png)

```text
Use case: illustration-story
Asset type: original panoramic hero illustration for a premium Mandarin learning site, artwork only. Very wide landscape 2.4:1 ratio.
A breathtaking contemporary Chinese ink-and-gouache poster of the Great Wall at sunrise. The hand-painted pale warm stone parapet with delicate crenellations starts from the lower right foreground, curves in a lyrical S above a deep sea of mist through pine-covered hills and climbs to a beautiful, prominent detailed Ming watchtower with a black tiled roof and red banners on the right at 75% across the composition. Smaller distant towers diminish along a meandering ridge towards the center. Set a single big, vivid vermilion circular rising sun in the misty ivory sky a little to the left of the main tower, around 62% width 36% height. Three elegant dark ink swallows sweeping through the open sky. A few finely painted twisting pine branches reach in from the far right. Scattered burnt orange and coral autumn leaves, Chinese blue-green shanshui mountain ranges, deep ink teal, layered blue haze and pools of white cloud. Contemporary fine woodcut contour detail with soft watercolor pigment, subtle paper texture, luminous clean warm ivory background. Masterful artisanal print, calm expansive and uplifting. High visual contrast in foreground, fresh and light in the sky. Intentional asymmetry. The LEFT 39 percent of the whole picture is empty warm near-white rice paper for website copy, with only extremely faint mountain wash along the very bottom. The beautiful detail and action concentrated to the right. Keep key architecture and sun fully within frame with room above and below. No text, no writing, no letters, no seals, no calligraphy, no borders, no people, no UI, no graphic elements, no mockups, no logos.
```

### [Bốn chủ đề](../public/topics.png)

```text
Use case: illustration-story
Asset type: one SQUARE transparent PNG illustration sprite sheet, 2 by 2 evenly spaced grid of FOUR entirely separate hand-painted illustrations for a Vietnamese Mandarin study platform. They will be cropped EXACTLY along the center vertical and horizontal axis of the canvas. Each object is complete, inset with clean transparent breathing room on all sides within its quadrant. All objects exactly same visual weight, centered perfectly at 25%,25% and 75%,25% and 25%,75% and 75%,75% in the square canvas. No shared elements or shadows. No lines or divisions. No background, transparent.
Style: Premium East Asian gouache and watercolor with delicate rich dark ink contour details and light sketch hatching on the objects. Contemporary artisanal editorial travel illustrations, highly legible silhouettes, colorful muted paint, cinematic, soft shadows under each still life, lively warm tones, slight isometric three quarter view.
Top left: two beautiful vermilion red traditional Chinese thread-bound books stacked neatly with a slim tasseled golden silk bookmark, a black tipped traditional bamboo calligraphy brush placed diagonally on top.
Top right: an elegant little mint jade-green Chinese teapot with curved spout and white magnolia pattern, one small handleless cup of tea, two tea leaves.
Bottom left: an open modern silver and navy blue laptop with a simple abstract blue chart on screen and a small blue notebook with a pen.
Bottom right: a golden yellow worker's safety hard hat resting against two precise steel gray machine cogwheels.
Absolutely no text, no lettering, no Chinese characters, no logos, no UI or card, no frame, no border, no labels. Keep four groups clearly isolated and clearly separated by the transparent background.
```
