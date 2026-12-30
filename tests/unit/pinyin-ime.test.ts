import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import imeLexicon from "../../content/ime-lexicon.json";
import {
  applyImeCandidate,
  buildImeIndex,
  lookupImeCandidates,
  normalizeImeQuery,
  splitPinyinBuffer,
} from "@/lib/pinyin-ime";

describe("Bộ gõ Pinyin → Chữ Hán nội bộ (không cần bàn phím tiếng Trung)", () => {
  const index = buildImeIndex(imeLexicon as Record<string, string>);

  it("nhận diện đúng Pinyin không dấu, số thanh 1-4, dấu thanh và v/ü", () => {
    expect(normalizeImeQuery("bǎ")).toEqual({ latin: "ba", numbered: "ba3" });
    expect(normalizeImeQuery("ba3")).toEqual({ latin: "ba", numbered: "ba3" });
    expect(normalizeImeQuery("nǐ hǎo")).toEqual({
      latin: "nihao",
      numbered: "ni3hao3",
    });
    expect(normalizeImeQuery("nǚ")).toEqual({ latin: "nv", numbered: "nv3" });

    // Tình huống thực tế của người học: gõ `bǎ` / `ba3` / `ba` để ra chữ `把`
    const byMark = lookupImeCandidates(index, "bǎ");
    expect(byMark[0]?.hanzi).toBe("把");

    const byNum = lookupImeCandidates(index, "ba3");
    expect(byNum[0]?.hanzi).toBe("把");

    // Gõ không dấu `ba` phải hiện nhiều chữ đồng âm thực tế (không lộ đáp án duy nhất)
    const byPlain = lookupImeCandidates(index, "ba");
    expect(byPlain.length).toBeGreaterThanOrEqual(4);
    expect(byPlain.map((c) => c.hanzi)).toContain("把");
    expect(byPlain.map((c) => c.hanzi)).toContain("爸");
    expect(byPlain.map((c) => c.hanzi)).toContain("八");
  });

  it("ghép tiếp chữ Hán sau phần đã nhập và giữ lại âm tiết còn dư", () => {
    expect(splitPinyinBuffer("你hao")).toEqual({
      committed: "你",
      buffer: "hao",
    });
    const hao = lookupImeCandidates(index, "hao3")[0];
    expect(hao?.hanzi).toBe("好");
    expect(applyImeCandidate("你hao3", hao!)).toBe("你好");

    // Gõ chuỗi 2 âm tiết chưa có sẵn từ ghép -> chọn chữ đầu tiên giữ nguyên phần sau
    const wohen = lookupImeCandidates(index, "wohen");
    const wo = wohen.find((c) => c.hanzi === "我");
    expect(wo).toBeDefined();
    expect(applyImeCandidate("wohen", wo!)).toBe("我hen");
  });

  it("bao phủ 100% toàn bộ 270 từ vựng trong 27 bài học theo cả Pinyin số thanh và dấu thanh", () => {
    for (const l of lessons) {
      for (const w of l.words) {
        const byNum = lookupImeCandidates(index, w.pinyinNumbered, 20);
        expect(
          byNum.some((c) => c.hanzi === w.simplified),
          `Thiếu ${w.simplified} khi gõ ${w.pinyinNumbered}`,
        ).toBe(true);

        const byMark = lookupImeCandidates(index, w.pinyin, 20);
        expect(
          byMark.some((c) => c.hanzi === w.simplified),
          `Thiếu ${w.simplified} khi gõ ${w.pinyin}`,
        ).toBe(true);
      }
    }
  });
});
