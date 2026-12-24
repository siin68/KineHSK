import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import { analyzeChineseText } from "../../src/server/services/cvdict";
import {
  buildReflexRound,
  reflexGrade,
  scheduleSpacedRetry,
} from "../../src/lib/reflex";

describe("Phòng Đọc Thông Minh (CVDICT) và Phản xạ 5 giây", () => {
  it("tách cụm từ chính xác bằng 122k mục CVDICT, gắn cấp HSK và bộ thủ", async () => {
    const res = await analyzeChineseText("你好，我在公司学习中文。");
    expect(res.unavailable).toBeFalsy();
    const words = res.tokens.filter((t) => t.kind === "word");
    expect(words.map((w) => w.text)).toContain("你好");
    expect(words.map((w) => w.text)).toContain("公司");
    expect(words.map((w) => w.text)).toContain("学习");
    expect(words.map((w) => w.text)).toContain("中文");
    const hello = words.find((w) => w.text === "你好")!;
    expect(hello.pinyin).toBeTruthy();
    expect(hello.meaningVi).toBeTruthy();
    expect(hello.radicals.length).toBeGreaterThan(0);
    expect(res.stats.totalWords).toBe(words.length);
    expect(res.stats.hsk12).toBeGreaterThanOrEqual(4);
  });

  it("tạo bộ câu Phản xạ có 4 phương án khác nhau và lên lịch nhắc lại sau đúng 2 câu", () => {
    const sentences = lessons.flatMap((l) =>
      l.examples.map((ex) => ({
        text: ex.text,
        pinyin: ex.pinyin,
        translationVi: ex.translationVi,
        track: l.track,
        lessonTitle: l.title,
      })),
    );
    let seed = 99;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const round = buildReflexRound(sentences, "all", 8, rng);
    expect(round).toHaveLength(8);
    for (const q of round) {
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices.map((c) => c.translationVi)).size).toBe(4);
      expect(q.choices.some((c) => c.text === q.target.text)).toBe(true);
    }

    const updated = scheduleSpacedRetry(round, 0, round[0], 2);
    expect(updated).toHaveLength(9);
    expect(updated[3].target.text).toBe(round[0].target.text);
    expect(updated[3].retry).toBe(true);
    // Retrying an already-retried item should not infinitely grow the queue.
    const noLoop = scheduleSpacedRetry(updated, 3, updated[3], 2);
    expect(noLoop).toHaveLength(9);

    expect(reflexGrade(2100).title).toContain("Phản xạ tự động");
    expect(reflexGrade(3500).title).toContain("Khá nhạy");
    expect(reflexGrade(5200).title).toContain("dịch ngầm");
  });
});
