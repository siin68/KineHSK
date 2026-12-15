import Link from "next/link";
import { learner } from "@/server/auth";
import { attempt } from "@/server/services/attempts";
import { redirect } from "next/navigation";
import { labels } from "@/features/lesson/model";
import { Begin, Enroll } from "@/features/lesson/actions";
import { catalog } from "@/server/services/catalog";
import { CheckCircle2, Gamepad2 } from "lucide-react";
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
  const sound =
    phonetics.filter((x) => x.feedback?.correct).length >=
    phonetics.length * 0.75;
  return (
    <main className="focus">
      <section className="panel task stack">
        <CheckCircle2 size={42} className="text-primary" />
        <h1>{data.title}</h1>
        <div className="big">
          {data.score === null ? "Tự đánh giá" : data.score + " / 100"}
        </div>
        <p>
          {placement
            ? "Kết quả định hướng, không thay thế chứng chỉ HSK."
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
        <div className="rail">
          {[...new Set(data.items.map((x) => x.prompt.type))].map((type) => {
            const set = data.items.filter(
              (x) => x.prompt.type === type && x.feedback?.correct !== null,
            );
            return (
              <span className="chip" key={type}>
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
      </section>
      <div className="row">
        {data.slug && wrong.length > 0 && (
          <Begin
            lessonId={data.slug}
            previous={data.id}
            mode="errors"
            label="Ôn câu sai"
          />
        )}
        {ids.length > 0 && <Enroll ids={[...new Set(ids)]} compact />}
        {next && (
          <Link href={"/learn/" + next.slug} className="btn">
            Bài tiếp theo
          </Link>
        )}
        <Link
          className="btn outline"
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
        <Link className="textlink" href="/review">
          Ôn thẻ
        </Link>
        {data.slug && (
          <Link className="btn alt" href="/games/pinyin">
            <Gamepad2 /> Thắp đèn Pinyin
          </Link>
        )}
        <Link className="textlink" href="/dashboard">
          Hôm nay
        </Link>
      </div>
      <div className="panel mb-8">
        <h2>Xem lại đáp án</h2>
        {data.items.map((q, i) => (
          <details key={q.id} open={q.feedback?.correct === false}>
            <summary>
              {i + 1}. {q.prompt.question} ·{" "}
              {q.feedback?.correct === null
                ? "Không tính"
                : q.feedback?.correct
                  ? "Đúng"
                  : "Cần ôn"}
            </summary>
            <p>
              {q.prompt.cue} · {q.feedback?.solution}
            </p>
            <p>{q.feedback?.explanation}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
