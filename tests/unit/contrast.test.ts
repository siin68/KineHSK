import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import audioIds from "../../content/mandarin.json";
import { clipId } from "../../mobile/src/links";
import { buildContrastPairs, pickContrastRound } from "../../src/lib/contrast";

describe("Luyện phân biệt âm và thanh điệu", () => {
  const words = lessons.flatMap((l) =>
    l.words.map((w) => ({
      simplified: w.simplified,
      pinyin: w.pinyin,
      meaningVi: w.meaningVi,
    })),
  );
  const pairs = buildContrastPairs(words);
  const clips = new Set(audioIds);

  it("tạo đủ 4 nhóm cặp âm thật từ học liệu đã xuất bản và có đủ tệp MP3", () => {
    const byCat = {
      tone: pairs.filter((p) => p.category === "tone"),
      aspiration: pairs.filter((p) => p.category === "aspiration"),
      sibilant: pairs.filter((p) => p.category === "sibilant"),
      vowel: pairs.filter((p) => p.category === "vowel"),
    };
    expect(byCat.tone.length).toBeGreaterThanOrEqual(20);
    expect(byCat.aspiration.length).toBeGreaterThanOrEqual(8);
    expect(byCat.sibilant.length).toBeGreaterThanOrEqual(8);
    expect(byCat.vowel.length).toBeGreaterThanOrEqual(8);

    for (const pair of pairs) {
      expect(clips.has(clipId(pair.a.simplified))).toBe(true);
      expect(clips.has(clipId(pair.b.simplified))).toBe(true);
      expect(pair.focus.length).toBeGreaterThan(2);
      expect(pair.tip.length).toBeGreaterThan(10);
      // Never pair exact homophones (same Pinyin with same tone marks).
      expect(pair.a.pinyin.trim().toLowerCase()).not.toBe(
        pair.b.pinyin.trim().toLowerCase(),
      );
    }
  });

  it("gồm các cặp đặc trưng người Việt hay nhầm trong đời sống và nhà máy", () => {
    const hasPair = (x: string, y: string) =>
      pairs.some(
        (p) =>
          (p.a.simplified === x && p.b.simplified === y) ||
          (p.a.simplified === y && p.b.simplified === x),
      );
    expect(hasPair("是", "十")).toBe(true);
    expect(hasPair("爸", "怕")).toBe(true);
    expect(hasPair("收到", "手套")).toBe(true);
    expect(hasPair("禁止", "紧急")).toBe(true);
    expect(hasPair("出口", "入口")).toBe(true);
    expect(hasPair("认识", "人事")).toBe(true);
  });

  it("chọn phiên tổng hợp cân bằng cả 4 nhóm với bộ sinh số giả định", () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const round = pickContrastRound(pairs, "all", 8, rng);
    expect(round).toHaveLength(8);
    const categories = new Set(round.map((q) => q.pair.category));
    expect(categories.size).toBe(4);
  });
});
