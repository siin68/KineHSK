import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Headphones,
  Layers,
  MessagesSquare,
  PenTool,
  BookOpen,
} from "lucide-react";
import { learner } from "@/server/auth";
import { stats } from "@/server/services/stats";
import { catalog } from "@/server/services/catalog";
import { Progress } from "@/components/ui/progress";
import { Empty, Heading } from "@/components/common";
import { tracks } from "@/lib/validation";
export default async function Dashboard() {
  const user = await learner();
  const [s, lessons] = await Promise.all([stats(user.id), catalog()]);
  const track = user.settings.track,
    plan = lessons.filter((l) => l.unit.course.track === track);
  const next =
    plan.find((l) => !s.done.includes(l.slug)) ?? plan[0] ?? lessons[0];
  const completed = plan.filter((l) => s.done.includes(l.slug)).length;
  const today = Math.floor(s.calendar.at(-1)!.seconds / 60),
    goal = user.settings.dailyGoalMinutes;
  return (
    <>
      <Heading
        title={"Chào " + (user.guest ? "bạn" : user.name) + "!"}
        sub={
          user.guest
            ? "Bạn đang học với phiên khách. Đăng ký để học lâu dài trên nhiều thiết bị."
            : "Hôm nay bạn muốn luyện kỹ năng nào?"
        }
      />
      <div className="split">
        <div className="stack">
          {next ? (
            <div className="banner stack">
              <div className="eyebrow">
                {s.open ? "Đang học" : tracks[track as keyof typeof tracks]}
              </div>
              <h2>{s.open?.lesson?.title ?? next.title}</h2>
              <small>
                {s.open
                  ? "Câu " + (s.open.cursor + 1)
                  : next.current?._count.words +
                    " từ · " +
                    next.current?._count.exercises +
                    " câu hỏi"}
              </small>
              <Link
                className="btn"
                href={s.open ? "/session/" + s.open.id : "/learn/" + next.slug}
              >
                {s.open ? "Tiếp tục học" : "Vào bài học"}
                <ArrowRight />
              </Link>
            </div>
          ) : (
            <Empty text="Chưa có bài đã xuất bản." />
          )}
          <div className="panel stack">
            <div className="between">
              <h2>Ôn tập hôm nay</h2>
              <Layers />
            </div>
            <p>
              {s.due
                ? s.due + " thẻ đang chờ bạn ôn."
                : "Đã hết thẻ đến hạn. Học thêm từ mới để tạo thẻ."}
            </p>
            <Link className="textlink" href={s.due ? "/review" : "/vocabulary"}>
              {s.due ? "Ôn ngay" : "Mở thư viện từ"}
              <ChevronRight />
            </Link>
          </div>
          <div className="between">
            <h2>Luyện tập nhanh</h2>
            <Link className="textlink" href="/exams">
              Thi thử <ChevronRight />
            </Link>
          </div>
          <div className="tiles">
            {[
              [PenTool, "Viết chữ", "/practice/writing"],
              [Headphones, "Nghe", "/practice/listening"],
              [BookOpen, "Đọc hiểu", "/practice/reading"],
              [MessagesSquare, "Hội thoại", "/dialogues"],
            ].map(([Icon, txt, url]) => (
              <Link className="tile" key={String(url)} href={String(url)}>
                <Icon className="text-primary" />
                {String(txt)}
              </Link>
            ))}
          </div>
        </div>
        <div className="stack">
          <section className="panel stack">
            <div className="between">
              <h3>Mục tiêu ngày</h3>
              <Clock3 size={20} />
            </div>
            <div>
              <span className="big">{today}</span> / {goal} phút
            </div>
            <Progress
              value={Math.min(100, (today / goal) * 100)}
              aria-label="Mục tiêu ngày"
            />
            <Link className="textlink" href="/settings">
              Đổi mục tiêu
            </Link>
          </section>
          <section className="panel stack">
            <h3>Bảy ngày gần nhất</h3>
            <div className="week">
              {s.calendar.map((c) => (
                <div
                  key={c.date}
                  className={c.count ? "active" : ""}
                  title={c.date}
                >
                  <span>{Number(c.date.slice(-2))}</span>
                  {c.count ? <Check size={15} aria-label="Đã học" /> : "–"}
                </div>
              ))}
            </div>
            <small>
              {s.streak
                ? s.streak + " ngày học liên tiếp"
                : "Hoàn thành một câu để ghi nhận ngày học."}
            </small>
            <Link className="textlink" href="/progress">
              Xem tiến độ <ChevronRight />
            </Link>
          </section>
          <section className="panel stack">
            <h3>{tracks[track as keyof typeof tracks]}</h3>
            <p>
              {completed} / {plan.length} bài đã hoàn thành
            </p>
            <Progress
              aria-label="Hoàn thành"
              value={(100 * completed) / (plan.length || 1)}
            />
            <Link className="textlink" href="/learn">
              Xem lộ trình
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
