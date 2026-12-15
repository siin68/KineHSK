import { beforeAll, afterAll, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { db } from "@/server/repositories/db";
import { begin } from "@/server/services/attempts";
import { gameLobby, starter, play, getRound } from "@/server/services/pinyin";
import { enroll, due, rate } from "@/server/services/reviews";
import { exportData } from "@/server/services/personal";
import { latinKeys } from "@/features/pinyin/rules";

const a = randomUUID(),
  b = randomUUID();
const start = {
  action: "start",
  seconds: 60,
  tones: false,
  requestId: randomUUID(),
};
const testDb = new URL(process.env.DATABASE_URL!).pathname.endsWith("_test");
beforeAll(async () => {
  if (!testDb) throw Error("Dừng trên DB thường");
  for (const id of [a, b])
    await db.user.create({
      data: { id, email: id + "@test.invalid", settings: { create: {} } },
    });
});
afterAll(async () => {
  if (testDb) await db.user.deleteMany({ where: { id: { in: [a, b] } } });
  await db.$disconnect();
});
it("chỉ nhận thẻ đã ôn, bỏ qua từ mới lưu, bài dở dang và lần ôn đã hoàn tác", async () => {
  const { cards } = await starter();
  await begin(b, { lessonId: "chao-hoi" });
  await db.savedWord.create({ data: { userId: b, senseId: cards[0].id } });
  await enroll(
    db,
    b,
    cards.map((c) => c.id),
  );
  expect((await gameLobby(b)).count).toBe(0);
  const [first] = await due(b);
  await rate(b, first.id, {
    requestId: randomUUID(),
    expectedVersion: 0,
    rating: 3,
  });
  expect((await gameLobby(b)).count).toBe(1);
  await rate(
    b,
    first.id,
    { requestId: randomUUID(), expectedVersion: 1 },
    true,
  );
  expect((await gameLobby(b)).count).toBe(0);
});
it("bộ từ riêng, kiểm tra phiên bản, không lộ bài và không cộng điểm trùng", async () => {
  await expect(play(a, start)).rejects.toMatchObject({ status: 409 });
  await expect(play(a, { ...start, seconds: 999 })).rejects.toThrow();
  const { versionId, cards } = await starter();
  expect(cards).toHaveLength(5);
  const study = {
    action: "study",
    versionId,
    ids: cards.map((c) => c.id),
    requestId: randomUUID(),
  };
  await expect(play(a, { ...study, ids: [cards[0].id] })).rejects.toMatchObject(
    { status: 409 },
  );
  await Promise.all([play(a, study), play(a, study)]);
  expect(
    await db.activityEvent.count({
      where: { userId: a, type: "pinyin-study" },
    }),
  ).toBe(5);
  expect((await gameLobby(a)).count).toBe(5);
  expect((await gameLobby(b)).count).toBe(0);
  expect(await due(a)).toHaveLength(0);
  const [first, other] = await Promise.all([play(a, start), play(a, start)]);
  if (!("id" in first)) throw Error("Thiếu lượt chơi");
  expect(other).toMatchObject({ id: first.id });
  expect(await play(a, { ...start, requestId: randomUUID() })).toMatchObject({
    id: first.id,
  });
  const roundId = first.id;
  expect(first.prompt).toEqual({
    meaning: expect.any(String),
    syllables: expect.any(Number),
  });
  expect(first).toMatchObject({
    answers: [],
    last: null,
    version: 0,
    total: 5,
  });
  expect(JSON.stringify(first)).not.toMatch(/hanzi|pinyin|deck|keys|turns/);
  await expect(getRound(b, roundId)).rejects.toMatchObject({ status: 404 });
  const word = cards.find((c) => c.meaningVi === first.prompt!.meaning)!;
  const cmd = {
    action: "answer",
    roundId,
    expectedVersion: 0,
    guess: latinKeys(word.pinyin),
    requestId: randomUUID(),
  };
  await expect(play(b, cmd)).rejects.toMatchObject({ status: 404 });
  await Promise.all([play(a, cmd), play(a, cmd)]);
  expect(await getRound(a, roundId)).toMatchObject({
    version: 1,
    score: 10,
    streak: 1,
    last: { hanzi: word.word.simplified, keys: cmd.guess, status: "correct" },
  });
  await expect(
    play(a, { ...cmd, requestId: randomUUID() }),
  ).rejects.toMatchObject({ status: 409 });
  expect(
    await play(a, {
      ...cmd,
      requestId: randomUUID(),
      expectedVersion: 1,
      guess: null,
    }),
  ).toMatchObject({ score: 10, streak: 0, last: { status: "skip" } });
  await db.pinyinRound.update({
    where: { id: roundId },
    data: { deadline: new Date(0) },
  });
  const done = await play(a, {
    ...cmd,
    expectedVersion: 2,
    requestId: randomUUID(),
  });
  expect(done).toMatchObject({
    version: 2,
    score: 10,
    remaining: 0,
    prompt: null,
    answers: [{ status: "correct" }, { status: "skip" }],
  });
  expect(await play(a, start)).toMatchObject({ id: roundId, remaining: 0 });
  expect((await gameLobby(a)).records).toEqual([
    { seconds: 60, tones: false, score: 10 },
  ]);
  const data = await exportData(a);
  expect(data.pinyinRounds).toHaveLength(1);
  expect(JSON.stringify(data.pinyinRounds)).not.toMatch(
    /guess|deck|pinyin|hanzi/,
  );
});
