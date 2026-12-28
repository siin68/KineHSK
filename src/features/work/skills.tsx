import articles from "../../../content/academic.json";
import rawLessons from "../../../content/lessons.json";
import speakingData from "../../../content/speaking.json";
import { Translation } from "./translation";
import { ContrastDrill } from "./contrast";
import { ShadowingPlayer } from "./shadowing";
import { ReflexDrill } from "./reflex";
import { SmartReader } from "./smart-reader";
import { SkillTabs } from "./skill-tabs";
import { Conversation } from "./conversation";
import type { SpeakingSituation } from "@/lib/dialogue";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { catalog, lesson } from "@/server/services/catalog";
import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { Begin } from "@/features/lesson/actions";
import { mandarinClip } from "@/features/lesson/mandarin";
import { Reading } from "@/features/lesson/reading";
import { buildContrastPairs } from "@/lib/contrast";
import { collectSentenceEntries } from "@/lib/meaning-align";
import { Script } from "./practice";
import { Empty, Heading } from "@/components/common";
const skills = {
  listening: "Luyện nghe",
  speaking: "Luyện nói",
  reading: "Đọc hiểu và ngữ pháp",
  dialogues: "Luyện giao tiếp",
};
export async function Skills({
  kind,
  slug,
  initialTab,
}: {
  kind: keyof typeof skills;
  slug?: string;
  initialTab?: string;
}) {
  const path = kind === "dialogues" ? "/dialogues" : "/practice/" + kind;
  const u = await learner(path),
    list = await catalog();
  const item = await lesson(slug ?? list[0]?.slug ?? "");
  if (!item) return <Empty text="Chưa có bài." />;
  const id = kind + "-" + item.slug;
  const passage = Object.hasOwn(articles, item.slug)
    ? articles[item.slug as keyof typeof articles]
    : { ...item.body.examples.at(-1)!, focus: item.body.grammar };
  const last = await db.activityEvent.findFirst({
    where: { userId: u.id, type: "dialogue", subject: id },
    orderBy: { occurredAt: "desc" },
  });
  const pairs =
    kind === "listening"
      ? buildContrastPairs(
          (
            await db.wordSense.findMany({
              where: { reviewStatus: "PUBLISHED" },
              select: {
                id: true,
                pinyin: true,
                meaningVi: true,
                word: { select: { simplified: true } },
              },
            })
          )
            .filter((r) => Boolean(mandarinClip(r.word.simplified)))
            .map((r) => ({
              id: r.id,
              simplified: r.word.simplified,
              pinyin: r.pinyin,
              meaningVi: r.meaningVi,
            })),
        )
      : [];
  const reflexSentences =
    kind === "listening"
      ? rawLessons.flatMap((l) =>
          l.examples
            .filter((ex) => Boolean(mandarinClip(ex.text)))
            .map((ex) => ({
              text: ex.text,
              pinyin: ex.pinyin,
              translationVi: ex.translationVi,
              track: l.track,
              lessonTitle: l.title,
            })),
        )
      : [];
  const readerSamples =
    kind === "reading"
      ? [
          {
            label: item.title,
            text: item.body.examples.map((e) => e.text).join(" "),
          },
          { label: "Phân tích (HSK cao)", text: articles["phan-tich"].text },
          { label: "Biên tập (HSK cao)", text: articles["bien-tap"].text },
        ]
      : [];
  const dialogueAllLines =
    kind === "dialogues"
      ? rawLessons.flatMap((l) =>
          l.examples.slice(0, 4).map((ex) => ({
            text: ex.text,
            pinyin: ex.pinyin,
            translationVi: ex.translationVi,
            track: l.track,
          })),
        )
      : [];
  const speakingSituations: SpeakingSituation[] =
    kind === "dialogues"
      ? rawLessons.flatMap((l) => {
          const prompts =
            (
              speakingData as Record<
                string,
                {
                  term: string;
                  task: string;
                  frame: string;
                  pinyin: string;
                  tip: string;
                }[]
              >
            )[l.slug] ?? [];
          return prompts.map((p) => ({
            slug: l.slug,
            lessonTitle: l.title,
            track: l.track,
            ...p,
            sample: l.examples.find((ex) => ex.text.includes(p.term)),
          }));
        })
      : [];
  const nextDialogue =
    kind === "dialogues" && list.length > 1
      ? (() => {
          const idx = list.findIndex((l) => l.slug === item.slug);
          const next = list[(idx + 1) % list.length];
          return next ? { slug: next.slug, title: next.title } : null;
        })()
      : null;
  const sentenceGlossary =
    kind === "reading" || kind === "dialogues"
      ? collectSentenceEntries(
          item.body.examples,
          item.senses.map((s) => ({
            simplified: s.word.simplified,
            pinyin: s.pinyin,
            meaningVi: s.meaningVi,
          })),
          rawLessons.flatMap((l) =>
            l.words.map((w) => ({
              simplified: w.simplified,
              pinyin: w.pinyin,
              meaningVi: w.meaningVi,
            })),
          ),
        )
      : [];
  return (
    <>
      <Heading
        title={skills[kind]}
        sub={
          kind === "dialogues"
            ? "Đóng vai hội thoại như nhắn tin thực tế (tự nói hoặc chọn câu đáp) và phản xạ qua 81 tình huống."
            : "Chọn một chủ đề trong chương trình."
        }
      >
        {(kind === "speaking" || kind === "dialogues") && (
          <Link className="btn alt" href="/notebook?tab=speech">
            Luyện từ hay sai
          </Link>
        )}
      </Heading>
      <div className="split">
        <div className="stack">
          <h2>{item.title}</h2>
          <p>{item.objectives}</p>
          {kind === "listening" ? (
            <SkillTabs
              key={initialTab ?? "lesson"}
              label="Chọn chế độ luyện nghe"
              initialTab={initialTab}
              tabs={[
                {
                  id: "lesson",
                  label: "Nghe theo bài",
                  content: (
                    <section className="panel stack">
                      <p>
                        Nghe rồi chọn nghĩa theo đúng chủ đề đang chọn. Có thể
                        phát lại nhiều lần. Nếu âm thanh không phát được, bạn có
                        thể đổi câu để không bị tính sai.
                      </p>
                      <Begin
                        lessonId={item.lessonId}
                        mode="listen"
                        label="Bắt đầu nghe"
                      />
                    </section>
                  ),
                },
                {
                  id: "reflex",
                  label: "Phản xạ 5 giây",
                  badge: "Não bộ",
                  content: <ReflexDrill sentences={reflexSentences} />,
                },
                {
                  id: "shadowing",
                  label: "Nghe rảnh tay",
                  content: (
                    <ShadowingPlayer
                      title={item.title}
                      items={item.body.examples.map((ex) => ({
                        text: ex.text,
                        pinyin: ex.pinyin,
                        translationVi: ex.translationVi,
                        lessonTitle: item.title,
                      }))}
                    />
                  ),
                },
                ...(pairs.length > 0
                  ? [
                      {
                        id: "contrast",
                        label: "Phân biệt âm",
                        badge: String(pairs.length),
                        content: <ContrastDrill pairs={pairs} />,
                      },
                    ]
                  : []),
              ]}
            />
          ) : kind === "reading" ? (
            <SkillTabs
              key={initialTab ?? "lesson"}
              label="Chọn chế độ đọc hiểu"
              initialTab={initialTab}
              tabs={[
                {
                  id: "lesson",
                  label: "Đọc theo bài",
                  content: (
                    <div className="stack">
                      <Reading
                        body={item.body}
                        title={item.title}
                        version={item.id}
                        userId={u.id}
                        words={item.senses}
                        glossary={sentenceGlossary}
                      />
                      <Begin
                        lessonId={item.lessonId}
                        mode="read"
                        label="Trả lời câu hỏi"
                      />
                      <Translation id={id} key={id} exercise={passage} />
                    </div>
                  ),
                },
                {
                  id: "smart-reader",
                  label: "Phòng Đọc 122k từ",
                  badge: "Dán văn bản",
                  content: <SmartReader samples={readerSamples} />,
                },
              ]}
            />
          ) : kind === "dialogues" ? (
            <Conversation
              key={id}
              id={id}
              lessonTitle={item.title}
              track={item.track}
              lines={item.body.examples.slice(0, 4)}
              glossary={sentenceGlossary}
              versionId={item.id}
              allLines={dialogueAllLines}
              situations={speakingSituations}
              nextLesson={nextDialogue}
              initialTab={initialTab}
            />
          ) : (
            <Script
              key={id}
              id={id}
              lines={item.body.examples.slice(0, 4)}
              versionId={item.id}
              speaking={kind === "speaking"}
              initial={Number(last?.detail ?? 0)}
            />
          )}
          <Link className="textlink" href={"/learn/" + item.slug}>
            Xem từ vựng và bài tập
          </Link>
        </div>
        <aside className="panel">
          <details className="border-b-0">
            <summary className="py-1">
              <span className="grow">
                <b>Đổi chủ đề</b>
                <small className="block">
                  Đang học: {item.title} ({list.length} bài)
                </small>
              </span>
              <ChevronDown size={18} />
            </summary>
            <div className="stack mt-3">
              {list.map((l) => (
                <Link
                  key={l.id}
                  className={
                    "navlink w-full " + (item.slug === l.slug ? "active" : "")
                  }
                  href={path + "?lesson=" + l.slug}
                >
                  {l.title}
                </Link>
              ))}
            </div>
          </details>
        </aside>
      </div>
    </>
  );
}
