import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  ChevronRight,
  Gamepad2,
  Headphones,
  Layers,
  MessagesSquare,
  Mic,
  PenTool,
  Radio,
  Sparkles,
  SquareCheckBig,
  Zap,
} from "lucide-react";
import { learner } from "@/server/auth";
import { stats } from "@/server/services/stats";
import { Heading } from "@/components/common";
import styles from "./practice.module.css";

export default async function PracticeHub() {
  const user = await learner("/practice");
  const s = await stats(user.id);
  const weakTotal = s.weak.speech + s.weak.typing;

  return (
    <>
      <Heading
        title="Ôn & Luyện"
        sub="Ưu tiên ôn đúng lúc sắp quên và vá lỗ hổng trước, sau đó rèn kỹ năng bạn muốn."
      />
      <div className="stack">
        <section className={styles.priority} aria-label="Cần làm hôm nay">
          <div className={styles.heroCard} data-urgent={s.due > 0}>
            <div className="row">
              <span className="skill-icon">
                <Layers />
              </span>
              <div className="grow">
                <h2>
                  {s.due > 0 ? `Ôn ${s.due} thẻ đến hạn` : "Ôn thẻ nhớ lâu"}
                </h2>
                <p>
                  {s.due > 0
                    ? "Lịch FSRS nhắc đúng thời điểm sắp quên."
                    : "Hôm nay chưa có thẻ đến hạn. Bạn có thể thêm từ mới vào lịch ôn."}
                </p>
              </div>
            </div>
            <Link
              href={s.due > 0 ? "/review" : "/vocabulary"}
              className={s.due > 0 ? "btn" : "btn alt"}
            >
              {s.due > 0 ? "Ôn ngay" : "Chọn từ để ôn"} <ArrowRight size={18} />
            </Link>
          </div>

          {weakTotal > 0 ? (
            <div className={styles.heroCard} data-tone="jade">
              <div className="row">
                <span className="skill-icon">
                  <Mic />
                </span>
                <div className="grow">
                  <h2>Vá lỗi nhanh (1 phút)</h2>
                  <p>
                    {[
                      s.weak.speech > 0 ? `${s.weak.speech} từ cần sửa âm` : "",
                      s.weak.typing > 0
                        ? `${s.weak.typing} từ hay gõ nhầm`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <Link
                href={
                  s.weak.speech > 0
                    ? "/notebook?tab=speech"
                    : "/notebook?tab=typing"
                }
                className={s.due > 0 ? "btn alt" : "btn"}
              >
                Luyện sửa lỗi <ArrowRight size={18} />
              </Link>
            </div>
          ) : (
            <div className={styles.heroCard} data-tone="jade">
              <div className="row">
                <span className="skill-icon">
                  <Zap />
                </span>
                <div className="grow">
                  <h2>Phản xạ nghe 5 giây</h2>
                  <p>
                    Hôm nay sạch lỗi cũ. Luyện nghe hiểu nhanh không cần dịch
                    thầm.
                  </p>
                </div>
              </div>
              <Link
                href="/practice/listening?tab=reflex"
                className={s.due > 0 ? "btn alt" : "btn"}
              >
                Bắt đầu 5 giây <ArrowRight size={18} />
              </Link>
            </div>
          )}
        </section>

        <section className={styles.group} aria-label="Giao tiếp, Tai và Miệng">
          <h2 className={styles.groupTitle}>Giao tiếp · Tai & Miệng</h2>
          <div className={styles.grid}>
            <Link className={styles.card} href="/dialogues">
              <span className="skill-icon">
                <MessagesSquare />
              </span>
              <div className="grow">
                <b>Luyện giao tiếp (Đóng vai & 81 tình huống)</b>
                <small>
                  Chat vai A/B tự nói hoặc chọn câu đáp · 81 tình huống đời
                  sống, văn phòng, nhà máy
                </small>
              </div>
              <ChevronRight size={18} />
            </Link>
            <Link className={styles.card} href="/practice/listening?tab=reflex">
              <span className="skill-icon">
                <Zap />
              </span>
              <div className="grow">
                <b>Phản xạ 5 giây</b>
                <small>Nghe ẩn chữ · tự nhắc câu sai</small>
              </div>
              <ChevronRight size={18} />
            </Link>
            <Link
              className={styles.card}
              href="/practice/listening?tab=shadowing"
            >
              <span className="skill-icon">
                <Radio />
              </span>
              <div className="grow">
                <b>Nghe rảnh tay (Shadowing)</b>
                <small>Đọc chậm → nghỉ nhại → đọc chuẩn</small>
              </div>
              <ChevronRight size={18} />
            </Link>
            <Link
              className={styles.card}
              href="/practice/listening?tab=contrast"
            >
              <span className="skill-icon">
                <AudioLines />
              </span>
              <div className="grow">
                <b>Phân biệt âm & thanh</b>
                <small>Sửa cặp bật hơi, uốn lưỡi, thanh điệu</small>
              </div>
              <ChevronRight size={18} />
            </Link>
            <Link className={styles.card} href="/practice/speaking">
              <span className="skill-icon">
                <Mic />
              </span>
              <div className="grow">
                <b>Luyện nói & Chấm phát âm</b>
                <small>Nhận dạng cục bộ + đường cao độ</small>
              </div>
              <ChevronRight size={18} />
            </Link>
            <Link className={styles.card} href="/practice/listening">
              <span className="skill-icon">
                <Headphones />
              </span>
              <div className="grow">
                <b>Nghe theo bài</b>
                <small>Luyện nghe từng chủ đề có đáp án</small>
              </div>
              <ChevronRight size={18} />
            </Link>
          </div>
        </section>

        <section className={styles.group} aria-label="Đọc và Viết">
          <h2 className={styles.groupTitle}>Đọc & Viết</h2>
          <div className={styles.grid}>
            <Link
              className={styles.card}
              href="/practice/reading?tab=smart-reader"
            >
              <span className="skill-icon">
                <Sparkles />
              </span>
              <div className="grow">
                <b>Phòng Đọc 122k từ</b>
                <small>Dán tin nhắn hoặc văn bản, chạm từng từ để tra</small>
              </div>
              <ChevronRight size={18} />
            </Link>
            <Link className={styles.card} href="/practice/reading">
              <span className="skill-icon">
                <BookOpen />
              </span>
              <div className="grow">
                <b>Đọc hiểu & Dịch theo bài</b>
                <small>Bóc phụ đề 4 mức · tự đối chiếu bản dịch</small>
              </div>
              <ChevronRight size={18} />
            </Link>
            <Link className={styles.card} href="/practice/writing">
              <span className="skill-icon">
                <PenTool />
              </span>
              <div className="grow">
                <b>Luyện viết nét chữ Hán</b>
                <small>Xem, tô theo và tự viết đúng thứ tự nét</small>
              </div>
              <ChevronRight size={18} />
            </Link>
          </div>
        </section>

        <section className={styles.group} aria-label="Game và Kiểm tra">
          <h2 className={styles.groupTitle}>Game & Kiểm tra</h2>
          <Link href="/games/pinyin" className="lantern-link">
            <Image
              src="/lantern-night.png"
              alt=""
              fill
              sizes="(max-width: 767px) 100vw, 760px"
            />
            <span>
              <b>
                <Gamepad2 size={22} /> Thắp đèn Pinyin
              </b>
              <span>Gõ nhanh Pinyin với từ đã học hoặc từ Sổ tay</span>
            </span>
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link className={styles.card} href="/exams">
            <span className="skill-icon">
              <SquareCheckBig />
            </span>
            <div className="grow">
              <b>Thi thử & Đánh giá đầu vào</b>
              <small>Đề tổng hợp có tính giờ và tự lưu từng câu</small>
            </div>
            <ChevronRight size={18} />
          </Link>
        </section>
      </div>
    </>
  );
}
