"use client";
import { type ReactNode, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  List,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { Entry } from "@/features/dictionary/words";
import { AudioButton } from "./audio";
import { Enroll, Save } from "./actions";
import styles from "./recall.module.css";

type Card = Pick<Entry, "id" | "word" | "pinyin" | "meaningVi" | "pos">;

export function Recall({
  cards,
  children,
  showPinyin,
  title = "Từ mới",
  onList,
}: {
  cards: Card[];
  children?: ReactNode;
  showPinyin: boolean;
  title?: string;
  onList?: () => void;
}) {
  const [list, setList] = useState(false);
  const [round, setRound] = useState(cards);
  const [missed, setMissed] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, flip] = useState(false);
  const [hint, setHint] = useState(showPinyin);
  const [reverse, setReverse] = useState(false);
  const face = useRef<HTMLButtonElement>(null);
  const repeat = useRef<HTMLButtonElement>(null);
  const item = round[index];
  const showWord = !reverse || flipped;

  function advance(known: boolean) {
    if (!known) setMissed([...missed, item]);
    flip(false);
    setIndex(index + 1);
    requestAnimationFrame(() =>
      (face.current ?? repeat.current)?.focus({ preventScroll: true }),
    );
  }
  function restart(items: Card[]) {
    setRound(items);
    setIndex(0);
    setMissed([]);
    flip(false);
    requestAnimationFrame(() => face.current?.focus({ preventScroll: true }));
  }

  return (
    <section
      className={"panel " + styles.deck}
      aria-label={onList ? "Học từ yêu thích" : "Học từ mới"}
    >
      <div className="between">
        <h2>
          {title} <span className="chip">{cards.length}</span>
        </h2>
        <div className={styles.tabs} role="group" aria-label="Cách học từ">
          <button aria-pressed={!list} onClick={() => setList(false)}>
            <Layers />
            Thẻ lật
          </button>
          <button aria-pressed={list} onClick={onList ?? (() => setList(true))}>
            <List />
            Danh sách
          </button>
        </div>
      </div>
      {list ? (
        children
      ) : item ? (
        <>
          <div className={styles.tracker}>
            <span aria-live="polite">
              {index + 1} / {round.length}
            </span>
            <Progress
              aria-label="Từ đã tự kiểm tra"
              value={(100 * index) / round.length}
            />
            <button
              className="textlink"
              onClick={() => {
                setReverse(!reverse);
                flip(false);
              }}
            >
              <RefreshCw size={16} />
              {reverse ? "Nghĩa → Chữ" : "Chữ → Nghĩa"}
            </button>
          </div>
          <div className={styles.card}>
            <button
              ref={face}
              className={styles.face}
              aria-expanded={flipped}
              onClick={() => flip(!flipped)}
            >
              <span className="eyebrow">
                {flipped
                  ? item.pos
                  : reverse
                    ? "Bạn nhớ chữ nào?"
                    : "Từ này nghĩa là gì?"}
              </span>
              <span key={item.id} aria-live="polite" className={styles.content}>
                {showWord && (
                  <span className="han" lang="zh">
                    {item.word.simplified}
                  </span>
                )}
                {showWord && (flipped || hint) && (
                  <strong>{item.pinyin}</strong>
                )}
                {(flipped || reverse) && <b>{item.meaningVi}</b>}
              </span>
              {!flipped && (
                <span className={styles.reveal}>
                  <Eye />
                  {reverse ? "Hiện chữ" : "Hiện nghĩa"}
                </span>
              )}
            </button>
            {showWord && (
              <div className={styles.tools}>
                <AudioButton
                  text={item.word.simplified}
                  key={item.id}
                  label="Nghe phát âm"
                />
                <Save id={item.id} />
                {!flipped && (
                  <button
                    className={"textlink " + styles.hint}
                    aria-pressed={hint}
                    onClick={() => setHint(!hint)}
                  >
                    {hint ? <EyeOff /> : <Eye />}
                    {hint ? "Ẩn Pinyin" : "Hiện Pinyin"}
                  </button>
                )}
              </div>
            )}
          </div>
          {flipped ? (
            <div className={styles.grades}>
              <button className="btn outline" onClick={() => advance(false)}>
                <RotateCcw />
                Cần ôn
              </button>
              <button className="btn" onClick={() => advance(true)}>
                <Check />
                Đã nhớ
              </button>
            </div>
          ) : (
            <p className={styles.instruction}>
              Thử đọc thành tiếng trước khi lật thẻ.
            </p>
          )}
        </>
      ) : (
        <div className={styles.summary}>
          <h3 role="status">
            Bạn tự nhớ được {round.length - missed.length}/{round.length} từ
          </h3>
          {missed.length ? (
            <>
              <p>Cần ôn thêm</p>
              <div className="row">
                {missed.map((w) => (
                  <span className="chip" lang="zh" key={w.id}>
                    {w.word.simplified}
                  </span>
                ))}
              </div>
              <button
                ref={repeat}
                className="btn"
                onClick={() => restart(missed)}
              >
                Ôn lại {missed.length} từ <ChevronRight />
              </button>
              <Enroll ids={missed.map((w) => w.id)} compact />
            </>
          ) : (
            <p>Hãy thử đổi chiều thẻ hoặc vận dụng từ trong phần mẫu câu.</p>
          )}
          <button
            ref={!missed.length ? repeat : undefined}
            className="textlink"
            onClick={() => restart(cards)}
          >
            <RotateCcw />
            Học lại cả bộ
          </button>
        </div>
      )}
    </section>
  );
}
