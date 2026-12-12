import { z } from "zod";
import { db, json, lock, type Tx } from "@/server/repositories/db";
import { email, id, roles } from "@/lib/validation";
import { check, permit, type Actor, Problem } from "./security";
import {
  wordFields,
  addWord,
  stage,
  runBatch,
  rowSchema,
  sourceInput,
} from "./imports";
import { lessonBody, prompt, keySchema } from "@/features/lesson/model";
import { grade } from "./grader";
import { digest } from "./security";
import type { Revision } from "@/generated/prisma/client";
import sanitizeHtml from "sanitize-html";
const text = z
  .string()
  .trim()
  .min(1)
  .max(1200)
  .refine(
    (t) =>
      !/[<>]/.test(t) &&
      sanitizeHtml(t, { allowedTags: [], allowedAttributes: {} }).replaceAll(
        "&amp;",
        "&",
      ) === t,
    "Chỉ dùng văn bản thuần.",
  );
const slug = z.string().regex(/^[a-z0-9-]{1,72}$/);
const entity = z.enum(["courses", "units", "lessons", "words", "exercises"]);
const exercise = z.object({
  promptJson: prompt,
  answerJson: keySchema,
  explanation: text,
  weight: z.int().min(1).max(10).default(1),
});
const dataSchemas = {
  courses: z.object({
    slug,
    title: text,
    standardVersion: id,
    level: z.string().max(16),
    track: id,
  }),
  units: z.object({ courseId: id, title: text, position: z.int().positive() }),
  lessons: z.object({
    slug,
    title: text,
    unitId: id,
    position: z.int().positive(),
    objectives: text,
    sourceId: id,
    body: lessonBody,
    senses: z.array(id).min(5).max(10),
    exercises: z.array(exercise).min(6).max(12),
    baseVersion: z.int().min(0),
  }),
  words: rowSchema.extend({ sourceId: id }),
  exercises: exercise.extend({
    lessonId: id,
    position: z.int().min(0).max(11),
    baseVersion: z.int().positive(),
  }),
};
const doc = z
  .object({
    type: z.literal("doc"),
    content: z
      .array(
        z
          .object({
            type: z.literal("paragraph"),
            content: z
              .array(
                z
                  .object({
                    type: z.literal("text"),
                    text,
                    marks: z
                      .array(
                        z.object({ type: z.enum(["bold", "italic"]) }).strict(),
                      )
                      .optional(),
                  })
                  .strict(),
              )
              .optional(),
          })
          .strict(),
      )
      .max(20),
  })
  .strict();
