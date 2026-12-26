"use client";

import {
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
} from "react";
import { ArrowRight, RotateCcw, Zap } from "lucide-react";
import {
  buildReflexRound,
  reflexGrade,
  scheduleSpacedRetry,
  type ReflexQuestion,
  type ReflexSentence,
} from "@/lib/reflex";
import { AudioButton, MediaSettings } from "@/features/lesson/audio";
import { playMandarin, stopMandarin } from "@/features/lesson/mandarin";
import { TonePinyin } from "@/features/lesson/tone-text";
import { Progress } from "@/components/ui/progress";
import styles from "./reflex.module.css";

const TRACKS: [string, string][] = [
  ["all", "Tất cả"],
  ["daily", "Đời sống"],
  ["hsk", "HSK"],
  ["office", "Văn phòng"],
  ["factory", "Nhà máy"],
];

export function ReflexDrill({ sentences }: { sentences: ReflexSentence[] }) {
  const prefs = useContext(MediaSettings);
  const [track, setTrack] = useState("all");
  const [limitSec, setLimitSec] = useState(6);
  const [queue, setQueue] = useState<ReflexQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [leftMs, setLeftMs] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [firstCorrect, setFirstCorrect] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [slowOrWrong, setSlowOrWrong] = useState<ReflexSentence[]>([]);
  const [autoNext, setAutoNext] = useState(true);

  const speak = useCallback(
    (text: string, speed = Math.max(0.9, prefs.audioRate || 1)) => {
      playMandarin({
        text,
        speed,
        voice: prefs.voice,
        onStarted() {},
        onFinish() {},
      });
    },
    [prefs.audioRate, prefs.voice],
  );

  useEffect(() => () => stopMandarin(), []);

  const current = queue && index < queue.length ? queue[index] : null;
  const resolved = picked !== null || timedOut;

  // Auto-play the hidden sentence and run the reflex countdown when entering a new question.
  useEffect(() => {
    if (!current || resolved) return;
    const deadline = Date.now() + limitSec * 1000;
    speak(current.target.text);

    const timer = setInterval(() => {
      const remain = Math.max(0, deadline - Date.now());
      setLeftMs(remain);
      if (remain === 0) {
        clearInterval(timer);
        setTimedOut(true);
        setSlowOrWrong((prev) =>
          prev.some((s) => s.text === current.target.text)
            ? prev
            : [...prev, current.target],
        );
        setQueue((prev) =>
          prev ? scheduleSpacedRetry(prev, index, current, 2) : prev,
        );
      }
    }, 100);

    return () => {
      clearInterval(timer);
    };
  }, [current, resolved, index, limitSec, speak]);

  function start(nextTrack = track) {
    stopMandarin();
    const items = buildReflexRound(sentences, nextTrack, 8);
    setTrack(nextTrack);
    setQueue(items);
    setInitialTotal(items.length);
    setIndex(0);
    setLeftMs(limitSec * 1000);
    setPicked(null);
    setTimedOut(false);
    setFirstCorrect(0);
    setReactionTimes([]);
    setSlowOrWrong([]);
  }

  function choose(text: string) {
    if (!current || resolved) return;
    stopMandarin();
    const elapsed = Math.max(100, limitSec * 1000 - leftMs);
    setPicked(text);
    const ok = text === current.target.text;
    if (ok) {
      setReactionTimes((prev) => [...prev, elapsed]);
      if (!current.retry) setFirstCorrect((n) => n + 1);
    } else {
      setSlowOrWrong((prev) =>
        prev.some((s) => s.text === current.target.text)
          ? prev
          : [...prev, current.target],
      );
      setQueue((prev) =>
        prev ? scheduleSpacedRetry(prev, index, current, 2) : prev,
      );
    }
  }

  const next = useCallback(() => {
    stopMandarin();
    setLeftMs(limitSec * 1000);
    setPicked(null);
    setTimedOut(false);
    setIndex((i) => i + 1);
  }, [limitSec]);

  useEffect(() => {
    if (!autoNext || !current || picked !== current.target.text) return;
    const timer = window.setTimeout(next, 950);
    return () => window.clearTimeout(timer);
  }, [autoNext, current, picked, next]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!current || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    )
      return;
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      speak(current.target.text);
      return;
    }
    if (!resolved) {
      let idx = -1;
      if (/^[1-4]$/.test(e.key)) idx = Number(e.key) - 1;
      else if (/^[a-dA-D]$/.test(e.key))
        idx = e.key.toLowerCase().charCodeAt(0) - 97;
      if (idx >= 0 && idx < current.choices.length) {
        e.preventDefault();
        choose(current.choices[idx].text);
      }
    } else if (
      (e.key === "Enter" || e.key === " ") &&
      !target?.closest("button, a")
    ) {
      e.preventDefault();
      next();
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const finished = queue !== null && index >= queue.length;
  const avgMs = reactionTimes.length
    ? Math.round(
        reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length,
      )
    : null;
  const grade = reflexGrade(avgMs);

  return (
    <section className={"panel " + styles.wrap}>
      <div className="between">
        <div>
          <h3 className="row">
            <Zap size={20} /> Phản xạ giao tiếp {limitSec} giây
          </h3>
          <small>
            Nghe câu nói thật (ẩn chữ) và hiểu ngay dưới áp lực thời gian để não
            chuyển sang phản xạ tự động. Câu sai được nhắc lại sau đúng 2 câu
            (tối ưu trí nhớ làm việc).
          </small>
        </div>
        <span className="chip">Phản xạ</span>
      </div>

      {!queue ? (
        <div className="stack">
          <div className="rail" role="group" aria-label="Chọn chủ đề phản xạ">
            {TRACKS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={track === key ? "active" : ""}
                onClick={() => setTrack(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="between">
            <div className="row">
              {[5, 6, 8].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={limitSec === sec ? "btn alt" : "btn outline"}
                  onClick={() => setLimitSec(sec)}
                >
                  {sec} giây
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn"
              disabled={sentences.length < 4}
              onClick={() => start()}
            >
              Bắt đầu luyện phản xạ <ArrowRight size={18} />
            </button>
          </div>
        </div>
      ) : finished ? (
        <div className="stack">
          <div className={styles.reveal} data-ok={slowOrWrong.length === 0}>
            <strong>
              {grade.title} ·{" "}
              {avgMs !== null ? (avgMs / 1000).toFixed(1) + " giây/câu" : "—"}
            </strong>
            <p>
              Đúng ngay lần đầu:{" "}
              <b>
                {firstCorrect}/{initialTotal}
              </b>{" "}
              câu. {grade.note}
            </p>
          </div>
          {slowOrWrong.length > 0 && (
            <div className="stack">
              <small>Câu từng sai hoặc quá giờ (bấm loa nghe lại):</small>
              {slowOrWrong.map((s) => (
                <div key={s.text} className="line">
                  <div className="grow">
                    <b lang="zh-Hans">{s.text}</b>
                    <div>
                      <small>
                        <TonePinyin pinyin={s.pinyin} /> · {s.translationVi}
                      </small>
                    </div>
                  </div>
                  <AudioButton text={s.text} />
                </div>
              ))}
            </div>
          )}
          <div className="row">
            <button type="button" className="btn" onClick={() => start()}>
              <RotateCcw size={18} /> Luyện lượt mới
            </button>
            <button
              type="button"
              className="btn outline"
              onClick={() => setQueue(null)}
            >
              Đổi tốc độ
            </button>
          </div>
        </div>
      ) : current ? (
        <div className="stack">
          <div className={styles.timerBar}>
            <small>
              {current.retry
                ? "Nhắc lại sau 2 câu (củng cố trí nhớ)"
                : `Câu ${index + 1} / ${queue.length}`}{" "}
              · {current.target.lessonTitle}
            </small>
            <span
              className={styles.clock}
              data-urgent={leftMs <= 2000 && !resolved}
            >
              {(leftMs / 1000).toFixed(1)}s
            </span>
          </div>
          <Progress
            aria-label="Thời gian còn lại"
            value={(100 * leftMs) / (limitSec * 1000)}
          />

          <div className="between">
            <div className="row">
              <AudioButton
                key={current.id}
                text={current.target.text}
                label="Nghe lại câu"
              />
              <button
                type="button"
                className="btn outline"
                onClick={() => speak(current.target.text, 0.72)}
              >
                Nghe chậm
              </button>
            </div>
            <label className="row">
              <input
                type="checkbox"
                checked={autoNext}
                onChange={(e) => setAutoNext(e.target.checked)}
              />
              <small>Tự chuyển khi đúng</small>
            </label>
          </div>

          <div className={styles.choices}>
            {current.choices.map((c, idx) => {
              const isTarget = c.text === current.target.text;
              const state = !resolved
                ? undefined
                : isTarget
                  ? "correct"
                  : picked === c.text
                    ? "wrong"
                    : undefined;
              return (
                <button
                  key={c.text}
                  type="button"
                  className={styles.choice}
                  data-state={state}
                  disabled={resolved}
                  onClick={() => choose(c.text)}
                >
                  <span className="number">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{c.translationVi}</span>
                </button>
              );
            })}
          </div>

          {resolved && (
            <div
              className={styles.reveal}
              data-ok={picked === current.target.text}
              role="status"
              aria-live="polite"
            >
              <strong>
                {picked === current.target.text
                  ? "Phản xạ chính xác!"
                  : timedOut
                    ? "Hết giờ! Đã hẹn nhắc lại sau 2 câu nữa."
                    : "Chưa đúng! Đã hẹn nhắc lại sau 2 câu nữa."}
              </strong>
              <div
                style={{ fontSize: "1.25rem", fontWeight: 700 }}
                lang="zh-Hans"
              >
                {current.target.text}
              </div>
              <div>
                <TonePinyin pinyin={current.target.pinyin} />
              </div>
              <small>{current.target.translationVi}</small>
              <div className="between">
                <AudioButton
                  text={current.target.text}
                  label="Nghe đối chiếu"
                />
                <button type="button" className="btn" onClick={next}>
                  {index + 1 === queue.length ? "Xem kết quả" : "Câu tiếp"}{" "}
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
