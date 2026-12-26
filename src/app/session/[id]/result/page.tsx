import Link from "next/link";
import { learner } from "@/server/auth";
import { attempt } from "@/server/services/attempts";
import { redirect } from "next/navigation";
import { labels } from "@/features/lesson/model";
import { Begin, Enroll } from "@/features/lesson/actions";
import { catalog } from "@/server/services/catalog";
import { ChevronDown, Gamepad2, ArrowRight } from "lucide-react";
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
  const all = await catalog(),
    track = all.find((l) => l.id === data.slug)?.unit.course.track;
  const plan = all.filter((l) => l.unit.course.track === track),
    next = plan[plan.findIndex((l) => l.id === data.slug) + 1];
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
