import Link from "next/link";
import { learner } from "@/server/auth";
import { attempt } from "@/server/services/attempts";
import { redirect } from "next/navigation";
import { labels } from "@/features/lesson/model";
import { Begin, Enroll } from "@/features/lesson/actions";
import { catalog } from "@/server/services/catalog";
import { db } from "@/server/repositories/db";
import { unifiedRoadmap } from "@/lib/stages";
import { buildRoadmapModel, locateLessonInRoadmap } from "@/lib/roadmap-path";
import {
  ChevronDown,
  Gamepad2,
  ArrowRight,
  Map as MapIcon,
} from "lucide-react";
import { Speech } from "lucide-react";
import { AnswerReview, Explanation } from "@/features/lesson/answer-review";
import { AudioButton } from "@/features/lesson/audio";
import { WordCue } from "@/features/lesson/word-cue";
import styles from "./result.module.css";
export default async function Result({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    u = await learner(),
    data = await attempt(u.id, id);
  if (!data.done) redirect("/session/" + id);
  const wrong = data.items.filter((x) => x.feedback?.correct === false),
    placement = data.examId === "placement",
    passed = (data.score ?? 0) >= 80;
  const [all, progress] = await Promise.all([
    catalog(),
    db.lessonProgress.findMany({ where: { userId: u.id } }),
  ]);
  const currentLesson = all.find(
    (l) => l.id === data.slug || l.slug === data.slug,
  );
  const track = currentLesson?.unit.course.track;
  const plan = all.filter((l) => l.unit.course.track === track);
  const trackNext = currentLesson
    ? plan[plan.findIndex((l) => l.id === currentLesson.id) + 1]
    : undefined;
  const doneSlugs = all
    .filter((l) =>
      progress.some((p) => p.lessonId === l.id && Boolean(p.completedAt)),
    )
    .map((l) => l.slug);
  const advancedSlugs = all
    .filter((l) =>
      progress.some(
        (p) => p.lessonId === l.id && !p.completedAt && p.status === "ADVANCED",
      ),
    )
    .map((l) => l.slug);
  const roadmapModel = buildRoadmapModel(
    unifiedRoadmap(all).map((st) => ({
      key: st.key,
      title: st.title,
      phase: st.phase,
      track: st.track,
      canAdvance: Boolean(st.nextTitle),
      nextTitle: st.nextTitle,
      items: st.items.map((l) => ({
        slug: l.slug,
        title: l.title,
        wordCount: l.current?._count.words ?? 0,
      })),
    })),
    { doneSlugs, advancedSlugs },
  );
  const loc = currentLesson
    ? locateLessonInRoadmap(roadmapModel, currentLesson.slug)
    : null;
  const next =
    trackNext ?? (loc?.nextNode ? { slug: loc.nextNode.slug } : undefined);
  const ids = wrong.flatMap((x) =>
    x.prompt.senseId ? [x.prompt.senseId] : [],
  );
  const phonetics = data.items.filter((i) =>
    ["tone", "pinyin"].includes(i.prompt.type),
  );
  const correct = data.items.filter((i) => i.feedback?.correct === true).length;
  const neutral = data.items.length - correct - wrong.length;
  const sound =
    phonetics.length > 0 &&
    phonetics.filter((x) => x.feedback?.correct).length >=
      phonetics.length * 0.75;
  return (
    <main className={"focus " + styles.result}>
      <section className={"panel stack " + styles.summary}>
        <div className={styles.head}>
          {data.score !== null && (
            <div
              className={styles.score}
              data-pass={passed}
              style={{ "--score": data.score + "%" } as React.CSSProperties}
            >
              <div>
                <b>{data.score}</b> / 100
              </div>
            </div>
          )}
          <div>
            <div className="eyebrow">
              {data.score === null ? "Tự đánh giá" : "Kết quả của bạn"}
            </div>
            <h1>{data.title}</h1>
            <div className={styles.tally}>
              <b>{correct} đúng</b>
              <b>{wrong.length} cần ôn</b>
              {neutral > 0 && <span>{neutral} không tính điểm</span>}
            </div>
          </div>
        </div>
        <p>
          {placement
            ? "Kết quả định hướng, không thay thế chứng chỉ HSK."
            : data.score === null
              ? "Lượt luyện này không tính điểm."
              : passed
                ? "Bạn đã đạt mục tiêu 80% của bài luyện."
                : "Bạn có thể luyện lại bất cứ lúc nào. Mốc gợi ý là 80%."}
        </p>
        {placement && (
          <>
            <p>
              {sound
                ? "Bạn đã nhận ra phần lớn cách đọc. Hãy chuyển sang mặt chữ và từ vựng."
                : "Bạn nên luyện nhận biết âm và thanh điệu thêm trước khi học từ mới."}
            </p>
            <Link
              className="btn"
              href={"/onboarding?recommend=" + (sound ? "hanzi" : "pinyin")}
            >
              Chọn lộ trình
            </Link>
          </>
        )}
        {loc && (
          <div className={styles.journeyBox}>
            <span className={styles.journeyMeta}>
              <span
                className={styles.journeySeal}
                lang="zh-Hans"
                aria-hidden="true"
              >
                {loc.node.emblem}
              </span>
              <span>
                <b>
                  Chặng {loc.node.stageNumber}/{loc.totalStages}
                </b>{" "}
                · Bài {loc.node.stepNumber}/{loc.totalLessons} ({loc.doneCount}/
                {loc.totalLessons} bài đã xong)
              </span>
            </span>
            <Link
              className="textlink"
              href={
                "/learn?track=all&focus=" +
                encodeURIComponent(loc.nextNode?.slug ?? loc.node.slug)
              }
            >
              <MapIcon size={16} /> Bản đồ lộ trình
            </Link>
          </div>
        )}
        <details className={styles.skills}>
          <summary>
            Chi tiết từng kỹ năng <ChevronDown size={18} />
          </summary>
          <div className="rail">
            {[...new Set(data.items.map((x) => x.prompt.type))].map((type) => {
              const set = data.items.filter(
                (x) => x.prompt.type === type && x.feedback?.correct !== null,
              );
              return (
                <span
                  className={
                    set.length && set.every((x) => x.feedback?.correct)
                      ? styles.complete
                      : "chip"
                  }
                  key={type}
                >
                  {labels[type]} ·{" "}
                  {set.length
                    ? set.filter((x) => x.feedback?.correct).length +
                      "/" +
                      set.length
                    : "Không tính"}
                </span>
              );
            })}
          </div>
        </details>
      </section>
      <div className={styles.actions}>
        {data.slug && wrong.length > 0 && (
          <Begin
            lessonId={data.slug}
            previous={data.id}
            mode="errors"
            label="Ôn câu sai"
          />
        )}
        {next && (
          <Link
            href={"/learn/" + next.slug}
            className={wrong.length ? "btn outline" : "btn"}
          >
            Bài tiếp theo <ArrowRight />
          </Link>
        )}
        {ids.length > 0 && <Enroll ids={[...new Set(ids)]} compact />}
        {!next && !(data.slug && wrong.length > 0) && (
          <Link
            className="btn"
            href={
              data.slug
                ? "/learn/" + data.slug
                : placement
                  ? "/onboarding"
                  : "/exams"
            }
          >
            Học lại
          </Link>
        )}
      </div>
      <nav className={styles.moreActions} aria-label="Lựa chọn khác">
        {(next || (data.slug && wrong.length > 0)) && (
          <Link
            className="textlink"
            href={
              data.slug
                ? "/learn/" + data.slug
                : placement
                  ? "/onboarding"
                  : "/exams"
            }
          >
            Học lại
          </Link>
        )}
        <Link className="textlink" href="/review">
          Ôn thẻ
        </Link>
        {data.slug && (
          <Link className="textlink" href={"/memory/" + data.slug}>
            <Speech size={17} /> Nhớ từ, nói câu
          </Link>
        )}
        {data.slug && (
          <Link className="textlink" href="/games/pinyin">
            <Gamepad2 size={17} /> Thắp đèn Pinyin
          </Link>
        )}
        <Link className="textlink" href="/dashboard">
          Hôm nay
        </Link>
      </nav>
      <div className={"panel mb-8 " + styles.answers}>
        <h2>Xem lại đáp án</h2>
        {!!wrong.length && <p>Các câu cần ôn được xếp trước.</p>}
        {data.items
          .map((q, i) => ({ q, i }))
          .sort(
            (a, b) =>
              Number(b.q.feedback?.correct === false) -
              Number(a.q.feedback?.correct === false),
          )
          .map(({ q, i }) => (
            <details key={q.id} open={q.feedback?.correct === false}>
              <summary>
                <span>
                  {i + 1}. {q.prompt.question}
                </span>
                <span data-correct={String(q.feedback?.correct)}>
                  {q.feedback?.correct === null
                    ? "Không tính"
                    : q.feedback?.correct
                      ? "Đúng"
                      : "Cần ôn"}
                  <ChevronDown size={16} />
                </span>
              </summary>
              {q.prompt.type === "audio" ? (
                <div className="row">
                  <b lang="zh">{q.prompt.audio}</b>
                  <AudioButton text={q.prompt.audio} />
                </div>
              ) : q.cuePinyin ? (
                <WordCue word={q.prompt.cue} pinyin={q.cuePinyin} compact />
              ) : (
                q.prompt.cue && <b>{q.prompt.cue}</b>
              )}
              {q.feedback?.correct === false && <AnswerReview item={q} />}
              <div className={styles.solution}>{q.feedback?.solution}</div>
              <Explanation item={q} />
              {q.feedback?.example && <p>{q.feedback.example}</p>}
            </details>
          ))}
      </div>
    </main>
  );
}
