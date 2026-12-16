import { expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import tasks from "../../content/speaking.json";
import usage from "../../content/usage.json";
import { mandarinClip } from "@/features/lesson/mandarin";
import {
  examplesFor,
  groupsOf,
  intervalGrade,
  recallResult,
  type MemoryWord,
} from "@/features/lesson/memory-model";
import {
  nextStep,
  restoreSession,
  start,
} from "@/features/lesson/memory-session";

it("27 bài có đủ 270 từ, câu mẫu, âm thanh và 81 tình huống theo từng nhóm", () => {
  expect(Object.keys(tasks).sort()).toEqual(lessons.map((l) => l.slug).sort());
  let words = 0,
    contexts = 0;
  for (const l of lessons) {
    const groups = groupsOf(l.words);
    expect(groups.map((g) => g.length)).toEqual([3, 3, 4]);
    const prompts = tasks[l.slug as keyof typeof tasks];
    expect(prompts).toHaveLength(groups.length);
    for (const group of groups) {
      const choices = prompts.filter(({ term }) =>
        group.some((w) => w.simplified === term),
      );
      expect(choices, l.slug).toHaveLength(1);
      const prompt = choices[0];
      expect(prompt.task.length).toBeGreaterThan(15);
      expect(prompt.frame).toContain(prompt.term);
      expect(prompt.frame).toContain("…");
      expect(prompt.pinyin).toContain("…");
      expect(prompt.tip.length).toBeGreaterThan(8);
      contexts++;
      for (const w of group) {
        const terms = examplesFor(w.simplified, [
          ...l.examples,
          ...usage.filter((u) => u.terms.includes(w.simplified)),
        ]);
        expect(terms.length, w.simplified).toBeGreaterThan(0);
        expect(mandarinClip(w.simplified)).toBeDefined();
        for (const e of terms) {
          expect(mandarinClip(e.text), e.text).toBeDefined();
          expect(e.text.replaceAll(w.simplified, "＿＿")).not.toContain(
            w.simplified,
          );
        }
        words++;
      }
    }
  }
  expect([words, contexts]).toEqual([270, 81]);
});

it("ưu tiên đúng từ độc lập khi chọn câu để điền", () => {
  const phrases = ["不合格。", "样品合格吗？"].map((text) => ({
    text,
    pinyin: "a",
    translationVi: "b",
  }));
  expect(examplesFor("合格", phrases)[0].text).toBe("样品合格吗？");
});
it("điền bằng bàn phím Latin, số thanh và chữ Hán, chỉ sửa thanh khi có nhập", () => {
  const r = (guess: string | null) =>
    recallResult(guess, "你好", lessons[0].words[0]);
  for (const g of ["nihao", "Ni hao", "nǐ hǎo", "ni3hao3", "你好"])
    expect(r(g)).toBe("correct");
  expect(r("ni2hao3")).toBe("tone");
  expect(r("wǒ")).toBe("wrong");
  expect(r(null)).toBe("skip");
  expect(
    recallResult("nv", "女", { pinyin: "nǚ", pinyinNumbered: "nv3" }),
  ).toBe("correct");
});
it("ưu tiên ôn lại câu cần gợi ý và từ khó", () => {
  expect(intervalGrade(3, "correct", false)).toBe(3);
  expect(intervalGrade(3, "correct", true)).toBe(2);
  expect(intervalGrade(3, "skip", false)).toBe(2);
  expect(intervalGrade(3, "wrong", false)).toBe(2);
  expect(intervalGrade(1, "tone", true)).toBe(1);
});
it("giãn lượt nhớ, khôi phục nhóm và bỏ bản nháp hỏng", () => {
  const words = lessons[0].words.map((w) => {
    const sample = lessons[0].examples[0];
    return {
      id: w.simplified,
      hanzi: w.simplified,
      meaning: w.meaningVi,
      pinyin: w.pinyin,
      sample,
      speech: sample,
    } satisfies MemoryWord;
  });
  const groups = groupsOf(words);
  const initial = start(0, groups[0]);
  const retry = start(2, groups[2].slice(1));
  expect(restoreSession(JSON.stringify(retry), groups)).toEqual(retry);
  expect(
    restoreSession(JSON.stringify({ ...retry, stage: "speak" }), groups),
  ).toEqual(initial);
  expect(restoreSession("{", groups)).toEqual(initial);
  let s = initial;
  for (const stage of ["listen", "recall", "speak"]) {
    for (let index = 0; index < 3; index++) {
      expect(s).toMatchObject({ stage, index });
      s = nextStep(s);
    }
  }
  expect(s.stage).toBe("use");
});
