import { BookOpenText } from "lucide-react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { lesson } from "@/server/services/catalog";
import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { Begin, Enroll } from "@/features/lesson/actions";
import { Tutor } from "@/features/work/tutor";
import { tutorEnabled } from "@/server/services/tutor";
import { Reading } from "@/features/lesson/reading";
import { WordLine } from "@/features/dictionary/words";
import { Heading } from "@/components/common";
import { due } from "@/server/services/reviews";
export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    u = await learner("/learn/" + slug);
  const [item, saved, cards] = await Promise.all([
    lesson(slug),
    db.savedWord.findMany({ where: { userId: u.id } }),
    due(u.id),
  ]);
  if (!item) notFound();
  const active = await db.attempt.findFirst({
    where: {
      userId: u.id,
      lesson: { lessonId: item.lessonId },
      mode: "lesson",
      status: "OPEN",
    },
  });
  const chars = [
    ...new Set(item.senses.flatMap((s) => [...s.word.simplified])),
  ];
  return (
    <>
      <Heading
        title={item.title}
        sub={item.objectives}
        back={"/learn?track=" + item.track}
      >
        <Begin
          lessonId={item.lessonId}
          label={active ? "Tiếp tục câu " + (active.cursor + 1) : "Làm bài tập"}
        />
      </Heading>
      <div className="split">
        <div className="stack">
          {cards.length > 0 && (
            <div className="panel">
              <h3>Ôn trước khi học</h3>
              <div className="row">
                {cards.slice(0, 4).map((c) => (
                  <Link
                    className="textlink"
                    key={c.id}
                    href={"/words/" + c.sense.id}
                  >
                    {c.sense.word.simplified}
                  </Link>
                ))}
                <Link className="btn alt" href="/review">
                  Ôn ngay
                </Link>
              </div>
            </div>
          )}
          <div className="panel">
            <h2 className="row">
              <BookOpenText size={22} className="text-primary" />
              Từ mới <span className="chip">{item.senses.length}</span>
            </h2>
            {item.senses.map((w) => (
              <WordLine
                key={w.id}
                sense={w}
                show={u.settings.showPinyin}
                saved={saved.some((x) => x.senseId === w.id)}
              />
            ))}
          </div>
          {tutorEnabled() && !u.guest && (
            <Tutor
              key={slug}
              slug={slug}
              choices={item.body.examples.slice(0, 5).map((x) => x.text)}
            />
          )}
          <Reading
            body={item.body}
            title={item.title}
            words={item.senses}
            version={item.id}
            userId={u.id}
          />
          <Begin
            lessonId={item.lessonId}
            label={"Luyện tập · " + item._count.exercises + " câu"}
          />
        </div>
        <aside className="stack">
          <div className="panel stack">
            <h3>Nhận diện chữ</h3>
            <div className="rail">
              {chars.map((c) => (
                <Link href={"/hanzi/" + c} key={c} lang="zh">
                  {c}
                </Link>
              ))}
            </div>
            <Link
              href={"/practice/writing?char=" + chars[0]}
              className="textlink"
            >
              Luyện viết
            </Link>
          </div>
          <div className="panel stack">
            <h3>Thực hành</h3>
            <Link className="textlink" href={"/dialogues?lesson=" + slug}>
              Đóng vai hội thoại
            </Link>
            <Begin
              mode="listen"
              lessonId={item.lessonId}
              label="Luyện nghe"
              secondary
            />
            <Enroll ids={item.senses.map((w) => w.id)} />
          </div>
        </aside>
      </div>
    </>
  );
}
