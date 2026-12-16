import { learner } from "@/server/auth";
import { saved, books } from "@/server/services/personal";
import { Notebook } from "@/features/dictionary/notebook";
import { pronunciationList } from "@/server/services/pronunciation";
import { notebookSelection } from "@/server/services/pinyin";
import { typingList } from "@/server/services/pinyin-mistakes";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; play?: string }>;
}) {
  const { id, settings } = await learner("/notebook");
  const { tab, play } = await searchParams;
  const [words, sets, speech, selected, typing] = await Promise.all([
    saved(id),
    books(id),
    pronunciationList(id),
    play ? notebookSelection(id, play) : null,
    typingList(id),
  ]);
  return (
    <Notebook
      key={(tab ?? "favorites") + ":" + (play ?? "")}
      game={play ? { selected: selected ?? [] } : null}
      words={words}
      sets={sets}
      speech={speech}
      typing={typing}
      showPinyin={settings.showPinyin}
      tab={
        tab === "speech" || tab === "fixed" || tab === "typing"
          ? tab
          : "favorites"
      }
    />
  );
}
