# Ảnh nghiệm thu

## Tải ứng dụng Android · 17/12/2026

[Trang chủ 390 px](download-home.jpg) và [hướng dẫn cài ở chế độ tối](download-android.jpg). Tạo lại với `KINE_DOWNLOAD_IMAGES=1` khi chạy [Playwright cho Android](../../tests/e2e/android.spec.ts) trên bản build mới. Ảnh bảng viết trên trang cài đặt lấy từ [APK bản ký](mobile-ink.jpg).

## React Native + Expo · 17/12/2026

[Đăng nhập trên APK HTTPS](mobile-login.jpg). Bản này dùng tên miền công khai của KineHSK. Trên bản cuối, tắt mạng để [vẽ bốn nét](mobile-ink.jpg), [tra từ chứa 口](mobile-lookup.jpg), [chọn lộ trình](mobile-road.jpg) và [xem câu mẫu](mobile-phrases.jpg).

Máy ảo Android 14, bản thử trỏ về máy chủ thử nghiệm. Xem [Hôm nay](mobile-home.jpg), [lật mặt Pinyin và lưu từ](mobile-lesson.jpg), [trả lời đúng trong giao diện tối](mobile-quiz.jpg), [học tiếp ở câu 2](mobile-resume.jpg) và [gõ Pinyin từ Sổ tay](mobile-pinyin.jpg). Ảnh chụp trước các chỉnh sửa nhỏ về nhãn, vị trí cuộn và nút bị vô hiệu hóa.

## KineHSK cho Android · 17/12/2026

[APK release trên máy ảo Android 14](android-emulator.jpg) mở website công khai, hiển thị thanh địa chỉ khi chưa xác minh tên miền. [Trang đăng nhập cục bộ trên Chrome mô phỏng 390 × 844](android-login.jpg) dùng cho kiểm thử luồng khách. Hai ảnh chụp trước khi đăng nhập.

## Tra chữ viết tay và từ điển mở · 17/12/2026

Viết [水 bằng chuột ở 1440 px](dictionary-ink-desktop.jpg) và 口 bằng cảm ứng mô phỏng ở [390 px](dictionary-ink-mobile.jpg) và [320 px](dictionary-ink-small.jpg). Bảng viết hiển thị số nét và tối đa 12 gợi ý. Chọn từng chữ để ghép rồi bấm **Tra từ**.

Kết quả [tra `tu lanh` trên máy tính](dictionary-lookup-desktop.jpg) và tra phồn thể 圖書館 trên điện thoại ở [390 px](dictionary-lookup-mobile.jpg) và [320 px](dictionary-lookup-small.jpg). Chạy `pnpm build`, đặt `$env:KINE_DICTIONARY_IMAGES="1"` rồi chạy `pnpm test:e2e dictionary.spec.ts` để tạo lại bằng Chrome với DB thử nghiệm riêng.

## Nút thao tác và màn học · 17/12/2026

[Phòng học trên máy tính](polish-dashboard-desktop.jpg) và thẻ từ “你好” ở [1440 px, nền sáng](polish-lesson-desktop.jpg) và [390 px, nền tối](polish-lesson-mobile.jpg). [Thư viện từ vựng](polish-vocabulary-mobile.jpg) đặt nút tìm cạnh ô nhập, bộ lọc bên dưới và nút nghe, lưu cạnh từng từ.

Trong bài tập ở [1440 px](polish-exercise-desktop.jpg) và [390 px](polish-exercise-mobile.jpg), màu nhấn cho biết lựa chọn hiện tại trước khi chấm. Pinyin vẫn ẩn cho đến khi người học lật chữ. Trong [bài thi có giờ](polish-exam-mobile.jpg), câu đầu có cả dấu đã trả lời và cờ xem lại, vẫn hiển thị sau khi tải lại.

Chụp lại bằng `$env:KINE_UI_IMAGES="1"` và `pnpm test:e2e interaction.spec.ts learning.spec.ts` sau khi build, với PostgreSQL thử nghiệm riêng.

## Ẩn và hiện điều hướng · 16/12/2026

