"use client";
import { useState } from "react";
import { api, message } from "@/lib/client";
import { AudioButton } from "@/features/lesson/audio";
type Exercise = { text: string; translationVi: string; focus: string };
export function Translation({
  id,
  exercise,
}: {
  id: string;
  exercise: Exercise;
}) {
  const [reverse, flip] = useState(false),
    [draft, write] = useState(""),
    [visible, reveal] = useState(false),
    [result, set] = useState("");
  const { text, translationVi, focus } = exercise;
  function reset() {
    write("");
    reveal(false);
    set("");
  }
  return (
    <section className="panel stack">
      <div className="between">
        <h2>Luyện dịch</h2>
        <button
          className="btn outline"
          onClick={() => {
            if (draft && !confirm("Đổi chiều và xóa bản dịch đang viết?"))
              return;
            flip(!reverse);
            reset();
          }}
        >
          {reverse ? "Việt → Trung" : "Trung → Việt"} · Đổi chiều
        </button>
      </div>
      <p lang={reverse ? "vi" : "zh"} className="text-xl">
        {reverse ? translationVi : text}
      </p>
      {!reverse && <AudioButton full text={text} />}
      <label>
        Bản dịch của bạn
        <textarea
          rows={4}
          value={draft}
          onChange={(e) => write(e.target.value)}
          maxLength={2000}
        />
      </label>
      <small>
        Bản nháp ở trên thiết bị đến khi rời bài. KineHSK chỉ lưu mức tự đánh
        giá.
      </small>
      {!visible ? (
        <button
          className="btn"
          disabled={!draft.trim()}
          onClick={() => reveal(true)}
        >
          Đối chiếu bản dịch
        </button>
      ) : (
        <>
          <strong>Bản dịch tham khảo</strong>
          <p lang={reverse ? "zh" : "vi"}>{reverse ? text : translationVi}</p>
          {reverse && <AudioButton full text={text} />}
          <p>{focus}</p>
          <small>
            Kiểm tra chủ thể, quan hệ giữa các vế, từ khóa và sắc thái. Có thể
            có nhiều cách dịch đúng.
          </small>
          <div className="rail">
            {["Cần dịch lại", "Đúng ý chính", "Diễn đạt tự nhiên"].map(
              (label) => (
                <button
                  key={label}
                  onClick={async () => {
                    try {
                      await api("me/events", {
                        type: "translate",
                        subject: id,
                        detail: (reverse ? "vi-zh " : "zh-vi ") + label,
                        requestId: crypto.randomUUID(),
                      });
                      set("Đã lưu tự đánh giá · " + label);
                    } catch (e) {
                      set(message(e));
                    }
                  }}
                >
                  {label}
                </button>
              ),
            )}
          </div>
          {result && <p role="status">{result}</p>}
          <button className="textlink" onClick={reset}>
            Viết lại
          </button>
        </>
      )}
    </section>
  );
}
