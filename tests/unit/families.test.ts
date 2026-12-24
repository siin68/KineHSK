import { describe, expect, it } from "vitest";
import lessons from "../../content/lessons.json";
import radicals from "../../content/radicals.json";
import { buildRadicalFamilies } from "../../src/lib/families";
import { unifiedRoadmap } from "../../src/lib/stages";

describe("Họ chữ theo bộ thủ và 1 lộ trình thống nhất", () => {
  const words = lessons.flatMap((l) =>
    l.words.map((w) => ({
      simplified: w.simplified,
      pinyin: w.pinyin,
      meaningVi: w.meaningVi,
      track: l.track,
    })),
  );

  it("gom được các họ bộ thủ phổ biến có ít nhất 2 từ kèm nghĩa tiếng Việt", () => {
    const families = buildRadicalFamilies(words, radicals);
    expect(families.length).toBeGreaterThanOrEqual(25);
    const mouth = families.find((f) => f.radical === "口");
    const person = families.find((f) => f.radical === "人");
    expect(mouth?.words.length).toBeGreaterThanOrEqual(8);
    expect(mouth?.meaningVi).toBe("miệng");
    expect(person?.words.length).toBeGreaterThanOrEqual(8);
    expect(person?.meaningVi).toBe("người");
    for (const fam of families) {
      expect(fam.meaningVi).toBeTruthy();
      expect(fam.words.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("sắp xếp 1 lộ trình liền mạch từ Nền tảng → Chuẩn HSK → Giao tiếp & Công việc", () => {
    const sample = lessons.map((l, idx) => ({
      id: String(idx),
      slug: l.slug,
      unit: {
        course: {
          track: l.track,
          level: l.track === "hsk" ? String((idx % 6) + 1) : "",
        },
      },
    }));
    const roadmap = unifiedRoadmap(sample);
    expect(roadmap[0]?.track).toBe("pinyin");
    expect(roadmap[1]?.track).toBe("hanzi");
    const hskIdx = roadmap.findIndex((s) => s.track === "hsk");
    const dailyIdx = roadmap.findIndex((s) => s.track === "daily");
    const officeIdx = roadmap.findIndex((s) => s.track === "office");
    const factoryIdx = roadmap.findIndex((s) => s.track === "factory");
    expect(hskIdx).toBeGreaterThan(1);
    expect(dailyIdx).toBeGreaterThan(hskIdx);
    expect(officeIdx).toBeGreaterThan(dailyIdx);
    expect(factoryIdx).toBeGreaterThan(officeIdx);
  });
});
