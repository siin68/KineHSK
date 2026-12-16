import { it, beforeAll, afterAll, expect } from "vitest";
import { db } from "@/server/repositories/db";
import { lesson } from "@/server/services/catalog";
import { memoryWords, memoryAction } from "@/server/services/memory";
import { due, enroll, rate } from "@/server/services/reviews";
import { stats } from "@/server/services/stats";

const a = crypto.randomUUID(),
  b = crypto.randomUUID();
beforeAll(async () => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Chỉ chạy với DB test");
  for (const id of [a, b])
    await db.user.create({
      data: { id, email: id + "@test.invalid", settings: { create: {} } },
    });
});
afterAll(async () => {
  if (new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    await db.user.deleteMany({ where: { id: { in: [a, b] } } });
  await db.$disconnect();
});

it("các bài chuẩn trả dữ liệu đã xuất bản đúng nhóm, không trả khóa bài tập", async () => {
  const items = await db.lesson.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true },
  });
  let n = 0;
  for (const { slug } of items) {
    const item = await lesson(slug);
    if (!item) continue;
    const words = memoryWords(item);
    if (!words.some((w) => w.prompt)) continue;
    expect(words, slug).toHaveLength(10);
    expect(
      words.filter((w) => w.prompt),
      slug,
    ).toHaveLength(3);
    for (const w of words) {
      expect(w.sample.text).toContain(w.hanzi);
      expect(w.speech.text).toContain(w.hanzi);
      expect(w).not.toHaveProperty("keyJson");
    }
    n++;
  }
  expect(n).toBe(27);
});

it("đánh giá chỉ một lần cho mỗi lượt nhớ, tách thẻ đọc, ôn sớm không dời hạn, không tự hoàn thành bài", async () => {
  const item = (await lesson("chao-hoi"))!;
  const { id: senseId } = memoryWords(item)[0];
  const base = { versionId: item.id, senseId };
  await db.$transaction((tx) => enroll(tx, a, [senseId]));
  const recall = {
    ...base,
    action: "recall",
    guess: "nihao",
    requestId: crypto.randomUUID(),
  };
  const first = await memoryAction(a, recall);
  expect(first).toMatchObject({ result: "correct" });
  if (!("recallId" in first)) throw Error();
  expect(await memoryAction(a, recall)).toEqual(first);
  await expect(
    memoryAction(a, { ...recall, guess: null }),
  ).rejects.toMatchObject({ status: 409 });
  const say = {
    ...base,
    action: "speak",
    recallId: first.recallId,
    rating: 3,
    hint: false,
    requestId: crypto.randomUUID(),
  };
  await expect(memoryAction(b, say)).rejects.toMatchObject({ status: 404 });
  await expect(memoryAction(a, { ...say, hint: true })).rejects.toMatchObject({
    status: 400,
  });
  await expect(
    memoryAction(a, { ...say, senseId: memoryWords(item)[1].id }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    memoryAction(a, { ...say, versionId: "old" }),
  ).rejects.toMatchObject({ status: 409 });
  const [one, two] = await Promise.all([
    memoryAction(a, say),
    memoryAction(a, { ...say, requestId: crypto.randomUUID() }),
  ]);
  expect(one).toEqual(two);
  if (!("dueAt" in one)) throw Error();
  expect(one.scheduled).toBe(true);
  await expect(memoryAction(a, { ...say, rating: 2 })).rejects.toMatchObject({
    status: 409,
  });
  const retry = await memoryAction(a, {
    ...recall,
    guess: "khong nho",
    requestId: crypto.randomUUID(),
  });
  if (!("recallId" in retry)) throw Error();
  const again = await memoryAction(a, {
    ...say,
    recallId: retry.recallId,
    requestId: crypto.randomUUID(),
    rating: 2,
    hint: true,
  });
  expect(again).toMatchObject({ scheduled: false, dueAt: one.dueAt });
  const cards = await db.reviewCard.findMany({
    where: { userId: a },
    include: { logs: true },
  });
  expect(cards.find((c) => c.direction === "SAY")?.logs).toHaveLength(1);
  expect(cards.find((c) => c.direction === "READ")?.version).toBe(0);
  expect(
    JSON.stringify(await db.activityEvent.findMany({ where: { userId: a } })),
  ).not.toContain("khong nho");
  const progress = await stats(a);
  expect(progress.calendar.reduce((n, day) => n + day.count, 0)).toBe(4);
  expect(progress).toMatchObject({
    memory: { recalls: 2, correct: 1, spoken: 2, independent: 1 },
    done: [],
    mastered: 0,
  });
  const upcoming = (await due(a, undefined, new Date(one.dueAt))).find(
    (c) => c.direction === "SAY",
  )!;
  expect(upcoming.sense.examples[0].translationVi).toBeTruthy();
  await expect(
    rate(b, upcoming.id, {
      expectedVersion: 1,
      requestId: crypto.randomUUID(),
      rating: 3,
    }),
  ).rejects.toMatchObject({ status: 404 });
});
