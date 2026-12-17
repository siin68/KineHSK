import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Download, Smartphone, ChevronDown } from "lucide-react";
import { Brand } from "@/components/common";
import { ThemeToggle } from "@/components/providers";
import { apk, fileSize } from "@/components/android-download";
import release from "@/lib/android-release.json";
import inkPreview from "../../../docs/screenshots/mobile-ink.jpg";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Tải ứng dụng Android",
  description:
    "Cài KineHSK Mobile trên Android để học từ vựng, tra chữ viết tay và nghe mẫu ngoại tuyến.",
};
export default function AndroidPage() {
  return (
    <div className={styles.page}>
      <header className="wrap between">
        <Brand />
        <ThemeToggle />
      </header>
      <main className={styles.main}>
        <section className={styles.intro}>
          <div className={styles.tag}>
            <Smartphone size={17} /> Android 7.0 trở lên
          </div>
          <h1>KineHSK Mobile</h1>
          <p>
            Lật thẻ, nghe mẫu và tra chữ bằng nét viết. Bạn có thể mở 27 bài học
            ngay cả khi không có mạng.
          </p>
          <a href={apk} download="KineHSK-Mobile.apk" className="btn">
            <Download />
            Tải APK cho Android
          </a>
          <p className={styles.meta}>
            Phiên bản {release.version} · {fileSize} · Tệp đã ký
          </p>
          <h2>Cài trên điện thoại</h2>
          <ol>
            <li>
              Mở trang này bằng trình duyệt trên điện thoại Android và bấm{" "}
              <b>Tải APK cho Android</b>.
            </li>
            <li>
              Mở <b>KineHSK-Mobile.apk</b> trong mục Tệp đã tải xuống. Nếu
              Android hỏi quyền, chỉ cho phép ứng dụng đang mở tệp cài đặt từ
              nguồn này.
            </li>
            <li>
              Chọn <b>Cài đặt</b>, rồi <b>Mở</b>. Đăng nhập bằng tài khoản
              KineHSK đang dùng trên web để học tiếp.
            </li>
          </ol>
          <p className={styles.note}>
            Giữ Play Protect hoạt động. Sau khi cài, bạn có thể tắt lại quyền
            cài ứng dụng từ nguồn này.
          </p>
          <details className={styles.verify}>
            <summary>
              Kiểm tra tệp tải về <ChevronDown size={18} />
            </summary>
            <p>Mã SHA-256 của KineHSK-Mobile.apk</p>
            <code>{release.sha256}</code>
          </details>
          <Link className="textlink" href="/dashboard">
            Học trên web
          </Link>
        </section>
        <aside className={styles.preview} aria-label="Ảnh ứng dụng Android">
          <Image
            alt=""
            src="/song-li.png"
            fill
            sizes="(max-width: 800px) 100vw, 440px"
            className={styles.bg}
          />
          <Image
            alt="Bảng viết chữ Hán gợi ý chữ 口 sau bốn nét trong KineHSK Mobile"
            src={inkPreview}
            className={styles.phone}
            sizes="255px"
            preload
          />
        </aside>
      </main>
    </div>
  );
}
