import { randomInt } from "node:crypto";
import { z } from "zod";
import { db, json, lock, type Tx } from "@/server/repositories/db";
import { type AdvanceRound } from "@/generated/prisma/client";
import { id, request } from "@/lib/validation";
import { missLimit, stepFor } from "@/lib/stages";
import { catalog } from "./catalog";
import { check, digest } from "./security";

const command = z.discriminatedUnion("action", [
  request
    .extend({ action: z.literal("start"), slug: id, revision: id })
    .strict(),
  request
    .extend({
      action: z.literal("answer"),
      roundId: id,
      index: z.int().nonnegative(),
      choice: z.int().min(0).max(3).nullable(),
    })
    .strict(),
]);
export type AdvanceCommand = z.infer<typeof command>;
const card = z.object({
  id: z.string(),
  hanzi: z.string(),
  pinyin: z.string(),
  meaning: z.string(),
});
const question = card.extend({
  kind: z.enum(["meaning", "hanzi", "pinyin"]),
  choices: z.array(z.string()).length(4),
});
const turn = request.extend({
  choice: z.number().nullable(),
  correct: z.boolean(),
});
type Card = z.infer<typeof card>;
type Turn = z.infer<typeof turn>;

function shuffle<T>(items: T[]) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function stripTone(pinyin: string) {
  return pinyin
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, "");
}

// Prefer plausible distractors (same character length, close initial/syllable) so advance checks test real mastery.
function distractorScore(
  target: Card,
  candidate: Card,
  kind: "meaning" | "hanzi" | "pinyin",
) {
  let score = 0;
  if (candidate.hanzi.length === target.hanzi.length) score += 3;
  const a = stripTone(target.pinyin);
  const b = stripTone(candidate.pinyin);
  if (a === b) score += 5;
  else if (a[0] && a[0] === b[0]) score += 2;
  if (kind === "meaning") {
    const lenDiff = Math.abs(candidate.meaning.length - target.meaning.length);
    if (lenDiff <= 6) score += 1;
  }
  return score;
}

function makeDeck(cards: Card[]) {
  return shuffle(cards).map((word, index) => {
    const options = ["meaning", "hanzi", "pinyin"] as const;
    const kind = options[index % 3];
    const other = cards.filter(
      (c) =>
        c.hanzi !== word.hanzi &&
        c.meaning !== word.meaning &&
        c[kind] !== word[kind],
    );
    const ranked = shuffle(other).sort(
      (a, b) => distractorScore(word, b, kind) - distractorScore(word, a, kind),
    );
    const seen = new Set<string>();
    const pool: string[] = [];
    for (const item of ranked) {
      const val = item[kind];
      if (!seen.has(val)) {
        seen.add(val);
        pool.push(val);
      }
      if (pool.length >= 6) break;
    }
    const wrong = shuffle(pool).slice(0, 3);
    check(wrong.length === 3, 409, "Chưa đủ từ khác nhau để tạo câu hỏi.");
    return { ...word, kind, choices: shuffle([...wrong, word[kind]]) };
  });
}

async function scope(tx: Tx, slug: string) {
  const step = stepFor(await catalog(tx), slug);
  if (!step?.next) return null;
  const versions = step.covered.map((l) => l.currentVersionId!);
  const rows = await tx.lessonWord.findMany({
    where: {
      lessonVersionId: { in: versions },
      sense: { reviewStatus: "PUBLISHED" },
    },
    select: {
      sense: {
        select: {
          id: true,
          word: { select: { simplified: true } },
          pinyin: true,
          meaningVi: true,
        },
      },
    },
    orderBy: [{ lessonVersionId: "asc" }, { position: "asc" }],
  });
  const cards = new Map<string, Card>();
  for (const { sense } of rows) {
    const { id, word, pinyin, meaningVi } = sense;
    if (pinyin && meaningVi)
      cards.set(id, { id, hanzi: word.simplified, pinyin, meaning: meaningVi });
  }
  const words = [...cards.values()];
  const target = step.next.items[0];
  const revision = digest(
    JSON.stringify([versions, words, target.id, step.next.key]),
  );
  return {
    words,
    covered: step.covered.map((l) => l.id),
    meta: {
      slug,
      revision,
      stage: step.current.key,
      title: step.current.title,
      target: target.slug,
      next: step.next.title,
      nextStage:
        step.next.items[0].unit.course.track ===
          step.covered[0].unit.course.track &&
        step.covered[0].unit.course.track !== "hsk"
          ? step.next.level
          : null,
      nextTitle: target.title,
      total: words.length,
      lessonCount: step.covered.length,
    },
  };
}

