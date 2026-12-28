import {
  ChevronLeft,
  PenLine,
  MessagesSquare,
  Headphones,
  ChevronsUp,
  Speech,
  ArrowRight,
} from "lucide-react";
import { notFound } from "next/navigation";
import Link from "next/link";
import radicals from "../../../../../content/radicals.json";
import rawLessons from "../../../../../content/lessons.json";
import { lesson, catalog } from "@/server/services/catalog";
import { collectSentenceEntries } from "@/lib/meaning-align";
import { advanceLink, stepFor } from "@/lib/stages";
import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { Begin, Enroll } from "@/features/lesson/actions";
import { Tutor } from "@/features/work/tutor";
import { tutorEnabled } from "@/server/services/tutor";
import { Reading } from "@/features/lesson/reading";
import { WordLine } from "@/features/dictionary/words";
import { Recall } from "@/features/lesson/recall";
import { tracks } from "@/lib/validation";
import styles from "./lesson.module.css";
import { due } from "@/server/services/reviews";
import { memoryWords } from "@/server/services/memory";
import memory from "@/features/lesson/memory.module.css";
export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    u = await learner("/learn/" + slug);
  const [item, saved, cards, all] = await Promise.all([
    lesson(slug),
    db.savedWord.findMany({ where: { userId: u.id } }),
    due(u.id),
    catalog(),
  ]);
  if (!item) notFound();
  const stage = stepFor(all, item.slug)?.current;
  const advance = advanceLink(all, item.lessonId);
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
  const courseWords = rawLessons.flatMap((l) =>
    l.words.map((w) => ({
      simplified: w.simplified,
      pinyin: w.pinyin,
      meaningVi: w.meaningVi,
    })),
  );
  const readingGlossary = collectSentenceEntries(
    item.body.examples,
    item.senses.map((s) => ({
      simplified: s.word.simplified,
      pinyin: s.pinyin,
      meaningVi: s.meaningVi,
    })),
    courseWords,
  );
  return (
    <>
      <header className={styles.intro}>
        <div>
          <Link
            className="textlink"
            href={
              "/learn?track=" +
              item.track +
              (stage ? "&level=" + stage.level : "")
            }
          >
            <ChevronLeft size={16} />{" "}
            {stage?.title ?? tracks[item.track as keyof typeof tracks]}
          </Link>
          <h1>{item.title}</h1>
          <p>{item.objectives}</p>
        </div>
        <div className={styles.choices}>
          <Begin
            lessonId={item.lessonId}
            label={
              active ? "Tiếp tục câu " + (active.cursor + 1) : "Làm bài tập"
            }
          />
          {advance && (
            <Link
              href={advance.href}
              className="btn alt"
              title={"Lên " + advance.next}
            >
              <ChevronsUp />
              Học vượt
            </Link>
          )}
        </div>
      </header>
      <div className="split">
        <div className="stack">
          {!!item.senses.length && (
            <Recall
              key={item.id}
              showPinyin={u.settings.showPinyin}
              radicals={radicals}
              cards={item.senses.map(
                ({ id, word, pinyin, meaningVi, pos, examples }) => ({
                  id,
                  word: { simplified: word.simplified },
                  pinyin,
                  meaningVi,
                  pos,
                  example:
                    examples[0] ??
                    item.body.examples.find((ex) =>
                      ex.text.includes(word.simplified),
                    ),
                }),
              )}
            >
              {item.senses.map((w) => (
                <WordLine
                  key={w.id}
                  sense={w}
                  show={u.settings.showPinyin}
                  saved={saved.some((x) => x.senseId === w.id)}
                />
              ))}
            </Recall>
          )}
          {memoryWords(item).length > 0 && (
            <Link href={"/memory/" + item.slug} className={memory.invite}>
              <span>
                <Speech size={24} />
              </span>
              <div>
                <b>Nhớ từ, nói câu</b>
                <small>Nghe mẫu · Điền từ · Tự nói theo tình huống</small>
              </div>
              <ArrowRight size={20} />
            </Link>
          )}
          {tutorEnabled() && !u.guest && (
            <Tutor
              key={slug}
              slug={slug}
              choices={item.body.examples.slice(0, 5).map((x) => x.text)}
            />
          )}
          <div id="step-reading">
            <Reading
              body={item.body}
              title={item.title}
              words={item.senses}
              glossary={readingGlossary}
              version={item.id}
              userId={u.id}
            />
          </div>
          <div id="step-practice">
            <Begin
              lessonId={item.lessonId}
              label={"Luyện tập · " + item._count.exercises + " câu"}
            />
          </div>
        </div>
        <aside className="stack">
          {cards.length > 0 && (
            <div className="panel stack">
              <h3>Ôn trước khi học</h3>
              <div className="row">
                {cards
                  .filter((c) => c.direction !== "SAY")
                  .slice(0, 4)
                  .map((c) => (
                    <Link
                      className="textlink"
                      key={c.id}
                      href={"/words/" + c.sense.id}
                    >
                      {c.sense.word.simplified}
                    </Link>
                  ))}
              </div>
              <Link className="btn alt" href="/review">
                Ôn ngay ({cards.length})
              </Link>
            </div>
          )}
          {!!chars.length && (
            <div className="panel stack">
              <h3 className="row">
                <PenLine size={19} />
                Nhận diện chữ
              </h3>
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
          )}
          <div className="panel stack">
            <h3 className="row">
              <Headphones size={19} />
              Thực hành
            </h3>
            <Link className="textlink" href={"/dialogues?lesson=" + slug}>
              <MessagesSquare size={18} />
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
