import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import {
  extractHanzi,
  medianPath,
  strokeDurationMs,
  type StrokeData,
} from "@/lib/stroke-order";

describe("Bộ dữ liệu & hình học tự động viết thứ tự nét chữ Hán", () => {
  it("tách đúng chữ Hán và tính đúng độ dài đường giữa nét", () => {
    expect(extractHanzi("你好！")).toEqual(["你", "好"]);
    expect(extractHanzi("HSK 1 · 谢谢")).toEqual(["谢", "谢"]);

    const raw = medianPath(
      [
        [0, 0],
        [300, 400],
      ],
      0,
    );
    expect(raw.d).toBe("M 0 0 L 300 400");
    expect(raw.length).toBe(500);

    const padded = medianPath([
      [0, 0],
      [300, 400],
    ]);
    expect(padded.length).toBeCloseTo(724, 0);
    expect(strokeDurationMs(padded.length)).toBeGreaterThanOrEqual(480);
    expect(strokeDurationMs(padded.length)).toBeLessThanOrEqual(1050);
  });

  it("đủ 100% tệp nét hợp lệ cho toàn bộ chữ Hán trong 27 bài học", () => {
    const chars = new Set(
      lessons.flatMap((l) =>
        l.words.flatMap((w) => extractHanzi(w.simplified)),
      ),
    );
    expect(chars.size).toBeGreaterThan(300);

    for (const ch of chars) {
      const file = resolve(process.cwd(), "public/strokes/2.0.1", ch + ".json");
      expect(existsSync(file), `Thiếu tệp nét cho ${ch}`).toBe(true);
      const data = JSON.parse(readFileSync(file, "utf8")) as StrokeData;
      expect(data.strokes.length).toBeGreaterThan(0);
      expect(data.medians.length).toBe(data.strokes.length);
    }
  });
});
