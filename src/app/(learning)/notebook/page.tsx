import { learner } from "@/server/auth";
import { saved, books } from "@/server/services/personal";
import { Notebook } from "@/features/dictionary/notebook";
export default async function Page() {
  const { id } = await learner("/notebook");
  return <Notebook words={await saved(id)} sets={await books(id)} />;
}
