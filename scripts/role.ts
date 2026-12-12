import "dotenv/config";
import { db } from "../src/server/repositories/db";
import { roles, email } from "../src/lib/validation";
async function main() {
  const user = await db.user.findUniqueOrThrow({
    where: { email: email.parse(process.argv[2]), guest: false },
  });
  const role = roles.parse(process.argv[3]);
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { role } }),
    db.auditLog.create({
      data: {
        action: "role",
        actor: "local-cli",
        target: user.id,
        diff: { from: user.role, to: role },
      },
    }),
  ]);
  console.log("Quyền mới", role);
}
main().finally(() => db.$disconnect());
