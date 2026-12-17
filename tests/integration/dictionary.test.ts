import { it, expect } from "vitest";
import { search } from "@/server/services/catalog";

it("tách nguồn tham khảo khỏi học liệu, bộ lọc và phân trang", async () => {
  const lookup = await search({ q: "螺丝刀" });
  expect(lookup.reference?.items[0]).toMatchObject({
    simplified: "螺丝刀",
    traditional: "螺絲刀",
    pinyin: "luó sī dāo",
    meaningVi: "tuốc nơ vít",
  });
  expect(lookup.reference?.items[0]).not.toHaveProperty("id");
  const course = await search({ q: "gong1zuo4" });
  expect(course.items.some((x) => x.word.simplified === "工作")).toBe(true);
  expect(course.reference?.items.some((x) => x.simplified === "工作")).toBe(
    false,
  );
  expect((await search({ q: "gongzuo", tag: "office" })).reference).toBeNull();
  expect((await search({ q: "冰箱", level: "1" })).reference).toBeNull();
  expect((await search({})).reference).toBeNull();
  const only = await search({ q: "工作", source: "cvdict" });
  expect(only.items).toHaveLength(0);
  expect(only.reference?.items[0]?.simplified).toBe("工作");
  await expect(search({ q: "水", refPage: -1 })).rejects.toThrow();
});
