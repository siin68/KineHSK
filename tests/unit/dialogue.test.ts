import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import speaking from "../../content/speaking.json";
import { buildResponseChoices, filterByTrack } from "@/lib/dialogue";

describe("Luyện giao tiếp (Đóng vai & 81 tình huống phản xạ)", () => {
  const allLines = lessons.flatMap((l) =>
    l.examples.slice(0, 4).map((ex) => ({ ...ex, track: l.track })),
  );

  it("tạo đúng 3 phương án đáp lời không trùng lặp và luôn chứa đáp án đúng", () => {
    const target = allLines[1];
    const choices = buildResponseChoices(allLines, target, 3);
    expect(choices).toHaveLength(3);
    expect(new Set(choices.map((c) => c.text)).size).toBe(3);
    expect(choices.some((c) => c.text === target.text)).toBe(true);
  });

  it("lọc đúng hội thoại và tình huống theo nhóm đời sống / văn phòng / nhà máy", () => {
    const scenarios = lessons.map((l) => ({
      slug: l.slug,
      track: l.track,
      lines: l.examples.slice(0, 4),
    }));
    expect(filterByTrack(scenarios, "all")).toHaveLength(lessons.length);
    expect(filterByTrack(scenarios, "factory").length).toBe(8);
    expect(filterByTrack(scenarios, "office").length).toBe(2);

    const totalPrompts = Object.values(speaking).reduce(
      (sum, list) => sum + list.length,
      0,
    );
    expect(totalPrompts).toBe(81);
  });
});
