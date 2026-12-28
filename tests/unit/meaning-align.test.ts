import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import {
  ALIGN_COLORS,
  alignSentence,
  collectSentenceEntries,
} from "@/lib/meaning-align";

describe("Khớp màu 3 dòng Chữ Hán · Pinyin · Nghĩa tiếng Việt", () => {
  const allWords = lessons.flatMap((l) =>
    l.words.map((w) => ({
      simplified: w.simplified,
      pinyin: w.pinyin,
      meaningVi: w.meaningVi,
    })),
  );

  it("khớp đúng chữ Hán, Pinyin và nghĩa tiếng Việt kể cả khi đảo trật tự từ", () => {
    const chaoHoi = lessons.find((l) => l.slug === "chao-hoi")!;
    const entries = collectSentenceEntries(
      chaoHoi.examples,
      chaoHoi.words,
      allWords,
    );

    const s1 = alignSentence(
      "你好，你叫什么名字？",
      "Nǐ hǎo, nǐ jiào shénme míngzi?",
      "Xin chào, bạn tên gì?",
      entries,
    );
    expect(s1.pairCount).toBe(4);
    const idOf = (arr: typeof s1.hanzi, txt: string) =>
      arr.find((x) => x.text === txt)?.pairId;
    expect(idOf(s1.hanzi, "你好")).toBe(idOf(s1.vi, "Xin chào"));
    expect(idOf(s1.hanzi, "你好")).toBe(idOf(s1.pinyin, "Nǐ hǎo"));
    expect(idOf(s1.hanzi, "什么")).toBe(idOf(s1.vi, "gì"));
    expect(idOf(s1.hanzi, "名字")).toBe(idOf(s1.vi, "tên"));

    const s2 = alignSentence(
      "我叫小明。",
      "Wǒ jiào Xiǎomíng.",
      "Tôi tên Tiểu Minh.",
      entries,
    );
    expect(idOf(s2.hanzi, "我")).toBe(idOf(s2.vi, "Tôi"));
    expect(idOf(s2.hanzi, "叫")).toBe(idOf(s2.vi, "tên"));
    expect(idOf(s2.hanzi, "叫")).toBe(idOf(s2.pinyin, "jiào"));

    // Đảo trật tự định ngữ: 你家 -> Nhà bạn
    const giaDinh = lessons.find((l) => l.slug === "gia-dinh")!;
    const gdEntries = collectSentenceEntries(
      giaDinh.examples,
      giaDinh.words,
      allWords,
    );
    const gd1 = alignSentence(
      "你家有几口人？",
      "Nǐ jiā yǒu jǐ kǒu rén?",
      "Nhà bạn có mấy người?",
      gdEntries,
    );
    expect(idOf(gd1.hanzi, "你")).toBe(idOf(gd1.vi, "bạn"));
    expect(idOf(gd1.hanzi, "家")).toBe(idOf(gd1.vi, "Nhà"));
    expect(idOf(gd1.hanzi, "你")).not.toBe(idOf(gd1.hanzi, "家"));
  });

  it("giữ đúng ranh giới từ tiếng Việt và ưu tiên cụm dài trước", () => {
    const anUong = lessons.find((l) => l.slug === "an-uong")!;
    const entries = collectSentenceEntries(
      anUong.examples,
      anUong.words,
      allWords,
    );
    // "ăn" không được cướp chữ "ăn" bên trong "thức ăn"
    const res = alignSentence(
      "我想吃米饭和菜。",
      "Wǒ xiǎng chī mǐfàn hé cài.",
      "Tôi muốn ăn cơm với thức ăn.",
      entries,
    );
    const eatId = res.hanzi.find((x) => x.text === "吃")?.pairId;
    const dishId = res.hanzi.find((x) => x.text === "菜")?.pairId;
    expect(eatId).not.toBeNull();
    expect(dishId).not.toBeNull();
    expect(eatId).not.toBe(dishId);
    expect(res.vi.find((x) => x.text === "thức ăn")?.pairId).toBe(dishId);
    expect(res.vi.find((x) => x.text === "ăn")?.pairId).toBe(eatId);

    // "là" không được cướp chữ "làm" trong "làm quen"
    const chaoHoi = lessons.find((l) => l.slug === "chao-hoi")!;
    const chEntries = collectSentenceEntries(
      chaoHoi.examples,
      chaoHoi.words,
      allWords,
    );
    const s4 = alignSentence(
      "是的，很高兴认识你。",
      "Shì de, hěn gāoxìng rènshi nǐ.",
      "Vâng, rất vui được làm quen với bạn.",
      chEntries,
    );
    expect(s4.vi.find((x) => x.text === "làm quen")?.pairId).toBe(
      s4.hanzi.find((x) => x.text === "认识")?.pairId,
    );
  });

  it("khớp đủ 100% Pinyin với mọi cặp chữ-nghĩa trên toàn bộ 135 câu mẫu của 27 bài", () => {
    expect(ALIGN_COLORS.light).toHaveLength(6);
    expect(ALIGN_COLORS.dark).toHaveLength(6);

    let totalPairs = 0;
    for (const l of lessons) {
      const entries = collectSentenceEntries(l.examples, l.words, allWords);
      for (const ex of l.examples) {
        const res = alignSentence(
          ex.text,
          ex.pinyin,
          ex.translationVi,
          entries,
        );
        totalPairs += res.pairCount;
        // Ghép nguyên văn không mất ký tự nào
        expect(res.hanzi.map((s) => s.text).join("")).toBe(ex.text);
        expect(res.pinyin.map((s) => s.text).join("")).toBe(ex.pinyin);
        expect(res.vi.map((s) => s.text).join("")).toBe(ex.translationVi);

        const hzIds = new Set(
          res.hanzi.filter((s) => s.pairId !== null).map((s) => s.pairId),
        );
        const pyIds = new Set(
          res.pinyin.filter((s) => s.pairId !== null).map((s) => s.pairId),
        );
        const viIds = new Set(
          res.vi.filter((s) => s.pairId !== null).map((s) => s.pairId),
        );
        expect(pyIds).toEqual(hzIds);
        expect(viIds).toEqual(hzIds);
      }
    }
    expect(totalPairs).toBeGreaterThan(400);
  });
});
