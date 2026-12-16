import { z } from "zod";
import { db, lock, json, type Tx } from "@/server/repositories/db";
import {
  preview,
  fresh,
  restore,
  schedulerVersion,
} from "@/features/review/scheduler";
import { check } from "./security";
import { day } from "@/lib/clock";
import { request } from "@/lib/validation";
export const cardInclude = {
  sense: { include: { word: true, examples: { orderBy: { id: "asc" } } } },
} as const;
export async function enroll(
  tx: Tx,
  userId: string,
  ids: string[],
  direction = "READ",
) {
  const now = new Date();
  const senses = await tx.wordSense.findMany({
    where: { id: { in: ids }, reviewStatus: "PUBLISHED" },
    select: { id: true },
  });
  check(
    senses.length === new Set(ids).size,
    404,
    "Không tìm thấy từ đã duyệt.",
  );
  return tx.reviewCard.createMany({
    data: senses.map((s) => ({
      userId,
      senseId: s.id,
      direction,
      stateJson: json(fresh(now)),
      dueAt: now,
      schedulerVersion,
    })),
    skipDuplicates: true,
  });
}
export async function due(userId: string, book?: string, now = new Date()) {
  const prefs = await db.userSettings.findUniqueOrThrow({ where: { userId } });
  const filter = {
    userId,
    dueAt: { lte: now },
    sense: {
      reviewStatus: "PUBLISHED" as const,
      ...(book
        ? { items: { some: { notebookId: book, notebook: { userId } } } }
        : {}),
    },
  };
  const [old, added] = await Promise.all([
    db.reviewCard.findMany({
      where: { ...filter, version: { gt: 0 } },
      include: cardInclude,
      orderBy: { dueAt: "asc" },
      take: 60,
    }),
    db.reviewLog.findMany({
      where: {
        card: { userId },
        version: 1,
        reviewedAt: { gte: new Date(+now - 90000000) },
      },
      select: { reviewedAt: true },
    }),
  ]);
  const left = Math.max(
    0,
    prefs.newLimit -
      added.filter(
        (r) => day(r.reviewedAt, prefs.timezone) === day(now, prefs.timezone),
      ).length,
  );
  const news = await db.reviewCard.findMany({
    where: { ...filter, version: 0 },
    include: cardInclude,
    orderBy: [{ dueAt: "asc" }, { id: "asc" }],
    take: left,
  });
  return [...old, ...news].map((c) => ({
    id: c.id,
    version: c.version,
    direction: c.direction,
    sense: {
      ...c.sense,
      examples:
        c.direction === "SAY" ? c.sense.examples : c.sense.examples.slice(0, 1),
    },
    intervals: preview(c.stateJson, now).map((n) => +n.due - +now),
  }));
}
const review = request.extend({
  expectedVersion: z.int().nonnegative(),
  rating: z.int().min(1).max(4).optional(),
});
export function rate(
  userId: string,
  cardId: string,
  body: unknown,
  undo = false,
) {
  const input = review.parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, "reviews" + userId);
    return applyReview(tx, userId, cardId, input, undo);
  });
}

// Caller holds the per-learner review lock for the entire transaction.
export async function applyReview(
  tx: Tx,
  userId: string,
  cardId: string,
  input: z.infer<typeof review>,
  undo = false,
) {
  const { requestId, expectedVersion, rating } = input;
  const card = await tx.reviewCard.findFirst({
    where: { id: cardId, userId },
  });
  check(card, 404, "Không tìm thấy thẻ.");
  const old = await tx.reviewLog.findUnique({
    where: { cardId_requestId: { cardId, requestId } },
  });
  if (old) return { version: old.version, dueAt: restore(old.nextState).due };
  check(
    card.version === expectedVersion,
    409,
    "Thẻ đã thay đổi ở thiết bị khác.",
    { version: card.version, dueAt: card.dueAt },
  );
  const now = new Date();
  let next;
  if (undo) {
    const last = await tx.reviewLog.findFirst({
      where: { card: { userId } },
      orderBy: [{ reviewedAt: "desc" }, { id: "desc" }],
    });
    check(
      last &&
        last.cardId === cardId &&
        last.version === expectedVersion &&
        last.rating > 0,
      409,
      "Chỉ hoàn tác được lần ôn mới nhất.",
    );
    next = restore(last.previousState);
    await tx.auditLog.create({
      data: {
        actor: userId,
        target: last.id,
        action: "undo",
        diff: { cardId },
      },
    });
    await tx.activityEvent.deleteMany({
      where: { userId, requestId: "review-" + last.id },
    });
  } else {
    check(rating && card.dueAt <= now, 409, "Thẻ chưa đến hạn.");
    next = preview(card.stateJson, now)[rating - 1];
  }
  const version = expectedVersion + 1;
  const log = await tx.reviewLog.create({
    data: {
      cardId,
      rating: undo ? 0 : rating!,
      previousState: json(card.stateJson),
      nextState: json(next),
      requestId,
      version,
      reviewedAt: now,
    },
  });
  await tx.reviewCard.update({
    where: { id: cardId },
    data: { stateJson: json(next), dueAt: next.due, version },
  });
  if (!undo)
    await tx.activityEvent.create({
      data: {
        userId,
        requestId: "review-" + log.id,
        type: "review",
        subject: card.senseId,
        detail: { rating },
      },
    });
  return { version, dueAt: next.due };
}
