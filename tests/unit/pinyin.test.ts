import { expect, it } from "vitest";
import {
  judge,
  latinKeys,
  points,
  picks,
  maxPicks,
  typingKeys,
} from "@/features/pinyin/rules";
import lessons from "../../content/lessons.json";

const hello = { pinyin: "nǐ hǎo", pinyinNumbered: "ni3 hao3" };

it("bộ Sổ tay chỉ nhận tham chiếu nguồn hợp lệ, từ chối đáp án đi kèm", () => {
  const word = { source: "favorite", id: "hello" };
  expect(
    picks.parse([
      word,
      { source: "speech", id: "revision" },
      { source: "typing", id: "wrong" },
    ]),
  ).toHaveLength(3);
  for (const wrong of [
    [],
    [{ ...word, pinyin: "nihao" }],
    [{ source: "fixed", id: "hello" }],
    [{ ...word, id: " " }],
    Array(maxPicks + 1).fill(word),
  ]) {
    expect(picks.safeParse(wrong).success).toBe(false);
  }
});

it("gõ được mọi từ đã biên soạn bằng bàn phím Latin", () => {
  for (const w of lessons.flatMap((l) => l.words)) {
    const numbered = w.pinyinNumbered
      .toLowerCase()
      .replace(/u:/g, "v")
      .replace(/ /g, "");
    const plain = numbered.replace(/[1-5]/g, "");
    expect(plain, w.pinyin).toMatch(/^[a-z]+$/);
    expect(latinKeys(w.pinyin), w.pinyin).toBe(plain);
    expect(typingKeys(w, false), w.pinyin).toBe(plain);
    expect(typingKeys(w, true), w.pinyin).toBe(numbered);
    expect(judge(plain, w, false), w.pinyin).toBe("correct");
    expect(judge(numbered, w, true), w.pinyin).toBe("correct");
    expect(judge(w.pinyin, w, true), w.pinyin).toBe("correct");
  }
});
it("nhận chữ Latin thường, hoa, khoảng trắng và v thay cho ü", () => {
  for (const value of [
    "nihao",
    " Ni Hao ",
    "NI'HAO",
    "ni3hao3",
    "nǐ hǎo".normalize("NFD"),
  ])
    expect(judge(value, hello, false)).toBe("correct");
  const daughter = { pinyin: "nǚ ér", pinyinNumbered: "nu:3 er2" };
  for (const value of ["nver", "nu: er", "nü'er", "nv3er2"])
    expect(judge(value, daughter, false)).toBe("correct");
  expect(judge("nuer", daughter, false)).toBe("wrong");
  expect(judge("nv3er2", daughter, true)).toBe("correct");
  expect(judge("lv", { pinyin: "lǜ", pinyinNumbered: "lu:4" }, false)).toBe(
    "correct",
  );
});
it("phân biệt chữ sai, thanh sai và bỏ qua", () => {
  expect(judge(null, hello, false)).toBe("skip");
  expect(judge("nihao", hello, true)).toBe("tone");
  expect(judge("ni3hao4", hello, false)).toBe("tone");
  expect(judge("ní hǎo", hello, true)).toBe("tone");
  expect(judge("ni3hao3", hello, true)).toBe("correct");
  expect(judge("nhao", hello, false)).toBe("wrong");
  for (const value of ["ma1ma5", "ma1ma"])
    expect(
      judge(value, { pinyin: "mā ma", pinyinNumbered: "ma1 ma5" }, true),
    ).toBe("correct");
});
it("tăng điểm theo chuỗi và dừng ở 20", () => {
  expect([0, 1, 2, 3, 4, 5, 6, 99].map(points)).toEqual([
    10, 12, 14, 16, 18, 20, 20, 20,
  ]);
});
