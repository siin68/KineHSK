"use client";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageCircle,
  Mic,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { AudioButton, MediaSettings } from "@/features/lesson/audio";
import { playMandarin, stopMandarin } from "@/features/lesson/mandarin";
import type { Phrase } from "@/features/lesson/model";
import { TonePinyin } from "@/features/lesson/tone-text";
import { Recorder } from "./practice";
import {
  DIALOGUE_TRACKS,
  buildResponseChoices,
  filterByTrack,
  type DialogueLine,
  type SpeakingSituation,
} from "@/lib/dialogue";
import {
  alignSentence,
  type AlignEntry,
  type AlignedSpan,
} from "@/lib/meaning-align";
import { api } from "@/lib/client";
import { toast } from "sonner";
import styles from "./conversation.module.css";

const TRACK_LABELS: Record<string, string> = {
  daily: "Đời sống",
  office: "Văn phòng",
  factory: "Nhà máy",
  hsk: "HSK",
};

const ALIGN_VARS = [
  "var(--align-0)",
  "var(--align-1)",
  "var(--align-2)",
  "var(--align-3)",
  "var(--align-4)",
  "var(--align-5)",
] as const;

export function Conversation({
  id,
  lessonTitle,
  track,
  lines,
  glossary = [],
  versionId,
  allLines,
  situations,
  nextLesson,
  initialTab,
}: {
  id: string;
  lessonTitle: string;
  track: string;
  lines: Phrase[];
  glossary?: AlignEntry[];
  versionId: string;
  allLines: (DialogueLine & { track?: string })[];
  situations: SpeakingSituation[];
  nextLesson?: { slug: string; title: string } | null;
  initialTab?: string;
}) {
  const prefs = useContext(MediaSettings);
  const [mode, setMode] = useState<"chat" | "situations">(
    initialTab === "situations" ? "situations" : "chat",
  );

  // Roleplay chat state: myRole 1 = Vai B (partner starts first), 0 = Vai A (you start first).
  const [myRole, setMyRole] = useState<0 | 1>(1);
  const [shown, setShown] = useState(() => (lines.length > 0 ? 1 : 0));
  const [replyMode, setReplyMode] = useState<"speak" | "pick">("speak");
  const [showPinyin, setShowPinyin] = useState(prefs.showPinyin);
  const [showVi, setShowVi] = useState(true);
  const [hoverPair, setHoverPair] = useState<{
    row: number;
    pairId: number;
  } | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [wrongText, setWrongText] = useState<string | null>(null);
  const [correctText, setCorrectText] = useState<string | null>(null);
  const [repeatAsked, setRepeatAsked] = useState(false);
  const timerRef = useRef<number | null>(null);

  // 81 situational prompts state
  const [sitTrack, setSitTrack] = useState("all");
  const [sitIndex, setSitIndex] = useState(0);
  const [sitRevealed, setSitRevealed] = useState(false);

  const alignedLines = useMemo(
    () =>
      lines.map((line) =>
        alignSentence(line.text, line.pinyin, line.translationVi, glossary),
      ),
    [lines, glossary],
  );

  const renderAligned = (
    spans: AlignedSpan[],
    rowIdx: number,
    boldMatch = false,
  ) =>
    spans.map((seg, idx) => {
      if (seg.pairId === null) return <span key={idx}>{seg.text}</span>;
      const pid = seg.pairId;
      const color = ALIGN_VARS[pid % ALIGN_VARS.length];
      const active = hoverPair?.row === rowIdx && hoverPair.pairId === pid;
      return (
        <span
          key={idx}
          style={{
            color,
            fontWeight: boldMatch ? 600 : undefined,
            borderRadius: 5,
            padding: active ? "0 3px" : undefined,
            background: active
              ? `color-mix(in srgb, ${color} 18%, transparent)`
              : undefined,
            transition: "background-color 140ms ease",
          }}
          title={
            seg.entry
              ? `${seg.entry.simplified} (${seg.entry.pinyin}) · ${seg.entry.meaningVi}`
              : undefined
          }
          onMouseEnter={() => setHoverPair({ row: rowIdx, pairId: pid })}
          onMouseLeave={() => setHoverPair(null)}
        >
          {seg.text}
        </span>
      );
    });

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      stopMandarin();
    };
  }, [clearTimer]);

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

  const done = shown >= lines.length;
  const activeLine = !done ? lines[shown] : null;
  const isMyTurn = !done && shown % 2 === myRole;

  const choices = useMemo(() => {
    if (!activeLine || !isMyTurn || replyMode !== "pick") return [];
    return buildResponseChoices(allLines, { ...activeLine, track }, 3);
  }, [activeLine, isMyTurn, replyMode, allLines, track]);

  const filteredSituations = useMemo(
    () => filterByTrack(situations, sitTrack),
    [situations, sitTrack],
  );
  const safeSitIndex =
    filteredSituations.length > 0 ? sitIndex % filteredSituations.length : 0;
  const currentSit = filteredSituations[safeSitIndex] ?? null;

  const recordProgress = useCallback(
    (step: number, finished: boolean) => {
      void api("me/events", {
        type: "dialogue",
        subject: id,
        detail: String(finished ? 0 : step),
        requestId: crypto.randomUUID(),
      }).catch(() => {});
      if (finished) {
        toast.success("Bạn đã hoàn thành đoạn hội thoại!");
      }
    },
    [id],
  );

  const resetChat = useCallback(
    (nextRole: 0 | 1, autoPlayFirst = true) => {
      clearTimer();
      stopMandarin();
      setMyRole(nextRole);
      setHintOpen(false);
      setWrongText(null);
      setCorrectText(null);
      setRepeatAsked(false);
      if (nextRole === 1 && lines[0]) {
        setShown(1);
        if (autoPlayFirst) speak(lines[0].text);
      } else {
        setShown(0);
      }
    },
    [clearTimer, lines, speak],
  );

  const completeMyTurn = useCallback(
    (idx: number, playOwnLine: boolean) => {
      const afterMine = idx + 1;
      setShown(afterMine);
      setHintOpen(false);
      setWrongText(null);
      setCorrectText(null);
      setRepeatAsked(false);

      if (playOwnLine && lines[idx]) {
        speak(lines[idx].text);
      }

      if (afterMine >= lines.length) {
        recordProgress(0, true);
        return;
      }

      recordProgress(afterMine, false);

      // If partner owns the next turn, reveal & play it naturally after a short beat.
      if (afterMine % 2 !== myRole) {
        clearTimer();
        timerRef.current = window.setTimeout(
          () => {
            setShown(afterMine + 1);
            if (lines[afterMine]) speak(lines[afterMine].text);
            if (afterMine + 1 >= lines.length) {
              recordProgress(0, true);
            }
          },
          playOwnLine ? 900 : 420,
        );
      }
    },
    [clearTimer, lines, myRole, recordProgress, speak],
  );

  const pickChoice = useCallback(
    (option: DialogueLine) => {
      if (!activeLine || !isMyTurn) return;
      if (option.text === activeLine.text) {
        setWrongText(null);
        setCorrectText(option.text);
        completeMyTurn(shown, true);
      } else {
        setWrongText(option.text);
        speak(option.text);
      }
    },
    [activeLine, isMyTurn, completeMyTurn, shown, speak],
  );

  // Keyboard shortcuts for snappy desktop practice
  useEffect(() => {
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

      if (mode === "chat") {
        if (e.key === "r" || e.key === "R") {
          const prevPartner = shown > 0 ? lines[shown - 1] : lines[0];
          if (prevPartner) {
            e.preventDefault();
            speak(prevPartner.text);
          }
          return;
        }
        if (isMyTurn && replyMode === "pick" && choices.length > 0) {
          const num = Number(e.key);
          if (num >= 1 && num <= choices.length) {
            e.preventDefault();
            pickChoice(choices[num - 1]);
            return;
          }
        }
        if (
          isMyTurn &&
          replyMode === "speak" &&
          e.key === "Enter" &&
          !target?.closest("button, a, summary")
        ) {
          e.preventDefault();
          completeMyTurn(shown, false);
        }
      } else if (filteredSituations.length > 0) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          setSitIndex((i) => (i + 1) % filteredSituations.length);
          setSitRevealed(false);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setSitIndex(
            (i) =>
              (i - 1 + filteredSituations.length) % filteredSituations.length,
          );
          setSitRevealed(false);
        } else if (e.key === " " && !target?.closest("button, a, summary")) {
          e.preventDefault();
          setSitRevealed((v) => !v);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    mode,
    shown,
    lines,
    isMyTurn,
    replyMode,
    choices,
    pickChoice,
    completeMyTurn,
    speak,
    filteredSituations.length,
  ]);

  return (
    <div className={styles.wrap}>
      <div className={styles.topBar}>
        <div
          className={styles.modeTabs}
          role="group"
          aria-label="Chọn chế độ luyện giao tiếp"
        >
          <button
            type="button"
            className={styles.modeTab}
            aria-pressed={mode === "chat"}
            onClick={() => setMode("chat")}
          >
            <MessageCircle size={16} />
            Đóng vai chat
          </button>
          <button
            type="button"
            className={styles.modeTab}
            aria-pressed={mode === "situations"}
            onClick={() => setMode("situations")}
          >
            <Sparkles size={16} />
            {situations.length} tình huống
          </button>
        </div>

        {mode === "chat" && (
          <div
            className={styles.pillGroup}
            role="group"
            aria-label="Hiển thị phụ đề"
          >
            <button
              type="button"
              className={styles.pill}
              data-tone="jade"
              aria-pressed={showPinyin}
              onClick={() => setShowPinyin((v) => !v)}
            >
              Pinyin
            </button>
            <button
              type="button"
              className={styles.pill}
              data-tone="jade"
              aria-pressed={showVi}
              onClick={() => setShowVi((v) => !v)}
            >
              Dịch
            </button>
          </div>
        )}
      </div>

      {mode === "chat" ? (
        <>
          <div className={styles.controls}>
            <div
              className={styles.pillGroup}
              role="group"
              aria-label="Chọn vai"
            >
              <button
                type="button"
                className={styles.pill}
                aria-pressed={myRole === 1}
                onClick={() => resetChat(1)}
              >
                Vai B (Đáp)
              </button>
              <button
                type="button"
                className={styles.pill}
                aria-pressed={myRole === 0}
                onClick={() => resetChat(0)}
              >
                Vai A (Mở)
              </button>
            </div>
            <div
              className={styles.pillGroup}
              role="group"
              aria-label="Cách trả lời"
            >
              <button
                type="button"
                className={styles.pill}
                data-tone="jade"
                aria-pressed={replyMode === "speak"}
                onClick={() => {
                  setReplyMode("speak");
                  setWrongText(null);
                }}
              >
                <Mic size={14} /> Tự nói
              </button>
              <button
                type="button"
                className={styles.pill}
                data-tone="jade"
                aria-pressed={replyMode === "pick"}
                onClick={() => {
                  setReplyMode("pick");
                  setWrongText(null);
                }}
              >
                Chọn câu đáp
              </button>
            </div>
          </div>

          <section className={styles.chatBox} aria-label="Khung chat đóng vai">
            <div className={styles.chatHead}>
              <div>
                <strong>
                  {lessonTitle} · {Math.min(shown, lines.length)}/{lines.length}{" "}
                  lượt
                </strong>
                <small className="block">
                  {myRole === 1
                    ? "Bạn thoại mở lời trước — bạn nghe và đáp lại."
                    : "Bạn chủ động mở lời trước — bạn thoại sẽ đáp lại."}
                </small>
              </div>
              <AudioButton
                text={lines.map((l) => l.text).join(" ")}
                label="Nghe cả bài"
              />
            </div>

            <Progress
              aria-label="Tiến độ hội thoại"
              value={
                lines.length
                  ? (100 * Math.min(shown, lines.length)) / lines.length
                  : 0
              }
            />

            <div className={styles.stream} aria-live="polite">
              {lines.slice(0, shown).map((line, i) => {
                const mine = i % 2 === myRole;
                return (
                  <div
                    key={i}
                    className={styles.bubbleRow}
                    data-side={mine ? "mine" : "partner"}
                  >
                    <div
                      className={styles.bubble}
                      data-side={mine ? "mine" : "partner"}
                    >
                      <div className={styles.bubbleTop}>
                        <span className={styles.speaker}>
                          {mine
                            ? `Bạn · Vai ${myRole ? "B" : "A"}`
                            : `Bạn thoại · Vai ${myRole ? "A" : "B"}`}
                        </span>
                        <AudioButton text={line.text} />
                      </div>
                      <div className={styles.zh} lang="zh-Hans">
                        {showVi && alignedLines[i]?.pairCount
                          ? renderAligned(alignedLines[i].hanzi, i)
                          : line.text}
                      </div>
                      {showPinyin && (
                        <div
                          className={styles.pinyin}
                          style={
                            showVi && alignedLines[i]?.pairCount
                              ? { color: "var(--muted-foreground)" }
                              : undefined
                          }
                        >
                          {showVi && alignedLines[i]?.pairCount ? (
                            renderAligned(alignedLines[i].pinyin, i)
                          ) : (
                            <TonePinyin pinyin={line.pinyin} />
                          )}
                        </div>
                      )}
                      {showVi && (
                        <p className={styles.vi}>
                          {alignedLines[i]?.pairCount
                            ? renderAligned(alignedLines[i].vi, i, true)
                            : line.translationVi}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {done ? (
              <div className={styles.doneBox} role="status">
                <h3>
                  <CheckCircle2
                    size={20}
                    className="inline align-text-bottom mr-1"
                  />{" "}
                  Hoàn thành hội thoại!
                </h3>
                <p className="m-0">
                  Thử đổi sang vai còn lại hoặc tắt Pinyin để luyện phản xạ tự
                  nhiên hơn.
                </p>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => resetChat(myRole === 1 ? 0 : 1)}
                  >
                    <RefreshCw size={16} />
                    Đổi sang Vai {myRole === 1 ? "A" : "B"}
                  </button>
                  <button
                    type="button"
                    className="btn outline"
                    onClick={() => resetChat(myRole)}
                  >
                    <RotateCcw size={16} />
                    Nói lại
                  </button>
                  {nextLesson && (
                    <Link
                      className="btn alt"
                      href={"/dialogues?lesson=" + nextLesson.slug}
                    >
                      Bài tiếp: {nextLesson.title} <ArrowRight size={16} />
                    </Link>
                  )}
                </div>
              </div>
            ) : isMyTurn && activeLine ? (
              <div className={styles.composer}>
                <div className="between">
                  <span className="eyebrow">
                    Đến lượt bạn · Câu {shown + 1}/{lines.length}
                  </span>
                  {shown > 0 && (
                    <button
                      type="button"
                      className="textlink"
                      aria-expanded={repeatAsked}
                      onClick={() => {
                        setRepeatAsked((v) => !v);
                        speak(
                          repeatAsked
                            ? lines[shown - 1].text
                            : "请再说一遍，好吗？",
                        );
                      }}
                    >
                      <Volume2 size={15} />
                      {repeatAsked ? "Nghe lại câu bạn thoại" : "Xin nhắc lại"}
                    </button>
                  )}
                </div>

                <p className={styles.promptVi}>
                  Hãy đáp ý: “{activeLine.translationVi}”
                </p>

                {repeatAsked && shown > 0 && (
                  <div className={styles.hintBox}>
                    <div className="between">
                      <div>
                        <strong lang="zh-Hans">请再说一遍，好吗？</strong>
                        <small className="block">
                          Qǐng zài shuō yí biàn, hǎo ma? — Bạn nói lại lần nữa
                          nhé?
                        </small>
                      </div>
                      <AudioButton
                        text={lines[shown - 1].text}
                        label="Nghe câu trước"
                      />
                    </div>
                  </div>
                )}

                {replyMode === "speak" ? (
                  <>
                    {hintOpen && (
                      <div className={styles.hintBox}>
                        <div className="between">
                          <div>
                            <div className={styles.zh} lang="zh-Hans">
                              {activeLine.text}
                            </div>
                            <div className={styles.pinyin}>
                              <TonePinyin pinyin={activeLine.pinyin} />
                            </div>
                          </div>
                          <AudioButton text={activeLine.text} />
                        </div>
                      </div>
                    )}

                    <div className={styles.actions}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => completeMyTurn(shown, false)}
                      >
                        {shown === lines.length - 1
                          ? "Đã nói · Hoàn thành"
                          : "Đã nói · Tiếp tục"}
                        <ArrowRight size={17} />
                      </button>
                      <button
                        type="button"
                        className="btn outline"
                        onClick={() => setHintOpen((v) => !v)}
                      >
                        {hintOpen ? <EyeOff size={16} /> : <Eye size={16} />}
                        {hintOpen ? "Ẩn gợi ý" : "Xem gợi ý"}
                      </button>
                      {!hintOpen && (
                        <button
                          type="button"
                          className="textlink"
                          onClick={() => speak(activeLine.text)}
                        >
                          <Volume2 size={16} />
                          Nghe mẫu
                        </button>
                      )}
                    </div>

                    <details className={styles.recorderDetails}>
                      <summary>
                        Thu âm & chấm phát âm câu này (Vosk cục bộ)
                      </summary>
                      <div className={styles.recorderInner}>
                        <Recorder
                          key={id + "-" + shown}
                          id={id + "-" + shown}
                          compact
                          target={activeLine}
                          source={{
                            kind: "line",
                            id: versionId,
                            position: shown,
                          }}
                          revealed={hintOpen}
                        />
                      </div>
                    </details>

                    <span className={styles.keys}>
                      Phím nhanh: Enter chuyển lượt · R nghe lại bạn thoại
                    </span>
                  </>
                ) : (
                  <>
                    <div
                      className={styles.choices}
                      role="group"
                      aria-label="Chọn câu trả lời phù hợp"
                    >
                      {choices.map((opt, idx) => {
                        const state =
                          correctText === opt.text
                            ? "correct"
                            : wrongText === opt.text
                              ? "wrong"
                              : undefined;
                        return (
                          <button
                            key={opt.text}
                            type="button"
                            className={styles.choice}
                            data-state={state}
                            onClick={() => pickChoice(opt)}
                          >
                            <span className={styles.choiceKey}>{idx + 1}</span>
                            <span className={styles.choiceBody}>
                              <span className={styles.choiceZh} lang="zh-Hans">
                                {opt.text}
                              </span>
                              {showPinyin && (
                                <small>
                                  <TonePinyin pinyin={opt.pinyin} />
                                </small>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {wrongText && (
                      <p role="status" className="m-0">
                        Chưa khớp ý cần đáp — nghe lại câu vừa chọn và thử đáp
                        án khác nhé.
                      </p>
                    )}
                    <span className={styles.keys}>
                      Phím nhanh: 1–3 chọn câu đáp · R nghe lại bạn thoại
                    </span>
                  </>
                )}
              </div>
            ) : (
              <div className={styles.actions}>
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => {
                    if (lines[shown]) {
                      setShown(shown + 1);
                      speak(lines[shown].text);
                    }
                  }}
                >
                  Nghe lượt tiếp của bạn thoại <ArrowRight size={16} />
                </button>
              </div>
            )}
          </section>
        </>
      ) : (
        <section
          className={styles.situationCard}
          aria-label="Luyện phản xạ theo tình huống thực tế"
        >
          <div
            className="rail"
            role="group"
            aria-label="Lọc tình huống theo nhóm"
          >
            {DIALOGUE_TRACKS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={sitTrack === key ? "active" : ""}
                aria-pressed={sitTrack === key}
                onClick={() => {
                  setSitTrack(key);
                  setSitIndex(0);
                  setSitRevealed(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {currentSit ? (
            <>
              <div className="between">
                <strong>
                  Tình huống {safeSitIndex + 1} / {filteredSituations.length}
                </strong>
                <span className="chip">
                  {TRACK_LABELS[currentSit.track] ?? currentSit.track} ·{" "}
                  {currentSit.lessonTitle}
                </span>
              </div>
              <Progress
                aria-label="Tiến độ tình huống"
                value={
                  (100 * (safeSitIndex + 1)) /
                  Math.max(1, filteredSituations.length)
                }
              />

              <p className={styles.sitTask}>{currentSit.task}</p>

              <div className="row">
                <span className="chip">
                  Từ khóa:{" "}
                  <strong lang="zh-Hans" className="ml-1">
                    {currentSit.term}
                  </strong>
                </span>
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => setSitRevealed((v) => !v)}
                >
                  {sitRevealed ? <EyeOff size={16} /> : <Eye size={16} />}
                  {sitRevealed ? "Ẩn khung câu" : "Xem khung câu & mẹo nói"}
                </button>
              </div>

              {sitRevealed && (
                <div className={styles.frameBox}>
                  <div className={styles.zh} lang="zh-Hans">
                    {currentSit.frame}
                  </div>
                  <div className={styles.pinyin}>
                    <TonePinyin pinyin={currentSit.pinyin} />
                  </div>
                  <p className="m-0">{currentSit.tip}</p>
                  {currentSit.sample && (
                    <div className={styles.sampleRow}>
                      <div>
                        <small className="block">Câu mẫu từ bài học</small>
                        <strong lang="zh-Hans">{currentSit.sample.text}</strong>
                        <p className={styles.vi}>
                          {currentSit.sample.translationVi}
                        </p>
                      </div>
                      <AudioButton text={currentSit.sample.text} />
                    </div>
                  )}
                </div>
              )}

              <details className={styles.recorderDetails}>
                <summary>Thu âm tự kiểm tra phản xạ nói</summary>
                <div className={styles.recorderInner}>
                  <Recorder
                    key={`sit-${currentSit.slug}-${currentSit.term}`}
                    id={`sit-${currentSit.slug}-${currentSit.term}`}
                    compact
                  />
                </div>
              </details>

              <div className={styles.sitNav}>
                <button
                  type="button"
                  className="btn outline"
                  onClick={() => {
                    setSitIndex(
                      (i) =>
                        (i - 1 + filteredSituations.length) %
                        filteredSituations.length,
                    );
                    setSitRevealed(false);
                  }}
                >
                  <ArrowLeft size={16} />
                  Trước
                </button>
                <button
                  type="button"
                  className="textlink"
                  aria-label="Chuyển sang tình huống ngẫu nhiên"
                  onClick={() => {
                    const next = (safeSitIndex + 7) % filteredSituations.length;
                    setSitIndex(next);
                    setSitRevealed(false);
                  }}
                >
                  <Shuffle size={15} />
                  Ngẫu nhiên
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setSitIndex((i) => (i + 1) % filteredSituations.length);
                    setSitRevealed(false);
                  }}
                >
                  Tiếp <ArrowRight size={16} />
                </button>
              </div>
              <span className={styles.keys}>
                Phím nhanh: Space mở khung câu · ←/→ đổi tình huống
              </span>
            </>
          ) : (
            <p>Chưa có tình huống trong nhóm này.</p>
          )}
        </section>
      )}
    </div>
  );
}
