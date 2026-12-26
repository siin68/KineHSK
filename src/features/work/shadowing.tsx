"use client";

import {
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import {
  ChevronDown,
  Headphones,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Timer,
} from "lucide-react";
import { MediaSettings } from "@/features/lesson/audio";
import { playMandarin, stopMandarin } from "@/features/lesson/mandarin";
import { TonePinyin } from "@/features/lesson/tone-text";
import { Progress } from "@/components/ui/progress";
import styles from "./shadowing.module.css";

export type ShadowItem = {
  text: string;
  pinyin: string;
  translationVi: string;
  lessonTitle?: string;
};

type Phase = "idle" | "slow" | "repeat" | "normal";

export function ShadowingPlayer({
  items,
  title,
}: {
  items: ShadowItem[];
  title: string;
}) {
  const prefs = useContext(MediaSettings);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pauseSeconds, setPauseSeconds] = useState(3);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [blind, setBlind] = useState(false);

  const runId = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sleepRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopMandarin();
  }, []);

  const stopAll = useCallback(() => {
    runId.current++;
    clearTimers();
    if (sleepRef.current) {
      clearTimeout(sleepRef.current);
      sleepRef.current = null;
    }
    setPlaying(false);
    setPhase("idle");
  }, [clearTimers]);

  useEffect(() => stopAll, [stopAll, title]);

  useEffect(() => {
    if (!playing || !items.length) return;
    const item = items[index % items.length];
    if (!item) return;

    let active = true;
    const id = ++runId.current;
    clearTimers();

    const speak = (speed: number, nextPhase: Phase, onDone: () => void) => {
      if (!active || runId.current !== id) return;
      setPhase(nextPhase);
      playMandarin({
        text: item.text,
        speed,
        voice: prefs.voice,
        onStarted() {},
        onFinish() {
          if (!active || runId.current !== id) return;
          onDone();
        },
      });
    };

    // Hands-free loop: slow (0.75x) -> silent pause to shadow aloud -> normal (1.0x) -> next.
    speak(0.75, "slow", () => {
      setPhase("repeat");
      timerRef.current = setTimeout(() => {
        speak(Math.max(0.9, prefs.audioRate || 1), "normal", () => {
          timerRef.current = setTimeout(() => {
            if (!active || runId.current !== id) return;
            setIndex((prev) => (prev + 1) % items.length);
          }, 900);
        });
      }, pauseSeconds * 1000);
    });

    return () => {
      active = false;
      clearTimers();
    };
  }, [
    playing,
    index,
    items,
    pauseSeconds,
    prefs.audioRate,
    prefs.voice,
    clearTimers,
  ]);

  useEffect(() => {
    if (sleepRef.current) {
      clearTimeout(sleepRef.current);
      sleepRef.current = null;
    }
    if (playing && sleepMinutes > 0) {
      sleepRef.current = setTimeout(() => {
        stopAll();
      }, sleepMinutes * 60_000);
    }
    return () => {
      if (sleepRef.current) {
        clearTimeout(sleepRef.current);
        sleepRef.current = null;
      }
    };
  }, [playing, sleepMinutes, stopAll]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !items.length) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable ||
        target.closest("button, a"))
    )
      return;
    if (e.key === " ") {
      e.preventDefault();
      if (playing) stopAll();
      else setPlaying(true);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setIndex((prev) => (prev + 1) % items.length);
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!items.length) return null;
  const current = items[index % items.length];
  const phaseLabel: Record<Phase, string> = {
    idle: "Sẵn sàng nghe rảnh tay",
    slow: "Bước 1 · Đang đọc chậm (0.75×)",
    repeat: `Bước 2 · Đến lượt bạn nhại theo (${pauseSeconds}s)`,
    normal: "Bước 3 · Đọc tốc độ chuẩn",
  };

  return (
    <section className={"panel " + styles.wrap}>
      <div className="between">
        <div>
          <h3>Nghe rảnh tay & Nhại theo (Shadowing)</h3>
          <small>
            {title} · {items.length} mục. Tự phát chậm → nghỉ để bạn nói theo →
            phát chuẩn → tự chuyển câu.
          </small>
        </div>
        <span className="chip">
          <Headphones size={16} /> Rảnh tay
        </span>
      </div>

      <div className={styles.stage}>
        <span className={styles.phase} data-mode={phase}>
          {phaseLabel[phase]}
        </span>
        {blind ? (
          <p>Đang ẩn chữ để tập trung 100% vào tai nghe.</p>
        ) : (
          <>
            <div className={styles.zh} lang="zh-Hans">
              {current.text}
            </div>
            <div className={styles.py}>
              <TonePinyin pinyin={current.pinyin} />
            </div>
            <p>{current.translationVi}</p>
          </>
        )}
        <small>
          Mục {(index % items.length) + 1} / {items.length}
          {current.lessonTitle ? " · " + current.lessonTitle : ""}
        </small>
        <Progress
          aria-label="Tiến độ danh sách nghe"
          value={(100 * ((index % items.length) + 1)) / items.length}
        />
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className="btn outline"
          aria-label="Câu trước"
          onClick={() =>
            setIndex((prev) => (prev - 1 + items.length) % items.length)
          }
        >
          <SkipBack size={18} />
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => (playing ? stopAll() : setPlaying(true))}
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
          {playing ? "Tạm dừng" : "Bắt đầu nghe rảnh tay"}
        </button>
        <button
          type="button"
          className="btn outline"
          aria-label="Câu tiếp theo"
          onClick={() => setIndex((prev) => (prev + 1) % items.length)}
        >
          <SkipForward size={18} />
        </button>
      </div>

      <details className="border-b-0">
        <summary className="py-2">
          <span>
            Tùy chỉnh phát · Nghỉ {pauseSeconds}s
            {sleepMinutes > 0 ? ` · Hẹn tắt ${sleepMinutes} phút` : ""}
            {blind ? " · Nghe mù" : ""}
          </span>
          <ChevronDown size={18} />
        </summary>
        <div className={styles.opts + " pt-3"}>
          <label className="row">
            Nghỉ nhại theo:
            <select
              aria-label="Thời gian nghỉ nhại theo"
              value={pauseSeconds}
              onChange={(e) => setPauseSeconds(Number(e.target.value))}
            >
              <option value={2}>2 giây</option>
              <option value={3}>3 giây</option>
              <option value={5}>5 giây</option>
            </select>
          </label>
          <label className="row">
            <Timer size={16} />
            Hẹn tắt:
            <select
              aria-label="Hẹn giờ tắt"
              value={sleepMinutes}
              onChange={(e) => setSleepMinutes(Number(e.target.value))}
            >
              <option value={0}>Không hẹn</option>
              <option value={10}>10 phút</option>
              <option value={15}>15 phút</option>
              <option value={30}>30 phút</option>
            </select>
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={blind}
              onChange={(e) => setBlind(e.target.checked)}
            />
            Nghe mù (ẩn chữ)
          </label>
        </div>
      </details>
    </section>
  );
}
