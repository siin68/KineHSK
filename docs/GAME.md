# Thắp đèn Pinyin · UI26

Từ **Phòng học**, chọn **Thắp đèn Pinyin** ngay dưới phần ôn tập hoặc mở [/games/pinyin](http://localhost:3000/games/pinyin). Trên điện thoại, chạm **Mở menu** rồi chọn **Thắp đèn Pinyin** trong nhóm **Thực hành**. Màn kết quả bài học cũng có đường dẫn. Người mới có thể dùng phiên khách. Trò chơi cần kết nối tới máy chủ KineHSK.

## Chọn từ trong Sổ tay

1. Vào [Sổ tay](http://localhost:3000/notebook) và bấm **Chơi Pinyin**. Trong trò chơi cũng có thể bấm **Chọn từ trong Sổ tay**.
2. Chọn từ ở **Yêu thích**, **Cần sửa** (phát âm) hoặc **Gõ lại** (Pinyin). Có thể chuyển qua lại để kết hợp các nhóm. Cùng một mục từ chỉ được tính một lần. Các nhóm cần luyện ưu tiên từ sai nhiều, sau đó đến lỗi gần nhất.
3. Tìm chữ Hán, Pinyin hoặc nghĩa tiếng Việt. Ví dụ, gõ `nihao` để tìm 你好. **Chọn tất cả** chỉ áp dụng cho kết quả đang hiện. **Bỏ chọn hết** xóa lựa chọn ở cả ba mục. Mỗi bộ có từ 1 đến 500 từ.
4. Bấm **Vào trò chơi** rồi chọn thời gian và cách gõ. Đồng hồ bắt đầu khi bấm **Bắt đầu chơi**. Nếu có ván đang chạy, hoàn thành ván trước rồi bấm **Chơi bộ đã chọn**.
5. **Chơi lại** giữ bộ từ và xáo lại thứ tự. **Chọn lại từ trong Sổ tay** mở bộ hiện tại để chỉnh. Nếu bạn đã bỏ thích một từ hoặc sửa xong lỗi của từ được chọn từ mục Cần sửa, hãy cập nhật bộ trước ván tiếp theo.

Từ trong từ điển có gợi ý nghĩa. Với âm tiết chưa có mục từ tương ứng, trò chơi hiện chữ Hán và nhãn **Nhìn chữ**. Gõ đúng Pinyin không làm tăng chuỗi đọc đúng, không gỡ từ khỏi danh sách luyện phát âm và không cấp thẻ ôn. Điểm và kỷ lục vẫn tính theo thời gian và chế độ gõ.

## Gõ lại từ sai

- Ngay khi máy chủ nhận và chấm một lượt sai chữ, sai thanh hoặc bỏ qua, từ đó vào [Sổ tay → Gõ lại](http://localhost:3000/notebook?tab=typing). Thoát giữa ván vẫn giữ các lượt đã chấm. Từ chưa trả lời khi hết giờ không bị ghi lỗi.
- Ở màn hình kết quả, **Gõ lại** chọn riêng những từ còn cần luyện trong ván vừa chơi. **Chơi lại** chơi toàn bộ bộ từ đó. Trong Sổ tay, có thể lọc theo loại lỗi, tìm từ rồi bấm **Gõ lại** cho các từ đang hiện hoặc mở **Chơi Pinyin** để chọn thủ công. Mỗi ván có tối đa 500 từ tự chọn.
- Gõ đúng một lần ở bất kỳ ván nào sẽ đưa từ ra khỏi danh sách. Nếu sai thanh, cần gõ đúng cả thanh. Ví dụ với 你好 có thể gõ `ni3hao3` trên bàn phím Latin. Khi chọn từ có lỗi thanh ở mục Gõ lại, trò chơi gợi ý chế độ **Thêm số thanh**. Nếu chuyển về **Không dấu**, `nihao` vẫn được điểm nhưng chưa xóa lỗi thanh. Nhập đúng `ni3hao3` hoặc `nǐ hǎo` xử lý được lỗi này ở cả hai chế độ.
- Nếu mắc lỗi mới, từ xuất hiện trở lại. Các con số trên thẻ cho biết tổng số lượt sai hoặc bỏ qua tính từ khi bắt đầu chơi. Bộ lọc **Sai thanh** chỉ hiện những từ đang cần xác nhận thanh. Tiến độ gõ tách khỏi phần chấm giọng nói.
- Lịch sử cũ được khôi phục từ các lượt đã chấm. Do ứng dụng không lưu chuỗi đã gõ, với ván cũ chỉ lượt đúng trong chế độ yêu cầu thanh mới chứng minh đã sửa đúng thanh.

## Chơi bằng bàn phím Latin

Đọc nghĩa tiếng Việt và số âm tiết. Gõ câu trả lời rồi nhấn **Enter** hoặc chạm **Gửi**. Chữ Hán và Pinyin chuẩn xuất hiện sau khi trả lời. Màn kết quả có bộ lọc kèm số từ sai và bỏ qua, cách gõ, liên kết tra nghĩa và nút nghe lại. Nút **Nghe phát âm** trên thẻ học nhanh và loa cạnh từ trong kết quả phát [mẫu Quan thoại có sẵn](AUDIO.md). Nốt nhạc ở thanh trên chỉ điều khiển âm hiệu trò chơi, mặc định tắt.

Trên màn hình cảm ứng rộng đến 1024 px, [bàn phím Latin](../src/features/pinyin/keyboard.tsx) mở sẵn trong trò chơi. Chạm từng chữ, gõ liền các âm tiết. Chọn **Thêm số thanh** trước khi chơi để có hàng phím 1–5. Khi xoay ngang điện thoại, đề và bàn phím nằm cạnh nhau. Bạn có thể chọn **Dùng phím máy** hoặc **Bàn phím Latin** giữa lượt mà vẫn giữ phần đã gõ.

| Nghĩa | Chữ Hán | Cách đọc | Không dấu, mặc định | Thêm số thanh, tùy chọn |
|---|---|---|---|---|
| xin chào | 你好 | nǐ hǎo | `nihao` hoặc `ni hao` | `ni3hao3` |
| tôi | 我 | wǒ | `wo` | `wo3` |
| con gái | 女儿 | nǚ ér | `nver` | `nv3er2` |

- Không cần bộ gõ tiếng Trung. Nếu bộ gõ tiếng Việt tự thêm dấu, dùng **Bàn phím Latin** trong trò chơi. Gõ `v` hoặc `u:` cho ü. Dấu cách, dấu nháy phân âm và chữ hoa không ảnh hưởng. Thanh nhẹ có thể thêm 5 hoặc để trống. Cả hai chế độ nhận Pinyin có dấu chuẩn. Nếu người học chủ động ghi thanh sai, trò chơi nhắc xem lại thanh.
- Chọn 30, 60 hoặc 120 giây. Mặc định lượt đầu 60 giây. Mỗi nghĩa xuất hiện tối đa một lần trong lượt. Khi hết từ hoặc hết giờ, hệ thống chốt điểm. Rời trang vẫn tính giờ. Mở lại trong hạn để tiếp tục.
- Từ đầu đúng được 10 điểm. Mỗi từ đúng liên tiếp tăng thêm 2 điểm, tối đa 20 điểm một từ. Sai hoặc bỏ qua ngắt chuỗi. Kỷ lục cá nhân tách theo thời lượng và chế độ. Từ chưa tới lượt không tính là trả lời sai.

## Bộ từ và tiến độ

Chế độ **Từ đã học** dùng nghĩa đã xuất bản từ đúng phiên bản bài người học đã nộp, thẻ đã thực sự ôn và thẻ đã xác nhận qua học nhanh. Lưu từ, xem bài hoặc thêm thẻ vào hàng chờ chưa đủ điều kiện cho chế độ này. Hoàn tác ôn làm mất nguồn ôn tương ứng. Có thể chơi ngay với bộ tự chọn từ Sổ tay kể cả khi chưa hoàn thành bài nào. Máy chủ chốt bộ từ khi bắt đầu nên thay đổi chỉ có hiệu lực ở lượt mới.

Nếu chưa có từ, học nhanh năm thẻ đầu của bài Chào hỏi hoặc chọn bài trong lộ trình. Học nhanh yêu cầu xem và xác nhận từng thẻ, chỉ ghi nhận bộ thẻ khi bấm hoàn tất. Cả trò chơi và học nhanh đều tách khỏi điểm bài học, chuỗi ngày và lịch FSRS. Hiện không có bảng xếp hạng công khai.

Các thẻ dùng lại [học liệu KineHSK 2026.12.2 và phạm vi thẩm định](DATA_SOURCES.md). Kiểm thử kỹ thuật trên 270 mục trong 27 bài. Không suy ra độ phủ HSK hoặc chất lượng ngữ âm từ việc kiểm tra chuỗi nhập.

## Cài đặt và kiểm thử

Trên cơ sở dữ liệu đã có từ bản trước, chạy `pnpm db:migrate` để thêm bảng PinyinRound và tạo lại Prisma Client rồi khởi động lại Next.js. Không cần xóa dữ liệu hoặc cài thêm package. Xem [kiến trúc](ARCHITECTURE.md), [kiểm thử cách gõ](../tests/unit/pinyin.test.ts), [kiểm thử máy chủ](../tests/integration/pinyin.test.ts), [kiểm thử trình duyệt](../tests/e2e/pinyin.spec.ts) và [kết quả](TEST_REPORT.md).

## Minh họa

[Nền đêm hội đèn lồng](../public/lantern-night.png) được tạo riêng cho KineHSK bằng ImageGen tích hợp, chế độ built-in, ngày 15/12/2026. SHA-256 `0FB1EC66497CC69F489486B3A646F792C8E35139D464668BF4D3C36F524A2920`. Đèn lồng tiền cảnh được vẽ bằng SVG và chuyển động bằng CSS, có hỗ trợ giảm chuyển động. Ứng dụng không gọi API tạo ảnh khi chạy.

<details>
<summary>Prompt tạo ảnh nền</summary>

```text
Use case: stylized-concept
Asset type: Original enchanting panoramic 2:1 game background for a Mandarin typing game at a Chinese Lantern Festival. Artwork only, no UI. Wide view from a stone terrace over an ancient water town on a tranquil night. Premium hand-painted East Asian animation background, textured gouache, painterly atmospheric perspective, cinematic light, elegant crisp silhouettes, fine warm ink outlines. Luminous midnight indigo sky, layered blue and turquoise mountains glowing on the horizon, hundreds of tiny faraway golden specks and a handful of distinctly orange, softly glowing airborne paper sky lanterns shaped like miniature inverted tapered hot-air balloons. A beautiful ivory yellow full moon with a few wispy gold clouds at the UPPER RIGHT at 76 percent across, 25 percent down. On the far RIGHT a beautifully crafted three-storey Chinese pagoda with warm gold windows on an island, lit red hanging lanterns under the eaves. On the LEFT foreground a curving traditional Chinese tiled roof with red lanterns and branches of dark cherry blossoms frame the far edge. Along the very bottom, a winding river with golden light reflections between quaint little houses, a stone arch bridge and a little wooden boat. Rich visual detail primarily at the lateral edges. Leave the center 45 percent mostly open and very calm, with deep dark blue night sky for future overlaid gameplay. Beautifully luminous, dreamlike, muted saturated blues, shimmering gold accents, spectacularly lovely. Absolutely no letters, numbers, calligraphy, text, signs, UI, panels, human characters, logos, no dominant lantern or object in the center. Full bleed.
```

</details>