Ở 1440 px, so sánh [menu mở](sidebar-open.jpg) và [menu ẩn](sidebar-hidden.jpg) trên cùng trang Lộ trình. [Màn hình 1024 px](sidebar-tablet.jpg) dùng nền sáng. Ở 390 px, mở [menu ☰](mobile-menu.jpg) để ẩn hay hiện lối tắt. [Phòng học khi ẩn lối tắt](mobile-shortcuts-hidden.jpg) vẫn có nút ☰ ở góc trên trái.

## Gõ lại từ sai · 16/12/2026

[Kết quả ván](pinyin-set-result.jpg) và [Sổ tay nền tối](pinyin-set-mistakes.jpg) ở 390 px. [Ba loại lỗi trên desktop](pinyin-set-mistakes-wide.jpg) ở 1280 px và [chọn riêng một lỗi thanh](pinyin-set-mistakes-pick.jpg) ở 320 px. Dữ liệu từ [kịch bản chơi trên Chrome](../../tests/e2e/notebook-game.spec.ts) với phiên học thử riêng.

## Chọn từ chơi Pinyin · 16/12/2026

Chọn hai [từ yêu thích ở 390 px](pinyin-set-favorites.jpg), thêm một [từ cần sửa ở 320 px](pinyin-set-speech.jpg) rồi vào [màn hình chọn thời gian ở 1280 px](pinyin-set-lobby.jpg). Danh sách có một từ trùng giữa hai nguồn. [Kịch bản Chrome](../../tests/e2e/notebook-game.spec.ts) kiểm tra đủ ba từ sau hai ván liên tiếp, đổi bộ và chơi với số thanh.

## Sổ tay · 16/12/2026

Chrome ở 390 px với thẻ [Yêu thích](notebook-favorites.jpg) nền sáng, danh sách [Cần sửa lọc theo lỗi âm](notebook-queue.jpg) và [luyện 你 trong câu](notebook-sentence.jpg) nền tối. Kết quả đến từ luồng chấm MP3 của bài trên DB thử nghiệm riêng.

Trong cùng kịch bản, [màn hình 1440 px](notebook-wide.jpg) có 妈 với một lượt đúng. Sau khi luyện thêm một lần, [màn hình 320 px](notebook-fixed.jpg) hiển thị từ này trong Đã sửa.

## Chấm phát âm · 16/12/2026

[Đối chiếu hai âm khác câu mẫu](pronunciation-word.jpg) ở 390 px và [gợi ý sửa thanh khi đọc 妈](pronunciation-tone.jpg) ở 320 px, nền tối. Bài thử Chrome phát MP3 có sẵn qua luồng micro mô phỏng và chạy Vosk cục bộ.

## Nhớ từ, nói câu · 16/12/2026

- [Nghe mẫu ở 390 px](memory-listen.jpg), [điền từ ở 320 px](memory-recall.jpg), [nói trước khi lật mẫu](memory-speak.jpg) và [đối chiếu khi đã xin gợi ý](memory-compare.jpg).
- [Vận dụng có khung câu](memory-apply.jpg) và [kết quả kèm lịch ôn](memory-summary.jpg) ở 1280 px. Ảnh từ tài khoản thử cục bộ.

## Học vượt · 16/12/2026

- [Nút trong bài đang làm](advance-entry.jpg), [quy tắc](advance-preview.jpg), [câu hỏi khi đã sai hai lần](advance-question.jpg), [thử lại](advance-retry.jpg) và [qua chặng](advance-passed.jpg).
- [Đề tích lũy HSK 1 và 2](advance-hsk-wide.jpg) và [bốn chặng Nhà máy ở 320 px](advance-factory-320.jpg). Ảnh dùng tài khoản thử, không chứa dữ liệu người học thật.

## Học theo mục tiêu · 16/12/2026

- Chọn ba mục tiêu trên [máy tính](plan-setup-wide.jpg), [điện thoại 390 px](plan-setup-mobile.jpg) và [màn hình 320 px](plan-setup-small.jpg).
- Phòng học ở [chế độ sáng](plan-home-wide.jpg), [chế độ tối](plan-home-mobile.jpg) và [danh sách các mục tiêu](plan-paths-wide.jpg).
- [Thẻ sau khi hiện chữ](plan-recall-mobile.jpg) và [đối chiếu câu trả lời sai](plan-result-mobile.jpg). Bài kiểm thử cố ý chọn một đáp án sai rồi bỏ qua các câu còn lại.

