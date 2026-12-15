import { learner } from "@/server/auth";
import { googleCredentials } from "@/server/auth/google";
import { db } from "@/server/repositories/db";
import { Settings } from "@/features/auth/settings";

export default async function Page() {
  const u = await learner("/settings");
  const google =
    u.guest || !googleCredentials()
      ? null
      : (await db.account.findFirst({
            where: { userId: u.id, provider: "google" },
            select: { id: true },
          }))
        ? "linked"
        : "available";
  return (
    <Settings
      prefs={u.settings}
      name={u.guest ? "Phiên khách" : u.name + " · " + u.email}
      guest={u.guest}
      google={google}
    />
  );
}
