import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/server/repositories/db";
import {
  advancePage,
  playAdvance,
  type AdvanceView,
} from "@/server/services/advance";
import { attempt, begin, navigate } from "@/server/services/attempts";
import { stats } from "@/server/services/stats";
import { exportData } from "@/server/services/personal";
import lessons from "../../content/lessons.json";

const id = () => crypto.randomUUID();
const user = id(),
  other = id();

beforeAll(async () => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Cần DB test riêng");
  for (const uid of [user, other])
    await db.user.create({
      data: { id: uid, email: uid + "@test.invalid", settings: { create: {} } },
    });
});
afterAll(async () => {
  if (new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    await db.user.deleteMany({ where: { id: { in: [user, other] } } });
  await db.$disconnect();
});

function pick(round: AdvanceView, correct: boolean) {
  const q = round.current!;
  const word = lessons
    .filter((l) => l.track === "daily")
    .flatMap((l) => l.words)
    .find((w) => (q.kind === "hanzi" ? w.meaningVi : w.simplified) === q.cue)!;
  const expected = {
    meaning: word.meaningVi,
    hanzi: word.simplified,
    pinyin: word.pinyin,
  }[q.kind];
  expect(q.choices).toContain(expected);
  if (q.kind === "meaning") expect(q.cuePinyin).toBe(word.pinyin);
  else expect(q).not.toHaveProperty("cuePinyin");
  expect(new Set(q.choices).size).toBe(4);
  return {
    action: "answer",
    roundId: round.id,
    index: round.count,
    choice: q.choices.findIndex((c) => (c === expected) === correct),
    requestId: id(),
  };
}
async function create(slug: string) {
  const info = await advancePage(user, slug);
  return playAdvance(user, {
    action: "start",
    slug,
    revision: info!.revision,
    requestId: id(),
  });
}

it("tổng hợp theo cấp HSK, không lẫn các chuyên đề và không tạo cấp sau 7–9", async () => {
  const first = await advancePage(user, "cam-on");
  expect(first).toMatchObject({
    title: "HSK 1",
    next: "HSK 2",
    target: "di-lai",
    total: 60,
    lessonCount: 6,
  });
  expect(await advancePage(user, "di-lai")).toMatchObject({
    total: 70,
    lessonCount: 7,
    next: "HSK 3",
  });
  expect(await advancePage(user, "f03")).toMatchObject({
    total: 40,
    target: "f05",
  });
  expect(await advancePage(user, "lap-luan")).toBeNull();
  await expect(
    playAdvance(user, {
      action: "start",
      slug: "cam-on",
      revision: "old",
      requestId: id(),
    }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    playAdvance(user, {
      action: "start",
      slug: "lap-luan",
      revision: "old",
      requestId: id(),
    }),
  ).rejects.toMatchObject({ status: 404 });
});

it("lượt học vượt chỉ nhận một đáp án mỗi câu, không lộ đáp án hoặc làm mất bài dở", async () => {
  const { id: session } = await begin(other, { lessonId: "chao-hoi" });
  await navigate(other, session, { cursor: 2 });
  const info = await advancePage(other, "chao-hoi");
  const start = () =>
    playAdvance(other, {
      action: "start",
      slug: "chao-hoi",
      revision: info!.revision,
      requestId: id(),
    });
  const [initial, again] = await Promise.all([start(), start()]);
  expect(initial.id).toBe(again.id);
  expect(Object.keys(initial.current!).sort()).toEqual([
    "choices",
    "cue",
    "cuePinyin",
    "kind",
  ]);
  const cmd = pick(initial, false);
  await expect(playAdvance(user, cmd)).rejects.toMatchObject({ status: 404 });
  const [one, copy] = await Promise.all([
    playAdvance(other, cmd),
    playAdvance(other, cmd),
  ]);
  expect(one.count).toBe(1);
  expect(one).toEqual(copy);
  expect((await advancePage(other, "chao-hoi"))?.round).toEqual(one);
  await expect(
    playAdvance(other, { ...cmd, choice: null }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    playAdvance(other, { ...cmd, requestId: id() }),
  ).rejects.toMatchObject({ status: 409 });
  const two = await playAdvance(other, { ...pick(one, false), choice: null });
  const fail = await playAdvance(other, pick(two, false));
  expect(fail).toMatchObject({
    misses: 3,
    count: 3,
    current: null,
    status: "FAILED",
  });
  expect(fail.mistakes).toHaveLength(3);
  await expect(
    playAdvance(other, { ...cmd, index: 3, requestId: id() }),
  ).rejects.toMatchObject({ status: 409 });
  expect((await attempt(other, session)).cursor).toBe(2);
  expect((await stats(other)).open?.id).toBe(session);
  expect((await start()).id).not.toBe(initial.id);
});

it("sai lần ba ở câu cuối vẫn trượt, sai hai lần thì vượt và giữ bài hoàn thành", async () => {
  const prev = await begin(user, { lessonId: "chao-hoi" });
  await db.lessonProgress.update({
    where: { userId_lessonId: { userId: user, lessonId: "chao-hoi" } },
    data: { status: "DONE", completedAt: new Date() },
  });
  await db.attempt.update({
    where: { id: prev.id },
    data: { status: "DONE", submittedAt: new Date() },
  });
  const session = await begin(user, { lessonId: "thoi-tiet" });
  await navigate(user, session.id, { cursor: 3 });
  for (const fail of [true, false]) {
    let round = await create("thoi-tiet");
    expect(round.total).toBe(20);
    const cues = new Set<string>();
    while (round.current) {
      const q = round.current;
      cues.add(
        q.kind === "hanzi"
          ? lessons
              .filter((l) => l.track === "daily")
              .flatMap((l) => l.words)
              .find((w) => w.meaningVi === q.cue)!.simplified
          : q.cue,
      );
      round = await playAdvance(
        user,
        pick(round, round.count >= 2 && !(fail && round.count === 19)),
      );
    }
    expect(cues.size).toBe(20);
    expect(round.status).toBe(fail ? "FAILED" : "PASSED");
    const progress = await stats(user);
    expect(progress.done).toEqual(["chao-hoi"]);
    expect(progress.advanced).toEqual(fail ? [] : ["thoi-tiet"]);
    expect(progress.open?.id).toBe(fail ? session.id : undefined);
    expect((await attempt(user, session.id)).cursor).toBe(3);
    expect(progress.encountered).toBe(10);
    expect(progress.due).toBe(0);
  }
  expect((await stats(user)).advance?.target).toBe("hoi-duong");
  expect((await exportData(user)).advances[0]).not.toHaveProperty("deck");
}, 30000);
