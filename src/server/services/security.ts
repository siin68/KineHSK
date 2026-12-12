import { db } from "@/server/repositories/db";
import { createHash } from "node:crypto";
import type { Role } from "@/generated/prisma/client";
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
    public state?: unknown,
  ) {
    super(message);
  }
}
export function check(
  condition: unknown,
  status = 403,
  message = "Bạn không có quyền thực hiện thao tác này.",
  state?: unknown,
): asserts condition {
  if (!condition) throw new Problem(status, message, state);
}
export type Actor = { id: string; role: Role; guest: boolean };
export function permit(
  actor: Actor,
  roles: Role[] = ["ADMIN", "REVIEWER", "EDITOR"],
) {
  check(!actor.guest && roles.includes(actor.role));
}
export const digest = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");
export async function throttle(subject: string, max = 12) {
  const bucket = Math.floor(Date.now() / 60000);
  const key = digest(subject + ":" + bucket);
  const { count } = await db.throttle.upsert({
    where: { key },
    create: { key, until: new Date((bucket + 1) * 60000), count: 1 },
    update: { count: { increment: 1 } },
  });
  if (count === 1)
    await db.throttle.deleteMany({ where: { until: { lt: new Date() } } });
  check(count <= max, 429, "Quá nhiều lượt thử. Vui lòng chờ một phút.");
}
