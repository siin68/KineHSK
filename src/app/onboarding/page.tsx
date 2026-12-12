import { learner } from "@/server/auth";
import { Setup } from "@/features/auth/setup";
export default async function Onboarding({
  searchParams,
}: {
  searchParams: Promise<{ recommend?: string }>;
}) {
  const u = await learner("/onboarding");
  return (
    <Setup prefs={u.settings} recommend={(await searchParams).recommend} />
  );
}
