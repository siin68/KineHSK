import Link from "next/link";
import { Download } from "lucide-react";
import release from "@/lib/android-release.json";
import styles from "./android-download.module.css";

export const apk = "/downloads/KineHSK-Mobile.apk";
export const fileSize =
  (release.bytes / 1_000_000).toLocaleString("vi-VN", {
    maximumFractionDigits: 1,
  }) + " MB";

export function AndroidDownload({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? styles.compact : styles.actions}>
      <a className={styles.download} href={apk} download="KineHSK-Mobile.apk">
        <Download size={18} aria-hidden="true" />
        Tải app Android
        <span>APK · {fileSize}</span>
      </a>
      {!compact && (
        <Link className={styles.help} href="/android">
          Cách cài
        </Link>
      )}
    </div>
  );
}
