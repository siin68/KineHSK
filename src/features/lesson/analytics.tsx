"use client";
import dynamic from "next/dynamic";
import { download } from "@/lib/client";
import { csv } from "@/lib/normalization";
import { labels, type Prompt } from "./model";
const Chart = dynamic(() => import("./chart"), {
  ssr: false,
  loading: () => <p>Đang vẽ biểu đồ…</p>,
});
export function Analytics({
  data,
}: {
  data: Record<string, { correct: number; total: number }>;
}) {
  const points = Object.entries(data).map(([k, s]) => ({
    name: labels[k as Prompt["type"]] ?? k,
    ...s,
    accuracy: Math.round((100 * s.correct) / s.total),
  }));
  return (
    <section className="panel stack">
      <div className="between">
        <h2>Kỹ năng</h2>
        <button
          className="btn outline"
          onClick={() =>
            download(
              "ky-nang.csv",
              csv([
                ["Kỹ năng", "Đúng lần đầu", "Số câu", "Tỷ lệ"],
                ...points.map((p) => [
                  p.name,
                  p.correct,
                  p.total,
                  p.accuracy + "%",
                ]),
              ]),
            )
          }
        >
          Xuất CSV
        </button>
      </div>
      <p>Tính trên lần trả lời đầu của mỗi câu trong các lượt đã nộp.</p>
      <Chart points={points} />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Kỹ năng</th>
              <th>Đúng / Tổng</th>
              <th>Tỷ lệ</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.name}>
                <td>{p.name}</td>
                <td>
                  {p.correct} / {p.total}
                </td>
                <td>{p.accuracy}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