## Bộ ảnh các đợt trước

Các hàng khớp mã màn hình trong [TASKS](../TASKS.md). Bộ ảnh chụp Chrome trên Windows, 1440 × 960 và 390 × 844. Màu theo chế độ hệ điều hành mô phỏng.

| UI | Màn hình | Desktop sáng | Desktop tối | Mobile sáng | Mobile tối |
|---|---|---|---|---|---|
|01|Trang chủ|[Xem](ui-01-1440-light.jpg)|[Xem](ui-01-1440-dark.jpg)|[Xem](ui-01-390-light.jpg)|[Xem](ui-01-390-dark.jpg)|
|02|Đăng nhập|[Xem](ui-02-1440-light.jpg)|[Xem](ui-02-1440-dark.jpg)|[Xem](ui-02-390-light.jpg)|[Xem](ui-02-390-dark.jpg)|
|03|Thiết lập|[Xem](ui-03-1440-light.jpg)|[Xem](ui-03-1440-dark.jpg)|[Xem](ui-03-390-light.jpg)|[Xem](ui-03-390-dark.jpg)|
|04|Hôm nay|[Xem](ui-04-1440-light.jpg)|[Xem](ui-04-1440-dark.jpg)|[Xem](ui-04-390-light.jpg)|[Xem](ui-04-390-dark.jpg)|
|05|Lộ trình|[Xem](ui-05-1440-light.jpg)|[Xem](ui-05-1440-dark.jpg)|[Xem](ui-05-390-light.jpg)|[Xem](ui-05-390-dark.jpg)|
|06|Bài học|[Xem](ui-06-1440-light.jpg)|[Xem](ui-06-1440-dark.jpg)|[Xem](ui-06-390-light.jpg)|[Xem](ui-06-390-dark.jpg)|
|07|Làm bài|[Xem](ui-07-1440-light.jpg)|[Xem](ui-07-1440-dark.jpg)|[Xem](ui-07-390-light.jpg)|[Xem](ui-07-390-dark.jpg)|
|08|Kết quả|[Xem](ui-08-1440-light.jpg)|[Xem](ui-08-1440-dark.jpg)|[Xem](ui-08-390-light.jpg)|[Xem](ui-08-390-dark.jpg)|
|09|Từ vựng|[Xem](ui-09-1440-light.jpg)|[Xem](ui-09-1440-dark.jpg)|[Xem](ui-09-390-light.jpg)|[Xem](ui-09-390-dark.jpg)|
|10|Nghĩa từ|[Xem](ui-10-1440-light.jpg)|[Xem](ui-10-1440-dark.jpg)|[Xem](ui-10-390-light.jpg)|[Xem](ui-10-390-dark.jpg)|
|11|Chữ Hán|[Xem](ui-11-1440-light.jpg)|[Xem](ui-11-1440-dark.jpg)|[Xem](ui-11-390-light.jpg)|[Xem](ui-11-390-dark.jpg)|
|12|Chi tiết chữ|[Xem](ui-12-1440-light.jpg)|[Xem](ui-12-1440-dark.jpg)|[Xem](ui-12-390-light.jpg)|[Xem](ui-12-390-dark.jpg)|
|13|Luyện viết|[Xem](ui-13-1440-light.jpg)|[Xem](ui-13-1440-dark.jpg)|[Xem](ui-13-390-light.jpg)|[Xem](ui-13-390-dark.jpg)|
|14|Ôn tập|[Xem](ui-14-1440-light.jpg)|[Xem](ui-14-1440-dark.jpg)|[Xem](ui-14-390-light.jpg)|[Xem](ui-14-390-dark.jpg)|
|15|Từ điển|[Xem](ui-15-1440-light.jpg)|[Xem](ui-15-1440-dark.jpg)|[Xem](ui-15-390-light.jpg)|[Xem](ui-15-390-dark.jpg)|
|16|Sổ tay|[Xem](ui-16-1440-light.jpg)|[Xem](ui-16-1440-dark.jpg)|[Xem](ui-16-390-light.jpg)|[Xem](ui-16-390-dark.jpg)|
|17|Luyện nghe|[Xem](ui-17-1440-light.jpg)|[Xem](ui-17-1440-dark.jpg)|[Xem](ui-17-390-light.jpg)|[Xem](ui-17-390-dark.jpg)|
|18|Luyện nói|[Xem](ui-18-1440-light.jpg)|[Xem](ui-18-1440-dark.jpg)|[Xem](ui-18-390-light.jpg)|[Xem](ui-18-390-dark.jpg)|
|19|Đọc hiểu|[Xem](ui-19-1440-light.jpg)|[Xem](ui-19-1440-dark.jpg)|[Xem](ui-19-390-light.jpg)|[Xem](ui-19-390-dark.jpg)|
|20|Hội thoại|[Xem](ui-20-1440-light.jpg)|[Xem](ui-20-1440-dark.jpg)|[Xem](ui-20-390-light.jpg)|[Xem](ui-20-390-dark.jpg)|
|21|Thi thử|[Xem](ui-21-1440-light.jpg)|[Xem](ui-21-1440-dark.jpg)|[Xem](ui-21-390-light.jpg)|[Xem](ui-21-390-dark.jpg)|
|22|Tiến độ|[Xem](ui-22-1440-light.jpg)|[Xem](ui-22-1440-dark.jpg)|[Xem](ui-22-390-light.jpg)|[Xem](ui-22-390-dark.jpg)|
|23|Cài đặt|[Xem](ui-23-1440-light.jpg)|[Xem](ui-23-1440-dark.jpg)|[Xem](ui-23-390-light.jpg)|[Xem](ui-23-390-dark.jpg)|
|24|Quản trị|[Xem](ui-24-1440-light.jpg)|[Xem](ui-24-1440-dark.jpg)|[Xem](ui-24-390-light.jpg)|[Xem](ui-24-390-dark.jpg)|
|25|Nhập học liệu|[Xem](ui-25-1440-light.jpg)|[Xem](ui-25-1440-dark.jpg)|[Xem](ui-25-390-light.jpg)|[Xem](ui-25-390-dark.jpg)|
|26|Thắp đèn Pinyin|[Xem](ui-26-1440-light.jpg)|[Xem](ui-26-1440-dark.jpg)|[Xem](ui-26-390-light.jpg)|[Xem](ui-26-390-dark.jpg)|

