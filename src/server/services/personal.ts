import { db, json } from "@/server/repositories/db";
import { z } from "zod";
import { direction, eventInput, id, settings } from "@/lib/validation";
import { check } from "./security";
import { enroll } from "./reviews";
import { wordInfo } from "./catalog";
export async function preferences(userId: string, body: unknown) {
  const data = settings.parse(body);
  // Khi đổi lộ trình ưu tiên, dọn các lượt mở thử chưa làm câu nào (cursor = 0)
  // để nút "Học tiếp" không bị ghim vào bài cũ chưa học.
  if (data.track) {
    await db.attempt.updateMany({
      where: {
        userId,
        mode: "lesson",
        status: "OPEN",
        cursor: 0,
        answers: { none: {} },
      },
      data: { status: "ABANDONED" },
    });
  }
  return db.userSettings.update({
    where: { userId },
    data,
  });
}
export async function save(
  userId: string,
  senseId: string,
  body: unknown,
  remove = false,
) {
  const where = { userId, senseId };
  if (remove) {
    const { confirm } = z
      .object({ confirm: z.boolean().optional() })
      .parse(body);
    if (confirm) return db.savedWord.deleteMany({ where });
    const removed = await db.savedWord.deleteMany({
      where: { ...where, note: "", tag: "" },
    });
    if (!removed.count)
      check(
        !(await db.savedWord.count({ where })),
        409,
        "Bỏ thích sẽ xóa cả ghi chú và nhãn của từ này. Bạn vẫn muốn bỏ thích?",
      );
    return removed;
  }
  const input = z
    .object({
      note: z.string().max(800).optional(),
      tag: z.string().max(50).optional(),
    })
    .parse(body);
  check(
    await db.wordSense.findFirst({
      where: { id: senseId, reviewStatus: "PUBLISHED" },
    }),
    404,
    "Không tìm thấy từ.",
  );
  return db.savedWord.upsert({
    where: { userId_senseId: where },
    update: input,
    create: { ...where, ...input },
  });
}
export async function activity(userId: string, body: unknown) {
  const e = eventInput.parse(body);
  return db.activityEvent.upsert({
    where: { userId_requestId: { userId, requestId: e.requestId } },
    update: {},
    create: { userId, ...e },
  });
}
export function books(userId: string) {
  return db.notebook.findMany({
    where: { userId },
    include: { items: { include: { sense: { include: wordInfo } } } },
  });
}
export function saved(userId: string) {
  return db.savedWord.findMany({
    where: { userId, sense: { reviewStatus: "PUBLISHED" } },
    include: { sense: { include: wordInfo } },
  });
}
export async function notebook(userId: string, body: unknown) {
  const {
    action,
    bookId,
    title,
    ids,
    direction: dir,
  } = z
    .object({
      action: z.enum(["create", "rename", "delete", "add", "remove", "enroll"]),
      bookId: id.optional(),
      title: z.string().trim().min(1).max(80).optional(),
      ids: z.array(id).max(300).default([]),
      direction: direction.default("READ"),
    })
    .parse(body);
  return db.$transaction(async (tx) => {
    if (action === "enroll") return enroll(tx, userId, ids, dir);
    let current = bookId;
    if (action === "create")
      current = (
        await tx.notebook.create({ data: { userId, title: id.parse(title) } })
      ).id;
    check(
      current &&
        (await tx.notebook.findFirst({ where: { id: current, userId } })),
      404,
      "Không tìm thấy bộ từ.",
    );
    if (action === "delete")
      return tx.notebook.delete({ where: { id: current, userId } });
    if (action === "rename")
      return tx.notebook.update({
        where: { id: current, userId },
        data: { title: id.parse(title) },
      });
    if (action === "remove")
      return tx.notebookItem.deleteMany({
        where: { notebookId: current, senseId: { in: ids } },
      });
    await enroll(tx, userId, ids, dir);
    return tx.notebookItem.createMany({
      data: ids.map((senseId) => ({ senseId, notebookId: current })),
      skipDuplicates: true,
    });
  });
}
export async function exportData(userId: string) {
  const where = { userId };
  // Split queries into two batches to stay well within the pg connection pool size.
  const [prefs, words, notebooks, cards, progress, attempts] =
    await Promise.all([
      db.userSettings.findUniqueOrThrow({ where }),
      saved(userId),
      books(userId),
      db.reviewCard.findMany({ where, include: { logs: true } }),
      db.lessonProgress.findMany({ where }),
      db.attempt.findMany({ where, include: { answers: true } }),
    ]);
  const [events, pinyinRounds, advances, pronunciation, typingMistakes] =
    await Promise.all([
      db.activityEvent.findMany({ where }),
      db.pinyinRound.findMany({
        where,
        select: {
          startedAt: true,
          deadline: true,
          seconds: true,
          tones: true,
          score: true,
          turns: true,
        },
      }),
      db.advanceRound.findMany({
        where,
        select: {
          stage: true,
          slug: true,
          target: true,
          status: true,
          turns: true,
          startedAt: true,
          updatedAt: true,
        },
      }),
      db.pronunciationItem.findMany({ where }),
      db.pinyinMistake.findMany({ where }),
    ]);
  return {
    version: 1,
    settings: settings.parse(
      Object.fromEntries(Object.entries(prefs).filter(([k]) => k !== "userId")),
    ),
    words,
    notebooks,
    cards,
    progress,
    pinyinRounds,
    advances,
    pronunciation,
    typingMistakes,
    attempts: attempts.map((a) =>
      a.mode === "exam" && a.status === "OPEN"
        ? { ...a, answers: a.answers.map((x) => ({ ...x, correct: null })) }
        : a,
    ),
    events: events.map((e) =>
      e.type === "answer" ? { ...e, detail: null } : e,
    ),
  };
}
export async function restorePersonal(userId: string, body: unknown) {
  const data = z
    .object({
      version: z.literal(1),
      settings,
      words: z
        .array(
          z.object({
            senseId: id,
            note: z.string().max(800),
            tag: z.string().max(50),
          }),
        )
        .max(5000),
      notebooks: z
        .array(
          z.object({
            title: id,
            items: z.array(z.object({ senseId: id })).max(1000),
          }),
        )
        .max(100),
    })
    .parse(body);
  return db.$transaction(async (tx) => {
    const ids = [
      ...new Set(
        [...data.words, ...data.notebooks.flatMap((n) => n.items)].map(
          (w) => w.senseId,
        ),
      ),
    ];
    check(
      (await tx.wordSense.count({
        where: { id: { in: ids }, reviewStatus: "PUBLISHED" },
      })) === ids.length,
      400,
      "Tệp chứa từ chưa có trong hệ thống này.",
    );
    await tx.userSettings.update({ where: { userId }, data: data.settings });
    await tx.savedWord.createMany({
      data: data.words.map((w) => ({ ...w, userId })),
      skipDuplicates: true,
    });
    for (const n of data.notebooks) {
      const book = await tx.notebook.upsert({
        where: { userId_title: { userId, title: n.title } },
        create: { userId, title: n.title },
        update: {},
      });
      await tx.notebookItem.createMany({
        data: n.items.map((i) => ({ ...i, notebookId: book.id })),
        skipDuplicates: true,
      });
    }
    return { count: ids.length };
  });
}
export async function forget(userId: string, body: unknown) {
  z.object({ confirm: z.literal("XÓA") }).parse(body);
  return db.$transaction(async (tx) => {
    const me = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    check(
      me.role === "LEARNER",
      403,
      "Hãy chuyển quyền quản trị trước khi xóa.",
    );
    await tx.auditLog.updateMany({
      where: { actor: userId },
      data: { actor: "deleted", diff: json({}) },
    });
    await tx.user.delete({ where: { id: userId } });
    return { deleted: true };
  });
}
