import { character } from "@/server/services/catalog";
import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { notFound } from "next/navigation";
import { Heading } from "@/components/common";
import { Writer, MarkHard } from "./writer";
import { WordLine } from "@/features/dictionary/words";
import Link from "next/link";
export async function HanziDetail({
  char,
  practice,
  group,
}: {
  char: string;
  practice?: boolean;
  group?: string;
}) {
  const u = await learner(),
    c = await character(char);
  if (!c) notFound();
  const [hard, all, words] = await Promise.all([
    db.activityEvent.findFirst({
      where: { userId: u.id, type: "hard", subject: char },
      orderBy: { occurredAt: "desc" },
    }),
    db.character.findMany({
      where: { strokeDataRef: { not: null } },
      orderBy: { strokeCount: "asc" },
      select: { hanzi: true },
    }),
    db.savedWord.findMany({ where: { userId: u.id } }),
  ]);
  const order = group
    ? [...group].filter((c) => all.some((h) => h.hanzi === c))
    : all.map((x) => x.hanzi);
  const next = order[(order.indexOf(char) + 1) % order.length];
  const senses = c.words
    .flatMap((x) => x.word.senses)
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i);
  return (
    <>
      <Heading
        title={(practice ? "Luyện viết · " : "Chữ Hán · ") + char}
        sub={[
          c.strokeCount ? c.strokeCount + " nét" : "Chưa có số nét",
          c.radical && "Bộ " + c.radical,
          c.decomposition,
        ]
          .filter(Boolean)
          .join(" · ")}
        back="/hanzi"
      >
        <MarkHard char={char} initial={hard?.detail === "true"} />
      </Heading>
      <div className="cols">
        <div className="stack">
          <Writer
            key={char}
            count={c.strokeCount}
            char={char}
            source={c.strokeDataRef}
          />
          {practice ? (
            next && (
              <Link
                className="btn"
                href={
                  "/practice/writing?char=" +
                  next +
                  "&group=" +
                  encodeURIComponent(group ?? "")
                }
              >
                Chữ tiếp theo · {next}
              </Link>
            )
          ) : (
            <Link className="btn" href={"/practice/writing?char=" + char}>
              Luyện viết
            </Link>
          )}
        </div>
        <div className="panel">
          <h2>Cách đọc trong từ</h2>
          {senses.map((s) => (
            <WordLine
              key={s.id}
              sense={s}
              saved={words.some((w) => w.senseId === s.id)}
            />
          ))}
          <Link className="textlink" href="/sources">
            Nguồn dữ liệu nét
          </Link>
        </div>
      </div>
    </>
  );
}
