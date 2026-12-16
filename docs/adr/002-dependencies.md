# ADR 002 · Thư viện đã chọn

Đã kiểm tra thông tin npm, engine, peer và license để chọn các gói bổ sung trước khi cài. Kiểm tra lại phiên bản bằng package.json của các gói đã cài và pnpm-lock.yaml. Bảng ghi phạm vi kiểm tra tích hợp theo nhóm, không phải chứng nhận riêng của từng API. Kết quả và giới hạn đo trong [nhật ký](../TEST_REPORT.md).

| Gói | Bản | License khai báo | Mục đích | Phương án khác | Kiểm tra |
|---|---|---|---|---|---|
| next | 16.5.1 | MIT | App Router và giao diện tương tác | Pages Router | build, E2E |
| react | 19.3.1 | MIT | App Router và giao diện tương tác | Pages Router | build, E2E |
| react-dom | 19.3.1 | MIT | App Router và giao diện tương tác | Pages Router | build, E2E |
| @auth/prisma-adapter | 2.11.3 | ISC | Đăng nhập, phiên có thể thu hồi và băm mật khẩu | Auth.js v4, scrypt | integration, E2E |
| @dnd-kit/core | 6.3.1 | MIT | Sắp thứ tự bằng chuột, cảm ứng và bàn phím | nút đổi chỗ | build, unit chấm thứ tự |
| @dnd-kit/sortable | 10.0.0 | MIT | Sắp thứ tự bằng chuột, cảm ứng và bàn phím | nút đổi chỗ | build, unit chấm thứ tự |
| @dnd-kit/utilities | 3.2.2 | MIT | Sắp thứ tự bằng chuột, cảm ứng và bàn phím | nút đổi chỗ | build, unit chấm thứ tự |
| @fontsource/be-vietnam-pro | 5.3.1 | OFL-1.1 | Đóng gói phông tiếng Việt và Hán tự | phông hệ thống | build, ảnh 25 màn |
| @fontsource-variable/noto-sans-sc | 5.3.2 | OFL-1.1 | Đóng gói phông tiếng Việt và Hán tự | phông hệ thống | build, ảnh 25 màn |
| @hookform/resolvers | 7.0.15 | MIT | Kiểm tra biểu mẫu và hợp đồng dữ liệu | Valibot, form gốc | unit, E2E |
| @node-rs/argon2 | 2.2.2 | MIT | Đăng nhập, phiên có thể thu hồi và băm mật khẩu | Auth.js v4, scrypt | integration, E2E |
| @prisma/adapter-pg | 7.10.1 | Apache-2.0 | Migration, kiểu truy vấn, giao dịch PostgreSQL | Drizzle | migration, integration |
| @prisma/client | 7.10.1 | Apache-2.0 | Migration, kiểu truy vấn, giao dịch PostgreSQL | Drizzle | migration, integration |
| @tanstack/react-query | 5.108.7 | MIT | Theo dõi yêu cầu cập nhật từ trình duyệt | SWR | E2E |
| @tanstack/react-table | 8.21.3 | MIT | Bảng duyệt, phân trang phía máy chủ | table HTML | E2E quản trị |
| @tiptap/core | 3.35.2 | MIT | Ghi chú có định dạng lưu dưới dạng JSON giới hạn | textarea | build, E2E quản trị |
| @tiptap/pm | 3.35.2 | MIT | Ghi chú có định dạng lưu dưới dạng JSON giới hạn | textarea | build, E2E quản trị |
| @tiptap/react | 3.35.2 | MIT | Ghi chú có định dạng lưu dưới dạng JSON giới hạn | textarea | build, E2E quản trị |
| @tiptap/starter-kit | 3.35.2 | MIT | Ghi chú có định dạng lưu dưới dạng JSON giới hạn | textarea | build, E2E quản trị |
| class-variance-authority | 0.7.1 | Apache-2.0 | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| clsx | 2.1.1 | MIT | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| cmdk | 1.1.1 | MIT | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| csv-parse | 7.0.3 | MIT | Đọc CSV có giới hạn và lỗi dòng | Papa Parse | integration nhập tệp |
| date-fns | 4.4.0 | MIT | Tính lịch học | Temporal | unit thời gian |
| dexie | 4.4.7 | Apache-2.0 | Hàng đợi và bài lưu trong IndexedDB | IndexedDB trực tiếp | E2E ngoại tuyến |
| dotenv | 18.0.10 | BSD-2-Clause | Đọc cấu hình cho script ngoài Next | node --env-file | seed, integration |
| hanzi-writer-data | 2.0.1 | SEE LICENSE IN ARPHICPL.TXT | Nét SVG theo thứ tự và luyện viết | Canvas tự viết | E2E nét 你 |
| hanzi-writer | 3.7.3 | MIT | Nét SVG theo thứ tự và luyện viết | Canvas tự viết | E2E nét 你 |
| lucide-react | 1.91.0 | ISC | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| motion | 15.0.2 | MIT | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| next-auth | 5.0.0-beta.32 | ISC | Đăng nhập, phiên có thể thu hồi và băm mật khẩu | Auth.js v4, scrypt | integration, E2E |
| next-themes | 0.4.6 | MIT | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| pg | 8.23.1 | MIT | Migration, kiểu truy vấn, giao dịch PostgreSQL | Drizzle | migration, integration |
| pino | 10.4.0 | MIT | Ghi lỗi theo requestId | console JSON | build máy chủ |
| pinyin-pro | 3.29.5 | MIT | Đổi dấu thành số khi nhập, đối chiếu âm tiết | bảng quy tắc tự viết | kiểm tra nhập và 465 mẫu |
| vosk-browser | 0.0.8 | Apache-2.0 | Nhận dạng Quan thoại trong worker, lấy thời gian từ để đo thanh trên thiết bị | nhận dạng đám mây | Chrome, model thật, không tải âm thanh lên |
| radix-ui | 1.8.4 | MIT | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| react-hook-form | 7.93.0 | MIT | Kiểm tra biểu mẫu và hợp đồng dữ liệu | Valibot, form gốc | unit, E2E |
| react-is | 19.3.1 | MIT | Hiển thị độ chính xác theo kỹ năng | SVG tự viết | E2E tiến độ |
| recharts | 3.11.3 | MIT | Hiển thị độ chính xác theo kỹ năng | SVG tự viết | E2E tiến độ |
| sanitize-html | 2.18.2 | MIT | Kiểm tra chuỗi biên tập trước khi lưu | DOMPurify | integration XSS |
| server-only | 0.0.1 | MIT | Phân tách mô-đun chỉ dùng ở server | quy ước đường dẫn | build |
| sonner | 2.0.8 | MIT | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| tailwind-merge | 3.7.3 | MIT | Thành phần shadcn, giao diện và phản hồi tương tác | HTML, CSS, SVG thủ công | typecheck, build UI |
| ts-fsrs | 5.4.2 | MIT | Ôn theo lịch sử, tính bốn dự báo | SM-2 | unit, integration, E2E |
| zod | 4.6.7 | MIT | Kiểm tra biểu mẫu và hợp đồng dữ liệu | Valibot, form gốc | unit, E2E |
| zustand | 5.1.0 | MIT | Trạng thái tạm trong lượt học | React Context | E2E |
| @tailwindcss/turbopack | 4.3.3 | MIT | Sinh CSS utility trong Turbopack | PostCSS | build |
| @types/node | 22.20.8 | MIT | Kiểu tĩnh TypeScript strict | JSDoc | typecheck |
| @types/react | 19.3.3 | MIT | Kiểu tĩnh TypeScript strict | JSDoc | typecheck |
| @types/react-dom | 19.3.0 | MIT | Kiểu tĩnh TypeScript strict | JSDoc | typecheck |
| eslint | 9.39.5 | MIT | Quy tắc React và Next | Biome | lint |
| eslint-config-next | 16.5.1 | MIT | Quy tắc React và Next | Biome | lint |
| tailwindcss | 4.3.3 | MIT | Sinh CSS utility trong Turbopack | PostCSS | build |
| typescript | 5.9.3 | Apache-2.0 | Kiểu tĩnh TypeScript strict | JSDoc | typecheck |
| @axe-core/playwright | 4.14.1 | MPL-2.0 | Kiểm thử Chromium, truy cập và ảnh | Cypress | E2E |
| @playwright/test | 1.66.0 | Apache-2.0 | Kiểm thử Chromium, truy cập và ảnh | Cypress | E2E |
| @testing-library/dom | 10.4.2 | MIT | Kiểm thử logic, DOM và tương tác | Jest | unit, integration |
| @testing-library/react | 16.3.3 | MIT | Kiểm thử logic, DOM và tương tác | Jest | unit, integration |
| @testing-library/user-event | 14.6.15 | MIT | Kiểm thử logic, DOM và tương tác | Jest | unit, integration |
| @types/pg | 8.23.1 | MIT | Kiểu tĩnh TypeScript strict | JSDoc | typecheck |
| @types/sanitize-html | 2.16.2 | MIT | Kiểu tĩnh TypeScript strict | JSDoc | typecheck |
| jsdom | 31.2.0 | MIT | Kiểm thử logic, DOM và tương tác | Jest | unit, integration |
| playwright-core | 1.66.0 | Apache-2.0 | Kiểm thử Chromium, truy cập và ảnh | Cypress | E2E |
| prettier | 3.10.2 | MIT | Định dạng nhất quán | Biome | format |
| prisma | 7.10.1 | Apache-2.0 | Migration, kiểu truy vấn, giao dịch PostgreSQL | Drizzle | migration, integration |
| tsx | 4.23.15 | MIT | Chạy seed và công cụ TypeScript | biên dịch tsc trước | seed, integration |
| vite | 7.3.8 | MIT | Kiểm thử logic, DOM và tương tác | Jest | unit, integration |
| vitest | 5.1.2 | MIT | Kiểm thử logic, DOM và tương tác | Jest | unit, integration |

