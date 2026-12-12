import { learner } from "@/server/auth";
import { Settings } from "@/features/auth/settings";
export default async function Page() {
  const u = await learner("/settings");
  return (
    <Settings
      prefs={u.settings}
      name={u.guest ? "Phiên khách" : u.name + " · " + u.email}
      guest={u.guest}
    />
  );
}
