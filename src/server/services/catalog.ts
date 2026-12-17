import { db, type Tx } from "@/server/repositories/db";
import { orderLessons } from "@/lib/stages";
import { searchable, vietnamese } from "@/lib/normalization";
import { z } from "zod";
import { id } from "@/lib/validation";
import { check } from "./security";
import { lessonBody } from "@/features/lesson/model";
import { Prisma } from "@/generated/prisma/client";
import { lookupReference } from "./cvdict";
const live = {
  status: "PUBLISHED",
  currentVersionId: { not: null },
  unit: { status: "PUBLISHED", course: { status: "PUBLISHED" } },
} as const;
export const wordInfo = {
  word: true,
  examples: { include: { audio: true } },
  source: true,
} as const;
export async function catalog(tx: Tx = db) {
  const lessons = await tx.lesson.findMany({
    where: live,
    include: {
      unit: { include: { course: true } },
      current: {
        select: {
          objectives: true,
          version: true,
          _count: { select: { words: true, exercises: true } },
        },
      },
    },
    orderBy: [
      { unit: { position: "asc" } },
      { position: "asc" },
      { id: "asc" },
    ],
  });
  return orderLessons(lessons);
}
export async function lesson(slug: string) {
  const item = await db.lesson.findFirst({
    where: { ...live, OR: [{ slug }, { id: slug }] },
    include: {
      unit: { include: { course: true } },
      current: {
        include: {
          steps: { where: { kind: "grammar-dialogue" } },
          words: {
            orderBy: { position: "asc" },
            include: { sense: { include: wordInfo } },
          },
          _count: { select: { exercises: true } },
        },
      },
    },
  });
  if (!item?.current) return null;
  const { words, steps, ...version } = item.current;
  return {
    ...version,
    slug: item.slug,
    track: item.unit.course.track,
    level: item.unit.course.level,
    body: lessonBody.parse(steps[0].payloadJson),
    senses: words.map((w) => w.sense),
  };
}
const searchSchema = z.object({
  q: z.string().max(100).default(""),
  cursor: id.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  pos: id.optional(),
  tag: id.optional(),
  level: id.optional(),
  source: id.optional(),
  refPage: z.coerce.number().int().min(1).max(125000).default(1),
});
export async function search(raw: unknown) {
  const { q, cursor, limit, pos, tag, level, source, refPage } =
    searchSchema.parse(raw);
  const filtered = !!(level || tag || pos);
  if (source === "cvdict") {
    return {
      items: [],
      next: null,
      reference: filtered ? null : await lookupReference(q, refPage, []),
    };
  }
  const vi = vietnamese(q),
    py = searchable(q);
  let after = "";
  if (cursor) {
    after = Buffer.from(cursor, "base64url").toString();
    check(/^[a-z0-9-]+$/i.test(after), 400, "Vị trí trang không hợp lệ.");
  }
  const OR: Prisma.WordSenseWhereInput[] = [
    { word: { normalizedSearch: { contains: q.trim() } } },
  ];
  if (py) OR.push({ normalizedPinyin: { contains: py } });
  if (vi) OR.push({ normalizedVi: { contains: vi } });
  const rows = await db.wordSense.findMany({
    where: {
      reviewStatus: "PUBLISHED",
      pos,
      tag,
      level,
      sourceId: source,
      id: { gt: after },
      OR,
    },
    include: wordInfo,
    orderBy: { id: "asc" },
    take: limit + 1,
  });
  const items = rows.slice(0, limit);
  return {
    items,
    reference:
      q.trim() && !filtered && !cursor && !source
        ? await lookupReference(q, refPage, items)
        : null,
    next:
      rows.length > limit
        ? Buffer.from(rows[limit - 1].id).toString("base64url")
        : null,
  };
}
export const word = (id: string) =>
  db.wordSense.findFirst({
    where: { id, reviewStatus: "PUBLISHED" },
    include: wordInfo,
  });
export const character = (hanzi: string) =>
  db.character.findFirst({
    where: {
      hanzi,
      words: {
        some: { word: { senses: { some: { reviewStatus: "PUBLISHED" } } } },
      },
    },
    include: {
      words: {
        include: {
          word: {
            include: {
              senses: {
                where: { reviewStatus: "PUBLISHED" },
                include: wordInfo,
              },
            },
          },
        },
      },
    },
  });
export async function coverage() {
  const [
    byLevel,
    lessons,
    questions,
    examples,
    chars,
    audio,
    words,
    needsReview,
  ] = await Promise.all([
    db.wordSense.groupBy({
      by: ["level"],
      where: { reviewStatus: "PUBLISHED" },
      _count: true,
    }),
    db.lesson.findMany({
      where: live,
      select: {
        current: { select: { steps: { where: { kind: "grammar-dialogue" } } } },
      },
    }),
    db.exercise.count({ where: { lesson: { activeFor: live } } }),
    db.example.findMany({
      where: { sense: { reviewStatus: "PUBLISHED" } },
      select: { text: true },
      distinct: ["text"],
    }),
    db.character.count({ where: { strokeDataRef: { not: null } } }),
    db.audioAsset.count(),
    db.wordSense.count({
      where: { reviewStatus: "PUBLISHED", meaningVi: { not: "" } },
    }),
    db.wordSense.count({
      where: { reviewStatus: { in: ["DRAFT", "PENDING"] } },
    }),
  ]);
  const bodies = lessons
    .map((l) => lessonBody.safeParse(l.current?.steps[0]?.payloadJson))
    .flatMap((r) => (r.success ? [r.data] : []));
  return {
    byLevel,
    lessons: lessons.length,
    questions,
    examples: new Set(
      [...examples, ...bodies.flatMap((x) => x.examples)].map((e) => e.text),
    ).size,
    dialogues: bodies.length,
    chars,
    audio,
    words,
    needsReview,
  };
}
