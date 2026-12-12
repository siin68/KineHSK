import { Shell } from "@/components/shell";
import { learner } from "@/server/auth";
export default async function Learning({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await learner();
  return (
    <Shell
      prefs={user.settings}
      name={user.name ?? "Bạn"}
      admin={user.role !== "LEARNER"}
      guest={user.guest}
    >
      {children}
    </Shell>
  );
}
