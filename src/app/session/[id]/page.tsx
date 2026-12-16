import { redirect } from "next/navigation";
import { learner } from "@/server/auth";
import { attempt } from "@/server/services/attempts";
import { Player } from "@/features/lesson/player";
import { catalog } from "@/server/services/catalog";
import { advanceLink } from "@/lib/stages";
export default async function Session({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    u = await learner("/session/" + id),
    data = await attempt(u.id, id);
  if (data.done) redirect("/session/" + id + "/result");
  const advance =
    data.mode === "lesson" && data.slug
      ? advanceLink(await catalog(), data.slug)
      : null;
  return <Player key={id} data={data} userId={u.id} advance={advance} />;
}
