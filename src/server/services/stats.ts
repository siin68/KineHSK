import { db } from "@/server/repositories/db";
import { day, dates, streak } from "@/lib/clock";
import { restore } from "@/features/review/scheduler";
import { due } from "./reviews";
export async function stats(userId: string, size = 7) {
  const { timezone } = await db.userSettings.findUniqueOrThrow({
    where: { userId },
  });
  const [events, progress, cards, queue, open, history, answers] =
    await Promise.all([
      db.activityEvent.findMany({
        where: {
          userId,
          type: {
            in: [
              "answer",
              "review",
              "write",
              "dialogue",
              "submit",
              "speak",
              "translate",
            ],
          },
        },
        orderBy: { occurredAt: "desc" },
      }),
      db.lessonProgress.findMany({
        where: { userId },
        include: {
          lesson: {
            select: {
              slug: true,
              current: { select: { words: { select: { senseId: true } } } },
            },
          },
        },
      }),
      db.reviewCard.findMany({
        where: { userId },
        include: { logs: { orderBy: { version: "asc" } } },
      }),
      due(userId),
      db.attempt.findFirst({
        where: { userId, status: "OPEN", mode: "lesson" },
        include: { lesson: { select: { title: true, lessonId: true } } },
        orderBy: { touchedAt: "desc" },
      }),
      db.attempt.findMany({
        where: { userId, status: "DONE" },
        select: {
          id: true,
          submittedAt: true,
          score: true,
          lesson: { select: { title: true } },
          exam: { select: { title: true } },
        },
        orderBy: { submittedAt: "desc" },
        take: 20,
      }),
      db.attemptAnswer.findMany({
        where: { attempt: { userId, status: "DONE" }, correct: { not: null } },
        select: {
          submittedAt: true,
          exercise: { select: { type: true } },
          exerciseId: true,
          attemptId: true,
          correct: true,
        },
        orderBy: { submittedAt: "asc" },
      }),
    ]);
  const calendar = dates(timezone, size),
    daily = new Map(
      calendar.map((date) => [date, { date, count: 0, seconds: 0 }]),
    );
  const active = new Set<string>();
  for (const e of events) {
    const d = day(e.occurredAt, timezone);
    active.add(d);
    const row = daily.get(d);
    if (row) {
      row.count++;
      row.seconds += e.seconds;
    }
  }
  const skills: Record<string, { total: number; correct: number }> = {},
    seen = new Set<string>();
  for (const a of answers) {
    const key = a.attemptId + a.exerciseId;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!daily.has(day(a.submittedAt, timezone))) continue;
    const row = (skills[a.exercise.type] ??= { total: 0, correct: 0 });
    row.total++;
    if (a.correct) row.correct++;
  }
  const mastered = new Set<string>(),
    recall: boolean[] = [];
  for (const c of cards) {
    const logs: typeof c.logs = [];
    for (const log of c.logs) {
      if (log.rating === 0) logs.pop();
      else logs.push(log);
    }
    const successes = new Set(
      logs.filter((x) => x.rating >= 3).map((l) => day(l.reviewedAt, timezone)),
    );
    if (successes.size >= 3 && restore(c.stateJson).scheduled_days >= 7)
      mastered.add(c.senseId);
    for (const x of logs)
      if (
        restore(x.previousState).scheduled_days >= 7 &&
        daily.has(day(x.reviewedAt, timezone))
      )
        recall.push(x.rating >= 3);
  }
  const done = progress.filter((p) => p.completedAt);
  return {
    calendar: [...daily.values()],
    streak: streak(active, timezone),
    skills,
    due: queue.length,
    open,
    history,
    done: done.map((x) => x.lesson.slug),
    encountered: new Set(
      done.flatMap((p) => p.lesson.current?.words.map((x) => x.senseId) ?? []),
    ).size,
    mastered: mastered.size,
    retention: recall.length
      ? Math.round((100 * recall.filter(Boolean).length) / recall.length)
      : null,
  };
}
