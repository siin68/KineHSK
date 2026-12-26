import { Shell } from "@/components/shell";
import { learner } from "@/server/auth";
import { due } from "@/server/services/reviews";
import { cookies } from "next/headers";
export default async function Learning({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, preferences] = await Promise.all([learner(), cookies()]);
  const cards = await due(user.id);
  return (
    <Shell
      initialSidebar={preferences.get("kine-sidebar")?.value !== "hidden"}
      initialShortcuts={preferences.get("kine-shortcuts")?.value !== "hidden"}
      prefs={user.settings}
      name={user.name ?? "Bạn"}
      admin={user.role !== "LEARNER"}
      guest={user.guest}
      dueCount={cards.length}
    >
      {children}
    </Shell>
  );
}
