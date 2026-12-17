import { hash, verify } from "@node-rs/argon2";
import { randomBytes } from "node:crypto";
import { db } from "@/server/repositories/db";
import { signup, login, recovery } from "@/lib/validation";
import { throttle, check, digest } from "@/server/services/security";
import { redeemMobileCode } from "./mobile";
const encode = (value: string) =>
  hash(value, { memoryCost: 19456, timeCost: 3, parallelism: 1 });
export async function createAccount(body: unknown, guestId?: string) {
  const { email, name, password } = signup.parse(body);
  await throttle("create" + email, 4);
  const code = randomBytes(24).toString("hex");
  const encrypted = await encode(password);
  const data = {
    name,
    email,
    password: encrypted,
    recovery: digest(code),
    guest: false,
  };
  if (guestId)
    await db.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: guestId, guest: true, role: "LEARNER" },
        data,
      });
      check(updated.count === 1, 409, "Phiên học thử đã thay đổi.");
      await tx.session.deleteMany({ where: { userId: guestId } });
    });
  else await db.user.create({ data: { ...data, settings: { create: {} } } });
  return { code };
}
export async function resetPassword(body: unknown) {
  const { email, password, code } = recovery.parse(body);
  await throttle("recover" + email, 5);
  const replacement = randomBytes(24).toString("hex");
  const encrypted = await encode(password);
  await db.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { email, recovery: digest(code), guest: false },
      data: { password: encrypted, recovery: digest(replacement) },
    });
    check(result.count === 1, 400, "Thông tin khôi phục không hợp lệ.");
    await tx.session.deleteMany({ where: { user: { email } } });
  });
  return { code: replacement };
}
export async function authorize(credentials: Partial<Record<string, unknown>>) {
  if ("mobileCode" in credentials) return redeemMobileCode(credentials);
  if (credentials.guest === "true") {
    await throttle("guest", 40);
    return db.user.create({
      data: {
        name: "Bạn",
        email: randomBytes(16).toString("hex") + "@guest.invalid",
        guest: true,
        settings: { create: {} },
      },
      select: { id: true, name: true },
    });
  }
  const result = login.safeParse(credentials);
  if (!result.success) return null;
  const { email, password } = result.data;
  await throttle("login" + email, 8);
  const user = await db.user.findUnique({ where: { email } });
  if (!user?.password) {
    await encode(password);
    return null;
  }
  return (await verify(user.password, password))
    ? { id: user.id, name: user.name, email: user.email }
    : null;
}
