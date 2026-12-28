import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import {
  extractHanzi,
  medianPath,
  medianWaypoints,
  sampleMedian,
  strokeDurationMs,
  type StrokeData,
} from "@/lib/stroke-order";

describe("Bộ dữ liệu & hình học tự động viết thứ tự nét chữ Hán", () => {
  it("tách đúng chữ Hán, tính đúng độ dài và nội suy điểm đầu bút", () => {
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
    expect(padded.length).toBeCloseTo(632, 0);
    expect(strokeDurationMs(padded.length)).toBeGreaterThanOrEqual(520);
    expect(strokeDurationMs(padded.length)).toBeLessThanOrEqual(1150);

    const wp = medianWaypoints([
      [100, 800],
      [100, 800],
      [100, 500],
      [400, 500],
    ]);
    expect(wp.inputRange).toEqual([0, 0.5, 1]);
    expect(sampleMedian(wp, 0)).toEqual([100, 800]);
    expect(sampleMedian(wp, 0.25)).toEqual([100, 650]);
    expect(sampleMedian(wp, 0.5)).toEqual([100, 500]);
    expect(sampleMedian(wp, 0.75)).toEqual([250, 500]);
    expect(sampleMedian(wp, 1)).toEqual([400, 500]);
  });

  it("đủ 100% tệp nét hợp lệ và waypoint tăng dần nghiêm ngặt cho 27 bài học", () => {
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
      for (const m of data.medians) {
        const wp = medianWaypoints(m);
        expect(wp.inputRange.length).toBeGreaterThanOrEqual(2);
        expect(wp.inputRange[0]).toBe(0);
        expect(wp.inputRange[wp.inputRange.length - 1]).toBe(1);
        for (let i = 1; i < wp.inputRange.length; i++) {
          expect(wp.inputRange[i]).toBeGreaterThan(wp.inputRange[i - 1]);
        }
      }
    }
  });
});
