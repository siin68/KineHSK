"use client";
import { useState } from "react";
import type { JSONContent } from "@tiptap/core";
import { z } from "zod";
import { lessonBody, keySchema, phrase, prompt } from "@/features/lesson/model";
import { api, message } from "@/lib/client";
import { useRouter } from "next/navigation";

const question = z.object({
  promptJson: prompt,
  answerJson: keySchema,
  explanation: z.string(),
});
const display = z.object({
  title: z.string().optional(),
  objectives: z.string().optional(),
  simplified: z.string().optional(),
  pinyin: z.string().optional(),
  meaningVi: z.string().optional(),
  examples: z.array(phrase).optional(),
  body: lessonBody.optional(),
  exercises: z.array(question).optional(),
});

export function Preview({
  data,
  notes,
}: {
  data: string;
  notes?: JSONContent;
}) {
  let raw: unknown;
  try {
    raw = JSON.parse(data);
  } catch {
    return <p role="alert">JSON chưa đúng cú pháp.</p>;
  }
  const value = display.safeParse(raw),
    single = question.safeParse(raw);
  if (!value.success)
    return (
      <p role="alert">
        Kiểm tra các trường{" "}
        {value.error.issues.map((e) => e.path.join(".")).join(", ")}
      </p>
    );
  const v = value.data,
    questions = single.success ? [single.data] : (v.exercises ?? []);
  return (
    <details>
      <summary>Xem bố cục và đáp án</summary>
      <section className="stack mb-4">
        <h2>
          {v.title ||
            v.simplified ||
            single.data?.promptJson.question ||
            "Chưa có tiêu đề"}
        </h2>
        {v.pinyin && (
          <strong>
            {v.pinyin} · {v.meaningVi}
          </strong>
        )}
        {v.objectives && <p>{v.objectives}</p>}
        {v.body && <p>{v.body.grammar}</p>}
        {(v.body?.examples ?? v.examples ?? []).map((x, n) => (
          <div key={n}>
            <h3 lang="zh">{x.text}</h3>
            {x.pinyin}
            <p>{x.translationVi}</p>
          </div>
        ))}
        {questions.map(({ promptJson: p, answerJson: k, explanation }, i) => (
          <div className="panel stack" key={i}>
            <h3>
              {i + 1}. {p.question}
            </h3>
            <span>{p.cue}</span>
            {"options" in p && (
              <div className="row">
                {p.options.map((o) => (
                  <span key={o.id} className="chip">
                    {o.label}
                  </span>
                ))}
              </div>
            )}
            <strong>{k.display}</strong>
            <small>{explanation}</small>
          </div>
        ))}
        {notes?.content && (
          <aside>
            <strong>Ghi chú biên tập</strong>
            {notes.content.map((p, i) => (
              <p key={i}>{p.content?.map((t) => t.text).join("")}</p>
            ))}
          </aside>
        )}
      </section>
    </details>
  );
}

export function RoleForm() {
  const [pending, wait] = useState(false),
    [result, set] = useState("");
  const router = useRouter();
  return (
    <details>
      <summary>Phân quyền tài khoản</summary>
      <form
        className="panel stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const email = f.get("email"),
            role = f.get("role");
          if (
            !confirm(
              "Đổi quyền của " +
                email +
                " thành " +
                role +
                " và đăng xuất tài khoản đó?",
            )
          )
            return;
          set("");
          wait(true);
          try {
            await api("admin/roles", { email, role }, "PATCH");
            set("Đã cập nhật quyền.");
            router.refresh();
          } catch (e) {
            set(message(e));
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Email đã đăng ký
          <input required type="email" name="email" />
        </label>
        <label>
          Vai trò
          <select name="role">
            <option value="LEARNER">Người học</option>
            <option value="EDITOR">Biên tập</option>
            <option value="REVIEWER">Kiểm duyệt</option>
            <option value="ADMIN">Quản trị</option>
          </select>
        </label>
        <button className="btn" disabled={pending}>
          Cập nhật quyền
        </button>
        {result && <p role="status">{result}</p>}
      </form>
    </details>
  );
}