function view(row: AdvanceRound) {
  const deck = z.array(question).parse(row.deck);
  const moves = z.array(turn).parse(row.turns);
  const mistakes = moves.flatMap((t, i) => (t.correct ? [] : [i]));
  const current = row.status === "OPEN" ? deck[moves.length] : undefined;
  function review(i: number) {
    const item = deck[i],
      move = moves[i];
    return {
      id: item.id,
      hanzi: item.hanzi,
      meaning: item.meaning,
      pinyin: item.pinyin,
      correct: move.correct,
      answer: move.choice === null ? null : item.choices[move.choice],
    };
  }
  return {
    id: row.id,
    status: row.status,
    count: moves.length,
    total: deck.length,
    misses: mistakes.length,
    last: moves.length ? review(moves.length - 1) : null,
    mistakes: current ? [] : mistakes.map(review),
    current: current
      ? {
          cue: current.kind === "hanzi" ? current.meaning : current.hanzi,
          ...(current.kind === "meaning" ? { cuePinyin: current.pinyin } : {}),
          kind: current.kind,
          choices: current.choices,
        }
      : null,
  };
}
export type AdvanceView = ReturnType<typeof view>;

export async function advancePage(userId: string, slug: string) {
  const plan = await scope(db, slug);
  if (!plan) return null;
  const { stage, revision } = plan.meta;
  const [row, attempt] = await Promise.all([
    db.advanceRound.findFirst({
      where: { userId, stage, revision },
      orderBy: { startedAt: "desc" },
    }),
    db.attempt.findFirst({
      where: {
        userId,
        mode: "lesson",
        status: "OPEN",
        lesson: { lesson: { slug } },
      },
      select: { id: true, cursor: true },
    }),
  ]);
  return { ...plan.meta, round: row ? view(row) : null, attempt };
}
export type AdvancePage = NonNullable<Awaited<ReturnType<typeof advancePage>>>;

const changed = "Nội dung cấp đã thay đổi. Hãy tải lại trang để nhận đề mới.";
export async function playAdvance(userId: string, body: unknown) {
  const input = command.parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, "advance:" + userId);
    if (input.action === "start") {
      const plan = await scope(tx, input.slug);
      check(plan, 404, "Không có cấp tiếp theo.");
      const { stage, revision, target } = plan.meta;
      check(revision === input.revision, 409, changed);
      const repeat = await tx.advanceRound.findUnique({
        where: { userId_requestId: { userId, requestId: input.requestId } },
      });
      if (repeat) {
        check(repeat.revision === revision, 409, changed);
        return view(repeat);
      }
      const row = await tx.advanceRound.findFirst({
        where: { userId, stage, revision, status: { in: ["OPEN", "PASSED"] } },
      });
      if (row) return view(row);
      check(plan.words.length >= 4, 409, "Chưa đủ từ để kiểm tra.");
      return view(
        await tx.advanceRound.create({
          data: {
            userId,
            stage,
            revision,
            slug: input.slug,
            target,
            requestId: input.requestId,
            deck: json(makeDeck(plan.words)),
            turns: [],
          },
        }),
      );
    }
    const row = await tx.advanceRound.findFirst({
      where: { id: input.roundId, userId },
    });
    check(row, 404, "Không tìm thấy lượt học vượt.");
    const moves = z.array(turn).parse(row.turns);
    const prior = moves.findIndex((t) => t.requestId === input.requestId);
    if (prior !== -1) {
      check(
        prior === input.index && moves[prior].choice === input.choice,
        409,
        "Lựa chọn này đã được ghi khác.",
      );
      return view(row);
    }
    check(
      row.status === "OPEN" && moves.length === input.index,
      409,
      "Lượt này đã thay đổi. Hãy tải lại để tiếp tục.",
    );
    const deck = z.array(question).parse(row.deck);
    const q = deck[input.index];
    check(q, 409, "Đã hết câu hỏi.");
    const correct =
      input.choice !== null && q.choices[input.choice] === q[q.kind];
    const move: Turn = {
      requestId: input.requestId,
      choice: input.choice,
      correct,
    };
    moves.push(move);
    const failed = moves.filter((t) => !t.correct).length >= missLimit;
    const status = failed
      ? "FAILED"
      : moves.length === deck.length
        ? "PASSED"
        : "OPEN";
    if (status === "PASSED") {
      const plan = await scope(tx, row.slug);
      check(plan?.meta.revision === row.revision, 409, changed);
      await tx.lessonProgress.createMany({
        data: plan.covered.map((lessonId) => ({
          lessonId,
          userId,
          status: "ADVANCED",
          lastStep: 0,
        })),
        skipDuplicates: true,
      });
      await tx.lessonProgress.updateMany({
        where: { userId, lessonId: { in: plan.covered }, completedAt: null },
        data: { status: "ADVANCED" },
      });
    }
    const updated = await tx.advanceRound.update({
      where: { id: row.id },
      data: { turns: json(moves), status },
    });
    await tx.activityEvent.create({
      data: {
        userId,
        type: "advance",
        subject: row.stage,
        requestId: "advance-" + row.id + "-" + input.index,
        seconds: Math.max(
          0,
          Math.min(
            90,
            Math.floor((+updated.updatedAt - +row.updatedAt) / 1000),
          ),
        ),
        detail: { status, correct },
      },
    });
    return view(updated);
  });
}
