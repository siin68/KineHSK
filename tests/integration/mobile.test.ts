import { it, expect } from "vitest";
import { randomBytes } from "node:crypto";
import { db } from "@/server/repositories/db";
import { digest } from "@/server/services/security";
import { issueMobileCode, redeemMobileCode } from "@/server/auth/mobile";

it("requires the original verifier, rejects guest and expired grants and consumes exactly once", async () => {
  const id = crypto.randomUUID();
  const verifier = randomBytes(32).toString("hex");
  const challenge = digest(verifier);
  const code = () => issueMobileCode(id, challenge);
  await db.user.create({
    data: {
      id,
      email: id + "@test.invalid",
      guest: false,
      settings: { create: {} },
    },
  });
  try {
    const mobileCode = await code();
    expect(
      await redeemMobileCode({
        mobileCode,
        verifier: randomBytes(32).toString("hex"),
      }),
    ).toBeNull();
    const results = await Promise.all(
      [1, 2].map(() => redeemMobileCode({ mobileCode, verifier })),
    );
    expect(results.filter(Boolean).map((u) => u?.id)).toEqual([id]);
    const expired = await code();
    await db.verificationToken.updateMany({
      where: { identifier: "mobile-v1:" + id },
      data: { expires: new Date(0) },
    });
    expect(
      await redeemMobileCode({ mobileCode: expired, verifier }),
    ).toBeNull();
    await db.user.update({ where: { id }, data: { guest: true } });
    expect(
      await redeemMobileCode({ mobileCode: await code(), verifier }),
    ).toBeNull();
  } finally {
    await db.verificationToken.deleteMany({
      where: { identifier: "mobile-v1:" + id },
    });
    await db.user.delete({ where: { id } });
  }
});
