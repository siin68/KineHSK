"use client";
import { useState } from "react";
import { api, message } from "@/lib/client";
export function Tutor({ slug, choices }: { slug: string; choices: string[] }) {
  const [index, select] = useState(0),
    [pending, wait] = useState(false),
    [text, set] = useState(""),
    [error, err] = useState("");
  return (
    <section className="panel stack">
      <h3>Trợ giảng AI cục bộ</h3>
      <small>
        Chỉ gửi câu mẫu và nghĩa Việt đến mô hình cục bộ. Gợi ý do AI tạo có thể
        chưa chính xác.
      </small>
      <label>
        Chọn câu
        <select
          disabled={pending}
          value={index}
          onChange={(e) => {
            select(Number(e.target.value));
            set("");
            err("");
          }}
        >
          {choices.map((s, i) => (
            <option key={i} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <button
        className="btn alt"
        disabled={pending}
        onClick={async () => {
          wait(true);
          err("");
          set("");
          try {
            const r = await api<{ explanation: string }>("tutor", {
              lesson: slug,
              index,
            });
            set(r.explanation);
          } catch (e) {
            err(message(e));
          } finally {
            wait(false);
          }
        }}
      >
        {pending ? "Đang giải thích…" : "Giải thích ngữ pháp"}
      </button>
      {text && <p role="status">AI · {text}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
