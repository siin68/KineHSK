import { z } from "zod";
import { email } from "@/lib/validation";
import { db, lock } from "@/server/repositories/db";

export function googleCredentials() {
  const clientId = process.env.AUTH_GOOGLE_ID?.trim();
  const clientSecret = process.env.AUTH_GOOGLE_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

const claims = z.object({
  sub: z.string().min(1).max(255),
  email,
  email_verified: z.literal(true),
  name: z.string().optional(),
});

// Chỉ gọi sau khi Auth.js đã xác thực phản hồi OpenID Connect.
// Tạo hồ sơ, thiết lập học và liên kết trong cùng một giao dịch.
// Không lưu access token, ảnh hay refresh token của Google.
export async function acceptGoogle(
  raw: unknown,
  subject: string,
  signedInId?: string,
): Promise<boolean | string> {
  const profile = claims.safeParse(raw);
  if (!profile.success || profile.data.sub !== subject) return false;
  const { email, name } = profile.data;
  const account = {
    provider: "google",
    providerAccountId: subject,
    type: "oidc",
  };
  const collision = "/login?error=OAuthAccountNotLinked";
  const conflict = "/login?error=AccountConflict";
  return db.$transaction(async (tx) => {
    await lock(tx, "google:" + subject);
    const existing = await tx.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: subject,
        },
      },
      select: { userId: true },
    });
    if (existing)
      return !signedInId || existing.userId === signedInId || conflict;

    await lock(tx, "google-email:" + email);
    const owner = await tx.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (owner && owner.id !== signedInId) return collision;

    const data = {
      email,
      emailVerified: new Date(),
      name: name?.trim().slice(0, 64) || email.split("@")[0].slice(0, 64),
    };
    if (!signedInId) {
      await tx.user.create({
        data: {
          ...data,
          settings: { create: {} },
          accounts: { create: account },
        },
      });
      return true;
    }

    // Giữ tiến độ khách. Tài khoản có mật khẩu phải đăng nhập trước
    // và chỉ được liên kết với đúng địa chỉ email đã xác minh.
    await lock(tx, "google-user:" + signedInId);
    const updated = await tx.user.updateMany({
      where: {
        id: signedInId,
        accounts: { none: { provider: "google" } },
        ...(owner
          ? { email, guest: false, password: { not: null } }
          : { guest: true, role: "LEARNER" as const }),
      },
      data: owner
        ? { emailVerified: data.emailVerified }
        : { ...data, guest: false },
    });
    if (updated.count !== 1) return conflict;
    await tx.account.create({ data: { ...account, userId: signedInId } });
    await tx.session.deleteMany({ where: { userId: signedInId } });
    return true;
  });
}
