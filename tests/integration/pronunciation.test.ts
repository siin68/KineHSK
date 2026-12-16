import { beforeAll, afterAll, it, expect } from "vitest";
import { db } from "@/server/repositories/db";
import { lesson } from "@/server/services/catalog";
import {
  pronunciationList,
  pronunciationResult,
  pronunciationCount,
} from "@/server/services/pronunciation";
import { exportData } from "@/server/services/personal";
import { revision } from "@/features/pronunciation/progress";

const a = crypto.randomUUID(),
  b = crypto.randomUUID();
const separate = new URL(process.env.DATABASE_URL!).pathname.endsWith("_test");
beforeAll(async () => {
  if (!separate) throw Error("Chỉ chạy với DB test");
  for (const id of [a, b])
    await db.user.create({
      data: { id, email: id + "@test.invalid", settings: { create: {} } },
    });
});
afterAll(async () => {
  if (separate) await db.user.deleteMany({ where: { id: { in: [a, b] } } });
  await db.$disconnect();
});
const right = { sound: "same", tone: "match" };
const tone = { sound: "same", tone: "adjust" };
const wrong = { sound: "different", tone: "unclear" };
const unclear = { sound: "same", tone: "unclear" };

it("chỉ lưu một lần, kiểm tra nguồn, quyền và yêu cầu chấm lại chính thanh từng sai", async () => {
  const word = (await lesson("thanh-dieu"))!.senses.find(
    (w) => w.word.simplified === "妈",
  )!;
  const attempt = {
    source: { kind: "word", id: word.id },
    revision: revision({ text: word.word.simplified, pinyin: word.pinyin }),
    results: [tone],
    requestId: crypto.randomUUID(),
  };
  const store = (payload: unknown) => pronunciationResult(a, payload);
  await expect(store({ ...attempt, recording: "raw" })).rejects.toThrow();
  await expect(
    store({ ...attempt, results: [tone, right] }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(store({ ...attempt, revision: "wrong" })).rejects.toMatchObject({
    status: 409,
  });
  const [one, two] = await Promise.all([store(attempt), store(attempt)]);
  expect(one).toEqual(two);
  expect(one).toMatchObject({
    pending: 1,
    changes: [{ state: "added", hanzi: "妈", misses: 1 }],
  });
  await expect(store({ ...attempt, results: [right] })).rejects.toMatchObject({
    status: 409,
  });
  const [w] = await pronunciationList(a);
  expect(w).toMatchObject({ soundMisses: 0, toneMisses: 1, streak: 0 });
  expect(await pronunciationList(b)).toEqual([]);
  const retry = (result: typeof right) => ({
    ...attempt,
    source: { kind: "retry", id: w.id, sentence: false },
    results: [result],
    requestId: crypto.randomUUID(),
  });
  await expect(pronunciationResult(b, retry(right))).rejects.toMatchObject({
    status: 404,
  });
  expect((await store(retry(unclear))).changes[0].state).toBe("unchanged");
  expect((await store(retry(right))).changes[0].streak).toBe(1);
  expect((await store(retry(unclear))).changes[0].streak).toBe(1);
  expect((await store(retry(wrong))).changes[0].streak).toBe(0);
  expect((await store(retry(right))).pending).toBe(1);
  expect((await store(retry(right))).changes[0].state).toBe("cleared");
  expect(await pronunciationCount(a)).toBe(0);
  expect((await store(retry(wrong))).pending).toBe(1);
  expect((await exportData(a)).pronunciation).toMatchObject([
    { misses: 3, toneMisses: 1, soundMisses: 2, streak: 0 },
  ]);
  expect(await db.reviewCard.count({ where: { userId: a } })).toBe(0);
});

it("gom chữ thành từ, giữ ngữ cảnh và chỉ tăng tiến độ từ đang luyện trong câu", async () => {
  const item = (await lesson("chao-hoi"))!;
  const phrase = item.body.examples[0];
  expect(phrase.text).toBe("你好，你叫什么名字？");
  const row = {
    source: { kind: "line", id: item.id, position: 0 },
    revision: revision(phrase),
    requestId: crypto.randomUUID(),
    results: [right, tone, right, right, right, right, wrong, right],
  };
  const report = await pronunciationResult(b, row);
  expect(report.changes.map((c) => c.hanzi)).toEqual(["你好", "名字"]);
  const list = await pronunciationList(b);
  expect(list).toHaveLength(2);
  const w = list.find((w) => w.hanzi === "你好")!;
  expect(w.sentence).toBe(phrase.text);
  expect(w.sense?.meaningVi).toBeTruthy();
  const again = async (results: (typeof right)[]) =>
    pronunciationResult(b, {
      ...row,
      requestId: crypto.randomUUID(),
      results,
      source: { kind: "retry", id: w.id, sentence: true },
    });
  const all = row.results.map(() => right);
  expect(
    (await again([right, unclear, ...all.slice(2)])).changes[0].streak,
  ).toBe(0);
  expect((await again(all)).changes).toEqual([
    { hanzi: "你好", misses: 1, streak: 1, state: "improved" },
  ]);
  await again(row.results);
  const updated = await pronunciationList(b);
  expect(updated.map((w) => [w.hanzi, w.misses, w.streak])).toEqual([
    ["你好", 2, 0],
    ["名字", 1, 0],
  ]);
  expect((await again(all)).pending).toBe(2);
  expect((await again(all)).pending).toBe(1);
  expect(await pronunciationCount(b)).toBe(1);
});