const draft = z.object({
  target: id.nullable().optional(),
  data: z.record(z.string(), z.unknown()),
  note: doc.optional(),
});
export async function listAdmin(user: Actor, q: Record<string, string>) {
  permit(user);
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(5000)
    .default(1)
    .parse(q.page);
  const where = { entity: q.entity ? entity.parse(q.entity) : undefined };
  const [rows, total, logs, sources] = await Promise.all([
    db.revision.findMany({
      where,
      orderBy: q.sort === "type" ? { entity: "asc" } : { updatedAt: "desc" },
      take: 12,
      skip: (page - 1) * 12,
    }),
    db.revision.count({ where }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 15 }),
    db.contentSource.findMany({ take: 50 }),
  ]);
  return { rows, total, logs, sources, page };
}
export async function snapshot(type: string, target: string) {
  if (type === "courses")
    return db.course.findUniqueOrThrow({ where: { id: target } });
  if (type === "units")
    return db.unit.findUniqueOrThrow({ where: { id: target } });
  if (type === "words") {
    const w = await db.wordSense.findUniqueOrThrow({
      where: { id: target },
      include: { word: true, examples: true },
    });
    return dataSchemas.words.parse({ ...w, ...w.word });
  }
  if (type === "exercises") {
    const q = await db.exercise.findUniqueOrThrow({
      where: { id: target },
      include: { lesson: true },
    });
    return { ...q, lessonId: q.lesson.lessonId, baseVersion: q.lesson.version };
  }
  return lessonDraft(db, target);
}
async function lessonDraft(tx: Tx, target: string) {
  const l = await tx.lesson.findUniqueOrThrow({
    where: { id: target },
    include: {
      current: {
        include: {
          steps: true,
          exercises: { orderBy: { position: "asc" } },
          words: { orderBy: { position: "asc" } },
        },
      },
    },
  });
  check(l.current, 409);
  const v = l.current;
  return {
    title: v.title,
    unitId: l.unitId,
    position: l.position,
    objectives: v.objectives,
    slug: l.slug,
    sourceId: v.sourceId,
    body: v.steps.find((s) => s.kind === "grammar-dialogue")?.payloadJson,
    senses: v.words.map((w) => w.senseId),
    exercises: v.exercises,
    baseVersion: v.version,
  };
}
async function publish(tx: Tx, r: Revision) {
  const data = r.data,
    target = r.target;
  if (r.entity === "courses") {
    const item = {
      ...dataSchemas.courses.parse(data),
      status: "PUBLISHED" as const,
    };
    return (
      target
        ? await tx.course.update({ where: { id: target }, data: item })
        : await tx.course.create({ data: item })
    ).id;
  }
  if (r.entity === "units") {
    const item = {
      ...dataSchemas.units.parse(data),
      status: "PUBLISHED" as const,
    };
    await tx.course.findFirstOrThrow({
      where: { id: item.courseId, status: "PUBLISHED" },
    });
    return (
      target
        ? await tx.unit.update({ where: { id: target }, data: item })
        : await tx.unit.create({ data: item })
    ).id;
  }
  if (r.entity === "words") {
    const { sourceId, ...w } = dataSchemas.words.parse(data);
    await tx.contentSource.findUniqueOrThrow({ where: { id: sourceId } });
    const found = target
      ? await tx.wordSense.findUniqueOrThrow({
          where: { id: target },
          include: { word: true },
        })
      : null;
    if (found) {
      check(
        found.reviewStatus === "DRAFT" || found.reviewStatus === "PUBLISHED",
        409,
        "Nghĩa từ đã lưu trữ.",
      );
      check(
        found.word.traditional === (w.traditional ?? w.simplified),
        400,
        "Vui lòng tạo mục mới khi thay đổi chữ phồn thể.",
      );
      check(found.word.simplified === w.simplified, 400, "Chữ gốc không khớp.");
      await tx.wordSense.update({
        where: { id: found.id },
        data: {
          ...wordFields(w),
          sourceId,
          reviewStatus: "PUBLISHED",
          examples: { deleteMany: {}, create: w.examples },
        },
      });
      return found.id;
    }
    const item = await addWord(tx, w, sourceId);
    check(item, 409, "Nghĩa từ đã tồn tại.");
    await tx.wordSense.update({
      where: { id: item.id },
      data: { reviewStatus: "PUBLISHED" },
    });
    return item.id;
  }
  let full = data,
    lessonId = target;
  if (r.entity === "exercises") {
    const q = dataSchemas.exercises.parse(data);
    lessonId = q.lessonId;
    const copy = await lessonDraft(tx, lessonId);
    check(
      copy.baseVersion === q.baseVersion && q.position <= copy.exercises.length,
      409,
      "Bài đã thay đổi.",
    );
    const items: unknown[] = [...copy.exercises];
    items[q.position] = q;
    full = json({ ...copy, exercises: items }) as typeof full;
  }
  const d = dataSchemas.lessons.parse(full);
  await tx.unit.findFirstOrThrow({
    where: {
      id: d.unitId,
      status: "PUBLISHED",
      course: { status: "PUBLISHED" },
    },
  });
  for (const { promptJson: p, answerJson: k } of d.exercises) {
    check(
      !p.senseId || d.senses.includes(p.senseId),
      400,
      "Từ gợi ý phải thuộc bài.",
    );
    if ("options" in p) {
      check(
        new Set(p.options.map((o) => o.id)).size === p.options.length,
        400,
        "Trùng mã phương án.",
      );
      if (p.type !== "order")
        check(
          new Set(p.options.map((o) => o.label.trim())).size ===
            p.options.length,
          400,
          "Trùng nội dung phương án.",
        );
      if (p.type === "match")
        check(
          p.left.length === p.options.length &&
            new Set(p.left.map((l) => l.id)).size === p.left.length,
          400,
          "Số cặp chưa đúng.",
        );
    }
    if (p.type === "speaking" || p.type === "stroke") continue;
    for (const value of k.solutions)
      check(grade(p, k, { type: p.type, value }), 400, "Đáp án không khớp đề.");
  }
  const source = await tx.contentSource.findUniqueOrThrow({
    where: { id: d.sourceId },
  });
  check(
    source.license && source.attribution && source.url,
    400,
    "Thiếu nguồn.",
  );
  check(
    (await tx.wordSense.count({
      where: { id: { in: d.senses }, reviewStatus: "PUBLISHED" },
    })) === d.senses.length,
    400,
    "Cần các nghĩa đã xuất bản, không trùng.",
  );
  const meta = {
    slug: d.slug,
    title: d.title,
    unitId: d.unitId,
    position: d.position,
  };
  const l = lessonId
    ? await tx.lesson.findUniqueOrThrow({
        where: { id: lessonId },
        include: { current: true },
      })
    : await tx.lesson.create({ data: meta, include: { current: true } });
  check(
    (l.current?.version ?? 0) === d.baseVersion,
    409,
    "Học liệu đã đổi phiên bản.",
  );
  const version = await tx.lessonVersion.create({
    data: {
      lessonId: l.id,
      version: d.baseVersion + 1,
      title: d.title,
      objectives: d.objectives,
      sourceId: d.sourceId,
      publishedAt: new Date(),
      words: {
        create: d.senses.map((senseId, position) => ({ senseId, position })),
      },
      steps: {
        create: [
          { kind: "grammar-dialogue", position: 0, payloadJson: json(d.body) },
          ...d.senses.map((senseId, i) => ({
            kind: "word",
            position: i + 1,
            payloadJson: { senseId },
          })),
        ],
      },
      exercises: {
        create: d.exercises.map((x, position) => ({
          ...x,
          type: x.promptJson.type,
          position,
        })),
      },
    },
  });
  await tx.lesson.update({
    where: { id: l.id },
    data: { ...meta, status: "PUBLISHED", currentVersionId: version.id },
  });
  return r.entity === "exercises"
    ? (
        await tx.exercise.findFirstOrThrow({
          where: {
            lessonVersionId: version.id,
            position: dataSchemas.exercises.parse(data).position,
          },
        })
      ).id
    : l.id;
}
export async function admin(
  actor: Actor,
  method: string,
  path: string[],
  body: unknown,
  q: Record<string, string>,
) {
  permit(actor);
  const [kind, key, action] = path;
  if (kind === "roles" && method === "PATCH") {
    permit(actor, ["ADMIN"]);
    const input = z.object({ email, role: roles }).parse(body);
    return db.$transaction(async (tx) => {
      await lock(tx, "roles");
      const user = await tx.user.findFirstOrThrow({
        where: { email: input.email, guest: false },
        select: { id: true, role: true },
      });
      check(user.id !== actor.id, 403, "Không thể tự thay đổi quyền.");
      await tx.user.update({
        where: { id: user.id },
        data: { role: input.role },
      });
      await tx.session.deleteMany({ where: { userId: user.id } });
      await tx.auditLog.create({
        data: {
          actor: actor.id,
          action: "role",
          target: user.id,
          diff: { from: user.role, to: input.role },
        },
      });
      return { role: input.role };
    });
  }
  if (kind === "imports") {
    if (method === "GET")
      return db.importBatch.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { errors: true, source: true },
      });
    if (method === "POST")
      return key === "dry-run"
        ? stage(actor, body)
        : runBatch(actor, key, action);
  }
  if (kind === "sources" && method === "POST") {
    permit(actor, ["ADMIN"]);
    const info = sourceInput.parse(body);
    return db.contentSource.create({
      data: {
        ...info,
        checksum: digest(JSON.stringify(info)),
        reviewer: actor.id,
      },
    });
  }
  const type = entity.parse(kind);
  if (method === "GET")
    return key ? snapshot(type, key) : listAdmin(actor, { ...q, entity: type });
  if (method === "POST" && !key) {
    permit(actor, ["EDITOR", "ADMIN"]);
    const input = draft.parse(body);
    return db.revision.create({
      data: {
        entity: type,
        target: input.target,
        data: json({
          ...dataSchemas[type].parse(input.data),
          note: input.note,
        }),
        author: actor.id,
      },
    });
  }
  if (!key) throw new Problem(404, "Không có bản nháp.");
  const { expectedVersion } = z
    .object({ expectedVersion: z.int().positive() })
    .parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, "publish");
    const r = await tx.revision.findFirstOrThrow({
      where: { id: key, entity: type },
    });
    check(
      r.version === expectedVersion,
      409,
      "Phiên bản đã thay đổi. Hãy tải lại.",
    );
    const changes: {
      status: Revision["status"];
      author?: string;
      reviewer?: string | null;
      target?: string;
      data?: ReturnType<typeof json>;
    } = { status: r.status };
    if (method === "PATCH" && !action) {
      permit(actor, ["EDITOR", "ADMIN"]);
      check(r.status === "DRAFT", 409);
      const d = draft.parse(body);
      changes.author = actor.id;
      changes.reviewer = null;
      changes.data = json({ ...dataSchemas[type].parse(d.data), note: d.note });
    } else if (method === "DELETE" && !action) {
      permit(actor, ["EDITOR", "ADMIN"]);
      check(r.status === "DRAFT", 409);
      changes.status = "ARCHIVED";
    } else if (method === "POST" && action === "review") {
      permit(actor, ["EDITOR", "ADMIN"]);
      check(r.status === "DRAFT", 409);
      changes.status = "PENDING";
    } else if (
      method === "POST" &&
      (action === "approve" || action === "reject")
    ) {
      permit(actor, ["REVIEWER", "ADMIN"]);
      check(
        r.status === "PENDING" && r.author !== actor.id,
        403,
        "Cần người khác kiểm duyệt.",
      );
      changes.status = action === "approve" ? "APPROVED" : "DRAFT";
      changes.reviewer = actor.id;
    } else if (method === "POST" && action === "publish") {
      permit(actor, ["ADMIN"]);
      check(r.status === "APPROVED" && r.reviewer, 409, "Chưa được duyệt.");
      changes.target = await publish(tx, r);
      changes.status = "PUBLISHED";
    } else if (method === "POST" && action === "archive") {
      permit(actor, ["ADMIN"]);
      check(r.status === "PUBLISHED" && r.target, 409);
      check(
        !(await tx.revision.findFirst({
          where: {
            target: r.target,
            entity: type,
            status: "PUBLISHED",
            updatedAt: { gt: r.updatedAt },
          },
        })),
        409,
        "Đã có bản mới hơn. Hãy thao tác trên phiên bản mới nhất.",
      );
      const where = { id: r.target },
        data = { status: "ARCHIVED" as const };
      if (type === "lessons") await tx.lesson.update({ where, data });
      else if (type === "courses") await tx.course.update({ where, data });
      else if (type === "units") await tx.unit.update({ where, data });
      else if (type === "words") {
        check(
          !(await tx.lessonWord.count({ where: { senseId: r.target } })),
          409,
          "Từ đang được sử dụng.",
        );
        await tx.wordSense.update({
          where,
          data: { reviewStatus: "ARCHIVED" },
        });
      } else
        throw new Problem(400, "Tạo phiên bản bài học mới để thay câu hỏi.");
      changes.status = "ARCHIVED";
    } else throw new Problem(400, "Thao tác không hợp lệ.");
    const updated = await tx.revision.update({
      where: { id: key },
      data: { ...changes, version: { increment: 1 } },
    });
    await tx.auditLog.create({
      data: {
        actor: actor.id,
        action: action ?? method,
        target: key,
        diff: { from: r.status, to: updated.status, version: updated.version },
      },
    });
    return updated;
  });
}
