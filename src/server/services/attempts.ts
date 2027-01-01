import { z } from "zod";
import { db, json, lock, type Tx } from "@/server/repositories/db";
import { check } from "./security";
import { grade, publicPrompt, weighted } from "./grader";
import {
  answer,
  prompt,
  keySchema,
  type Question,
} from "@/features/lesson/model";
import { id, request } from "@/lib/validation";
import { enroll } from "./reviews";
import type {
  Exercise,
  AttemptAnswer,
  Prisma,
} from "@/generated/prisma/client";

const start = z
  .object({
    lessonId: id.optional(),
    examId: id.optional(),
    mode: z
      .enum(["lesson", "practice", "listen", "read", "exam", "errors"])
      .optional(),
    previous: id.optional(),
  })
  .refine((x) => !!x.examId !== !!x.lessonId);
export const answerInput = request.extend({ exerciseId: id, answer });
const nav = z.object({
  cursor: z.int().nonnegative(),
  flags: z.array(id).max(200).optional(),
});
const include = {
  answers: { orderBy: [{ submittedAt: "asc" }, { id: "asc" }] },
  lesson: { include: { exercises: { orderBy: { position: "asc" } } } },
  exam: {
    include: {
      items: { orderBy: { position: "asc" }, include: { exercise: true } },
    },
  },
} satisfies Prisma.AttemptInclude;
async function load(tx: Tx, userId: string, attemptId: string) {
  const a = await tx.attempt.findFirst({
    where: { id: attemptId, userId },
    include,
  });
  check(a, 404, "Không tìm thấy lượt học.");
  const all = a.lesson?.exercises ?? a.exam!.items.map((i) => i.exercise);
  const questions = all.filter(
    (q) => !a.retryIds.length || a.retryIds.includes(q.id),
  );
  return { a, questions };
}
export async function abandon(userId: string, attemptId: string) {
  const updated = await db.attempt.updateMany({
    where: { id: attemptId, userId, status: "OPEN", mode: "lesson" },
    data: { status: "ABANDONED" },
  });
  check(updated.count > 0, 404, "Không tìm thấy lượt học đang mở.");
  return { abandoned: true };
}
export async function begin(userId: string, body: unknown) {
  const { examId, lessonId, mode: input, previous } = start.parse(body);
  const mode = examId
    ? input === "practice"
      ? "practice"
      : "exam"
    : (input ?? "lesson");
  check(
    examId || !["exam", "practice"].includes(mode),
    400,
    "Chế độ không hợp lệ.",
  );
  return db.$transaction(async (tx) => {
    await lock(tx, "start" + userId);
    if (mode === "lesson" && lessonId) {
      // Đóng các lượt bài học mở dở cũ ở bài khác để khi hoàn thành bài mới
      // hệ thống không kéo ngược người học về lượt cũ ở chủ đề cũ (như Đời sống).
      await tx.attempt.updateMany({
        where: {
          userId,
          mode: "lesson",
          status: "OPEN",
          lesson: { lessonId: { not: lessonId } },
        },
        data: { status: "ABANDONED" },
      });
    }
    const current = await tx.attempt.findFirst({
      where: {
        userId,
        mode,
        status: "OPEN",
        ...(examId ? { examId } : { lesson: { lessonId } }),
      },
    });
    if (current) {
      await tx.attempt.update({
        where: { id: current.id },
        data: { touchedAt: new Date() },
      });
      return { id: current.id };
    }
    const exam = examId
      ? await tx.exam.findFirst({ where: { id: examId, status: "PUBLISHED" } })
      : null;
    const lesson = lessonId
      ? await tx.lesson.findFirst({
          where: {
            id: lessonId,
            status: "PUBLISHED",
            unit: { status: "PUBLISHED", course: { status: "PUBLISHED" } },
          },
          include: { current: { include: { exercises: true } } },
        })
      : null;
    check(exam || lesson?.current, 404, "Nội dung chưa xuất bản.");
    let retryIds: string[] = [];
    if (mode === "listen" || mode === "read") {
      retryIds = lesson!
        .current!.exercises.filter((q) =>
          mode === "listen"
            ? q.type === "audio"
            : ["reading", "order", "blank"].includes(q.type),
        )
        .map((q) => q.id);
      check(retryIds.length, 400, "Bài chưa có phần luyện này.");
    }
    if (mode === "errors") {
      const prev = await load(tx, userId, id.parse(previous));
      check(
        prev.a.submittedAt &&
          prev.a.lessonVersionId === lesson?.currentVersionId,
        409,
        "Phiên bản bài đã thay đổi.",
      );
      retryIds = prev.questions
        .filter(
          (q) =>
            prev.a.answers.filter((x) => x.exerciseId === q.id).at(-1)
              ?.correct === false,
        )
        .map((q) => q.id);
      check(retryIds.length, 400, "Bạn đã trả lời đúng tất cả.");
    }
    const deadline =
      exam && exam.id !== "placement" && mode === "exam"
        ? new Date(Date.now() + exam.durationSeconds * 1000)
        : null;
    const a = await tx.attempt.create({
      data: {
        userId,
        mode,
        examId,
        lessonVersionId: lesson?.currentVersionId,
        deadline,
        retryIds,
      },
    });
    if (lesson && mode === "lesson")
      await tx.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId: lesson.id } },
        create: { userId, lessonId: lesson.id, status: "STARTED", lastStep: 0 },
        update: { lastStep: 0 },
      });
    return { id: a.id };
  });
}
function feedback(q: Exercise, correct: boolean | null) {
  const { display, example } = keySchema.parse(q.answerJson);
  return {
    correct,
    senseId: prompt.parse(q.promptJson).senseId,
    solution: display,
    explanation: q.explanation,
    example,
  };
}
function last(answers: AttemptAnswer[], q: Exercise) {
  return answers.filter((x) => x.exerciseId === q.id).at(-1);
}
function value(q: Exercise, answers: AttemptAnswer[]) {
  const ans = last(answers, q);
  return ans
    ? ans.correct
    : ["stroke", "speaking"].includes(q.type)
      ? null
      : false;
}
export async function attempt(
  userId: string,
  attemptId: string,
): Promise<SessionView> {
  const { a, questions } = await load(db, userId, attemptId);
  if (a.deadline && a.deadline <= new Date() && !a.submittedAt) {
    await submit(userId, attemptId, { requestId: crypto.randomUUID() });
    return attempt(userId, attemptId) as Promise<SessionView>;
  }
  const prompts = questions.map((q) => publicPrompt(q.promptJson, a.id + q.id));
  const ids = prompts.flatMap((p) =>
    p.type === "meaning" && p.senseId ? [p.senseId] : [],
  );
  const readings = ids.length
    ? await db.wordSense.findMany({
        where: { id: { in: ids }, reviewStatus: "PUBLISHED" },
        select: {
          id: true,
          pinyin: true,
          word: { select: { simplified: true } },
        },
      })
    : [];
  const bySense = new Map(readings.map((s) => [s.id, s]));
  const items: Question[] = questions.map((q, index) => {
    const saved = last(a.answers, q);
    const visible = !!a.submittedAt || (!!saved && a.mode !== "exam");
    const publicQuestion = prompts[index];
    const sense =
      publicQuestion.type === "meaning" && publicQuestion.senseId
        ? bySense.get(publicQuestion.senseId)
        : undefined;
    if (!visible) delete publicQuestion.senseId;
    return {
      id: q.id,
      prompt: publicQuestion,
      ...(sense && sense.word.simplified === publicQuestion.cue
        ? { cuePinyin: sense.pinyin }
        : {}),
      answered: !!saved,
      selected: saved ? answer.parse(saved.answerJson) : undefined,
      feedback: visible ? feedback(q, value(q, a.answers)) : undefined,
    };
  });
  return {
    id: a.id,
    title: a.lesson?.title ?? a.exam!.title,
    slug: a.lesson?.lessonId ?? null,
    examId: a.examId,
    mode: a.mode,
    cursor: a.cursor,
    flags: a.flags,
    items,
    deadline: a.deadline?.getTime() ?? null,
    now: Date.now(),
    done: !!a.submittedAt,
    score: a.score,
  };
}
export interface SessionView {
  id: string;
  title: string;
  slug: string | null;
  examId: string | null;
  mode: string;
  cursor: number;
  flags: string[];
  items: Question[];
  deadline: number | null;
  now: number;
  done: boolean;
  score: number | null;
}
function active(a: { submittedAt: Date | null; deadline: Date | null }) {
  check(
    !a.submittedAt && (!a.deadline || a.deadline > new Date()),
    409,
    "Bài đã nộp hoặc hết giờ.",
  );
}
export function recordAnswer(userId: string, attemptId: string, body: unknown) {
  const input = answerInput.parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, attemptId);
    const { a, questions } = await load(tx, userId, attemptId);
    const q = questions.find((q) => q.id === input.exerciseId);
    check(q, 400, "Câu hỏi không thuộc lượt làm bài.");
    const old = a.answers.find((ans) => ans.requestId === input.requestId);
    if (old) {
      check(
        old.exerciseId === q.id &&
          JSON.stringify(answer.parse(old.answerJson)) ===
            JSON.stringify(input.answer),
        409,
        "Yêu cầu cũ đã lưu câu trả lời khác.",
      );
      return a.mode === "exam" ? {} : feedback(q, old.correct);
    }
    active(a);
    const correct = grade(q.promptJson, q.answerJson, input.answer);
    const now = new Date();
    check(!a.deadline || now < a.deadline, 409, "Đã hết giờ.");
    const saved = await tx.attemptAnswer.create({
      data: {
        attemptId,
        exerciseId: q.id,
        answerJson: json(input.answer),
        correct,
        requestId: input.requestId,
        submittedAt: now,
      },
    });
    await tx.activityEvent.create({
      data: {
        type: "answer",
        subject: q.type,
        userId,
        requestId: "answer-" + saved.id,
        seconds: Math.max(
          0,
          Math.min(90, Math.floor((+now - +a.touchedAt) / 1000)),
        ),
        detail: { first: !last(a.answers, q) },
      },
    });
    await tx.attempt.update({
      where: { id: a.id },
      data: { touchedAt: now, cursor: questions.indexOf(q) },
    });
    return a.mode === "exam" ? {} : feedback(q, correct);
  });
}
export function navigate(userId: string, attemptId: string, body: unknown) {
  const { cursor, flags } = nav.parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, attemptId);
    const { a, questions } = await load(tx, userId, attemptId);
    active(a);
    check(
      cursor < questions.length &&
        (!flags || flags.every((id) => questions.some((q) => q.id === id))),
      400,
      "Bước không hợp lệ.",
    );
    await tx.attempt.update({ where: { id: a.id }, data: { cursor, flags } });
    if (a.lesson && a.mode === "lesson")
      await tx.lessonProgress.updateMany({
        where: { userId, lessonId: a.lesson.lessonId },
        data: { lastStep: cursor },
      });
    return { cursor };
  });
}
export function submit(userId: string, attemptId: string, body: unknown) {
  const { requestId } = request.parse(body);
  return db.$transaction(async (tx) => {
    await lock(tx, attemptId);
    const { a, questions } = await load(tx, userId, attemptId);
    if (a.submittedAt) return { score: a.score };
    check(
      a.examId || questions.every((q) => last(a.answers, q)),
      409,
      "Vui lòng trả lời hoặc bỏ qua từng câu.",
    );
    const score = weighted(
      questions.map((q) => ({
        correct: value(q, a.answers),
        weight: q.weight,
      })),
    );
    const now = new Date();
    await tx.attempt.update({
      where: { id: a.id },
      data: { score, status: "DONE", submittedAt: now, submitKey: requestId },
    });
    if (a.lesson && a.mode === "lesson") {
      const lessonId = a.lesson.lessonId;
      await tx.lessonProgress.update({
        where: { userId_lessonId: { userId, lessonId } },
        data: { completedAt: now, status: "DONE", lastStep: questions.length },
      });
      const senses = await tx.lessonWord.findMany({
        where: {
          lessonVersionId: a.lesson.id,
          sense: { reviewStatus: "PUBLISHED" },
        },
        orderBy: { position: "asc" },
      });
      await enroll(
        tx,
        userId,
        senses.map((w) => w.senseId),
      );
    }
    await tx.activityEvent.create({
      data: {
        type: "submit",
        subject: a.id,
        userId,
        requestId: "done-" + a.id,
        detail: { score },
      },
    });
    return { score };
  });
}
