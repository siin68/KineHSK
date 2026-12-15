import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CalendarDays,
  Headphones,
  Layers,
  MessagesSquare,
  PenTool,
  BookOpen,
  Mic,
  Flame,
  Target,
  Route,
  LibraryBig,
  Gamepad2,
} from "lucide-react";
import { learner } from "@/server/auth";
import { stats } from "@/server/services/stats";
import { catalog } from "@/server/services/catalog";
import { Progress } from "@/components/ui/progress";
import { Empty, Heading } from "@/components/common";
import { tracks } from "@/lib/validation";

const skills = [
  [PenTool, "Viết chữ", "/practice/writing"],
  [Headphones, "Nghe", "/practice/listening"],
  [Mic, "Nói", "/practice/speaking"],
  [BookOpen, "Đọc hiểu", "/practice/reading"],
  [MessagesSquare, "Hội thoại", "/dialogues"],
] as const;

export default async function Dashboard() {
  const user = await learner();
  const [s, lessons] = await Promise.all([stats(user.id), catalog()]);
  const track = user.settings.track,
    plan = lessons.filter((l) => l.unit.course.track === track);
  const next =
    plan.find((l) => !s.done.includes(l.slug)) ?? plan[0] ?? lessons[0];
  const completed = plan.filter((l) => s.done.includes(l.slug)).length;
  const day = s.calendar.at(-1)!;
  const today = Math.floor(day.seconds / 60),
    goal = user.settings.dailyGoalMinutes;
  const percent = Math.min(100, Math.floor((100 * day.seconds) / (60 * goal)));
  const date = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(day.date));
  return (
    <>
      <Heading
        title={"Chào " + (user.guest ? "bạn" : user.name || "bạn") + "!"}
        sub={
          user.guest
            ? "Đăng ký để lưu tiến độ học thử và tiếp tục trên mọi thiết bị."
            : "Hôm nay bạn muốn luyện kỹ năng nào?"
        }
      >
        <time className="today" dateTime={day.date}>
          <CalendarDays size={18} />
          {date}
        </time>
      </Heading>
      <div className="split dashboard">
        <div className="stack">
          {next ? (
            <div className="banner stack">
              <div className="eyebrow">
                <span />
                {s.open
                  ? "Đang học"
                  : tracks[next.unit.course.track as keyof typeof tracks]}
              </div>
              <h2>{s.open?.lesson?.title ?? next.title}</h2>
              <p>
                {s.open
                  ? "Tiếp tục từ câu " + (s.open.cursor + 1)
                  : next.current?._count.words +
                    " từ mới · " +
                    next.current?._count.exercises +
                    " câu hỏi"}
              </p>
              <Link
                className="btn"
                href={s.open ? "/session/" + s.open.id : "/learn/" + next.slug}
              >
                {s.open ? "Tiếp tục học" : "Vào bài học"} <ArrowRight />
              </Link>
            </div>
          ) : (
            <Empty text="Chưa có bài đã xuất bản." />
          )}
          <Link
            className="panel row review-link"
            href={s.due ? "/review" : "/vocabulary"}
          >
            <span className="skill-icon">
              <Layers />
            </span>
            <div className="grow">
              <h3>Ôn tập hôm nay</h3>
              <p>
                {s.due
                  ? s.due + " thẻ đang chờ bạn ôn."
                  : "Chưa có thẻ đến hạn. Chọn thêm từ để ôn."}
              </p>
            </div>
            <span className="textlink">
              {s.due ? "Ôn ngay" : "Thêm từ"}
              <ChevronRight size={18} />
            </span>
          </Link>
          <Link href="/games/pinyin" className="lantern-link">
            <Image
              src="/lantern-night.png"
              alt=""
              fill
              sizes="(max-width: 767px) 100vw, 680px"
            />
            <span>
              <b>
                <Gamepad2 size={22} /> Thắp đèn Pinyin
              </b>
              <span>Gõ Pinyin với các từ đã học</span>
            </span>
            <ArrowRight aria-hidden="true" />
          </Link>
          <div className="between practice-heading">
            <h2>Luyện tập nhanh</h2>
            <Link className="textlink" href="/exams">
              Thi thử <ChevronRight size={18} />
            </Link>
          </div>
          <div className="tiles">
            {skills.map(([Icon, txt, url]) => (
              <Link className="tile" key={url} href={url}>
                <span className="skill-icon">
                  <Icon />
                </span>
                {txt}
              </Link>
            ))}
          </div>
          <section className="panel stack course-progress">
            <div className="between">
              <h3 className="row">
                <Route size={20} /> {tracks[track as keyof typeof tracks]}
              </h3>
              <Link className="textlink" href="/learn">
                Xem lộ trình <ChevronRight size={18} />
              </Link>
            </div>
            <Progress
              aria-label="Hoàn thành"
              value={(100 * completed) / (plan.length || 1)}
            />
            <small>
              {completed} / {plan.length} bài đã hoàn thành
            </small>
          </section>
        </div>
        <div className="stack">
          <section className="panel stack daily-goal">
            <div className="between">
              <h3 className="row">
                <Target size={20} />
                Mục tiêu ngày
              </h3>
              <Link className="textlink" href="/settings">
                Điều chỉnh
              </Link>
            </div>
            <div className="row goal-content">
              <div
                className="goal-ring"
                role="progressbar"
                aria-label="Mục tiêu ngày"
                aria-valuenow={percent}
                style={{ "--percent": percent + "%" } as React.CSSProperties}
              >
                <b>{percent}%</b>
              </div>
              <div className="grow">
                <div>
                  <span className="big">{today}</span> / {goal} phút
                </div>
                <small>
                  {percent === 100
                    ? "Bạn đã đạt mục tiêu!"
                    : "Thời gian học hôm nay"}
                </small>
              </div>
            </div>
          </section>
          <section className="panel stack">
            <h3 className="row">
              <Flame size={22} className="text-primary" />
              {s.streak
                ? s.streak + " ngày học liên tiếp"
                : "Bảy ngày gần nhất"}
            </h3>
            <div className="week">
              {s.calendar.map((c) => (
                <div
                  key={c.date}
                  className={c.count ? "active" : ""}
                  title={c.date}
                  aria-current={day.date === c.date ? "date" : undefined}
                >
                  <span>{Number(c.date.slice(-2))}</span>
                  {c.count ? <Check size={15} aria-label="Đã học" /> : "–"}
                </div>
              ))}
            </div>
            <small>
              {day.count
                ? "Đã ghi nhận buổi học hôm nay."
                : "Hoàn thành một câu để ghi nhận ngày học."}
            </small>
            <Link className="textlink" href="/progress">
              Xem tiến độ <ChevronRight size={18} />
            </Link>
          </section>
          <section className="panel stack">
            <h3 className="row">
              <LibraryBig size={20} />
              Vốn từ của bạn
            </h3>
            <div className="vocab-stats">
              <p>
                <b>{s.encountered}</b>Đã gặp trong bài
              </p>
              <p>
                <b>{s.mastered}</b>Đã nhớ lâu
              </p>
            </div>
            <Link className="textlink" href="/vocabulary">
              Mở thư viện từ <ChevronRight size={18} />
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
