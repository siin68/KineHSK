"use client";
import {
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  List,
  Palette,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  X,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { Entry } from "@/features/dictionary/words";
import type { Phrase } from "./model";
import { describeWordRadicals } from "@/lib/tones";
import { AudioButton, MediaSettings } from "./audio";
import { playMandarin, stopMandarin } from "./mandarin";
import { HighlightedSentence, ToneLegend, TonePinyin } from "./tone-text";
import { AutoStroke } from "./auto-stroke";
import { Enroll, Save } from "./actions";
import styles from "./recall.module.css";

type Card = Pick<Entry, "id" | "word" | "pinyin" | "meaningVi" | "pos"> & {
  example?: Phrase;
};

type Snapshot = {
  index: number;
  round: Card[];
  missed: Card[];
  retriedIds: Set<string>;
};

export function Recall({
  cards,
  children,
  showPinyin: _showPinyin,
  title = "Từ mới",
  onList,
  radicals,
  hasLessonSteps = false,
}: {
  cards: Card[];
  children?: ReactNode;
  showPinyin: boolean;
  title?: string;
  onList?: () => void;
  radicals?: Record<string, string>;
  hasLessonSteps?: boolean;
}) {
  void _showPinyin;
  const prefs = useContext(MediaSettings);
  const [mode, setMode] = useState<"flip" | "quick" | "list">("flip");
  const [round, setRound] = useState(cards);
  const [missed, setMissed] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, flip] = useState(false);
  // Front of flashcard shows pure Hanzi by default; click flips to Pinyin + meaning (and back).
  const [hint, setHint] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [toneColors, setToneColors] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [spacedRecall, setSpacedRecall] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [retriedIds, setRetriedIds] = useState<Set<string>>(() => new Set());
  const [history, setHistory] = useState<Snapshot[]>([]);
  const face = useRef<HTMLButtonElement>(null);
  const repeat = useRef<HTMLButtonElement>(null);
  const list = mode === "list";
  const quick = mode === "quick";
  const item = round[index];
  const showWord = quick || !reverse || flipped;

  const speakCurrent = useCallback(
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

  useEffect(() => {
    if ((!autoPlay && !quick) || list || !item || !showWord) return;
    speakCurrent(item.word.simplified);
    return () => stopMandarin();
  }, [autoPlay, quick, list, item, showWord, speakCurrent]);

  const advance = useCallback(
    (known: boolean) => {
      if (!item) return;
      setHistory((prev) => [
        ...prev,
        {
          index,
          round: [...round],
          missed: [...missed],
          retriedIds: new Set(retriedIds),
        },
      ]);
      if (!known) {
        setMissed((prev) =>
          prev.some((w) => w.id === item.id) ? prev : [...prev, item],
        );
        // Intra-session Expanding Retrieval: bring the missed word back 2 cards later while memory trace is fading.
        if (spacedRecall && !retriedIds.has(item.id)) {
          setRetriedIds((prev) => new Set(prev).add(item.id));
          setRound((prev) => {
            const copy = [...prev];
            const insertAt = Math.min(copy.length, index + 3);
            copy.splice(insertAt, 0, item);
            return copy;
          });
        }
      }
      flip(false);
      setShowPrefs(false);
      setIndex((i) => i + 1);
      requestAnimationFrame(() =>
        (face.current ?? repeat.current)?.focus({ preventScroll: true }),
      );
    },
    [item, index, round, missed, spacedRecall, retriedIds],
  );

  const canGoBack = history.length > 0 || index > 0;

  const goBack = useCallback(() => {
    setShowPrefs(false);
    if (history.length > 0) {
      const last = history[history.length - 1];
      setHistory((prev) => prev.slice(0, -1));
      setRound(last.round);
      setMissed(last.missed);
      setRetriedIds(last.retriedIds);
      setIndex(last.index);
      flip(false);
      return;
    }
    if (index > 0) {
      setIndex((i) => Math.max(0, i - 1));
      flip(false);
    }
  }, [history, index]);

  // Desktop Anki-style keyboard shortcuts when studying flashcards.
  useEffect(() => {
    if (list || !item) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === "Escape" && showPrefs) {
        e.preventDefault();
        setShowPrefs(false);
        return;
      }
      if (e.key === "z" || e.key === "Z" || e.key === "Backspace") {
        if (canGoBack && !target?.closest("input, textarea")) {
          e.preventDefault();
          goBack();
        }
        return;
      }
      if (e.key === "r" || e.key === "R") {
        if (showWord) {
          e.preventDefault();
          speakCurrent(item.word.simplified);
        }
        return;
      }
      if (quick) {
        if (
          (e.key === "ArrowRight" || e.key === "Enter") &&
          !target?.closest("button, a")
        ) {
          e.preventDefault();
          setIndex((i) => i + 1);
        } else if (e.key === "ArrowLeft" && index > 0) {
          e.preventDefault();
          setIndex((i) => Math.max(0, i - 1));
        }
        return;
      }
      if (
        (e.key === " " || (e.key === "Enter" && !flipped)) &&
        !target?.closest("button, a")
      ) {
        e.preventDefault();
        flip((f) => !f);
        return;
      }
      if (e.key === "1" || (flipped && e.key === "ArrowLeft")) {
        e.preventDefault();
        advance(false);
      } else if (e.key === "2" || (flipped && e.key === "ArrowRight")) {
        e.preventDefault();
        advance(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    list,
    quick,
    index,
    item,
    flipped,
    showWord,
    showPrefs,
    canGoBack,
    goBack,
    advance,
    speakCurrent,
  ]);

  function restart(items: Card[]) {
    setRound(items);
    setIndex(0);
    setMissed([]);
    setRetriedIds(new Set());
    setHistory([]);
    flip(false);
    setShowPrefs(false);
    requestAnimationFrame(() => face.current?.focus({ preventScroll: true }));
  }

  const radicalItems =
    item && radicals
      ? describeWordRadicals(item.word.simplified, radicals)
      : [];

  return (
    <section
      id="step-cards"
      className={"panel " + styles.deck}
      aria-label={onList ? "Học từ yêu thích" : "Học từ mới"}
    >
      <div className="between">
        <h2>
          {title} <span className="chip">{cards.length}</span>
        </h2>
        <div className={styles.tabs} role="group" aria-label="Cách học từ">
          <button
            type="button"
            aria-pressed={mode === "flip"}
            onClick={() => {
              setMode("flip");
              setShowPrefs(false);
            }}
          >
            <Layers />
            Thẻ lật
          </button>
          <button
            type="button"
            aria-pressed={mode === "quick"}
            onClick={() => {
              setMode("quick");
              setShowPrefs(false);
            }}
          >
            <Volume2 />
            Xem nhanh
          </button>
          <button
            type="button"
            aria-pressed={list}
            onClick={
              onList ??
              (() => {
                setMode("list");
                setShowPrefs(false);
              })
            }
          >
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
              value={(100 * (index + (quick ? 1 : 0))) / round.length}
            />
            {!quick && (
              <button
                type="button"
                className="textlink"
                onClick={() => {
                  setReverse(!reverse);
                  flip(false);
                }}
              >
                <RefreshCw size={16} />
                {reverse ? "Nghĩa → Chữ" : "Chữ → Nghĩa"}
              </button>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardBar}>
              {quick || flipped ? (
                <span className="eyebrow">{item.pos}</span>
              ) : showWord ? (
                <button
                  type="button"
                  className={styles.hintLink}
                  aria-pressed={hint}
                  onClick={() => setHint(!hint)}
                >
                  {hint ? <EyeOff size={15} /> : <Eye size={15} />}
                  {hint ? "Ẩn Pinyin" : "Hiện Pinyin"}
                </button>
              ) : (
                <span className="eyebrow">Nhớ chữ Hán</span>
              )}
              {showWord && (
                <div className={styles.cardTools}>
                  <AudioButton text={item.word.simplified} key={item.id} />
                  <Save id={item.id} />
                  <button
                    type="button"
                    className={styles.iconBtn}
                    aria-label="Tùy chỉnh"
                    aria-expanded={showPrefs}
                    aria-pressed={showPrefs}
                    onClick={() => setShowPrefs(!showPrefs)}
                  >
                    <SlidersHorizontal size={17} />
                  </button>
                </div>
              )}
            </div>

            {!quick && !flipped ? (
              <button
                ref={face}
                type="button"
                className={
                  showWord ? styles.frontWriterSurface : styles.frontSurface
                }
                aria-expanded={false}
                aria-label={reverse ? "Hiện chữ" : "Hiện nghĩa"}
                onClick={() => flip(true)}
              >
                {showWord ? (
                  <>
                    <span className={styles.frontCompactTop} aria-live="polite">
                      <span className={styles.smallHan} lang="zh">
                        {item.word.simplified}
                      </span>
                      {hint ? (
                        <strong className={styles.smallPy}>
                          <TonePinyin
                            pinyin={item.pinyin}
                            colored={toneColors}
                          />
                        </strong>
                      ) : null}
                    </span>
                    <span className={styles.frontWriterBody}>
                      <AutoStroke
                        key={item.id}
                        word={item.word.simplified}
                        className={styles.strokeBox}
                      />
                      <span className={styles.tapWhisper}>
                        <Eye size={14} />
                        Chạm thẻ để lật xem Pinyin & nghĩa
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className={styles.wordBlock} aria-live="polite">
                      <span className={styles.hanLine}>
                        <b className={styles.reversePrompt}>{item.meaningVi}</b>
                      </span>
                      <span className={styles.pyLine} />
                      <span className={styles.meaningLine} />
                    </span>
                    <span className={styles.tapCue}>
                      <Eye size={15} />
                      Chạm thẻ để lật xem chữ Hán & Pinyin
                    </span>
                  </>
                )}
              </button>
            ) : (
              <>
                <button
                  ref={face}
                  type="button"
                  className={styles.wordTrigger}
                  aria-expanded={quick ? true : flipped}
                  aria-label={
                    quick
                      ? "Nghe phát âm " + item.word.simplified
                      : "Lật lại mặt trước"
                  }
                  onClick={() =>
                    quick ? speakCurrent(item.word.simplified) : flip((f) => !f)
                  }
                >
                  <span className={styles.hanLine} aria-live="polite">
                    <span className="han" lang="zh">
                      {item.word.simplified}
                    </span>
                  </span>
                  <span className={styles.pyLine}>
                    <strong>
                      <TonePinyin pinyin={item.pinyin} colored={toneColors} />
                    </strong>
                  </span>
                  <span className={styles.meaningLine}>
                    <b>{item.meaningVi}</b>
                  </span>
                </button>

                <div
                  className={styles.contextSlot}
                  onClick={(e) => {
                    if (
                      !quick &&
                      !(e.target as HTMLElement).closest("button, a")
                    ) {
                      flip(false);
                    }
                  }}
                >
                  <div className={styles.revealed} key={item.id + "-ctx"}>
                    {item.example && (
                      <div className={styles.example}>
                        <div className={styles.exampleText}>
                          <div className={styles.exampleZh} lang="zh-Hans">
                            <HighlightedSentence
                              text={item.example.text}
                              target={item.word.simplified}
                            />
                          </div>
                          <small>
                            <TonePinyin
                              pinyin={item.example.pinyin}
                              colored={toneColors}
                            />
                          </small>
                          <p>{item.example.translationVi}</p>
                        </div>
                        <AudioButton text={item.example.text} />
                      </div>
                    )}
                    {radicalItems.length > 0 && (
                      <div
                        className={styles.radicals}
                        aria-label="Cấu tạo bộ thủ"
                      >
                        {radicalItems.map((r) => (
                          <Link
                            key={r.char}
                            href={"/hanzi/" + encodeURIComponent(r.char)}
                            className={styles.radicalChip}
                          >
                            <span lang="zh-Hans" className={styles.radicalChar}>
                              {r.char}
                            </span>
                            <span>
                              bộ <b lang="zh-Hans">{r.radical}</b>
                              {r.meaningVi ? ` (${r.meaningVi})` : ""}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {showPrefs && showWord && (
              <div
                className={styles.prefTray}
                role="group"
                aria-label="Tùy chỉnh thẻ học"
              >
                <div className={styles.prefHead}>
                  <span>Tùy chỉnh thẻ</span>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    aria-label="Đóng tùy chỉnh"
                    onClick={() => setShowPrefs(false)}
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className={styles.prefButtons}>
                  <button
                    type="button"
                    className={styles.prefBtn}
                    aria-pressed={toneColors}
                    onClick={() => setToneColors(!toneColors)}
                  >
                    <Palette size={15} />
                    Màu thanh
                  </button>
                  <button
                    type="button"
                    className={styles.prefBtn}
                    aria-pressed={autoPlay}
                    onClick={() => setAutoPlay(!autoPlay)}
                  >
                    <Volume2 size={15} />
                    {autoPlay ? "Đang tự đọc" : "Tự đọc"}
                  </button>
                  <button
                    type="button"
                    className={styles.prefBtn}
                    aria-pressed={spacedRecall}
                    onClick={() => setSpacedRecall(!spacedRecall)}
                  >
                    <RotateCcw size={15} />
                    {spacedRecall ? "Nhắc sớm ✓" : "Nhắc sớm"}
                  </button>
                </div>
                {toneColors && <ToneLegend className={styles.legend} />}
              </div>
            )}
          </div>

          {quick ? (
            <div className={styles.dock} data-cols="quick">
              <button
                type="button"
                className="btn outline"
                disabled={index === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft size={17} />
                Từ trước
              </button>
              <button
                type="button"
                className={"btn " + styles.jadeAction}
                onClick={() => setIndex((i) => i + 1)}
              >
                {index === round.length - 1 ? "Xong bộ từ" : "Từ tiếp"}{" "}
                <ChevronRight size={18} />
              </button>
            </div>
          ) : (
            <div className={styles.dock} data-cols="back-2">
              <button
                type="button"
                className={"btn outline " + styles.backBtn}
                disabled={!canGoBack}
                aria-label="Quay lại từ trước"
                title="Quay lại từ trước (Z)"
                onClick={goBack}
              >
                <ArrowLeft size={18} />
              </button>
              <button
                type="button"
                className="btn outline"
                onClick={() => advance(false)}
              >
                <RotateCcw size={17} />
                Cần ôn
              </button>
              <button
                type="button"
                className={"btn " + styles.jadeAction}
                onClick={() => advance(true)}
              >
                <Check size={17} />
                Đã nhớ
              </button>
            </div>
          )}

          <p className={styles.keys}>
            {quick
              ? "←/→ chuyển từ · R nghe · Chạm chữ để nghe"
              : "Space lật · R nghe · 1/← Cần ôn · 2/→ Đã nhớ · Z quay lại"}
          </p>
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
                type="button"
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
          {hasLessonSteps && (
            <div className="row">
              <a className="btn outline" href="#step-reading">
                Bước 2: Xem mẫu câu <ChevronRight size={16} />
              </a>
              <a className="textlink" href="#step-practice">
                Xuống phần bài tập
              </a>
            </div>
          )}
          <div className="row">
            {canGoBack && (
              <button type="button" className="btn outline" onClick={goBack}>
                <ArrowLeft size={16} />
                Quay lại từ trước
              </button>
            )}
            <button
              ref={!missed.length ? repeat : undefined}
              type="button"
              className="textlink"
              onClick={() => restart(cards)}
            >
              <RotateCcw />
              Học lại cả bộ
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
