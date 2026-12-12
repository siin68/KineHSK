import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BookOpenText,
  MessagesSquare,
  PenTool,
  Layers3,
  ChevronDown,
  Volume2,
} from "lucide-react";
import { current } from "@/server/auth";
import { Brand } from "@/components/common";
import { ThemeToggle } from "@/components/providers";
import { Trial } from "@/features/lesson/actions";
import { AudioButton } from "@/features/lesson/audio";
import { lesson } from "@/server/services/catalog";
export default async function Home() {
  const [user, sample] = await Promise.all([current(), lesson("chao-hoi")]);
  return (
    <div className="landing">
      <header className="homebar">
        <div className="wrap between">
          <Brand />
          <nav className="row">
            <a href="#method">Cách học</a>
            <a href="#sample">Bài học mẫu</a>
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
                <Link className="btn" href="/register">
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
            src="/song-li.png"
            alt=""
            fill
            preload
            fetchPriority="high"
            sizes="100vw"
          />
          <div className="wrap">
            <div className="intro">
              <div className="eyebrow">
                <span />
                TIẾNG TRUNG CHO NGƯỜI VIỆT
              </div>
              <h1>
                Học tiếng Trung
                <br />
                <em>vững từ gốc.</em>
              </h1>
              <p>
                Từ những thanh điệu đầu tiên đến giao tiếp tự tin. Luyện HSK,
                trò chuyện hằng ngày và sử dụng tiếng Trung trong công việc.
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
              <small>
                {!user && (
                  <>
                    Học thử không cần tài khoản <span>·</span>{" "}
                    <Link href="/login">Đăng nhập</Link> để lưu lâu dài
                  </>
                )}
              </small>
            </div>
          </div>
        </section>
        <section className="wrap section" id="method">
          <div className="eyebrow">PHƯƠNG PHÁP HỌC</div>
          <h2>Mỗi ngày một bước tiến</h2>
          <div className="features">
            {[
              {
                Icon: BookOpenText,
                title: "Lộ trình HSK",
                desc: "Chọn điểm bắt đầu phù hợp với vốn từ và mục tiêu của bạn.",
              },
              {
                Icon: PenTool,
                title: "Viết đúng từng nét",
                desc: "Xem thứ tự nét, tô theo mẫu rồi tự tay viết lại từng chữ.",
              },
              {
                Icon: MessagesSquare,
                title: "Giao tiếp thực tế",
                desc: "Đóng vai trong các cuộc trò chuyện ở quán ăn, văn phòng và nhà máy.",
              },
              {
                Icon: Layers3,
                title: "Ôn đúng lúc",
                desc: "Lịch ôn từng thẻ thay đổi theo mức độ bạn nhớ từ.",
              },
            ].map(({ Icon, title, desc }) => (
              <article key={title}>
                <span>
                  <Icon size={26} />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </section>
        {sample && (
          <section className="section wrap preview" id="sample">
            <div>
              <div className="eyebrow">
                <Volume2 size={18} /> NGHE VÀ NHẮC LẠI
              </div>
              <h2>{sample.title}</h2>
              <p>{sample.objectives}</p>
              {user ? (
                <Link href="/learn/chao-hoi" className="btn">
                  Vào bài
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
