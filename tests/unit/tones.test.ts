import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import radicals from "../../content/radicals.json";
import {
  describeWordRadicals,
  parseToneSyllables,
  splitHighlight,
} from "../../src/lib/tones";

describe("Màu thanh điệu, nhấn từ ví dụ và phân tích bộ thủ", () => {
  it("nhận diện chính xác 5 loại thanh điệu trong Pinyin nhiều âm tiết", () => {
    expect(parseToneSyllables("mā má mǎ mà ma")).toEqual([
      { text: "mā", tone: 1 },
      { text: " ", tone: null },
      { text: "má", tone: 2 },
      { text: " ", tone: null },
      { text: "mǎ", tone: 3 },
      { text: " ", tone: null },
      { text: "mà", tone: 4 },
      { text: " ", tone: null },
      { text: "ma", tone: 5 },
    ]);
    expect(parseToneSyllables("nǚ ér")).toEqual([
      { text: "nǚ", tone: 3 },
      { text: " ", tone: null },
      { text: "ér", tone: 2 },
    ]);
  });

  it("tách và nhấn nổi đúng từ đích trong câu ví dụ mà không làm rơi ký tự", () => {
    const parts = splitHighlight("你好，很高兴认识你！", "你好");
    expect(parts).toEqual([
      { text: "你好", hit: true },
      { text: "，很高兴认识你！", hit: false },
    ]);
    expect(parts.map((p) => p.text).join("")).toBe("你好，很高兴认识你！");

    expect(splitHighlight("我喝茶。", "咖啡")).toEqual([
      { text: "我喝茶。", hit: false },
    ]);
  });

  it("giải thích bộ thủ tiếng Việt cho các từ trong bộ học liệu KineHSK", () => {
    const info = describeWordRadicals("你好", radicals);
    expect(info).toEqual([
      { char: "你", radical: "人", meaningVi: "người" },
      { char: "好", radical: "女", meaningVi: "nữ" },
    ]);

    // Every word across all 27 lessons should map at least one character to a radical with Vietnamese meaning.
    for (const l of lessons) {
      for (const w of l.words) {
        const items = describeWordRadicals(w.simplified, radicals);
        expect(items.length).toBeGreaterThan(0);
        for (const item of items) {
          expect(
            item.meaningVi,
            `Missing radical meaning for ${item.radical}`,
          ).toBeTruthy();
        }
      }
    }
  });
});
