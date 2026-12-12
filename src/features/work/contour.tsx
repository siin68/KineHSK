"use client";
import { useState } from "react";
import { pitchContour } from "./pitch";
export function Contour({ url }: { url: string }) {
  const [hz, set] = useState<(number | null)[]>([]),
    [error, err] = useState(""),
    [busy, wait] = useState(false);
  const voiced = hz.filter((x) => x !== null),
    lo = Math.min(...voiced),
    hi = Math.max(...voiced);
  async function measure() {
    wait(true);
    err("");
    try {
      const context = new AudioContext();
      try {
        const buffer = await context.decodeAudioData(
          await (await fetch(url)).arrayBuffer(),
        );
        const points = pitchContour(
          buffer.getChannelData(0),
          buffer.sampleRate,
        );
        if (!points.some((x) => x !== null))
          err("Chưa nhận ra cao độ. Hãy nói gần micro hơn và giảm tiếng ồn.");
        set(points);
      } finally {
        await context.close();
      }
    } catch {
      err("Trình duyệt chưa phân tích được tệp này. Bạn vẫn có thể nghe lại.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <button className="btn alt" disabled={busy} onClick={measure}>
        {busy ? "Đang phân tích…" : "Xem đường cao độ"}
      </button>
      {error && <p role="alert">{error}</p>}
      {voiced.length > 0 && (
        <figure className="panel stack">
          <strong>
            Cao độ ước tính · {lo}–{hi} Hz
          </strong>
          <svg
            role="img"
            aria-label={
              "Diễn biến cao độ từ đầu tới cuối bản ghi, khoảng từ " +
              lo +
              " đến " +
              hi +
              " Hz"
            }
            viewBox="0 0 480 120"
            className="w-full text-primary"
          >
            {[10, 35, 60, 85, 110].map((y) => (
              <path
                key={y}
                d={"M 4 " + y + " h472"}
                stroke="currentColor"
                opacity=".15"
              />
            ))}
            {hz.map(
              (v, i) =>
                v && (
                  <circle
                    key={i}
                    cx={5 + (i * 470) / Math.max(1, hz.length - 1)}
                    cy={
                      60 - (100 * (v - (hi + lo) / 2)) / Math.max(40, hi - lo)
                    }
                    r="2.8"
                    fill="currentColor"
                  />
                ),
            )}
          </svg>
          <figcaption>
            <small>
              Trục ngang là thời gian. Dấu chấm càng cao thì giọng càng cao.
              Đoạn trống là phần chưa nhận được cao độ. Thử nói chậm từng âm và
              so sánh hướng lên xuống với mẫu. Tiếng ồn và giọng nói có thể làm
              lệch ước tính.
            </small>
          </figcaption>
        </figure>
      )}
    </div>
  );
}
