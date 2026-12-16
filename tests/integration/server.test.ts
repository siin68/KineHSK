import { it, beforeAll, afterAll, expect } from "vitest";
import {
  createAccount,
  authorize,
  resetPassword,
} from "@/server/auth/accounts";
import {
  exportData,
  restorePersonal,
  preferences,
  save,
  forget,
} from "@/server/services/personal";
import { throttle } from "@/server/services/security";
import { db } from "@/server/repositories/db";
import {
  begin,
  attempt,
  recordAnswer,
  submit,
} from "@/server/services/attempts";
import { due, rate } from "@/server/services/reviews";
import { search } from "@/server/services/catalog";
import { admin, snapshot } from "@/server/services/admin";
import { stage, runBatch } from "@/server/services/imports";
import { keySchema } from "@/features/lesson/model";
const a = crypto.randomUUID(),
  b = crypto.randomUUID(),
  editor = { id: a, role: "EDITOR", guest: false } as const,
  owner = { id: b, role: "ADMIN", guest: false } as const;
beforeAll(async () => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Dừng trên DB thường");
  for (const id of [a, b])
    await db.user.create({
      data: { id, email: id + "@test.invalid", settings: { create: {} } },
    });
});
afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: [a, b] } } });
  await db.$disconnect();
});
it("đổi và khôi phục nhiều mục tiêu chỉ cho người sở hữu", async () => {
  const goals = ["Nhà máy", "Giao tiếp", "Đi làm"];
  await preferences(a, { goals, track: "factory" });
  const exported = await exportData(a);
  expect(exported.settings).toMatchObject({
    goals,
    goal: "Nhà máy",
    track: "factory",
  });
  await preferences(a, { goal: "Thi HSK" });
  expect((await exportData(a)).settings.goals).toEqual(["Thi HSK"]);
  await restorePersonal(a, exported);
  expect((await exportData(a)).settings.goals).toEqual(goals);
  expect((await exportData(b)).settings.goals).toEqual(["Giao tiếp"]);
});
it("kiểm tra truy cập chéo, chấm lặp và ôn", async () => {
  const { id } = await begin(a, { lessonId: "f01" });
  const view = await attempt(a, id);
  expect(view.items[0].feedback).toBeUndefined();
  await expect(attempt(b, id)).rejects.toMatchObject({ status: 404 });
  await expect(
    submit(a, id, { requestId: crypto.randomUUID() }),
  ).rejects.toMatchObject({ status: 409 });
  for (const q of view.items) {
    const e = await db.exercise.findUniqueOrThrow({ where: { id: q.id } });
    const payload = {
      exerciseId: q.id,
      answer: {
        type: q.prompt.type,
        value: keySchema.parse(e.answerJson).solutions[0],
      },
      requestId: crypto.randomUUID(),
    };
    await Promise.all([
      recordAnswer(a, id, payload),
      recordAnswer(a, id, payload),
    ]);
  }
  expect(await db.attemptAnswer.count({ where: { attemptId: id } })).toBe(
    view.items.length,
  );
  const request = { requestId: crypto.randomUUID() };
  await Promise.all([submit(a, id, request), submit(a, id, request)]);
  expect((await attempt(a, id)).score).toBe(100);
  const cards = await due(a);
  expect(cards).toHaveLength(10);
  const card = cards[0],
    payload = { ...request, rating: 3, expectedVersion: 0 };
  await expect(rate(b, card.id, payload)).rejects.toMatchObject({
    status: 404,
  });
  await Promise.all([rate(a, card.id, payload), rate(a, card.id, payload)]);
  expect(await db.reviewLog.count({ where: { cardId: card.id } })).toBe(1);
  await expect(
    rate(a, card.id, { ...payload, requestId: crypto.randomUUID() }),
  ).rejects.toMatchObject({ status: 409 });
  await rate(
    a,
    card.id,
    { requestId: crypto.randomUUID(), expectedVersion: 1 },
    true,
  );
  expect((await due(a)).some((c) => c.id === card.id && c.version === 2)).toBe(
    true,
  );
});
it("hết giờ, từ khóa và rollback", async () => {
  const { id } = await begin(a, { examId: "basic" });
  await db.attempt.update({ where: { id }, data: { deadline: new Date(0) } });
  expect((await attempt(a, id)).score).toBe(0);
  expect(
    (await search({ q: "gong1zuo4", tag: "office" })).items[0].word.simplified,
  ).toBe("工作");
  await expect(
    db.$transaction(async (tx) => {
      await tx.user.update({ where: { id: a }, data: { name: "bad" } });
      throw Error("rollback");
    }),
  ).rejects.toThrow();
  expect(
    (await db.user.findUniqueOrThrow({ where: { id: a } })).name,
  ).toBeNull();
});
it("bản nháp không đổi lượt đang học, chặn tự duyệt và XSS", async () => {
  const { id } = await begin(a, { lessonId: "gia-dinh" });
  const before = await attempt(a, id);
  const data = await snapshot("lessons", "gia-dinh");
  await expect(
    admin(
      editor,
      "POST",
      ["lessons"],
      { data: { ...data, title: "<script>bad</script>" } },
      {},
    ),
  ).rejects.toThrow();
  const rev = await db.revision.findUniqueOrThrow({
    where: {
      id: (
        (await admin(
          editor,
          "POST",
          ["lessons"],
          { data, target: "gia-dinh" },
          {},
        )) as { id: string }
      ).id,
    },
  });
  const path = ["lessons", rev.id];
  await admin(editor, "POST", [...path, "review"], { expectedVersion: 1 }, {});
  await expect(
    admin(editor, "POST", [...path, "publish"], { expectedVersion: 2 }, {}),
  ).rejects.toMatchObject({ status: 403 });
  await admin(owner, "POST", [...path, "approve"], { expectedVersion: 2 }, {});
  await admin(owner, "POST", [...path, "publish"], { expectedVersion: 3 }, {});
  expect((await attempt(a, id)).items).toEqual(before.items);
});
it("dry-run, checksum, lỗi dòng và rollback batch", async () => {
  const input = {
    source: {
      url: "https://example.org",
      attribution: "Test",
      revision: "1",
      license: "CC0-1.0",
    },
    mime: "text/csv",
    file: "simplified,pinyin,meaningVi,pos,tag\n测试,cè shì," + a + ",v,test",
  };
  const batch = await stage(owner, input);
  expect((await stage(owner, input)).id).toBe(batch.id);
  expect(
    (await stage(owner, { ...input, file: input.file + "\nwrong" })).errors[0]
      .row,
  ).toBe(3);
  expect((await runBatch(owner, batch.id, "commit")).inserted).toBe(1);
  expect((await runBatch(owner, batch.id, "commit")).inserted).toBe(0);
  await runBatch(owner, batch.id, "rollback");
  expect(
    await db.wordSense.count({
      where: { batchId: batch.id, reviewStatus: "ARCHIVED" },
    }),
  ).toBe(1);
});
it("đề đầu vào chỉ kèm cách đọc cho câu nhận diện nghĩa", async () => {
  const { id } = await begin(b, { examId: "placement" });
  const { items } = await attempt(b, id);
  const readings = new Map([
    ["你好", "nǐ hǎo"],
    ["家", "jiā"],
    ["妈", "mā"],
  ]);
  expect(items.filter((item) => item.cuePinyin)).toHaveLength(3);
  for (const item of items) {
    expect(item.prompt).not.toHaveProperty("senseId");
    expect(item.feedback).toBeUndefined();
    if (item.prompt.type === "meaning")
      expect(item.cuePinyin).toBe(readings.get(item.prompt.cue));
    else expect(item).not.toHaveProperty("cuePinyin");
  }
});
it("không lộ kết quả trong lúc thi, kể cả bản xuất dữ liệu", async () => {
  const { id } = await begin(b, { examId: "basic" });
  const q = (await attempt(b, id)).items[0];
  expect(q.prompt).not.toHaveProperty("senseId");
  const e = await db.exercise.findUniqueOrThrow({ where: { id: q.id } });
  const payload = {
    requestId: crypto.randomUUID(),
    exerciseId: q.id,
    answer: {
      type: q.prompt.type,
      value: keySchema.parse(e.answerJson).solutions[0],
    },
  };
  expect(await recordAnswer(b, id, payload)).toEqual({});
  expect((await attempt(b, id)).items[0].feedback).toBeUndefined();
  const exported = await exportData(b);
  expect(
    exported.attempts.find((x) => x.id === id)?.answers[0].correct,
  ).toBeNull();
  expect(exported.events.find((x) => x.type === "answer")?.detail).toBeNull();
  await expect(
    recordAnswer(b, id, { ...payload, answer: { type: "skip" } }),
  ).rejects.toMatchObject({ status: 409 });
  await submit(b, id, { requestId: crypto.randomUUID() });
  expect((await attempt(b, id)).items[0].feedback?.correct).toBe(true);
});
it("chuyển từ khách, mã khôi phục một lần, nhập sổ tay, xác nhận xóa", async () => {
  const u = await authorize({ guest: "true" });
  if (!u) throw Error("guest");
  const id = u.id,
    email = id + "@test.invalid",
    password = crypto.randomUUID();
  const w = await db.wordSense.findFirstOrThrow({
    where: { reviewStatus: "PUBLISHED" },
  });
  await save(id, w.id, { note: "Học tiếp" });
  const { code } = await createAccount({ name: "An", email, password }, id);
  expect((await authorize({ email, password }))?.id).toBe(id);
  const file = await exportData(id);
  expect(file.words[0].note).toBe("Học tiếp");
  await expect(save(id, w.id, {}, true)).rejects.toMatchObject({ status: 409 });
  expect((await exportData(id)).words[0].note).toBe("Học tiếp");
  await save(id, w.id, { confirm: true }, true);
  await restorePersonal(id, file);
  expect((await exportData(id)).words).toHaveLength(1);
  const reset = { email, code, password: crypto.randomUUID() };
  await resetPassword(reset);
  await expect(resetPassword(reset)).rejects.toMatchObject({ status: 400 });
  expect(await authorize({ email, password })).toBeNull();
  await expect(forget(id, { confirm: "x" })).rejects.toThrow();
  await forget(id, { confirm: "XÓA" });
  expect(await db.savedWord.count({ where: { userId: id } })).toBe(0);
});
it("sửa mapping sau lỗi và chặn quá hạn mức", async () => {
  const input = {
    source: {
      url: "https://example.org",
      attribution: "Test",
      revision: "1",
      license: "CC0-1.0",
    },
    mime: "text/csv",
    file: "hanzi,pinyin,meaningVi,pos,tag\n学校,xué xiào," + b + ",n,test",
  };
  const invalid = await stage(owner, input);
  expect(invalid.rejected).toBe(1);
  const valid = await stage(owner, {
    ...input,
    mapping: { simplified: "hanzi" },
  });
  expect(valid.id).toBe(invalid.id);
  expect(valid.errors).toHaveLength(0);
  expect(valid.inserted).toBe(1);
  await expect(throttle(crypto.randomUUID(), 0)).rejects.toMatchObject({
    status: 429,
  });
});
