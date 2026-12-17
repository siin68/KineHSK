import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  CircleCheck,
  Volume2,
} from "lucide-react";
import { current } from "@/server/auth";
import { Brand } from "@/components/common";
import { AndroidDownload } from "@/components/android-download";
import { ThemeToggle } from "@/components/providers";
import { Trial } from "@/features/lesson/actions";
import { AudioButton } from "@/features/lesson/audio";
import { WordDeck } from "@/features/lesson/word-deck";
import { catalog, lesson } from "@/server/services/catalog";

const topics = [
  ["hsk", "Luyện thi HSK"],
  ["daily", "Đời sống"],
  ["office", "Văn phòng"],
  ["factory", "Nhà máy"],
] as const;
export default async function Home() {
  const [user, sample, lessons] = await Promise.all([
    current(),
    lesson("chao-hoi"),
    catalog(),
  ]);
  const words =
    sample?.senses.slice(0, 5).map((s) => ({
      text: s.word.simplified,
      pinyin: s.pinyin,
      meaning: s.meaningVi,
    })) ?? [];
  return (
    <div className="landing">
      <header className="homebar">
        <div className="wrap between">
          <Brand />
          <nav className="row" aria-label="Trang giới thiệu">
            <Link href="/" aria-current="page">
              Trang chủ
            </Link>
            <a href="#paths">Lộ trình</a>
            {sample && <a href="#sample">Bài học mẫu</a>}
            <a href="#faq">Hỏi đáp</a>
          </nav>
          <div className="row">
            <ThemeToggle />
            {user ? (
              <Link className="btn" href="/dashboard">
                Vào học <ArrowRight />
              </Link>
            ) : (
              <>
                <Link href="/login" className="login-link">
                  Đăng nhập
                </Link>
                <Link className="btn register-link" href="/register">
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main>
        <section className="hero">
          <Image
            className="landscape"
            src="/great-wall.png"
            alt=""
            fill
            preload
            fetchPriority="high"
            sizes="100vw"
          />
          <div className="wrap">
            <div className="intro">
              <div className="eyebrow">
                <span /> Tiếng Trung cho người Việt
              </div>
              <h1>
                Học tiếng Trung
                <br />
                <em>
                  vững từ gốc.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 318 17"
                    preserveAspectRatio="none"
                  >
                    <path
                      fill="currentColor"
                      d="M1 12Q124-8 309 7L302 8 318 10Q180 3 38 15L44 13 7 17Z"
                    />
                  </svg>
                </em>
              </h1>
              <p>
                Từ những thanh điệu đầu tiên đến giao tiếp tự tin. Luyện HSK và
                dùng tiếng Trung trong đời sống, văn phòng và nhà máy.
              </p>
              <div className="row">
                {user ? (
                  <Link className="btn" href="/dashboard">
                    Tiếp tục học <ArrowRight />
                  </Link>
                ) : (
                  <Trial primary next="/onboarding">
                    Bắt đầu miễn phí
                  </Trial>
                )}
                {sample &&
                  (user ? (
                    <Link className="btn outline" href="/learn/chao-hoi">
                      Học thử
                    </Link>
                  ) : (
                    <Trial next="/learn/chao-hoi">Học thử ngay</Trial>
                  ))}
              </div>
              {!user && (
                <small>
                  <CircleCheck size={16} /> Học thử không cần tài khoản
                </small>
              )}
              <AndroidDownload />
            </div>
            <WordDeck cards={words} />
          </div>
        </section>
        <section id="paths" className="wrap paths">
          <div className="between">
            <h2>Khám phá lộ trình</h2>
            {user ? (
              <Link href="/learn" className="textlink">
                Xem tất cả <ArrowRight size={18} />
              </Link>
            ) : (
              <Trial next="/learn" link>
                Xem tất cả <ArrowRight size={18} />
              </Trial>
            )}
          </div>
          <div className="topics">
            {topics.map(([key, title]) => {
              const count = lessons.filter(
                (x) => x.unit.course.track === key,
              ).length;
              if (!count) return null;
              const href = "/learn?track=" + key;
              const content = (
                <>
                  <span className={"topic-art " + key} aria-hidden="true">
                    <Image src="/topics.png" width={320} height={320} alt="" />
                  </span>
                  <span className="topic-name">{title}</span>
                  <span className="topic-count">{count} bài học</span>
                  <span className="topic-arrow">
                    <ArrowUpRight size={19} />
                  </span>
                </>
              );
              return user ? (
                <Link key={key} href={href} className="topic">
                  {content}
                </Link>
              ) : (
                <Trial key={key} card next={href}>
                  {content}
                </Trial>
              );
            })}
          </div>
        </section>
        {sample && (
          <section className="wrap preview" id="sample">
            <div>
              <div className="eyebrow">
                <Volume2 size={18} /> Nghe và nhắc lại
              </div>
              <h2>{sample.title}</h2>
              <p>{sample.objectives}</p>
              {user ? (
                <Link href="/learn/chao-hoi" className="btn">
                  Vào bài <ArrowRight />
                </Link>
              ) : (
                <Trial next="/learn/chao-hoi" primary>
                  Học bài này
                </Trial>
              )}
            </div>
            <div className="stack">
              {sample.body.examples.slice(0, 2).map((x) => (
                <div className="panel between" key={x.text}>
                  <div>
                    <h3 lang="zh">{x.text}</h3>
                    <strong>{x.pinyin}</strong>
                    <p>{x.translationVi}</p>
                  </div>
                  <AudioButton text={x.text} />
                </div>
              ))}
            </div>
          </section>
        )}
        <section id="faq" className="wrap section faq">
          <h2>Câu hỏi thường gặp</h2>
          {[
            [
              "Mình chưa biết Pinyin, nên bắt đầu ở đâu?",
              "Chọn Phát âm khi thiết lập lộ trình. Bạn sẽ làm quen với thanh điệu trước khi nhận diện chữ và luyện nghe.",
            ],
            [
              "Mình đã học tiếng Trung thì sao?",
              "Bạn có thể làm bài kiểm tra đầu vào hoặc chọn thẳng bài muốn học. Điểm luyện tập không thay thế chứng chỉ HSK.",
            ],
            [
              "Mình có cần đăng ký không?",
              "Bạn có thể thử ngay với phiên khách. Đăng ký ngay từ phiên khách để giữ lịch ôn và xem tiến độ trên nhiều thiết bị.",
            ],
            [
              "Học liệu đã bao phủ toàn bộ HSK chưa?",
              "Các bài học đang được mở rộng. KineHSK ghi rõ cấp đã đối chiếu, nguồn và trạng thái thẩm định trong mục Nguồn học liệu.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className="wrap between">
        <Brand />
        <Link href="/sources">Nguồn học liệu và giấy phép</Link>
      </footer>
    </div>
  );
}
