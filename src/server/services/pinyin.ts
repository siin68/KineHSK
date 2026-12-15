import { randomInt } from "node:crypto";
import { z } from "zod";
import { db, json, lock, type Tx } from "@/server/repositories/db";
import type { PinyinRound } from "@/generated/prisma/client";
import { id, request } from "@/lib/validation";
import { duration, judge, latinKeys, points } from "@/features/pinyin/rules";
import { check, throttle } from "./security";

const wordSelect = {
  id: true,
  meaningVi: true,
  pinyin: true,
  pinyinNumbered: true,
  word: { select: { simplified: true } },
} as const;
const card = z.object({
  id: z.string(),
  meaningVi: z.string(),
  pinyin: z.string(),
  pinyinNumbered: z.string(),
  word: z.object({ simplified: z.string() }),
});
const turn = request.extend({
  status: z.enum(["correct", "tone", "wrong", "skip"]),
  points: z.int().nonnegative(),
});
const command = z.discriminatedUnion("action", [
  request
    .extend({
      action: z.literal("start"),
      seconds: duration,
      tones: z.boolean(),
    })
    .strict(),
  request
    .extend({
      action: z.literal("answer"),
      roundId: id,
      expectedVersion: z.int().nonnegative(),
      guess: z.string().trim().min(1).max(96).nullable(),
    })
    .strict(),
  request
    .extend({
      action: z.literal("study"),
      versionId: id,
      ids: z.array(id).min(1).max(5),
    })
    .strict(),
]);
export type GameCommand = z.infer<typeof command>;

async function pool(tx: Tx, userId: string) {
  // Each review that is undone loses its activity event. Cards merely saved,
  // enrolled or downloaded have no event. Use the exact completed lesson version.
  const events = await tx.activityEvent.findMany({
    where: { userId, type: { in: ["review", "pinyin-study"] } },
    distinct: ["subject"],
    select: { subject: true },
  });
  return tx.wordSense.findMany({
    where: {
      reviewStatus: "PUBLISHED",
      pinyin: { not: "" },
      meaningVi: { not: "" },
      OR: [
        { id: { in: events.map((e) => e.subject) } },
        {
          lessons: {
            some: {
              version: {
                attempts: { some: { userId, status: "DONE", mode: "lesson" } },
              },
            },
          },
        },
      ],
    },
    select: wordSelect,
  });
}

export async function starter(tx: Tx = db) {
  const lesson = await tx.lesson.findFirst({
    where: {
      slug: "chao-hoi",
      status: "PUBLISHED",
      unit: { status: "PUBLISHED", course: { status: "PUBLISHED" } },
    },
    select: {
      current: {
        select: {
          id: true,
          words: {
            where: { sense: { reviewStatus: "PUBLISHED" } },
            orderBy: { position: "asc" },
            take: 5,
            select: { sense: { select: wordSelect } },
          },
        },
      },
    },
  });
  const version = lesson?.current;
  check(
    version?.words.length,
    404,
    "Chưa có thẻ học nhanh. Hãy chọn một bài trong lộ trình.",
  );
  return {
    versionId: version.id,
    cards: version.words.map(({ sense }) => sense),
  };
}

function unpack(row: PinyinRound) {
  return {
    deck: z.array(card).parse(row.deck),
    turns: z.array(turn).parse(row.turns),
  };
}
function chain(turns: z.infer<typeof turn>[]) {
  let streak = 0,
    best = 0;
  for (const t of turns) {
    streak = t.status === "correct" ? streak + 1 : 0;
    best = Math.max(best, streak);
  }
  return { streak, best };
}

function view(row: PinyinRound) {
  const { deck, turns } = unpack(row);
  const now = Date.now();
  const current = deck[turns.length];
  const done = !current || now >= row.deadline.getTime();
  const answers = turns.map(({ points, status }, i) => ({
    id: deck[i].id,
    hanzi: deck[i].word.simplified,
    pinyin: deck[i].pinyin,
    keys: row.tones
      ? deck[i].pinyinNumbered.replace(/\s+|u:/g, (k) =>
          k === "u:" ? "v" : "",
        )
      : latinKeys(deck[i].pinyin),
    meaning: deck[i].meaningVi,
    points,
    status,
  }));
  return {
    id: row.id,
    seconds: duration.parse(row.seconds),
    tones: row.tones,
    score: row.score,
    total: deck.length,
    version: turns.length,
    ...chain(turns),
    correct: turns.filter((t) => t.status === "correct").length,
    remaining: done ? 0 : row.deadline.getTime() - now,
    prompt: done
      ? null
      : {
          meaning: current.meaningVi,
          syllables: current.pinyin.trim().split(/\s+/).length,
        },
    last: answers.at(-1) ?? null,
    answers: done ? answers : [],
  };
}
export type GameView = ReturnType<typeof view>;