## Trạng thái bổ sung

- [Menu cảm ứng ở Phòng học](mobile-menu.jpg) và [bàn phím không dấu](game-pad-latin.jpg). Bàn phím thêm số thanh trên [điện thoại nhỏ](game-pad-320.jpg), [điện thoại nền tối](game-pad-390.jpg), [điện thoại ngang](game-pad-667.jpg) và [máy tính bảng](game-pad-768.jpg).
- [Đang nghe 我 ở thẻ 2/5](game-audio.jpg) khi trình duyệt không có Web Speech.
- [Thắp đèn Pinyin](../GAME.md) gồm [người mới](game-empty.jpg), [học nhanh](game-study.jpg), [đang chơi](game-play.jpg), [màn hình hẹp](game-mobile.jpg), [gõ Latin ở 360 × 420](game-touch.jpg) và [kết quả](game-result.jpg).
- [Đang xử lý](state-login-pending.jpg) và [đăng nhập sai](state-login-invalid.jpg).
- [Google chưa cấu hình](state-google-off.jpg) chụp trên localhost khi chưa có khóa. Các ảnh đăng nhập ở bảng trên dùng OAuth client trong môi trường thử nghiệm.
- [Sổ tay trống](state-empty-notebook.jpg) và [chưa có thẻ](state-empty-review.jpg).
- [Từ chối micro](state-microphone-denied.jpg) và [tín hiệu thử 200 Hz](state-pitch.jpg).
- [Gửi đáp án khi mất mạng](state-sync-offline.jpg) và [đọc bài ngoại tuyến](state-offline-library.jpg).
