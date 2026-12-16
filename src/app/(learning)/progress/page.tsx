import Link from "next/link";
import { Heading, Empty } from "@/components/common";
import { learner } from "@/server/auth";
import { stats } from "@/server/services/stats";
import { Analytics } from "@/features/lesson/analytics";
export default async function Progress({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const u = await learner("/progress");
  const days = Number((await searchParams).days),
    range = [7, 30, 90].includes(days) ? days : 7;
  const s = await stats(u.id, range);
  return (
    <>
      <Heading title="Tiến độ học tập" sub={u.settings.timezone}>
        <div className="rail">
          {[7, 30, 90].map((n) => (
            <Link
              className={range === n ? "active" : ""}
              key={n}
              href={"/progress?days=" + n}
            >
              {n} ngày
            </Link>
          ))}
        </div>
      </Heading>
      <div className="stack">
        <div className="three">
          {[
            ["Từ đã gặp", s.encountered],
            ["Thẻ đến hạn", s.due],
            ["Nghĩa đã nhớ", s.mastered],
          ].map(([label, n]) => (
            <div key={label} className="panel stack">
              <small>{label}</small>
              <div className="big">{n}</div>
            </div>
          ))}
        </div>
        <small>
          Từ đã gặp tính theo bài đã hoàn thành. Một nghĩa được tính đã nhớ sau
          ít nhất 3 ngày ôn đạt mức Nhớ hoặc Dễ với khoảng cách ôn từ 7 ngày.{" "}
          {s.retention !== null &&
            "Tỷ lệ nhớ khi ôn sau ít nhất 7 ngày là " + s.retention + "%."}
        </small>
        {(s.memory.recalls > 0 || s.memory.spoken > 0) && (
          <section className="panel stack">
            <h2>Nhớ từ, nói câu</h2>
            <div className="row">
              <b>
                Điền đúng {s.memory.correct}/{s.memory.recalls} lượt
              </b>
              <b>
                Tự nói được {s.memory.independent}/{s.memory.spoken} lượt
              </b>
            </div>
            <small>
              Gồm cả lượt luyện lại. Phần nói do bạn tự đánh giá trước khi xem
              mẫu, chỉ tính tự nói được khi không mở gợi ý. Điểm bài tập và số
              nghĩa đã nhớ được tính riêng.
            </small>
          </section>
        )}
        <section className="panel stack">
          <h2>Lịch hoạt động</h2>
          <div className="week">
            {s.calendar.map((d) => (
              <div
                key={d.date}
                className={d.count ? "active" : ""}
                title={d.date + " · " + d.seconds + " giây"}
              >
                <span>
                  {d.date.slice(-2)}/{Number(d.date.slice(5, 7))}
                </span>
                <b>{d.count || "–"}</b>
              </div>
            ))}
          </div>
          <small>
            Số hoạt động đã ghi nhận mỗi ngày · {s.streak} ngày liên tiếp
          </small>
        </section>
        {Object.keys(s.skills).length ? (
          <Analytics data={s.skills} />
        ) : (
          <Empty text="Chưa có kết quả trong khoảng này. Nộp một bài để xem kỹ năng." />
        )}
        {s.history.length > 0 && (
          <div className="panel">
            <h2>Lượt làm gần nhất</h2>
            {s.history.map((a) => (
              <Link
                className="line"
                key={a.id}
                href={"/session/" + a.id + "/result"}
              >
                <span className="grow">
                  {a.lesson?.title ?? a.exam?.title}
                  <br />
                  <small>
                    {a.submittedAt?.toLocaleString("vi-VN", {
                      timeZone: u.settings.timezone,
                    })}
                  </small>
                </span>
                <strong>{a.score ?? "–"} / 100</strong>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