export async function gameLobby(userId: string) {
  const [words, records, latest] = await Promise.all([
    pool(db, userId),
    db.pinyinRound.groupBy({
      by: ["seconds", "tones"],
      where: { userId },
      _max: { score: true },
    }),
    db.pinyinRound.findFirst({
      where: { userId },
      orderBy: { startedAt: "desc" },
    }),
  ]);
  return {
    count: words.length,
    records: records.map((r) => ({
      seconds: r.seconds,
      tones: r.tones,
      score: r._max.score ?? 0,
    })),
    recent: latest ? view(latest) : null,
  };
}
export type Lobby = Awaited<ReturnType<typeof gameLobby>>;
export async function getRound(userId: string, roundId: string) {
  const row = await db.pinyinRound.findFirst({
    where: { id: id.parse(roundId), userId },
  });
  check(row, 404, "Không tìm thấy lượt chơi.");
  return view(row);
}
export async function play(userId: string, body: unknown) {
  const cmd = command.parse(body);
  if (cmd.action !== "answer") await throttle("pinyin:" + userId, 20);
  return db.$transaction(async (tx) => {
    await lock(tx, "pinyin:" + userId);
    if (cmd.action === "study") {
      const pack = await starter(tx);
      check(
        cmd.versionId === pack.versionId &&
          cmd.ids.length === pack.cards.length &&
          cmd.ids.every((id, i) => id === pack.cards[i].id),
        409,
        "Bộ thẻ đã thay đổi. Hãy tải lại trang.",
      );
      await tx.activityEvent.createMany({
        data: cmd.ids.map((subject) => ({
          userId,
          subject,
          type: "pinyin-study",
          requestId: "pinyin-study:" + subject,
        })),
        skipDuplicates: true,
      });
      return { studied: cmd.ids.length };
    }
    if (cmd.action === "start") {
      const prior = await tx.pinyinRound.findUnique({
        where: { userId_requestId: { userId, requestId: cmd.requestId } },
      });
      if (prior) return view(prior);
      const latest = await tx.pinyinRound.findFirst({
        where: { userId },
        orderBy: { startedAt: "desc" },
      });
      if (latest && view(latest).prompt) return view(latest);
      const deck = await pool(tx, userId);
      check(deck.length, 409, "Hãy học ít nhất một từ trước khi chơi.");
      for (let i = deck.length - 1; i > 0; i--) {
        const j = randomInt(i + 1);
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      const startedAt = new Date();
      const row = await tx.pinyinRound.create({
        data: {
          userId,
          requestId: cmd.requestId,
          startedAt,
          deadline: new Date(+startedAt + cmd.seconds * 1000),
          seconds: cmd.seconds,
          tones: cmd.tones,
          deck: json(deck),
          turns: [],
        },
      });
      return view(row);
    }

    const row = await tx.pinyinRound.findFirst({
      where: { id: cmd.roundId, userId },
    });
    check(row, 404, "Không tìm thấy lượt chơi.");
    const { deck, turns } = unpack(row);
    if (turns.some((t) => t.requestId === cmd.requestId)) return view(row);
    if (Date.now() >= row.deadline.getTime()) return view(row);
    check(
      cmd.expectedVersion === turns.length && turns.length < deck.length,
      409,
      "Lượt chơi đã thay đổi. Tải lại để tiếp tục.",
    );
    const status = judge(cmd.guess, deck[turns.length], row.tones);
    const earned = status === "correct" ? points(chain(turns).streak) : 0;
    turns.push({ requestId: cmd.requestId, status, points: earned });
    return view(
      await tx.pinyinRound.update({
        where: { id: row.id },
        data: { turns: json(turns), score: row.score + earned },
      }),
    );
  });
}
