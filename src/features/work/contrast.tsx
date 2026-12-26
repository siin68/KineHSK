"use client";

import {
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
} from "react";
import { ArrowRight, Check, Headphones, RotateCcw, X } from "lucide-react";
import {
  CONTRAST_CATEGORIES,
  pickContrastRound,
  type ContrastCategory,
  type ContrastPair,
  type ContrastQuestion,
} from "@/lib/contrast";
import { AudioButton, MediaSettings } from "@/features/lesson/audio";
import { playMandarin, stopMandarin } from "@/features/lesson/mandarin";
import { TonePinyin } from "@/features/lesson/tone-text";
import styles from "./contrast.module.css";

const ROUND_SIZE = 10;

export function ContrastDrill({ pairs }: { pairs: ContrastPair[] }) {
  const prefs = useContext(MediaSettings);
  const [category, setCategory] = useState<ContrastCategory | "all">("all");
  const [hidePinyin, setHidePinyin] = useState(false);
  const [queue, setQueue] = useState<ContrastQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<"a" | "b" | null>(null);
  const [firstPassCorrect, setFirstPassCorrect] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [mistakes, setMistakes] = useState<ContrastPair[]>([]);
  const [autoNext, setAutoNext] = useState(false);

  const speak = useCallback(
    (text: string) => {
      playMandarin({
        text,
        speed: prefs.audioRate,
        voice: prefs.voice,
        onStarted() {},
        onFinish() {},
      });
    },
    [prefs.audioRate, prefs.voice],
  );

  useEffect(() => () => stopMandarin(), []);

  function start(nextCategory = category) {
    stopMandarin();
    const items = pickContrastRound(pairs, nextCategory, ROUND_SIZE);
    setCategory(nextCategory);
    setQueue(items);
    setInitialTotal(items.length);
    setIndex(0);
    setPicked(null);
    setFirstPassCorrect(0);
    setMistakes([]);
    if (items[0]) {
      speak(items[0].pair[items[0].targetSide].simplified);
    }
  }

  function choose(side: "a" | "b") {
    if (!queue || picked) return;
    const current = queue[index];
    if (!current) return;
    const ok = side === current.targetSide;
    setPicked(side);
    if (ok) {
      if (!current.retry) setFirstPassCorrect((n) => n + 1);
    } else {
      setMistakes((prev) =>
        prev.some((p) => p.id === current.pair.id)
          ? prev
          : [...prev, current.pair],
      );
      // Schedule one extra contrast check at the end of the session so the learner fixes the confusion.
      if (!current.retry) {
        setQueue((prev) =>
          prev
            ? [
                ...prev,
                {
                  id: current.id + "-retry-" + prev.length,
                  pair: current.pair,
                  targetSide: current.targetSide === "a" ? "b" : "a",
                  flipped: !current.flipped,
                  retry: true,
                },
              ]
            : prev,
        );
      }
    }
  }

  const next = useCallback(() => {
    if (!queue) return;
    stopMandarin();
    const nextIdx = index + 1;
    setPicked(null);
    setIndex(nextIdx);
    const nextItem = queue[nextIdx];
    if (nextItem) {
      speak(nextItem.pair[nextItem.targetSide].simplified);
    }
  }, [queue, index, speak]);

  const available =
    category === "all"
      ? pairs.length
      : pairs.filter((p) => p.category === category).length;

  const current = queue && index < queue.length ? queue[index] : null;
  const finished = queue !== null && index >= queue.length;

  useEffect(() => {
    if (!autoNext || !current || picked !== current.targetSide) return;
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
      speak(current.pair[current.targetSide].simplified);
      return;
    }
    const sides = current.flipped
      ? (["b", "a"] as const)
      : (["a", "b"] as const);
    if (!picked) {
      if (e.key === "1" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        choose(sides[0]);
      } else if (e.key === "2" || e.key === "b" || e.key === "B") {
        e.preventDefault();
        choose(sides[1]);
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

  return (
    <section className={"panel " + styles.wrap}>
      <div className="between">
        <div>
          <h3>Phân biệt âm và thanh dễ nhầm</h3>
          <small>
            Rèn tai phân biệt thanh điệu, âm bật hơi, uốn lưỡi và vần gần âm từ{" "}
            {pairs.length} cặp từ thật trong KineHSK.
          </small>
        </div>
        {current ? (
          <button
            type="button"
            className="textlink"
            onClick={() => {
              stopMandarin();
              setQueue(null);
            }}
          >
            Đổi nhóm
          </button>
        ) : (
          <span className="chip">
            <Headphones size={16} /> Tự luyện
          </span>
        )}
      </div>

      {(!queue || finished) && (
        <div
          className={styles.filters}
          role="group"
          aria-label="Chọn nhóm âm cần luyện"
        >
          {CONTRAST_CATEGORIES.map((c) => {
            const count =
              c.id === "all"
                ? pairs.length
                : pairs.filter((p) => p.category === c.id).length;
            if (!count) return null;
            return (
              <button
                key={c.id}
                type="button"
                className={styles.filter}
                data-active={category === c.id}
                onClick={() => {
                  setCategory(c.id);
                  if (finished) start(c.id);
                }}
              >
                {c.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {!queue ? (
        <div className="between">
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={hidePinyin}
              onChange={(e) => setHidePinyin(e.target.checked)}
            />
            Ẩn Pinyin khi nghe (khó hơn)
          </label>
          <button
            type="button"
            className="btn"
            disabled={available === 0}
            onClick={() => start(category)}
          >
            Luyện nhanh {Math.min(ROUND_SIZE, available)} cặp{" "}
            <ArrowRight size={18} />
          </button>
        </div>
      ) : finished ? (
        <div className="stack">
          <div className={styles.feedback} data-ok={mistakes.length === 0}>
            <strong>
              Hoàn thành · Đúng ngay lần đầu {firstPassCorrect}/{initialTotal}{" "}
              cặp
            </strong>
            <small>
              {mistakes.length === 0
                ? "Bạn nghe phân biệt rất chắc ở lượt này. Hãy thử chế độ ẩn Pinyin hoặc chuyển nhóm âm khác."
                : "Các cặp bạn từng nhầm đã được lặp lại trong phiên. Nghe so sánh lại hai từ bên dưới nếu vẫn thấy gần giống nhau."}
            </small>
          </div>
          {mistakes.length > 0 && (
            <div className="stack">
              {mistakes.map((pair) => (
                <div key={pair.id} className={styles.compare}>
                  <div className={styles.compareItem}>
                    <div>
                      <b lang="zh-Hans">{pair.a.simplified}</b> ·{" "}
                      <span className={styles.py}>
                        <TonePinyin pinyin={pair.a.pinyin} />
                      </span>
                      <div>
                        <small>{pair.a.meaningVi}</small>
                      </div>
                    </div>
                    <AudioButton text={pair.a.simplified} />
                  </div>
                  <div className={styles.compareItem}>
                    <div>
                      <b lang="zh-Hans">{pair.b.simplified}</b> ·{" "}
                      <span className={styles.py}>
                        <TonePinyin pinyin={pair.b.pinyin} />
                      </span>
                      <div>
                        <small>{pair.b.meaningVi}</small>
                      </div>
                    </div>
                    <AudioButton text={pair.b.simplified} />
                  </div>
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
              Đóng
            </button>
          </div>
        </div>
      ) : current ? (
        <div className="stack">
          <div className="between">
            <small>
              {current.retry
                ? "Ôn lại cặp vừa nhầm"
                : `Câu ${index + 1} / ${queue.length}`}{" "}
              · Trọng tâm: <b>{current.pair.focus}</b>
            </small>
            <div className="row">
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={autoNext}
                  onChange={(e) => setAutoNext(e.target.checked)}
                />
                Tự chuyển khi đúng
              </label>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={hidePinyin}
                  onChange={(e) => setHidePinyin(e.target.checked)}
                />
                Ẩn Pinyin
              </label>
            </div>
          </div>

          <div className="row">
            <AudioButton
              key={current.id}
              text={current.pair[current.targetSide].simplified}
              full
              label="Nghe lại"
            />
          </div>

          <div className={styles.grid}>
            {(current.flipped
              ? (["b", "a"] as const)
              : (["a", "b"] as const)
            ).map((side) => {
              const word = current.pair[side];
              const isTarget = side === current.targetSide;
              const state = !picked
                ? undefined
                : isTarget
                  ? "correct"
                  : picked === side
                    ? "wrong"
                    : undefined;
              return (
                <button
                  key={side}
                  type="button"
                  className={styles.card}
                  data-state={state}
                  disabled={picked !== null}
                  onClick={() => choose(side)}
                >
                  <span className={styles.hanzi} lang="zh-Hans">
                    {word.simplified}
                  </span>
                  {(!hidePinyin || picked !== null) && (
                    <span className={styles.py}>
                      <TonePinyin pinyin={word.pinyin} />
                    </span>
                  )}
                  <span className={styles.meaning}>{word.meaningVi}</span>
                </button>
              );
            })}
          </div>

          {picked && (
            <div
              className={styles.feedback}
              data-ok={picked === current.targetSide}
              role="status"
              aria-live="polite"
            >
              <div className="row">
                {picked === current.targetSide ? (
                  <Check size={20} />
                ) : (
                  <X size={20} />
                )}
                <strong>
                  {picked === current.targetSide
                    ? "Chính xác!"
                    : `Đáp án là ${current.pair[current.targetSide].simplified} (${current.pair[current.targetSide].pinyin})`}
                </strong>
              </div>
              <small>{current.pair.tip}</small>
              <div className={styles.compare}>
                {(["a", "b"] as const).map((side) => {
                  const w = current.pair[side];
                  return (
                    <div key={side} className={styles.compareItem}>
                      <div>
                        <b lang="zh-Hans">{w.simplified}</b> ·{" "}
                        <span className={styles.py}>
                          <TonePinyin pinyin={w.pinyin} />
                        </span>
                        <div>
                          <small>{w.meaningVi}</small>
                        </div>
                      </div>
                      <AudioButton
                        text={w.simplified}
                        label={"Nghe " + w.simplified}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="between">
                <small>Phím nhanh: 1/2 chọn · R nghe lại · Enter tiếp</small>
                <button type="button" className="btn" onClick={next}>
                  {index + 1 === queue.length ? "Xem tổng kết" : "Câu tiếp"}{" "}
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
