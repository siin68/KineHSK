"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronsUp,
  CircleCheck,
  CircleX,
  Layers,
  Lightbulb,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/providers";
import { Progress } from "@/components/ui/progress";
import { api, message } from "@/lib/client";
import { missLimit } from "@/lib/stages";
import { WordCue } from "./word-cue";
import { TaskCard } from "./task-card";
import type {
  AdvanceCommand,
  AdvancePage,
  AdvanceView,
} from "@/server/services/advance";
import { AudioButton } from "./audio";
import { Enroll } from "./actions";
import styles from "./challenge.module.css";

export function Challenge({ data }: { data: AdvancePage }) {
  const [round, setRound] = useState(data.round);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selected, select] = useState<number | null>(null);
  const pending = useRef<AdvanceCommand | null>(null);
  const router = useRouter();
  const title = useRef<HTMLHeadingElement>(null);
  const back = data.attempt
    ? "/session/" + data.attempt.id
    : "/learn/" + data.slug;
  const returnLabel = data.attempt
    ? "Quay lại câu " + (data.attempt.cursor + 1)
    : "Về bài học";
  const question = round?.current;
  const passed = round?.status === "PASSED";

  async function send(command: AdvanceCommand) {
    if (busy) return;
    pending.current = command;
    setBusy(true);
    setError("");
    try {
      const result = await api<AdvanceView>("me/advance", command);
      setRound(result);
      select(null);
      pending.current = null;
      if (result.status !== "OPEN") router.refresh();
      requestAnimationFrame(() => title.current?.focus());
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function start() {
    void send({
      action: "start",
      slug: data.slug,
      revision: data.revision,
      requestId: crypto.randomUUID(),
    });
  }
  function answer(choice: number | null) {
    if (!round || busy || pending.current) return;
    select(choice);
    void send({
      action: "answer",
      roundId: round.id,
      index: round.count,
      choice,
      requestId: crypto.randomUUID(),
    });
  }
  const onShortcut = useEffectEvent((e: KeyboardEvent) => {
    if (
      !question ||
      busy ||
      !!error ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.repeat
    )
      return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    )
      return;
    let idx = -1;
    if (/^[1-4]$/.test(e.key)) idx = Number(e.key) - 1;
    else if (/^[a-dA-D]$/.test(e.key))
      idx = e.key.toLowerCase().charCodeAt(0) - 97;
    if (idx >= 0 && idx < question.choices.length) {
      e.preventDefault();
      answer(idx);
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);
  return (
    <main className={"focus " + styles.main}>
      <header>
        <Link
          href={back}
          prefetch={false}
          className="icon"
          aria-label={returnLabel}
        >
          <ArrowLeft />
        </Link>
        <div className="grow">
          <b>Học vượt</b>
          <small>
            {data.title} →{" "}
            {data.nextStage ? "Chặng " + data.nextStage : data.next}
          </small>
        </div>
        <ThemeToggle />
      </header>
      {!round ? (
        <section className={"panel stack " + styles.preview}>
          <div className={"banner stack " + styles.hero}>
            <div className="eyebrow">
              <ChevronsUp size={20} />
              Thử sức
            </div>
            <h1>
              Lên {data.nextStage ? "chặng " + data.nextStage : data.next}
            </h1>
            <p>{data.nextTitle}</p>
          </div>
          <div className={styles.rules}>
            <div>
              <Layers />
              <div>
                <h2>
                  {data.total} từ · {data.total} câu (kiểm tra kỹ 3 kỹ năng)
                </h2>
                <p>
                  Kiểm tra tích lũy toàn bộ từ của {data.lessonCount} bài đến
                  hết {data.title} qua Chọn nghĩa, Chữ Hán và Pinyin với phương
                  án nhiễu gần âm. Mỗi từ xuất hiện một lần.
                </p>
              </div>
            </div>
            <div>
              <CircleX />
              <div>
                <h2>Được sai tối đa {missLimit - 1} câu</h2>
                <p>
                  Sai lần thứ {missLimit} là dừng. Bỏ qua cũng tính là một lần
                  sai.
                </p>
              </div>
            </div>
            <div>
              <CircleCheck />
              <div>
                <h2>Giữ nguyên bài đang học</h2>
                <p>
                  Bạn có thể tạm dừng và quay lại. Các bài đã vượt vẫn mở để bạn
                  ôn lại.
                </p>
              </div>
            </div>
          </div>
          <div className={styles.actions}>
            <Link href={back} className="textlink" prefetch={false}>
              {returnLabel}
            </Link>
            <button
              disabled={busy || !!error || data.total < 4}
              className="btn"
              onClick={start}
            >
              Bắt đầu học vượt <ArrowRight />
            </button>
          </div>
          {data.total < 4 && <p>Chưa đủ từ để tạo bài kiểm tra.</p>}
        </section>
      ) : question ? (
        <>
          <div className={styles.tracker}>
            <div className="between">
              <b>
                Câu {round.count + 1} / {round.total}
              </b>
              <span
                className={styles.limit}
                data-danger={round.misses === missLimit - 1}
              >
                Sai {round.misses}/{missLimit}
                {Array.from({ length: missLimit }, (_, i) => (
                  <i key={i} data-used={i < round.misses} aria-hidden="true">
                    {i < round.misses && <X size={13} />}
                  </i>
                ))}
              </span>
            </div>
            <Progress
              value={(round.count / round.total) * 100}
              aria-label="Tiến độ học vượt"
            />
          </div>
          <TaskCard className={styles.task}>
            <div className="eyebrow">Học vượt · {data.title}</div>
            <h1 tabIndex={-1} ref={title}>
              {
                {
                  meaning: "Chọn nghĩa phù hợp",
                  hanzi: "Chọn chữ Hán",
                  pinyin: "Chọn cách đọc đúng",
                }[question.kind]
              }
            </h1>
            {question.cuePinyin ? (
              <WordCue
                key={round.count}
                word={question.cue}
                pinyin={question.cuePinyin}
              />
            ) : question.kind === "hanzi" ? (
              <span className={styles.vietnamese} lang="vi">
                {question.cue}
              </span>
            ) : (
              <span className="han" lang="zh-Hans">
                {question.cue}
              </span>
            )}
          </TaskCard>
          <fieldset
            className={"answers " + styles.options}
            disabled={busy || !!error}
            aria-label="Chọn đáp án"
          >
            {question.choices.map((text, i) => (
              <button
                key={round.count + "-" + i}
                className="option"
                aria-pressed={selected === i}
                onClick={() => answer(i)}
              >
                <span className="number">{String.fromCharCode(65 + i)}</span>
                <span lang={question.kind === "hanzi" ? "zh" : "vi"}>
                  {text}
                </span>
              </button>
            ))}
          </fieldset>
          <div role="status" aria-live="polite">
            {round.last ? (
              <div className={styles.feedback} data-ok={round.last.correct}>
                {round.last.correct ? <Check /> : <X />}
                <span>
                  <b>{round.last.correct ? "Đúng" : "Chưa đúng"}</b> ·{" "}
                  <span lang="zh">{round.last.hanzi}</span> {round.last.pinyin}{" "}
                  · {round.last.meaning}
                </span>
              </div>
            ) : (
              <small>
                Chọn để trả lời ngay. Sai lần thứ {missLimit} sẽ dừng lượt.
              </small>
            )}
          </div>
          <div className={styles.actions}>
            <button
              className="textlink"
              disabled={busy || !!error}
              onClick={() => answer(null)}
            >
              Bỏ qua (+1 sai)
            </button>
            <Link href={back} prefetch={false} className="btn outline">
              Tạm dừng
            </Link>
          </div>
        </>
      ) : (
        <>
          <section
            className={"panel stack " + styles.result}
            data-passed={passed}
          >
            {passed ? <Trophy size={44} /> : <Lightbulb size={44} />}
            <h1 ref={title} tabIndex={-1}>
              {passed ? "Đã vượt " + data.title : "Cần ôn thêm một chút"}
            </h1>
            <div className={styles.totals}>
              <b>{round.count - round.misses} đúng</b>
              <b>{round.misses} sai</b>
              <span>
                {round.count}/{round.total} câu
              </span>
            </div>
            <p>
              {passed
                ? "Tiếp theo là " + data.next + " · " + data.nextTitle + "."
                : "Lượt dừng ở lần sai thứ " +
                  missLimit +
                  ". Bài đang học của bạn vẫn được giữ nguyên."}
            </p>
            {passed ? (
              <Link
                className="btn"
                href={"/learn/" + data.target}
                prefetch={false}
              >
                Học {data.next} <ArrowRight />
              </Link>
            ) : (
              <button
                className="btn"
                disabled={busy || !!error}
                onClick={start}
              >
                <RotateCcw />
                Thử lại từ đầu
              </button>
            )}
            <div className="row">
              <Link className="textlink" href={back} prefetch={false}>
                {returnLabel}
              </Link>
              <Link className="textlink" href="/dashboard" prefetch={false}>
                Phòng học
              </Link>
            </div>
          </section>
          {round.mistakes.length > 0 && (
            <section className={"panel " + styles.review}>
              <div className="between">
                <h2>Từ cần ôn</h2>
                <Enroll ids={round.mistakes.map((m) => m.id)} compact />
              </div>
              {round.mistakes.map((item) => (
                <div key={item.id} className="line">
                  <div className="grow">
                    <b lang="zh">{item.hanzi}</b> <strong>{item.pinyin}</strong>{" "}
                    · {item.meaning}
                    <p>
                      {item.answer === null
                        ? "Đã bỏ qua"
                        : "Bạn chọn “" + item.answer + "”"}
                    </p>
                  </div>
                  <AudioButton text={item.hanzi} />
                </div>
              ))}
            </section>
          )}
        </>
      )}
      {!!error && (
        <div className="panel stack">
          <p role="alert">{error}</p>
          <div className="row">
            <button
              className="btn"
              disabled={busy}
              onClick={() => pending.current && send(pending.current)}
            >
              Thử gửi lại
            </button>
            <button className="textlink" onClick={() => location.reload()}>
              Tải lại trang
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