### Quyết định triển khai

- Nhập mã 11 thành phần từ registry shadcn/ui chính thức vào src/components/ui. Giữ nguyên cấu hình CSS và pnpm hiện có khi tích hợp. Các phần tử cơ bản của shadcn dựa vào Radix. [Giấy phép MIT](../licenses/shadcn-ui.txt).
- Next 16.5.1 chạy App Router. Các trang cá nhân đọc phiên tại thời điểm yêu cầu. Tắt hai cờ cacheComponents và partialPrefetching có trong cấu hình khởi tạo. Tách gói native của Node khỏi bundle máy chủ. Dùng createTable với trạng thái theo trang vì hook useReactTable không phù hợp với memoization của React Compiler.
- pnpm strict phát hiện xung đột peer ở ESLint 10 trong cấu hình ban đầu với các plugin import, jsx-a11y và react. Khóa tạm 9.39.5 đã bị đánh dấu deprecated. Đánh giá lại khi nâng bộ lint. Không dùng --force hay bỏ kiểm tra peer.
- Prisma sinh client CommonJS để chạy cả với test runner của Playwright, tsx và Next. Migration được áp dụng trước khi tạo client. Không đưa client sinh ra hoặc tệp dữ liệu nét có thể phục hồi từ package đã khóa vào git.
- Ngoài npm, dùng Docker Compose và PostgreSQL 17-alpine, trình duyệt Chrome trên Windows hoặc Chromium do Playwright quản lý trên Linux. Không lấy dữ liệu qua dịch vụ tính phí. [Ollama](https://docs.ollama.com/api/generate) là tùy chọn riêng, không đóng gói model.
