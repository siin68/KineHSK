import { goals, goalTracks } from "./validation";
import { orderLessons, unifiedTrackOrder } from "./stages";

type Lesson = {
  id: string;
  slug: string;
  unit: { course: { track: string; level?: string } };
};

export function learningPlan<T extends Lesson>(
  catalog: T[],
  prefs: { track: string; goals: string[] },
  completed: string[],
  openId?: string | null,
  advanced: string[] = [],
  unlocked?: string,
) {
  const done = new Set(completed);
  const skipped = new Set(advanced);
  const chosen = prefs.goals.flatMap((value) =>
    goals.filter((g) => g === value),
  );

  // Khi người học chọn "1 lộ trình trọn bộ" (track === "all"), luôn đi tuần tự
  // Phát âm → Chữ Hán → HSK 1–9 → Đời sống → Văn phòng → Nhà máy, không bị kéo nhảy cóc sang Đời sống.
  if (prefs.track === "all") {
    const ordered = orderLessons(
      catalog.map((item) => ({
        ...item,
        unit: {
          ...item.unit,
          course: {
            ...item.unit.course,
            level: item.unit.course.level ?? "",
          },
        },
      })),
    ) as unknown as T[];
    const paths = unifiedTrackOrder.flatMap((track) => {
      const items = ordered.filter((l) => l.unit.course.track === track);
      if (!items.length) return [];
      const remaining = items.filter(
        (l) => !done.has(l.slug) && !skipped.has(l.slug),
      );
      return [
        {
          track,
          goal: chosen.find((g) => goalTracks[g] === track),
          total: items.length,
          completed: items.length - remaining.length,
          advanced: items.filter((l) => skipped.has(l.slug)).length,
          next: items.find((l) => l.id === openId) ?? remaining[0],
        },
      ];
    });
    const next =
      ordered.find((l) => l.id === openId) ?? paths.find((p) => p.next)?.next;
    return { paths, next };
  }

  const target = catalog.find(
    (l) => l.slug === unlocked && !done.has(l.slug) && !skipped.has(l.slug),
  );
  const order = new Set([prefs.track, ...chosen.map((g) => goalTracks[g])]);
  if (target) order.add(target.unit.course.track);
  const paths = Array.from(order).flatMap((track) => {
    const items = catalog.filter((l) => l.unit.course.track === track);
    if (!items.length) return [];
    const remaining = items.filter(
      (l) => !done.has(l.slug) && !skipped.has(l.slug),
    );
    return [
      {
        track,
        goal: chosen.find((g) => goalTracks[g] === track),
        total: items.length,
        completed: items.length - remaining.length,
        advanced: items.filter((l) => skipped.has(l.slug)).length,
        next: items.find((l) => l.id === openId) ?? remaining[0],
      },
    ];
  });
  const next =
    catalog.find((l) => l.id === openId) ??
    target ??
    paths.find((p) => p.next)?.next;
  return { paths, next };
}
