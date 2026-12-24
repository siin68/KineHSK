import { tracks } from "./validation";

export const hskLevels = ["1", "2", "3", "4", "5", "6", "7–9"];
export const missLimit = 3;
type Lesson = {
  id: string;
  slug: string;
  unit: { course: { track: string; level: string } };
};

export function orderLessons<T extends Lesson>(all: T[]) {
  // Giữ thứ tự bài trong từng cấp khi thêm bài vào cuối danh mục.
  const hsk = all
    .filter((l) => l.unit.course.track === "hsk")
    .sort(
      (a, b) =>
        hskLevels.indexOf(a.unit.course.level) -
        hskLevels.indexOf(b.unit.course.level),
    );
  let i = 0;
  return all.map((l) => (l.unit.course.track === "hsk" ? hsk[i++] : l));
}

export function stagesFor<T extends Lesson>(all: T[], track: string) {
  const lessons = all.filter((l) => l.unit.course.track === track);
  if (track === "hsk")
    return hskLevels.flatMap((level) => {
      const items = lessons.filter((l) => l.unit.course.level === level);
      return items.length
        ? [{ key: "hsk-" + level, level, title: "HSK " + level, items }]
        : [];
    });
  const size = track === "factory" ? 2 : 1;
  return lessons
    .filter((_, i) => i % size === 0)
    .map((_, i) => {
      const level = String(i + 1);
      const label = tracks[track as keyof typeof tracks] ?? track;
      return {
        key: track + "-" + level,
        level,
        title: lessons.length <= size ? label : label + " · Chặng " + level,
        items: lessons.slice(i * size, (i + 1) * size),
      };
    });
}

export function stepFor<T extends Lesson>(all: T[], slug: string) {
  const track = all.find((l) => l.slug === slug)?.unit.course.track;
  if (!track) return null;
  const stages = stagesFor(all, track);
  const index = stages.findIndex((stage) =>
    stage.items.some((l) => l.slug === slug),
  );
  if (index < 0) return null;
  const foundation =
    track === "pinyin" ? "hanzi" : track === "hanzi" ? "hsk" : null;
  const next =
    stages[index + 1] ?? (foundation && stagesFor(all, foundation)[0]);
  const covered = stages.slice(0, index + 1).flatMap((s) => s.items);
  return { current: stages[index], next, covered };
}

export const unifiedTrackOrder = [
  "pinyin",
  "hanzi",
  "hsk",
  "daily",
  "office",
  "factory",
] as const;

export function unifiedRoadmap<T extends Lesson>(all: T[]) {
  const ordered = orderLessons(all);
  return unifiedTrackOrder.flatMap((track) => {
    const trackLabel = tracks[track] ?? track;
    const phase =
      track === "pinyin" || track === "hanzi"
        ? "Nền tảng"
        : track === "hsk"
          ? "Chuẩn HSK"
          : "Giao tiếp & Công việc";
    return stagesFor(ordered, track).map((stage) => {
      const firstSlug = stage.items[0]?.slug ?? "";
      const step = firstSlug ? stepFor(ordered, firstSlug) : null;
      return {
        ...stage,
        track,
        trackLabel,
        phase,
        firstSlug,
        nextTitle: step?.next?.title ?? null,
      };
    });
  });
}

export function advanceLink<T extends Lesson>(all: T[], lessonId: string) {
  const slug = all.find((l) => l.id === lessonId)?.slug;
  const step = slug && stepFor(all, slug);
  return step && step.next
    ? {
        href: "/advance/" + encodeURIComponent(slug),
        current: step.current.title,
        next: step.next.title,
      }
    : null;
}
