"use client";
import type HanziWriter from "hanzi-writer";
import { useState, useRef, useEffect } from "react";
import { api, notify } from "@/lib/client";
import { toast } from "sonner";
import { Play, RotateCcw } from "lucide-react";
export function Writer({
  char,
  source,
  count,
}: {
  char: string;
  source: string | null;
  count: number | null;
}) {
  const box = useRef<HTMLDivElement>(null),
    writer = useRef<HanziWriter | null>(null);
  const [speed, speedTo] = useState(1),
    [mode, setMode] = useState("Xem"),
    [cycle, reset] = useState(0);
  const [status, setStatus] = useState("loading"),
    [mistakes, miss] = useState(0),
    [stroke, setStroke] = useState(0);
  useEffect(() => {
    if (!source || !box.current) return;
    const target = box.current,
      controller = new AbortController();
    async function setup() {
      try {
        const [{ default: Writer }, res] = await Promise.all([
          import("hanzi-writer"),
          fetch(source!, { signal: controller.signal }),
        ]);
        if (!res.ok) throw Error();
        const data = await res.json();
        if (controller.signal.aborted) return;
        const w = Writer.create(target, char, {
          width: 260,
          height: 260,
          padding: 15,
          strokeColor: "#105e56",
          outlineColor: "#cfdbda",
          highlightColor: "#d97924",
          drawingColor: "#103e42",
          showOutline: mode !== "Viết",
          showCharacter: mode === "Xem",
          strokeAnimationSpeed: speed,
          delayBetweenStrokes: 240,
          charDataLoader: () => data,
        });
        writer.current = w;
        setStatus("ready");
        miss(0);
        setStroke(0);
        if (mode !== "Xem")
          void w.quiz({
            showHintAfterMisses: 3,
            onMistake: (r) => miss(r.totalMistakes),
            onCorrectStroke: (r) => setStroke(r.strokeNum + 1),
            onComplete: (r) => {
              if (controller.signal.aborted) return;
              setStatus("done");
              void api("me/events", {
                type: "write",
                subject: char,
                detail: String(r.totalMistakes),
                requestId: crypto.randomUUID(),
              }).catch(notify);
            },
          });
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }
    void setup();
    return () => {
      controller.abort();
      writer.current?.cancelQuiz();
      void writer.current?.pauseAnimation();
      writer.current = null;
      target.replaceChildren();
    };
  }, [source, char, mode, cycle, speed]);
  if (!source || !count)
    return (
      <p>Chữ này chưa có dữ liệu nét. Bạn vẫn có thể xem các từ bên dưới.</p>
    );
  return (
    <section className="panel stack items-center">
      <div className="rail">
        {["Xem", "Tô theo", "Viết"].map((m) => (
          <button
            className={mode === m ? "active" : ""}
            key={m}
            onClick={() => setMode(m)}
          >
            {m}
          </button>
        ))}
      </div>
      <div
        ref={box}
        className="writer"
        role="group"
        aria-label={"Khung luyện viết " + char}
      />
      {status === "loading" && <span>Đang tải nét…</span>}
      {status === "error" && (
        <p role="alert">Chưa tải được nét. Hãy nhấn Đặt lại.</p>
      )}
      {status === "done" && (
        <strong role="status">Đã viết đúng thứ tự nét!</strong>
      )}
      <small>
        {stroke} / {count} nét · {mistakes} lần sai
      </small>
      <div className="row justify-center">
        {mode === "Xem" ? (
          <>
            <button
              className="btn"
              onClick={() => {
                setStroke(0);
                void writer.current?.animateCharacter({
                  onComplete: (r) => {
                    if (!r.canceled) setStroke(count);
                  },
                });
              }}
            >
              <Play />
              Phát
            </button>
            <button
              className="btn alt"
              onClick={async () => {
                const w = writer.current;
                if (!w) return;
                const i = stroke % count;
                if (!i) await w.hideCharacter({ duration: 0 });
                await w.animateStroke(i);
                setStroke(i + 1);
              }}
            >
              Từng nét
            </button>
            <select
              aria-label="Tốc độ viết"
              value={speed}
              onChange={(e) => speedTo(Number(e.target.value))}
            >
              {[0.5, 1, 1.5, 2].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </>
        ) : (
          <button
            className="btn"
            disabled={stroke >= count}
            onClick={() => writer.current?.highlightStroke(stroke)}
          >
            Gợi ý
          </button>
        )}
        <button className="btn outline" onClick={() => reset((n) => n + 1)}>
          <RotateCcw />
          Đặt lại
        </button>
      </div>
    </section>
  );
}
export function MarkHard({
  char,
  initial,
}: {
  char: string;
  initial: boolean;
}) {
  const [hard, set] = useState(initial);
  return (
    <button
      className="btn alt"
      onClick={async () => {
        try {
          await api("me/events", {
            type: "hard",
            subject: char,
            detail: String(!hard),
            requestId: crypto.randomUUID(),
          });
          set(!hard);
          toast.success("Đã cập nhật chữ khó");
        } catch (e) {
          notify(e);
        }
      }}
    >
      {hard ? "Bỏ đánh dấu khó" : "Đánh dấu khó"}
    </button>
  );
}
