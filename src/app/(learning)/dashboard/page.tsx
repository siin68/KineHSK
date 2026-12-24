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
  ChevronsUp,
  GitBranch,
} from "lucide-react";
import { learner } from "@/server/auth";
import { stats } from "@/server/services/stats";
import { catalog } from "@/server/services/catalog";
import { Progress } from "@/components/ui/progress";
import { Empty, Heading } from "@/components/common";
import { tracks } from "@/lib/validation";
import { learningPlan } from "@/lib/learning-plan";
import { TopicArt } from "@/components/goal-picker";
import styles from "./dashboard.module.css";
import { pronunciationCount } from "@/server/services/pronunciation";

const skills = [
  [Headphones, "Nghe · Phản xạ", "/practice/listening"],
  [BookOpen, "Đọc · 122k từ", "/practice/reading"],
  [Mic, "Nói · Chấm âm", "/practice/speaking"],
  [PenTool, "Viết chữ", "/practice/writing"],
  [MessagesSquare, "Hội thoại", "/dialogues"],
  [GitBranch, "Họ chữ bộ thủ", "/hanzi"],
] as const;

export default async function Dashboard() {
  const user = await learner();
  const [s, lessons, pending] = await Promise.all([
    stats(user.id),
    catalog(),
    pronunciationCount(user.id),
  ]);
  const { paths, next } = learningPlan(
    lessons,
    user.settings,
    s.done,
    s.open?.lesson?.lessonId,
    s.advanced,
    s.advance?.status === "PASSED" ? s.advance.target : undefined,
  );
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
            : percent === 100
              ? "Bạn đã đạt mục tiêu hôm nay. Hãy dành chút thời gian ôn lại từ khó."
              : "Còn " + (goal - today) + " phút nữa để đạt mục tiêu hôm nay."
        }
      >
        <time className="today" dateTime={day.date}>
          <CalendarDays size={18} />
          {date}
        </time>
      </Heading>
      <div className="split dashboard">
        <div className="stack">
          {next || s.open ? (
            <div className={"banner stack " + styles.hero}>
              <div className="eyebrow">
                <span />
                {s.open
                  ? "Đang học"
                  : "Bài tiếp theo · " + next?.unit.course.title}
              </div>
              <h2>{s.open?.lesson?.title ?? next?.title}</h2>
              <p>
                {s.open
                  ? "Tiếp tục từ câu " + (s.open.cursor + 1)
                  : next?.current?._count.words +
                    " từ mới · " +
                    next?.current?._count.exercises +
                    " câu hỏi"}
              </p>
              <Link
                className="btn"
                href={s.open ? "/session/" + s.open.id : "/learn/" + next?.slug}
              >
                {s.open ? "Tiếp tục học" : "Vào bài học"} <ArrowRight />
              </Link>
            </div>
          ) : (
            <Empty
              text={
                paths.length
                  ? "Bạn đã hoàn thành các bài hiện có trong kế hoạch."
                  : "Chưa có bài cho các mục tiêu đã chọn."
              }
              action="Khám phá lộ trình"
            />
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
          {s.weak.speech + s.weak.typing > 0 && (
            <Link
              className="panel row review-link"
              href={
                s.weak.speech > 0
                  ? "/notebook?tab=speech"
                  : "/notebook?tab=typing"
              }
            >
              <span className="skill-icon">
                <Mic />
              </span>
              <div className="grow">
                <h3>Vá lỗi nhanh (1 phút)</h3>
                <p>
                  {[
                    s.weak.speech > 0 ? s.weak.speech + " từ cần sửa âm" : "",
                    s.weak.typing > 0 ? s.weak.typing + " từ hay gõ nhầm" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <span className="textlink">
                Luyện ngay
                <ChevronRight size={18} />
              </span>
            </Link>
          )}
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
          <section
            className={"panel " + styles.plan}
            aria-label="Kế hoạch của bạn"
          >
            <div className="between">
              <h2>Kế hoạch của bạn</h2>
              <Link className="textlink" href="/settings#goals">
                Chỉnh sửa <ChevronRight size={16} />
              </Link>
            </div>
            {s.advance?.status === "OPEN" &&
              lessons.some((l) => l.slug === s.advance?.slug) && (
                <Link className="textlink" href={"/advance/" + s.advance.slug}>
                  <ChevronsUp />
                  Tiếp tục học vượt
                </Link>
              )}
            {paths.map((path) => {
              const resume =
                path.next && s.open?.lesson?.lessonId === path.next.id;
              const href = resume
                ? "/session/" + s.open?.id
                : path.next
                  ? "/learn/" + path.next.slug
                  : "/learn?track=" + path.track;
              return (
                <Link className={styles.path} key={path.track} href={href}>
                  <span className={styles.thumb}>
                    {path.goal ? <TopicArt goal={path.goal} /> : <Route />}
                  </span>
                  <div className="grow">
                    <div className="between">
                      <b>
                        {path.goal ?? tracks[path.track as keyof typeof tracks]}
                      </b>
                      <small>
                        {path.completed}/{path.total} bài
                        {path.advanced > 0 && " · " + path.advanced + " vượt"}
                      </small>
                    </div>
                    <p>
                      {path.next
                        ? (resume ? "Học tiếp · " : "") + path.next.title
                        : path.advanced
                          ? "Đã qua các chặng · Xem lại"
                          : "Đã hoàn thành · Xem lại"}
                    </p>
                    <Progress
                      aria-label={path.goal ?? path.track}
                      value={(path.completed / path.total) * 100}
                    />
                  </div>
                  <ChevronRight size={18} />
                </Link>
              );
            })}
            <div className="between">
              <Link className="textlink" href="/learn?track=all">
                1 lộ trình liền mạch <ArrowRight size={16} />
              </Link>
              <Link className="textlink" href="/learn">
                Theo chủ đề <ChevronRight size={16} />
              </Link>
            </div>
          </section>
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
            <Link className="textlink" href="/notebook">
              Từ yêu thích <ChevronRight size={18} />
            </Link>
            {pending > 0 && (
              <Link className="btn alt" href="/notebook?tab=speech">
                <Mic size={18} />
                Sửa phát âm · {pending} từ
              </Link>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
