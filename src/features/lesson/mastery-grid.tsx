"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./mastery-grid.module.css";

export type GridWord = {
  id: string;
  simplified: string;
  pinyin: string;
  meaningVi: string;
  track: string;
  status: "new" | "seen" | "mastered";
};

const FILTERS: [string, string][] = [
  ["all", "Tất cả"],
  ["hsk", "HSK"],
  ["daily", "Đời sống"],
  ["office", "Văn phòng"],
  ["factory", "Nhà máy"],
  ["foundation", "Nền tảng"],
];

export function MasteryGrid({ words }: { words: GridWord[] }) {
  const [filter, setFilter] = useState("all");

  const filtered = words.filter((w) => {
    if (filter === "all") return true;
    if (filter === "foundation") {
      return w.track === "pinyin" || w.track === "hanzi";
    }
    return w.track === filter;
  });

  const masteredCount = filtered.filter((w) => w.status === "mastered").length;
  const seenCount = filtered.filter((w) => w.status === "seen").length;

  return (
    <section
      className={"panel " + styles.wrap}
      aria-label="Bản đồ phủ xanh từ vựng"
    >
      <div className="between">
        <div>
          <h2>Bản đồ phủ xanh vốn từ</h2>
          <small>
            Nhớ vững {masteredCount} · Đã gặp {seenCount} · Tổng{" "}
            {filtered.length} từ. Bấm vào từng ô để xem chi tiết.
          </small>
        </div>
      </div>

      <div className="rail" role="group" aria-label="Lọc bản đồ từ vựng">
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={filter === key ? "active" : ""}
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={styles.legend}>
        <span>
          <i className={styles.dot} style={{ background: "var(--mint)" }} />
          Nhớ vững ({masteredCount})
        </span>
        <span>
          <i className={styles.dot} style={{ background: "var(--sand)" }} />
          Đã gặp trong bài ({seenCount})
        </span>
        <span>
          <i className={styles.dot} style={{ background: "var(--muted)" }} />
          Chưa học ({Math.max(0, filtered.length - masteredCount - seenCount)})
        </span>
      </div>

      <div className={styles.grid}>
        {filtered.map((w) => (
          <Link
            key={w.id}
            href={"/words/" + encodeURIComponent(w.id)}
            className={styles.cell}
            data-level={w.status}
            title={`${w.simplified} (${w.pinyin}) · ${w.meaningVi}`}
            lang="zh-Hans"
          >
            {w.simplified}
          </Link>
        ))}
      </div>
    </section>
  );
}
