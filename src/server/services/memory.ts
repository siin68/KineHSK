import { z } from "zod";
import prompts from "../../../content/speaking.json";
import { db, lock } from "@/server/repositories/db";
import { id, request } from "@/lib/validation";
import {
  examplesFor,
  intervalGrade,
  recallResult,
  type MemoryWord,
} from "@/features/lesson/memory-model";
import { check } from "./security";
import { applyReview, enroll } from "./reviews";
import type { lesson } from "./catalog";

export function memoryWords(
  item: NonNullable<Awaited<ReturnType<typeof lesson>>>,
): MemoryWord[] {
  const tasks = Object.hasOwn(prompts, item.slug)
    ? prompts[item.slug as keyof typeof prompts]
    : [];
  return item.senses.flatMap((s) => {
    if (s.reviewStatus !== "PUBLISHED") return [];
    const hanzi = s.word.simplified;
    const examples = examplesFor(hanzi, s.examples);
    if (!examples.length) return [];
    const pick = ({
      text,
      pinyin,
      translationVi,
    }: (typeof examples)[number]) => ({ text, pinyin, translationVi });
    return [
      {
        id: s.id,
        hanzi,
        pinyin: s.pinyin,
        meaning: s.meaningVi,
        sample: pick(examples[0]),
        speech: pick(examples[1] ?? examples[0]),
        prompt: tasks.find(({ term }) => term === hanzi),
      },
    ];
  });
}

const base = request.extend({ versionId: id, senseId: id });
const rating = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const input = z.discriminatedUnion("action", [
  base
    .extend({
      action: z.literal("recall"),
      guess: z.string().trim().min(1).max(96).nullable(),
    })
    .strict(),
  base
    .extend({
      action: z.literal("speak"),
      recallId: id,
      rating,
      hint: z.boolean(),
    })
    .strict(),
]);
const recallData = z.object({
  versionId: id,
  result: z.enum(["correct", "wrong", "tone", "skip"]),
});
const speechData = z.object({
  versionId: id,
  rating,
  hint: z.boolean(),
  dueAt: z.string(),
  scheduled: z.boolean(),
});

export async function memoryAction(userId: string, body: unknown) {
  const action = input.parse(body);
  const { versionId, senseId, requestId } = action;
  return db.$transaction(async (tx) => {
    await lock(tx, "reviews" + userId);
    const item = await tx.lessonWord.findFirst({
      where: {
        lessonVersionId: versionId,
        senseId,
        version: {
          activeFor: {
            status: "PUBLISHED",
            unit: { status: "PUBLISHED", course: { status: "PUBLISHED" } },
          },
        },
        sense: { reviewStatus: "PUBLISHED" },
      },
      select: {
        sense: {
          select: {
            word: { select: { simplified: true } },
            pinyin: true,
            pinyinNumbered: true,
            examples: { select: { text: true } },
          },
        },
      },
    });
    check(
      item &&
        item.sense.examples.some((e) =>
          e.text.includes(item.sense.word.simplified),
        ),
      409,
      "Nội dung đã đổi. Hãy mở lại bài học.",
    );
    if (action.action === "recall") {
      const result = recallResult(
        action.guess,
        item.sense.word.simplified,
        item.sense,
      );
      const event = await tx.activityEvent.upsert({
        where: {
          userId_requestId: { userId, requestId: "memory-" + requestId },
        },
        update: {},
        create: {
          userId,
          type: "memory-recall",
          subject: senseId,
          requestId: "memory-" + requestId,
          detail: { versionId, result },
        },
      });
      const value = recallData.parse(event.detail);
      check(
        event.subject === senseId &&
          value.versionId === versionId &&
          value.result === result,
        409,
        "Câu trả lời đã được lưu trước đó.",
      );
      return { result, recallId: event.id };
    }
    check(
      !action.hint || action.rating !== 3,
      400,
      "Đã dùng gợi ý. Hãy chọn mức phù hợp.",
    );
    const recall = await tx.activityEvent.findFirst({
      where: {
        userId,
        subject: senseId,
        type: "memory-recall",
        id: action.recallId,
      },
    });
    check(recall, 404, "Không tìm thấy lượt nhớ từ.");
    const saved = recallData.parse(recall.detail);
    check(
      saved.versionId === versionId,
      409,
      "Lượt nhớ từ thuộc phiên bản khác.",
    );
    const eventId = "memory-say-" + recall.id;
    const old = await tx.activityEvent.findUnique({
      where: { userId_requestId: { userId, requestId: eventId } },
    });
    if (old) {
      const value = speechData.parse(old.detail);
      check(
        value.rating === action.rating && value.hint === action.hint,
        409,
        "Bạn đã tự đánh giá lượt này.",
      );
      return value;
    }
    await enroll(tx, userId, [senseId], "SAY");
    const card = await tx.reviewCard.findUniqueOrThrow({
      where: {
        userId_senseId_direction: { userId, senseId, direction: "SAY" },
      },
    });
    const scheduled = card.dueAt <= new Date();
    const dueAt = scheduled
      ? (
          await applyReview(tx, userId, card.id, {
            requestId: eventId,
            expectedVersion: card.version,
            rating: intervalGrade(action.rating, saved.result, action.hint),
          })
        ).dueAt
      : card.dueAt;
    const detail = {
      versionId,
      rating: action.rating,
      hint: action.hint,
      dueAt: dueAt.toISOString(),
      scheduled,
    };
    await tx.activityEvent.create({
      data: {
        userId,
        subject: senseId,
        requestId: eventId,
        type: "memory-say",
        detail,
      },
    });
    return detail;
  });
}
