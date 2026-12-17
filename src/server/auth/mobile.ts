import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/server/repositories/db";
import { digest, throttle } from "@/server/services/security";

export const challengeSchema = z.string().regex(/^[a-f0-9]{64}$/);
const input = z.object({
  mobileCode: challengeSchema,
  verifier: challengeSchema,
});
const prefix = "mobile-v1:";
const hash = (code: string, challenge: string) =>
  digest(prefix + code + ":" + challenge);
// Bind a short-lived, single-use grant to the initiating app. No session cookie
// or password travels through a URL. Keep only the digest in VerificationToken.
export async function issueMobileCode(userId: string, raw: unknown) {
  const challenge = challengeSchema.parse(raw);
  await throttle("mobile-issue:" + userId, 6);
  const code = randomBytes(32).toString("hex");
  const identifier = prefix + userId;
  await db.$transaction([
    db.verificationToken.deleteMany({
      where: {
        identifier: { startsWith: prefix },
        expires: { lt: new Date() },
      },
    }),
    db.verificationToken.create({
      data: {
        identifier,
        token: hash(code, challenge),
        expires: new Date(Date.now() + 90_000),
      },
    }),
  ]);
  return code;
}

export async function redeemMobileCode(credentials: unknown) {
  const request = input.safeParse(credentials);
  if (!request.success) return null;
  const { mobileCode, verifier } = request.data;
  const token = hash(mobileCode, digest(verifier));
  return db.$transaction(async (tx) => {
    const grant = await tx.verificationToken.findUnique({ where: { token } });
    if (!grant?.identifier.startsWith(prefix)) return null;
    const consumed = await tx.verificationToken.deleteMany({
      where: { token, expires: { gt: new Date() } },
    });
    if (consumed.count !== 1) return null;
    return tx.user.findFirst({
      where: { id: grant.identifier.slice(prefix.length), guest: false },
      select: { id: true, name: true, email: true },
    });
  });
}
