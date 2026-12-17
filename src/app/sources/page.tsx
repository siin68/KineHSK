import { connection } from "next/server";
import { Heading } from "@/components/common";
import { coverage } from "@/server/services/catalog";
import cvdict from "../../../content/cvdict/manifest.json";
export default async function Sources() {
  await connection();
  const c = await coverage();
  return (
    <main className="wrap section stack">
      <Heading title="Nguồn học liệu" back="/" />
      <p>
        KineHSK tự biên soạn với sự hỗ trợ của AI. Các bài đã qua kiểm tra dữ
        liệu và đối chiếu từ vựng, chưa có thẩm định độc lập của giáo viên. Vui
        lòng báo lỗi ở trang chi tiết từ.
      </p>
      <div className="panel stack">
        <h2>Phạm vi hiện có</h2>
        <p>
          {c.words} nghĩa từ · {c.lessons} bài · {c.examples} câu ví dụ ·{" "}
          {c.questions} câu hỏi · {c.chars} chữ có nét · {c.dialogues} hội
          thoại.
        </p>
        <p>
          Cấp từ theo mục từ trong{" "}
          <a className="textlink" href="https://www.chinesetest.cn/HSK">
            đề cương HSK 3.0 tháng 11/2025
          </a>
          . Bộ từ HSK 2.0 có đối chiếu riêng với{" "}
          <a
            className="textlink"
            href="https://old.chinesetest.cn/godownload.do"
          >
            danh sách năm 2015
          </a>
          . Đây là bài luyện tự soạn, chưa bao phủ toàn bộ cấp độ. Cấp của
          chuyên đề công việc được tách riêng.
        </p>
        <p>
          Đối chiếu cách đọc và chữ phồn thể với{" "}
          <a
            className="textlink"
            href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict"
          >
            CC-CEDICT · MDBG
          </a>{" "}
          (
          <a
            className="textlink"
            href="https://creativecommons.org/licenses/by-sa/4.0/"
          >
            CC BY-SA 4.0
          </a>
          ). Phần dữ liệu chữ phồn thể đã chọn lọc được chia sẻ theo cùng giấy
          phép. Dữ liệu bộ thủ Unihan 17 theo{" "}
          <a className="textlink" href="/UNICODE.txt">
            Unicode License v3
          </a>
          .
        </p>
        <p>
          Nét chữ Hanzi Writer Data 2.0.1 từ Make Me a Hanzi, © 1999 Arphic
          Technology.{" "}
          <a className="textlink" href="/ARPHICPL.TXT">
            Arphic Public License
          </a>
          .
        </p>
        <p>
          Các mẫu phát âm tổng hợp có sẵn dùng{" "}
          <a
            className="textlink"
            href="https://github.com/cjhoward/cedict-tts/tree/0155512096a645dd0cfbd88f8d135648c7beb286"
          >
            cedict-tts của Christopher J. Howard
          </a>{" "}
          (MP3 theo CC0 1.0) và{" "}
          <a
            className="textlink"
            href="https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh"
          >
            Kokoro v1.1-zh
          </a>{" "}
          (mô hình Apache 2.0). Bạn có thể chọn giọng của thiết bị trong Cài
          đặt. Giọng tổng hợp có thể đọc sai chữ đa âm. KineHSK không tải bản
          ghi âm của bạn lên máy chủ.
        </p>
      </div>
      <section className="panel stack" id="cvdict">
        <h2>Tra cứu mở rộng và viết tay</h2>
        <p>
          <a
            className="textlink"
            href={"https://github.com/ph0ngp/CVDICT/tree/" + cvdict.revision}
          >
            CVDICT {cvdict.version} · {cvdict.author}
          </a>{" "}
          có {cvdict.entries.toLocaleString("vi-VN")} mục tra cứu. Tác giả dùng
          AI để dịch phần lớn nghĩa từ{" "}
          <a className="textlink" href={cvdict.origin}>
            {cvdict.derivedFrom}
          </a>
          . Bản dịch có thể sai và chưa được KineHSK thẩm định độc lập.
        </p>
        <p>
          {cvdict.changes} Dữ liệu từ điển đã xử lý được chia sẻ theo{" "}
          <a className="textlink" href={cvdict.licenseUrl}>
            {cvdict.license}
          </a>
          . Các mục này nằm ngoài số liệu học tập và đề thi.
        </p>
        <p>
          KineHSK nhận dạng nét viết ngay trên thiết bị. Ngày 17/12/2026,
          KineHSK lấy mẫu và lượng tử hóa đường giữa nét của 9.574 chữ từ Hanzi
          Writer Data 2.0.1, Make Me a Hanzi, © 1999 Arphic Technology.{" "}
          <a className="textlink" href="/handwriting-v1.bin" download>
            Tải bộ mẫu nét
          </a>{" "}
          để dùng và phân phối lại theo{" "}
          <a className="textlink" href="/ARPHICPL.TXT">
            Arphic Public License
          </a>
          . Dữ liệu được cung cấp không kèm bảo hành.
        </p>
      </section>
    </main>
  );
}
