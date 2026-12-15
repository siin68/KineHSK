import { beforeAll, afterAll, expect, it } from "vitest";
import { acceptGoogle } from "@/server/auth/google";
import { db } from "@/server/repositories/db";
import { randomUUID } from "node:crypto";

const id = randomUUID(),
  sub = randomUUID();
const email = id + "@test.invalid";
const profile = {
  sub,
  email: email.toUpperCase(),
  email_verified: true,
  name: "Minh",
};

beforeAll(async () => {
  if (!new URL(process.env.DATABASE_URL!).pathname.endsWith("_test"))
    throw Error("Dừng trên DB thường");
  await db.user.create({
    data: {
      id,
      email,
      password: "not-a-valid-credential",
      name: "An",
      settings: { create: {} },
    },
  });
});
afterAll(async () => {
  if (new URL(process.env.DATABASE_URL!).pathname.endsWith("_test")) {
    await db.user.deleteMany({ where: { id } });
  }
  await db.$disconnect();
});
it("Không liên kết ngầm email đã đăng ký hay dùng sub sai", async () => {
  expect(await acceptGoogle(profile, sub)).toBe(
    "/login?error=OAuthAccountNotLinked",
  );
  expect(await acceptGoogle(profile, "mismatch", id)).toBe(false);
  expect(
    await acceptGoogle({ ...profile, email_verified: "true" }, sub, id),
  ).toBe(false);
  expect(
    await acceptGoogle(
      { ...profile, email: randomUUID() + "@test.invalid" },
      sub,
      id,
    ),
  ).toBe("/login?error=AccountConflict");
  expect(await db.account.count({ where: { userId: id } })).toBe(0);
});
it("Liên kết chính chủ, chống trùng và giữ nguyên hồ sơ", async () => {
  const results = await Promise.all([
    acceptGoogle(profile, sub, id),
    acceptGoogle(profile, sub, id),
  ]);
  expect(results).toEqual([true, true]);
  expect(await acceptGoogle(profile, sub, randomUUID())).toBe(
    "/login?error=AccountConflict",
  );
  const next = randomUUID();
  expect(await acceptGoogle({ ...profile, sub: next }, next, id)).toBe(
    "/login?error=AccountConflict",
  );
  const user = await db.user.findUniqueOrThrow({
    where: { id },
    include: { accounts: true },
  });
  expect(user.name).toBe("An");
  expect(user.accounts).toMatchObject([
    {
      provider: "google",
      providerAccountId: sub,
      access_token: null,
      refresh_token: null,
    },
  ]);
});
