"use client";

import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight, Copy, Eye } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AudioButton } from "@/features/lesson/audio";
import type { ReferencePage, ReferenceWord } from "@/server/services/cvdict";
import styles from "./reference.module.css";

export function CopyWord({ text }: { text: string }) {
  return (
    <button
      className="icon"
      aria-label="Sao chép"
      title={"Sao chép " + text}
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.success("Đã sao chép");
        } catch {
          toast.error("Trình duyệt chặn sao chép.");
        }
      }}
    >
      <Copy />
    </button>
  );
}

function ReferenceEntry({
  word,
  show,
}: {
  word: ReferenceWord;
  show: boolean;
}) {
  const [reveal, setReveal] = useState(false);
  return (
    <li className={styles.entry}>
      <div className={styles.term}>
        <span lang="zh-Hans">{word.simplified}</span>
        {show || reveal ? (
          <strong>{word.pinyin}</strong>
        ) : (
          <button
            className="textlink"
            type="button"
            onClick={() => setReveal(true)}
          >
            <Eye /> Pinyin
          </button>
        )}
      </div>
      <div className={styles.actions}>
        <AudioButton text={word.simplified} />
        <CopyWord text={word.simplified} />
      </div>
      <div className={styles.gloss}>
        <p>{word.meaningVi}</p>
        {word.traditional !== word.simplified && (
          <small>
            Phồn thể <span lang="zh-Hant">{word.traditional}</span>
          </small>
        )}
        {word.classifiers && <small>Lượng từ {word.classifiers}</small>}
      </div>
    </li>
  );
}

export function ReferenceResults({
  data,
  show,
  path,
  filters,
}: {
  data: ReferencePage;
  show: boolean;
  path: string;
  filters: Record<string, string>;
}) {
  if (data.unavailable)
    return (
      <div className="panel" role="status">
        <p>
          Chưa tải được từ điển mở. Bạn vẫn có thể tra các từ trong bài học.
        </p>
        <button
          className="textlink"
          type="button"
          onClick={() => location.reload()}
        >
          Thử lại
        </button>
      </div>
    );
  if (!data.items.length) return null;
  const href = (page: number) => {
    const query = new URLSearchParams(filters);
    if (page === 1) query.delete("refPage");
    else query.set("refPage", String(page));
    return path + "?" + query.toString() + "#tu-dien-mo";
  };
  return (
    <section
      id="tu-dien-mo"
      aria-label="Từ điển mở"
      className={"panel " + styles.results}
    >
      <header>
        <div className="between">
          <h2>
            <BookOpen size={21} /> Từ điển mở{" "}
            <span>{data.total.toLocaleString("vi-VN")}</span>
          </h2>
          <Link href="/sources#cvdict" className={styles.credit}>
            CVDICT · {data.source.author}
          </Link>
        </div>
        <p>
          Nghĩa tham khảo có sử dụng dịch máy. Từ trong mục này chỉ dùng để tra
          cứu.
        </p>
      </header>
      <ul>
        {data.items.map((word, i) => (
          <ReferenceEntry
            word={word}
            show={show}
            key={word.simplified + word.pinyin + i}
          />
        ))}
      </ul>
      {data.pages > 1 && (
        <nav aria-label="Phân trang từ điển mở" className="between">
          {data.page > 1 ? (
            <Link
              prefetch={false}
              className="btn outline"
              href={href(data.page - 1)}
            >
              <ChevronLeft />
              Trước
            </Link>
          ) : (
            <span />
          )}
          <small>
            Trang {data.page} / {data.pages}
          </small>
          {data.page < data.pages ? (
            <Link
              prefetch={false}
              className="btn outline"
              href={href(data.page + 1)}
            >
              Sau
              <ChevronRight />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}
