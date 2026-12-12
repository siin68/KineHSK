import { describe, it, expect } from "vitest";
import usage from "../../content/usage.json";
import { phrase } from "@/features/lesson/model";
import { pitchContour } from "@/features/work/pitch";
import lessons from "../../content/lessons.json";
import { questions } from "../../prisma/questions";
import { grade, publicPrompt, weighted } from "@/server/services/grader";
import { day, dates, streak } from "@/lib/clock";
import { fresh, preview, restore } from "@/features/review/scheduler";
import { searchable, vietnamese, csv, typed } from "@/lib/normalization";
import { safeReturn } from "@/lib/validation";
import { permit } from "@/server/services/security";
it("đường cao độ 200 Hz và khoảng lặng", () => {
  const samples = Float32Array.from({ length: 16000 }, (_, i) =>
    i < 8000 ? 0.5 * Math.sin((2 * Math.PI * 200 * i) / 16000) : 0,
  );
  const points = pitchContour(samples, 16000);
  expect(points[0]).toBe(200);
  expect(points.at(-1)).toBeNull();
});
describe("Nội dung", () => {
  it("mỗi từ có câu Trung, Pinyin và nghĩa Việt khớp từ khóa", () => {
    const terms = new Set(
      lessons.flatMap((l) => l.words.map((w) => w.simplified)),
    );
    for (const row of usage) {
      expect(() => phrase.parse(row)).not.toThrow();
      for (const term of row.terms) {
        expect(terms.has(term)).toBe(true);
        expect(row.text).toContain(term);
      }
    }
    for (const l of lessons)
      for (const w of l.words) {
        expect(
          l.examples.some((x) => x.text.includes(w.simplified)) ||
            usage.some((x) => x.terms.includes(w.simplified)),
        ).toBe(true);
      }
  });
  it.each(lessons)("Bài $slug", (l) => {
    expect(l.words).toHaveLength(10);
    expect(new Set(l.examples.map((e) => e.text)).size).toBe(5);
    expect(l.tokens.join("")).toBe(typed(l.examples[4].text));
    const qs = questions(
      l,
      l.words.map((w) => w.simplified),
    );
    expect(qs).toHaveLength(12);
    for (const q of qs) {
      const pub = publicPrompt(q.promptJson, "a");
      expect(pub).toEqual(publicPrompt(q.promptJson, "a"));
      expect(pub).not.toHaveProperty("solutions");
      expect(
        grade(pub, q.answerJson, {
          type: q.type,
          value: q.answerJson.solutions[0],
        }),
      ).toBe(true);
      expect(grade(pub, q.answerJson, { type: "skip" })).toBe(false);
    }
  });
  it("giữ thanh, từ chối ghép lặp và câu rỗng", () => {
    const q = { question: "?", cue: "", type: "typing" },
      key = { solutions: ["nǐ"], display: "nǐ" };
    expect(grade(q, key, { type: "typing", value: " ni " })).toBe(false);
    expect(grade(q, key, { type: "typing", value: " nǐ。 " })).toBe(true);
    expect(() => grade(q, key, { type: "typing", value: " " })).toThrow();
    const match = questions(lessons[0], [])[10];
    expect(() =>
      grade(match.promptJson, match.answerJson, {
        type: "match",
        value: ["a", "a", "a"],
      }),
    ).toThrow();
    expect(
      weighted([
        { weight: 2, correct: true },
        { weight: 1, correct: false },
        { weight: 1, correct: null },
      ]),
    ).toBe(67);
  });
  it("tìm âm và nghĩa", () => {
    expect(searchable("nǚ")).toEqual(searchable("nu:3"));
    expect(searchable("nǚ")).toEqual(searchable("nv3"));
    expect(searchable("xué xí")).toBe("xuexi");
    expect(vietnamese("Đồng nghiệp")).toBe("dongnghiep");
    expect(csv([["=1", "a,b"]])).toContain("'=1");
  });
});
it("FSRS cùng thời điểm", () => {
  const now = new Date("2026-03-08T05:00:00Z"),
    card = fresh(now),
    options = preview(card, now);
  expect(options).toHaveLength(4);
  expect(options.every((c) => c.due > now && c.reps === 1)).toBe(true);
  expect(restore(JSON.parse(JSON.stringify(card))).due).toEqual(now);
  expect(preview(card, now)).toEqual(options);
  expect(day(now, "America/New_York")).toBe("2026-03-08");
  expect(
    dates("America/New_York", 3, new Date("2026-03-09T04:01:00Z")),
  ).toEqual(["2026-03-07", "2026-03-08", "2026-03-09"]);
  expect(
    streak(new Set(["2026-03-07", "2026-03-06"]), "America/New_York", now),
  ).toBe(2);
});
it("giới hạn quyền", () => {
  expect(safeReturn("//example.org")).toBe("/dashboard");
  expect(safeReturn("/learn/f01")).toBe("/learn/f01");
  expect(() =>
    permit({ guest: false, id: "a", role: "EDITOR" }, ["ADMIN"]),
  ).toThrow();
});
