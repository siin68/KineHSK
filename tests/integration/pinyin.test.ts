import { beforeAll, afterAll, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { db } from "@/server/repositories/db";
import { begin } from "@/server/services/attempts";
import { gameLobby, starter, play, getRound } from "@/server/services/pinyin";
import { enroll, due, rate } from "@/server/services/reviews";
import { exportData } from "@/server/services/personal";
import { latinKeys, typingKeys } from "@/features/pinyin/rules";
import { typingList } from "@/server/services/pinyin-mistakes";

const a = randomUUID(),
  b = randomUUID(),
  c = randomUUID(),
  d = randomUUID(),
  e = randomUUID(),
  f = randomUUID();
const start = {
  action: "start",
  seconds: 60,
  tones: false,
  requestId: randomUUID(),
};
const testDb = new URL(process.env.DATABASE_URL!).pathname.endsWith("_test");
beforeAll(async () => {
  if (!testDb) throw Error("Dừng trên DB thường");
  for (const id of [a, b, c, d, e, f])
    await db.user.create({
      data: { id, email: id + "@test.invalid", settings: { create: {} } },
    });
});
afterAll(async () => {
  if (testDb)
    await db.user.deleteMany({ where: { id: { in: [a, b, c, d, e, f] } } });
  await db.$disconnect();
});
it("khôi phục các ván cũ, không tính thẻ chưa mở hay bỏ sót lỗi thanh sau lượt gõ thường", async () => {
  const migration = readFileSync(
    "prisma/migrations/202612160004_pinyin_mistakes/migration.sql",
    "utf8",
  );
  const start = migration.indexOf("WITH played AS");
  expect(start).toBeGreaterThan(0);
  await db.$transaction(async (tx) => {
    // Temporary tables shadow the test tables only for this transaction.
    await tx.$executeRaw`CREATE TEMP TABLE "PinyinRound" ("userId" text,"startedAt" timestamp, tones boolean,deck jsonb,turns jsonb) ON COMMIT DROP`;
    await tx.$executeRaw`CREATE TEMP TABLE "PinyinMistake" (LIKE public."PinyinMistake" INCLUDING ALL) ON COMMIT DROP`;
    const store = async (
      time: number,
      tones: boolean,
      cards: string[],
      turns: string[],
    ) => {
      const date = new Date(2026, 0, 1, 0, 0, time);
      await tx.$executeRaw`INSERT INTO "PinyinRound" VALUES (${f}, ${date}, ${tones}, ${JSON.stringify(cards.map((id) => ({ id })))}::jsonb, ${JSON.stringify(turns.map((status) => ({ status })))}::jsonb)`;
    };
    await store(
      1,
      true,
      ["a", "b", "c", "d", "unseen"],
      ["wrong", "tone", "skip", "tone"],
    );
    await store(2, false, ["b", "a", "c"], ["correct", "correct", "skip"]);
    await store(3, true, ["d"], ["correct"]);
    // Execute only the static backfill statement from the checked-in migration.
    await tx.$executeRawUnsafe(migration.slice(start));
    const data =
      await tx.$queryRaw`SELECT "cardId","needsTone","skips","resolvedAt" IS NOT NULL AS done FROM "PinyinMistake" ORDER BY "cardId"`;
    expect(data).toEqual([
      { cardId: "a", needsTone: false, skips: 0, done: true },
      { cardId: "b", needsTone: true, skips: 0, done: false },
      { cardId: "c", needsTone: false, skips: 2, done: false },
      { cardId: "d", needsTone: false, skips: 0, done: true },
    ]);
  });
});

it("gõ sai, bỏ qua và sai thanh chỉ tính một lần, hết giờ không gán lỗi cho từ chưa gặp", async () => {
  const { cards, versionId } = await starter();
  await play(e, {
    action: "study",
    versionId,
    ids: cards.map((c) => c.id),
    requestId: randomUUID(),
  });
  const game = await play(e, {
    ...start,
    tones: true,
    requestId: randomUUID(),
  });
  if (!("id" in game)) throw Error("Thiếu lượt chơi");
  const submit = (
    roundId: string,
    expectedVersion: number,
    guess: string | null,
  ) => ({
    action: "answer",
    requestId: randomUUID(),
    roundId,
    expectedVersion,
    guess,
  });
  const cmd = submit(game.id, 0, "zzzzzzzz");
  await Promise.all([play(e, cmd), play(e, cmd)]);
  expect(await typingList(e)).toMatchObject([
    { wrong: 1, skips: 0, toneErrors: 0 },
  ]);
  await play(e, submit(game.id, 1, null));
  const current = (await getRound(e, game.id)).prompt;
  const word = cards.find((c) => c.meaningVi === current?.meaning)!;
  await play(e, submit(game.id, 2, latinKeys(word.pinyin)));
  await db.pinyinRound.update({
    where: { id: game.id },
    data: { deadline: new Date(0) },
  });
  await play(e, submit(game.id, 3, null));
  const rows = await typingList(e);
  expect(rows).toHaveLength(3);
  expect(rows.filter((w) => w.skips === 1)).toHaveLength(1);
  expect(rows.find((w) => w.card.id === word.id)).toMatchObject({
    needsTone: true,
    toneErrors: 1,
  });
  expect(await typingList(f)).toEqual([]);
  const setId = randomUUID();
  const retry = {
    action: "select",
    picks: rows.map((w) => ({ source: "typing", id: w.card.id })),
    requestId: setId,
  };
  await expect(play(f, retry)).rejects.toMatchObject({ status: 409 });
  await play(e, retry);
  expect((await gameLobby(e, setId)).toneCount).toBe(1);
  const replay = await play(e, { ...start, setId, requestId: randomUUID() });
  if (!("id" in replay)) throw Error("Thiếu lượt chơi");
  expect(replay.total).toBe(3);
  for (let i = 0; i < 3; i++) {
    const view = await getRound(e, replay.id);
    const next = cards.find((c) => c.meaningVi === view.prompt?.meaning)!;
    await play(e, submit(replay.id, i, latinKeys(next.pinyin)));
  }
  expect(
    (await getRound(e, replay.id)).answers.find((a) => a.id === word.id),
  ).toMatchObject({
    practice: "still-tone",
    status: "correct",
    keys: typingKeys(word, true),
  });
  expect(await typingList(e)).toMatchObject([
    { card: { id: word.id }, needsTone: true },
  ]);
  const one = randomUUID();
  await play(e, {
    ...retry,
    requestId: one,
    picks: [{ source: "typing", id: word.id }],
  });
  const again = async () => {
    const next = await play(e, {
      ...start,
      setId: one,
      requestId: randomUUID(),
    });
    if (!("id" in next)) throw Error("Thiếu lượt chơi");
    return next.id;
  };
  await play(e, submit(await again(), 0, null));
  expect(await typingList(e)).toMatchObject([{ skips: 1, needsTone: true }]);
  const done = await play(e, submit(await again(), 0, typingKeys(word, true)));
  expect(done).toMatchObject({ last: { practice: "cleared" } });
  expect(await typingList(e)).toEqual([]);
  await expect(
    play(e, { ...retry, requestId: randomUUID() }),
  ).rejects.toMatchObject({ status: 409 });
  await play(e, submit(await again(), 0, "zz"));
  expect(await typingList(e)).toMatchObject([
    { wrong: 1, skips: 1, toneErrors: 1, needsTone: false },
  ]);
  const exported = await exportData(e);
  expect(exported.typingMistakes).toHaveLength(3);
  expect(JSON.stringify(exported)).not.toContain("zzzzzzzz");
  expect(await due(e)).toHaveLength(0);
});
it("bộ từ Sổ tay chỉ mở trong đúng tài khoản, kiểm tra lại nguồn trước mỗi ván", async () => {
  const { cards } = await starter();
  const [first, second] = cards;
  const favorite = { source: "favorite", id: first.id };
  const item = await db.pronunciationItem.create({
    data: {
      userId: c,
      senseId: second.id,
      hanzi: second.word.simplified,
      pinyin: second.pinyin,
      misses: 2,
      soundMisses: 1,
      toneMisses: 1,
      toneSlots: [0],
    },
  });
  const speech = { source: "speech", id: item.id };
  await db.savedWord.createMany({
    data: [
      { userId: c, senseId: first.id },
      { userId: c, senseId: second.id },
    ],
  });
  const setId = randomUUID();
  const selection = {
    action: "select",
    requestId: setId,
    picks: [favorite, speech],
  };
  await expect(play(c, { ...selection, picks: [] })).rejects.toThrow();
  await expect(play(d, selection)).rejects.toMatchObject({ status: 409 });
  await expect(
    play(c, {
      ...selection,
      picks: [speech, { source: "favorite", id: second.id }],
    }),
  ).rejects.toMatchObject({ status: 400 });
  const [one, two] = await Promise.all([
    play(c, selection),
    play(c, selection),
  ]);
  expect(one).toEqual({ setId, count: 2 });
  expect(two).toEqual(one);
  await expect(
    play(c, { ...selection, picks: [favorite] }),
  ).rejects.toMatchObject({ status: 409 });
  expect(await gameLobby(c, setId)).toMatchObject({
    count: 0,
    selection: { id: setId, count: 2 },
    recent: null,
  });
  expect(await gameLobby(d, setId)).toMatchObject({
    selection: null,
    invalidSelection: true,
  });
  const config = { ...start, setId, requestId: randomUUID() };
  await expect(play(d, config)).rejects.toMatchObject({ status: 404 });
  const started = await play(c, config);
  if (!("id" in started)) throw Error("Thiếu lượt chơi");
  expect(started).toMatchObject({ total: 2, version: 0, setId, answers: [] });
  expect(JSON.stringify(started)).not.toMatch(/hanzi|pinyin|deck|keys|turns/);
  await expect(
    play(c, { ...start, requestId: randomUUID() }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(play(c, { ...config, seconds: 30 })).rejects.toMatchObject({
    status: 409,
  });
  const repeat = () => play(c, { ...config, requestId: randomUUID() });
  await db.pronunciationItem.update({
    where: { id: item.id },
    data: { streak: 2 },
  });
  for (const expectedVersion of [0, 1])
    await play(c, {
      action: "answer",
      expectedVersion,
      roundId: started.id,
      requestId: randomUUID(),
      guess: null,
    });
  expect(
    (await getRound(c, started.id)).answers.map((a) => a.id).sort(),
  ).toEqual([first.id, second.id].sort());
  await expect(repeat()).rejects.toMatchObject({ status: 409 });
  await db.pronunciationItem.update({
    where: { id: item.id },
    data: { streak: 0 },
  });
  await db.savedWord.deleteMany({ where: { userId: c, senseId: first.id } });
  await expect(repeat()).rejects.toMatchObject({ status: 409 });
  expect(await due(c)).toHaveLength(0);
});

it("âm không có nghĩa xuất bản dùng chữ gợi ý và chấm số thanh", async () => {
  const row = await db.pronunciationItem.create({
    data: {
      userId: d,
      hanzi: "女",
      pinyin: "nǚ",
      misses: 1,
      soundMisses: 0,
      toneMisses: 1,
      toneSlots: [0],
    },
  });
  const setId = randomUUID();
  await play(d, {
    action: "select",
    requestId: setId,
    picks: [{ source: "speech", id: row.id }],
  });
  const game = await play(d, {
    ...start,
    tones: true,
    setId,
    requestId: randomUUID(),
  });
  if (!("id" in game)) throw Error("Thiếu lượt chơi");
  expect(game.prompt).toMatchObject({ meaning: "女", characterOnly: true });
  const result = await play(d, {
    action: "answer",
    roundId: game.id,
    expectedVersion: 0,
    requestId: randomUUID(),
    guess: "nv3",
  });
  expect(result).toMatchObject({
    score: 10,
    answers: [{ characterOnly: true, keys: "nv3", status: "correct" }],
  });
  expect(
    await db.pronunciationItem.findUnique({ where: { id: row.id } }),
  ).toEqual(row);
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
