import { notFound } from "next/navigation";
import Link from "next/link";
import { word, wordInfo } from "@/server/services/catalog";
import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { AudioButton } from "@/features/lesson/audio";
import { Save, Enroll } from "@/features/lesson/actions";
import { Report } from "@/features/dictionary/browser";
import { Heading } from "@/components/common";
export default async function Word({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    u = await learner(),
    s = await word(id);
  if (!s) notFound();
  const others = await db.wordSense.findMany({
    where: { wordId: s.wordId, id: { not: s.id }, reviewStatus: "PUBLISHED" },
    include: wordInfo,
  });
  const saved = await db.savedWord.findMany({ where: { userId: u.id } });
  return (
    <div className="narrow">
      <Heading title="Chi tiết từ" back="/dictionary" />
      <div className="stack">
        {[s, ...others].map((w) => (
          <section className="panel stack" key={w.id}>
            <div className="between">
              <div className="han" lang="zh">
                {w.word.simplified}
              </div>
              <Save initial={saved.some((x) => x.senseId === w.id)} id={w.id} />
            </div>
            <div className="between">
              <h2 className="text-primary">{w.pinyin}</h2>
              <AudioButton full text={w.word.simplified} />
            </div>
            <h3>{w.meaningVi || "Chưa có nghĩa tiếng Việt"}</h3>
            <p>
              {w.pos} ·{" "}
              {w.level ? "HSK 3.0 cấp " + w.level : "Chưa gán cấp HSK"} · Phồn
              thể {w.word.traditional}
            </p>
            <div className="rail">
              {[...w.word.simplified].map((c, i) => (
                <Link lang="zh" href={"/hanzi/" + c} key={i}>
                  {c}
                </Link>
              ))}
            </div>
            {w.examples.map((e) => (
              <div className="line" key={e.id}>
                <div className="grow">
                  <div lang="zh">{e.text}</div>
                  <strong>{e.pinyin}</strong>
                  <p>{e.translationVi}</p>
                </div>
                <AudioButton text={e.text} src={e.audio?.path} />
              </div>
            ))}
            <Enroll ids={[w.id]} />
            <small>
              {w.source.attribution} · {w.source.revision} ·{" "}
              <a className="textlink" href={w.source.url}>
                {w.source.license}
              </a>
            </small>
            <Report id={w.id} />
          </section>
        ))}
      </div>
    </div>
  );
}
