# Học liệu và nguồn · 17/12/2026

## Phạm vi sử dụng

### Từ điển mở và nhận dạng chữ viết tay · 17/12/2026

[CVDICT 1.0.1 của Phong Phan](https://github.com/ph0ngp/CVDICT/tree/c379d909e308343a247e51619f7839a2060a271c) dựa trên [CC-CEDICT của MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), CEDICT © 1997, 1998 Paul Andrew Denisowski. Bản dịch có hỗ trợ AI. Dữ liệu đã chuyển đổi được chia sẻ theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Xem [phiên bản, nguồn và SHA-256](../content/cvdict/manifest.json). Dữ liệu này chỉ dùng để tra cứu, không nhập vào WordSense, bài học hay đề thi. Codex kiểm tra kỹ thuật, chưa có người thẩm định độc lập cho toàn bộ bản dịch.

Tệp gốc ngày 02/12/2024 ghi 122.591 mục ở tiêu đề. Đếm thực tế có 122.597 dòng dữ liệu và 119.044 dạng giản thể riêng biệt. [Script đóng gói](../scripts/pack-cvdict.ts) kiểm tra SHA-256 nguồn, sửa cặp ngoặc thừa ở 澳洲广播电台, đổi Pinyin số sang dấu, chuyển tham chiếu về dạng giản thể, tách lượng từ, lập chỉ mục và nén. Giữ các âm khác nhau và nghĩa đồng âm. Có thể chạy lại bằng `pnpm exec tsx scripts/pack-cvdict.ts` hoặc truyền đường dẫn tệp CVDICT.u8 đã tải làm đối số đầu. Bản đóng gói đi cùng ứng dụng, không tải từ GitHub khi triển khai hoặc tra từ.

[Mẫu viết tay](../public/handwriting-v1.bin) dùng đường giữa của 9.574 chữ trong hanzi-writer-data 2.0.1 từ [Make Me a Hanzi](https://github.com/skishore/makemeahanzi), © 1999 Arphic Technology. Ngày 17/12/2026, KineHSK lấy 8 điểm cách đều dọc mỗi nét, đổi trục dọc và lượng tử hóa tọa độ trên lưới 16 × 16. Tệp có thông báo thay đổi ở đầu, phân phối lại theo [Arphic Public License](../public/ARPHICPL.TXT), không kèm bảo hành. Tạo lại bằng `pnpm exec tsx scripts/pack-handwriting.ts`. Kích thước 949.056 byte, SHA-256 `60d6584cf2d637579ace8c03b1fb34b06f1d4ddcdf7874c7fc4912ee667f3c3f`. Một số dạng hình khối được KineHSK dựng thêm trong thuật toán để hỗ trợ cách nhấc bút khác nhau. Số chữ có mẫu và số mục từ là hai thước đo khác nhau.

### Nhận dạng giọng nói · 16/12/2026

[Vosk small CN 0.22](https://alphacephei.com/vosk/models) do Alpha Cephei phân phối theo Apache-2.0. ZIP gốc có SHA-256 `3af8b0e7e0f835ae9d414ce5df580237a3cfb08d586c9fbbb0f7ff29ad5b14ba`. [Script đóng gói](../scripts/pack-mandarin-asr.py) giữ nguyên nội dung tệp, thay thư mục gốc và chuẩn hóa siêu dữ liệu cho WebAssembly. Tệp tar.gz 43.890.423 byte trong repo có SHA-256 `7ce29fab8769515dc679a88f4a26347c0e9dc500ea0d0bb7237937bfcd21af8e`. Xem [thông báo nguồn](../public/speech/NOTICE.txt) và [giấy phép](../public/speech/LICENSE.txt). Codex kiểm tra kỹ thuật bằng bộ MP3 hiện có, chưa có giáo viên thẩm định kết quả trên người học. Không bổ sung giọng thật của người dùng làm dữ liệu huấn luyện.

### Học liệu

[Nhớ từ, nói câu](MEMORY.md) sử dụng 270 mục từ trong 27 bài, câu đã gắn với từng nghĩa và tệp âm thanh có sẵn. Bổ sung 81 tình huống, khung câu giản thể có chỗ trống, Pinyin và hướng dẫn tiếng Việt tự biên soạn cho KineHSK với hỗ trợ AI. Nguồn tự sở hữu KineHSK. Codex kiểm tra kỹ thuật, chưa có giáo viên độc lập thẩm định. Khung câu chỉ dùng để gợi ý trong lượt vận dụng. Không thêm từ vào danh mục HSK hoặc thay đổi trạng thái duyệt trong DB.

Đợt bổ sung 15/12/2026 có [tệp phát âm tổng hợp](AUDIO.md) cho bộ bài có sẵn. MP3 từ cedict-tts theo CC0 1.0 và các mẫu tổng hợp cục bộ bằng Kokoro v1.1-zh. Không thay đổi trạng thái thẩm định của học liệu.

Nghĩa tiếng Việt, mục tiêu, ngữ pháp, hội thoại, câu hỏi và đáp án là nội dung tự biên soạn cho KineHSK với hỗ trợ AI. Reviewer kỹ thuật là Codex. Chưa có xác nhận sư phạm của giáo viên độc lập. Trạng thái PUBLISHED trong DB biểu thị nội dung có thể học trên bản cục bộ. Đây không phải chứng nhận chuẩn HSK hoặc phê duyệt phát hành thương mại. Không thu thập từ khóa học trả phí. Không dùng bài thi thật, dịch tự động hàng loạt hoặc corpus chưa rõ giấy phép.

| Thành phần | Bản và nguồn | SHA-256 của đầu vào |
|---|---|---|
| Tình huống và khung câu | [KineHSK 2026.12.16.1](../content/speaking.json) | A9FC9B88542F9246CA45B010B2EE0F436E7B7A5F2D5000D13906823A6266E28D |
| Bài, nghĩa, câu hỏi | [KineHSK 2026.12.2](../content/lessons.json), lời giải tạo theo [quy tắc](../prisma/questions.ts) | 6571EB64691F76C94AD204D6FF3A9BC66C9EB678740F41D78E32EDB9666005BC |
| Câu bổ sung cho 96 nghĩa | [KineHSK 2026.12.3](../content/usage.json) | FD4803914BE603721980CFA961905AA4D615EA2458FFDED86E58D66B3B066006 |
| Ba đoạn đọc, dịch và lập luận | [KineHSK 2026.12.3](../content/academic.json) | C1460C590AC7C1AE23E92C17A5205EC3BBFD82CA905EB2C9DA903D9544715F9B |
| HSK 3.0 | [Chinese Tests Service](https://www.chinesetest.cn/HSK), [đề cương 2025-11](https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf) | D8B6646599BC9A0C9616A4CB06D4B37461F8792F70A3171016D00FCD8EDA09AD |
| HSK 2.0 | [HSK 2015](https://old.chinesetest.cn/userfiles/file/HSK/HSK-2015.xlsx), [trang tải](https://old.chinesetest.cn/godownload.do) | 7E3C8CAC7F8C2BE9C0F8B48ED155DB234D065B1D874BB98BDC8B845E7A70C76C |
| Cách đọc và chữ phồn thể | [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), [bản MDBG](https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz), CC BY-SA 4.0 | 70C9E123CFE25A98D64971D780D65D2A7221F3F2B818282465BC75EEFB61081D |
| Bộ thủ | [Unihan 17](https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip), kRSUnicode, Unicode License v3 | F7A48B2B545ACFAA77B2D607AE28747404CE02BAEFEE16396C5D2D7A8EF34B5E |
| Chuyển chỉ số bộ thủ | [CJKRadicals 17](https://www.unicode.org/Public/17.0.0/ucd/CJKRadicals.txt), Unicode License v3 | 826F83BE25CD18FB8A5015A514704504E1982E840EA14D058BF583E1CC620C83 |
| Kết quả bộ thủ | [radicals.json](../content/radicals.json) | 0789D44BE91FA87FB71CC00C0021EEDA823530273CCAF00BBA2F8745BC57C24F |

Gói [hanzi-writer-data 2.0.1](https://github.com/chanind/hanzi-writer-data) có integrity trong pnpm-lock.yaml. Seed chọn tệp cho chữ có mặt trong bài và tự phục vụ từ public/strokes/2.0.1. Dữ liệu nét nguyên bản theo Arphic Public License. Xem [thông báo](THIRD_PARTY_NOTICES.md). Gói pinyin-pro hỗ trợ chuẩn hóa dữ liệu nhập. Dấu thanh trong bài gõ và biến thể chữ do đáp án quy định. Không tính TTS là tệp âm thanh đã duyệt.

## Độ phủ trên DB khởi tạo

Đối chiếu chữ viết của từ trong từng nguồn. Chỉ lưu liên hệ cấp với các mục từ có trong KineHSK. Không đóng gói bảng, tài liệu hoặc đề thi của đơn vị tổ chức. Một chữ viết trùng giữa hai chuẩn có thể ở hai cấp khác nhau. Đây là liên hệ ở cấp mục từ, chưa xác minh từng nghĩa với từng yêu cầu thi.

| Chuẩn | 1 | 2 | 3 | 4 | 5 | 6 | 7–9 | Có cấp | Chưa gắn cấp |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [3.0](../content/manifests/hsk-2025-11.json) |103|14|36|39|38|14|5|249|21|
| [2.0](../content/manifests/legacy.json) |86|23|32|32|47|9|—|229|41|

Lộ trình HSK có 12 bài, đời sống 3, phát âm 1, chữ Hán 1, văn phòng 2 và nhà máy 8. Mỗi bài gồm 10 từ, một hội thoại và 12 bài tập. Bài HSK tự soạn nhóm theo cấp cao nhất của từ mới đã đối chiếu. F01–F08 lần lượt học tuyển dụng, ca làm, khu vực và vật liệu, tiến độ, chất lượng, yêu cầu hỗ trợ, giao nhận và phỏng vấn. Các tình huống chỉ luyện ngôn ngữ. Mỗi cấp vẫn cần bổ sung mục tiêu và kiểm định tiếp.

Chạy `pnpm data:coverage` để thống kê trên DB hiện hành. Bản khởi tạo có 270/270 nghĩa có ví dụ và có đủ nét cho chữ giản thể. Có 195 câu riêng biệt, 343 chữ có nét, 324 câu hỏi và 27 hội thoại. Hai đề 20 câu và 12 câu đánh giá đầu vào lấy từ câu hỏi đã có. Ba đoạn dịch dài không cộng lặp vào số ví dụ. Có 0 tệp audio đã thu. Trạng thái cần duyệt trong DB chỉ tính bản nháp nhập thêm. Ngưỡng số lượng đã đạt, cổng duyệt độc lập vẫn mở.

## Nhập tệp và kiểm định

1. Xác minh quyền sử dụng, ghi công, nguồn HTTPS và revision. Đầu vào UTF-8 tối đa 1,5 MB, tối đa 2.000 nghĩa. CSV cần simplified, pinyin, meaningVi, pos, tag, có thể thêm traditional. JSON là mảng hoặc đối tượng gồm schemaVersion bằng 1, sourceKey, standardVersion và records. Mỗi record có thể chứa senses và examples. Xem [schema](../src/server/services/imports.ts).
2. Dùng /admin/imports hoặc CLI. Lệnh dưới dùng các biến PowerShell của người vận hành. Phải có quyền ở DB. Dry-run lưu bản gốc, checksum, nguồn, lô staging và lỗi từng dòng. Nó không tạo từ công khai.
3. Sửa lỗi ánh xạ. Soát preview, trường trùng, Pinyin đa âm, nghĩa tiếng Việt và ví dụ. Cùng giản thể, phồn thể, cách đọc và nghĩa được bỏ qua khi nhập lại. Lô đã đóng không tự mở lại.
4. ADMIN commit tạo nháp. EDITOR biên tập, người khác có quyền duyệt và ADMIN xuất bản. Rollback chỉ lưu trữ lô chưa bị phiên bản bài nào tham chiếu. Giữ lịch sử và audit. Các lượt làm đã mở dùng phiên bản gốc.

```powershell
pnpm data:import --dry-run --actor $email --file $file --source $url --revision $revision --license $license --attribution $credit
pnpm data:import --batch-id $batchId --actor $email
pnpm data:import --batch-id $batchId --actor $email --rollback
```

Các giấy phép nhập học liệu hiện được phép chọn là CC0-1.0, CC-BY-4.0 và nội dung tự sở hữu KineHSK. Khai báo license không tự xác minh tư cách sử dụng. CVDICT được phân phối riêng cho tính năng tra cứu. Chưa tích hợp Tatoeba.
