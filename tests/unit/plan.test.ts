import { it, expect } from "vitest";
import { learningPlan } from "@/lib/learning-plan";
import { settings } from "@/lib/validation";
import { orderLessons, stepFor } from "@/lib/stages";

const lessons = ["pinyin", "daily", "daily", "office", "factory"].map(
  (track, i) => ({
    id: "id" + i,
    slug: "l" + i,
    unit: { course: { track } },
  }),
);
const prefs = { track: "pinyin", goals: ["Đi làm", "Giao tiếp"] };

it("đưa bài vừa mở lên đầu và tách số bài vượt khỏi bài đã học", () => {
  const result = learningPlan(lessons, prefs, [], null, ["l1"], "l2");
  expect(result.next).toBe(lessons[2]);
  expect(result.paths.at(-1)).toMatchObject({ completed: 1, advanced: 1 });
  expect(learningPlan(lessons, prefs, [], null, ["l0"], "l4").next).toBe(
    lessons[4],
  );
});

it("đi từ phát âm qua chữ Hán, ưu tiên cấp HSK trước vị trí bài", () => {
  const all = orderLessons(
    ["pinyin", "hanzi", "hsk", "hsk", "hsk"].map((track, index) => ({
      id: String(index),
      slug: String(index),
      unit: { course: { track, level: ["", "", "2", "1", "1"][index] } },
    })),
  );
  expect(stepFor(all, "0")?.next?.key).toBe("hanzi-1");
  expect(stepFor(all, "1")?.next?.key).toBe("hsk-1");
  expect(stepFor(all, "3")?.covered.map((l) => l.id)).toEqual(["3", "4"]);
  expect(stepFor(all, "3")?.next?.items[0].id).toBe("2");
  expect(stepFor(all, "2")?.next).toBeFalsy();
});

it("giữ thứ tự mục tiêu, chọn bài chưa xong và dừng khi hoàn tất", () => {
  const result = learningPlan(lessons, prefs, ["l0", "l1"]);
  expect(result.paths.map((p) => p.track)).toEqual([
    "pinyin",
    "office",
    "daily",
  ]);
  expect(result.next?.slug).toBe("l3");
  expect(result.paths.at(-1)).toMatchObject({
    completed: 1,
    total: 2,
    next: lessons[2],
  });
  expect(
    learningPlan(lessons, prefs, ["l0", "l1", "l2", "l3"]).next,
  ).toBeUndefined();
});

it("giữ phiên đang học sau khi đổi mục tiêu, không lặp lộ trình ưu tiên", () => {
  const result = learningPlan(lessons, { ...prefs, track: "daily" }, [], "id4");
  expect(result.next).toBe(lessons[4]);
  expect(result.paths.map((p) => p.track)).toEqual(["daily", "office"]);
  expect(learningPlan(lessons, prefs, [], "id2").paths.at(-1)?.next).toBe(
    lessons[2],
  );
});

it("đọc bản sao cũ và không thay mục tiêu khi chỉ đổi thời gian", () => {
  expect(settings.parse({ goal: "Thi HSK" })).toEqual({
    goals: ["Thi HSK"],
    goal: "Thi HSK",
  });
  expect(settings.parse({ goals: prefs.goals, goal: "Giao tiếp" }).goal).toBe(
    "Đi làm",
  );
  expect(settings.parse({ dailyGoalMinutes: 15 })).toEqual({
    dailyGoalMinutes: 15,
  });
  for (const goals of [[], ["Lạ"], ["Đi làm", "Đi làm"]]) {
    expect(settings.safeParse({ goals }).success).toBe(false);
  }
  expect(settings.parse({ track: "all" })).toEqual({ track: "all" });
});

it("khi chọn 1 lộ trình trọn bộ (track = all), không bị nhảy cóc sang Đời sống bởi mục tiêu cũ hay lượt vượt cũ", () => {
  const fullCatalog = [
    {
      id: "d1",
      slug: "chao-hoi",
      unit: { course: { track: "daily", level: "" } },
    },
    {
      id: "d2",
      slug: "thoi-tiet",
      unit: { course: { track: "daily", level: "" } },
    },
    {
      id: "p1",
      slug: "thanh-dieu",
      unit: { course: { track: "pinyin", level: "" } },
    },
    {
      id: "hz1",
      slug: "net-dau",
      unit: { course: { track: "hanzi", level: "" } },
    },
    {
      id: "h2",
      slug: "di-lai",
      unit: { course: { track: "hsk", level: "2" } },
    },
    {
      id: "h1",
      slug: "cam-on",
      unit: { course: { track: "hsk", level: "1" } },
    },
  ];
  // Dù mục tiêu mặc định là Giao tiếp (Đời sống) và trước đó từng vượt chao-hoi mở khóa thoi-tiet,
  // khi đang ở track="all" thì Học tiếp phải bắt đầu tuần tự từ Phát âm → Chữ Hán → HSK 1 → HSK 2 → Đời sống.
  const step1 = learningPlan(
    fullCatalog,
    { track: "all", goals: ["Giao tiếp"] },
    [],
    null,
    ["chao-hoi"],
    "thoi-tiet",
  );
  expect(step1.next?.slug).toBe("thanh-dieu");

  const step2 = learningPlan(
    fullCatalog,
    { track: "all", goals: ["Giao tiếp"] },
    ["thanh-dieu", "net-dau"],
    null,
    ["chao-hoi"],
    "thoi-tiet",
  );
  expect(step2.next?.slug).toBe("cam-on");
});
