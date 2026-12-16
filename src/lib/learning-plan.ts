import { goals, goalTracks } from "./validation";

type Lesson = {
  id: string;
  slug: string;
  unit: { course: { track: string } };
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
