"use client";
import Link from "next/link";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  CornerDownLeft,
  Flame,
  Gamepad2,
  Keyboard,
  Music2,
  Music4,
  NotebookPen,
  Play,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/providers";
import { AudioButton, MediaSettings } from "@/features/lesson/audio";
import { api, message } from "@/lib/client";
import type {
  GameCommand,
  GameView,
  Lobby,
  starter,
} from "@/server/services/pinyin";
import { durations, latinKeys, type Duration } from "./rules";
import { Lantern } from "./lantern";
import { KeyboardControls, useLatinPad } from "./keyboard";
import { useChime } from "./chime";
import { RetryTyping } from "./selection";

const endpoint = "me/pinyin";
type Pack = Awaited<ReturnType<typeof starter>>;
const feedback = {
  correct: "Chính xác",
  tone: "Xem lại thanh",
  wrong: "Chưa đúng",
  skip: "Đã bỏ qua",
};
const secondsLabel = (ms: number) => Math.ceil(ms / 1000);
function record(rows: Lobby["records"], seconds: number, tones: boolean) {
  return (
    rows.find((r) => r.seconds === seconds && r.tones === tones)?.score ?? 0
  );
}

function TypingExample({ tones = false }: { tones?: boolean }) {
  return (
    <div className="game-example" aria-live="polite">
      <span>xin chào</span>
      <ArrowRight />
      <bdi>{tones ? "ni3hao3" : "nihao"}</bdi>
      <ArrowRight />
      <b lang="zh">你好</b>
    </div>
  );
}

function Instructions() {
  const help = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="icon game-guide"
        aria-label="Cách chơi"
        onClick={() => help.current?.showModal()}
      >
        <CircleHelp />
        <span>Cách chơi</span>
      </button>
      <dialog className="game-help" ref={help} aria-label="Cách chơi">
        <div className="between">
          <h2>Cách chơi</h2>
          <button
            className="icon"
            aria-label="Đóng"
            onClick={() => help.current?.close()}
          >
            <X />
          </button>
        </div>
        <ol>
          <li>
            Đọc nghĩa tiếng Việt và số âm tiết. Gõ Pinyin rồi nhấn Enter hoặc
            chạm <b>Gửi</b> để mở chữ Hán.
          </li>
          <li>
            Chỉ cần bàn phím Latin. Với “xin chào”, gõ <b>nihao</b> hoặc{" "}
            <b>ni hao</b>. Với ü, dùng phím <b>v</b>, ví dụ gõ <b>nv</b> cho nǚ.
          </li>
          <li>
            Muốn luyện thanh điệu, chọn “Thêm số thanh” rồi gõ <b>ni3hao3</b>.
            Thanh nhẹ có thể ghi 5 hoặc để trống. Nếu máy tự thêm dấu tiếng
            Việt, chọn <b>Bàn phím Latin</b> trong trò chơi.
          </li>
          <li>
            Đúng được 10 điểm. Mỗi từ đúng liên tiếp cộng thêm 2 điểm, tối đa 20
            điểm một từ. Sai hoặc bỏ qua sẽ ngắt chuỗi.
          </li>
          <li>
            Mỗi từ xuất hiện một lần. Hết giờ hoặc hết từ sẽ kết thúc lượt. Đồng
            hồ vẫn chạy khi bạn rời trang.
          </li>
        </ol>
        <button className="btn" onClick={() => help.current?.close()}>
          Đã hiểu
        </button>
      </dialog>
    </>
  );
}

function Results({
  round,
  high,
  again,
  home,
  busy,
  pending,
}: {
  round: GameView;
  high: number;
  again: () => void;
  home: () => void;
  busy: boolean;
  pending: boolean;
}) {
  const [missed, setMissed] = useState(false);
  const rows = round.answers.filter((a) => !missed || a.status !== "correct");
  const retry = round.answers.filter(
    (a) => a.status !== "correct" || a.practice === "still-tone",
  );
  const cleared = round.answers.filter((a) => a.practice === "cleared").length;
  return (
    <section className="festival-panel game-result">
      <div className="game-kicker">
        <Trophy size={18} />
        {round.version === round.total ? "Đã mở hết từ" : "Hết giờ"}
      </div>
      <h1>{round.score} điểm</h1>
      <p>
        {round.score > high
          ? "Kỷ lục mới!"
          : "Kỷ lục cá nhân · " + high + " điểm"}
      </p>
      <div className="game-stats">
        <div>
          <b>
            {round.correct}/{round.version}
          </b>
          <small>Trả lời đúng</small>
        </div>
        <div>
          <b>{round.best}</b>
          <small>Chuỗi dài nhất</small>
        </div>
        <div>
          <b>{round.total - round.version}</b>
          <small>Chưa kịp gõ</small>
        </div>
      </div>
      {(retry.length > 0 || cleared > 0) && (
        <div className="typing-recap">
          <div>
            <Link href="/notebook?tab=typing">
              <NotebookPen size={17} /> Sổ tay · Gõ lại{" "}
              <ChevronRight size={16} />
            </Link>
            {retry.length > 0 && <p>Đã lưu {retry.length} từ cần gõ lại.</p>}
            {cleared > 0 && <p>Đã sửa {cleared} từ trong ván này.</p>}
          </div>
          {retry.length > 0 && (
            <RetryTyping ids={retry.map((a) => a.id)} disabled={busy} />
          )}
        </div>
      )}
      <div className="result-actions">
        <button className="btn outline" disabled={busy} onClick={home}>
          {pending ? "Chơi bộ đã chọn" : "Đổi chế độ"}
        </button>
        <button className="btn play-now" disabled={busy} onClick={again}>
          <RotateCcw />
          Chơi lại
        </button>
      </div>
      {round.setId && (
        <Link className="textlink" href={"/notebook?play=" + round.setId}>
          <NotebookPen size={17} /> Chọn lại từ trong Sổ tay
        </Link>
      )}
      {round.version > 0 && (
        <>
          <div className="between game-filter">
            <h2>Xem lại từ</h2>
            <label>
              <input
                type="checkbox"
                checked={missed}
                onChange={(e) => setMissed(e.target.checked)}
              />
              Sai và bỏ qua ({round.version - round.correct})
            </label>
          </div>
          {!rows.length && <p>Bạn đã gõ đúng tất cả các từ đã mở.</p>}
          {rows.map((a) => (
            <div className="game-answer" key={a.id}>
              {a.characterOnly ? (
                <div>
                  <b lang="zh">{a.hanzi}</b> <strong>{a.pinyin}</strong>
                  <p>
                    Gõ <bdi>{a.keys}</bdi>
                  </p>
                </div>
              ) : (
                <Link href={"/words/" + a.id}>
                  <b lang="zh">{a.hanzi}</b> <strong>{a.pinyin}</strong>
                  <p>
                    {a.meaning} · Gõ <bdi>{a.keys}</bdi>
                  </p>
                </Link>
              )}
              <small className={a.points ? "hit" : "miss"}>
                {a.practice === "still-tone"
                  ? "Cần gõ đúng thanh"
                  : a.points
                    ? "+" + a.points
                    : feedback[a.status]}
              </small>
              <AudioButton text={a.hanzi} />
            </div>
          ))}
        </>
      )}
    </section>
  );
}

export function LanternGame({
  initial,
  media,
}: {
  initial: Lobby;
  media: React.ContextType<typeof MediaSettings>;
}) {
  const [lobby, setLobby] = useState(initial);
  const recent = initial.recent;
  const [chosen, choose] = useState(initial.selection);
  const [seconds, setSeconds] = useState<Duration>(recent?.seconds ?? 60);
  const [tones, setTones] = useState(
    recent?.prompt ? recent.tones : initial.toneCount > 0,
  );
  const [round, showRound] = useState<GameView | null>(
    recent?.prompt ? recent : null,
  );
  const [pack, setPack] = useState<Pack | null>(null);
  const [page, setPage] = useState(0);
  const [guess, setGuess] = useState("");
  const [remaining, setRemaining] = useState(round?.remaining ?? 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState<(() => Promise<void>) | null>(null);
  const running = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const pad = useLatinPad();
  const { sound, toggle, play } = useChime();
  const high = record(lobby.records, seconds, tones);
  const current = pack?.cards[page];
  const prior = round?.last;
  const waiting = !!chosen && !!round && round.setId !== chosen.id;
  const editSet = "/notebook?play=" + (chosen?.id ?? round?.setId ?? "choose");

  async function run(work: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError("");
    setRetry(null);
    try {
      await work();
    } catch (e) {
      setRetry(() => work);
      setError(message(e));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  function display(next: GameView) {
    showRound(next);
    setRemaining(next.remaining);
    setSeconds(next.seconds);
    setTones(next.tones);
    setGuess("");
    if (!next.prompt) window.scrollTo({ top: 0 });
  }

  // Re-check server time on a resumed round, after a background tab and at zero.
  useEffect(() => {
    if (!round?.prompt) return;
    let active = true,
      checking = false,
      failed = false;
    const limit = performance.now() + round.remaining;
    async function sync() {
      if (checking || running.current || !active || failed) return;
      checking = true;
      try {
        const next = await api<GameView>(endpoint + "/" + round!.id);
        if (active && !running.current) {
          setError("");
          setRetry(null);
          if (next.version !== round!.version || !next.prompt) {
            setGuess("");
          }
          showRound(next);
          setRemaining(next.remaining);
        }
      } catch (e) {
        if (active && !running.current) {
          failed = true;
          setError(message(e));
        }
      } finally {
        checking = false;
      }
    }
    const visible = () => {
      if (!document.hidden) {
        failed = false;
        void sync();
      }
    };
    const tick = () => {
      const left = Math.max(0, limit - performance.now());
      setRemaining(left);
      if (!left) void sync();
    };
    const timer = window.setInterval(tick, 100);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("online", visible);
    if (round === initial.recent) void sync();
    if (window.matchMedia("(pointer:fine)").matches)
      input.current?.focus({ preventScroll: true });
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("online", visible);
    };
  }, [round, initial.recent]);

  function start() {
    const setId = round ? round.setId : chosen?.id;
    const config = {
      action: "start",
      ...(setId ? { setId } : {}),
      seconds,
      tones,
      requestId: crypto.randomUUID(),
    } satisfies GameCommand;
    void run(async () => {
      const next = await api<GameView>(endpoint, config);
      if (round) saveResult(round);
      display(next);
      play([392, 523, 659]);
      window.scrollTo({ top: 0 });
    });
  }
  function saveResult(result: GameView) {
    setLobby((prev) => ({
      ...prev,
      recent: result,
      records: [
        {
          seconds: result.seconds,
          tones: result.tones,
          score: Math.max(
            record(prev.records, result.seconds, result.tones),
            result.score,
          ),
        },
        ...prev.records.filter(
          (r) => r.seconds !== result.seconds || r.tones !== result.tones,
        ),
      ],
    }));
  }
  function answer(value: string | null) {
    if (!round?.prompt || !remaining || busy || error) return;
    const cmd = {
      action: "answer",
      requestId: crypto.randomUUID(),
      roundId: round.id,
      expectedVersion: round.version,
      guess: value,
    } satisfies GameCommand;
    input.current?.focus({ preventScroll: true });
    void run(async () => {
      const next = await api<GameView>(endpoint, cmd);
      if (next.version > round.version) {
        if (next.last?.points) play([523, 659, 784, 1047]);
        else play([330, 262]);
      }
      display(next);
    });
  }
  function study() {
    void run(async () => {
      setPack(await api<Pack>(endpoint + "/starter"));
      setPage(0);
    });
  }
  function confirmCard() {
    if (!pack) return;
    if (page < pack.cards.length - 1) {
      setPage(page + 1);
      return;
    }
    const cmd = {
      action: "study",
      requestId: crypto.randomUUID(),
      versionId: pack.versionId,
      ids: pack.cards.map((c) => c.id),
    } satisfies GameCommand;
    void run(async () => {
      await api(endpoint, cmd);
      setLobby(await api<Lobby>(endpoint));
      setPack(null);
      play([659, 784]);
    });
  }

  return (
    <MediaSettings.Provider value={media}>
      <header className="night-bar">
        <Link
          href={
            chosen || round?.setId || initial.invalidSelection
              ? "/notebook"
              : "/dashboard"
          }
        >
          <ArrowLeft size={19} />
          {chosen || round?.setId || initial.invalidSelection
            ? "Sổ tay"
            : "Phòng học"}
        </Link>
        <div className="row">
          {round?.prompt && (
            <span className="timer-note">Giờ vẫn chạy khi thoát</span>
          )}
          <button
            className="icon game-sound"
            aria-label={sound ? "Tắt âm hiệu trò chơi" : "Bật âm hiệu trò chơi"}
            title="Âm hiệu trò chơi · Nút loa trên thẻ phát âm riêng"
            aria-pressed={sound}
            onClick={() =>
              void toggle().catch(() =>
                toast.error("Thiết bị chưa hỗ trợ âm thanh."),
              )
            }
          >
            {sound ? <Music4 /> : <Music2 />}
            <span>Âm hiệu</span>
          </button>
          <ThemeToggle />
          <Instructions />
        </div>
      </header>
      <div className="playfield">
        {waiting && round?.prompt && (
          <div className="game-error" role="status">
            Ván trước vẫn đang chạy. Chơi xong để mở bộ {chosen.count} từ đã
            chọn.
          </div>
        )}
        {error && (
          <div role="alert" className="game-error">
            <span>{error}</span>
            {retry && (
              <button className="textlink" onClick={() => void run(retry)}>
                Thử lại
              </button>
            )}
            <button className="textlink" onClick={() => location.reload()}>
              Tải lại
            </button>
          </div>
        )}
        {round ? (
          round.prompt ? (
            <section className="live-game" data-pad={pad.enabled}>
              <h1 className="sr-only">Thắp đèn Pinyin</h1>
              <div className="score-bar">
                <div>
                  <Trophy />
                  <b>{round.score}</b>
                  <span>điểm</span>
                </div>
                <div
                  className={remaining <= 10000 ? "urgent" : ""}
                  role="timer"
                >
                  <Clock3 />
                  <b>{secondsLabel(remaining)}s</b>
                </div>
                <div>
                  <Flame />
                  <b>{round.streak}</b>
                  <span>liên tiếp</span>
                </div>
                <div className="time-track">
                  <div
                    style={{
                      transform:
                        "scaleX(" +
                        Math.min(1, remaining / (seconds * 1000)) +
                        ")",
                    }}
                  />
                </div>
              </div>
              <div className="light-stage" key={round.version}>
                <Lantern text="?" />
                {prior && (
                  <div className={prior.points ? "released" : "missed"}>
                    <Lantern text={prior.hanzi} />
                  </div>
                )}
              </div>
              <div className="festival-panel live-panel">
                <div
                  className="game-question"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <div className="game-kicker">
                    <span>
                      Từ {round.version + 1}/{round.total}
                    </span>
                    <span>
                      {round.prompt.characterOnly
                        ? "Nhìn chữ"
                        : round.prompt.syllables + " âm tiết"}
                    </span>
                  </div>
                  <h2 lang={round.prompt.characterOnly ? "zh" : undefined}>
                    {round.prompt.meaning}
                  </h2>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (guess.trim()) answer(guess.trim());
                  }}
                >
                  <input
                    type="text"
                    lang="en"
                    inputMode={pad.enabled ? "none" : "text"}
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    aria-label="Gõ Pinyin"
                    ref={input}
                    maxLength={96}
                    disabled={!!error}
                    readOnly={!remaining}
                    value={guess}
                    onChange={(e) => {
                      if (!busy) setGuess(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.nativeEvent.isComposing && e.key === "Enter")
                        e.preventDefault();
                    }}
                    placeholder={
                      tones ? "Pinyin + số thanh" : "Pinyin không dấu"
                    }
                  />
                  <button
                    className="btn play-now"
                    onMouseDown={(e) => e.preventDefault()}
                    disabled={!!error || busy || !remaining || !guess.trim()}
                  >
                    Gửi <CornerDownLeft />
                  </button>
                </form>
                <div className="latest" role="status">
                  {prior ? (
                    <div key={round.version} className="last-word">
                      <span className={prior.points ? "hit" : "miss"}>
                        {prior.points
                          ? "+" + prior.points + " điểm"
                          : feedback[prior.status]}
                      </span>
                      <b lang="zh">{prior.hanzi}</b>
                      <span>{prior.pinyin}</span>
                      <small>
                        {prior.practice === "still-tone"
                          ? "Gõ cả thanh · " + prior.keys
                          : prior.points
                            ? prior.meaning
                            : "Gõ " + prior.keys}
                      </small>
                    </div>
                  ) : (
                    <small>
                      {pad.enabled ? "Chạm Gửi" : "Nhấn Enter"} để mở chữ Hán ·
                      Gõ v thay ü
                    </small>
                  )}
                </div>
                <KeyboardControls
                  pad={pad}
                  input={input}
                  tones={tones}
                  disabled={!!error || busy || !remaining}
                  onChange={setGuess}
                  onSkip={() => answer(null)}
                />
              </div>
            </section>
          ) : (
            <Results
              round={round}
              pending={waiting}
              high={high}
              busy={busy}
              again={start}
              home={() => {
                saveResult(round);
                if (waiting) setTones(initial.toneCount > 0);
                if (!chosen && round.setId)
                  choose({ id: round.setId, count: round.total });
                showRound(null);
              }}
            />
          )
        ) : current && pack ? (
          <section className="festival-panel study-card">
            <div className="game-kicker">
              <BookOpen />
              Học nhanh{" "}
              <span>
                {page + 1}/{pack.cards.length}
              </span>
            </div>
            <div className="study-steps" aria-hidden="true">
              {pack.cards.map((card, index) => (
                <span key={card.id} className={index <= page ? "lit" : ""} />
              ))}
            </div>
            <div className="study-word" aria-live="polite" aria-atomic="true">
              <h1 lang="zh">{current.word.simplified}</h1>
              <strong>{current.pinyin}</strong>
              <p>{current.meaningVi}</p>
            </div>
            <AudioButton
              key={current.id}
              text={current.word.simplified}
              label="Nghe phát âm"
            />
            <div className="study-keys">
              <Keyboard />
              Gõ không dấu
              <bdi>{latinKeys(current.pinyin)}</bdi>
            </div>
            <div className="study-actions">
              <button
                type="button"
                className="btn outline"
                title={page > 0 ? "Từ trước" : "Quay lại"}
                aria-label={page > 0 ? "Từ trước" : "Quay lại"}
                disabled={busy}
                onClick={() => (page > 0 ? setPage(page - 1) : setPack(null))}
              >
                <ArrowLeft />
              </button>
              <button
                className="btn play-now"
                disabled={busy}
                onClick={confirmCard}
              >
                {page === pack.cards.length - 1 ? (
                  <>
                    Hoàn tất học nhanh <Check />
                  </>
                ) : (
                  <>
                    Đã học, từ tiếp theo <ArrowRight />
                  </>
                )}
              </button>
            </div>
          </section>
        ) : (
          <div className="game-intro">
            <div className="game-title">
              <Lantern text="好" />
              <div className="festival-label">
                <Gamepad2 size={19} /> KineHSK
              </div>
              <h1>
                Thắp đèn <em>Pinyin</em>
              </h1>
              <p>Đọc nghĩa tiếng Việt, gõ Pinyin để thắp sáng chữ Hán.</p>
            </div>
            <section className="festival-panel lobby">
              {initial.invalidSelection ? (
                <>
                  <h2>Không tìm thấy bộ từ</h2>
                  <p>Hãy mở Sổ tay và chọn từ trong hồ sơ đang sử dụng.</p>
                  <Link className="btn play-now" href="/notebook?play=choose">
                    Chọn từ trong Sổ tay
                  </Link>
                </>
              ) : chosen || lobby.count ? (
                <>
                  <div className="between game-meta">
                    <span>
                      {chosen ? <NotebookPen /> : <BookOpen />}
                      {chosen
                        ? chosen.count + " từ Sổ tay"
                        : lobby.count + " từ đã học"}
                    </span>
                    <span>
                      <Trophy />
                      Kỷ lục {high}
                    </span>
                  </div>
                  <fieldset>
                    <legend>Thời gian mỗi lượt</legend>
                    <div className="game-modes">
                      {durations.map((s) => (
                        <button
                          key={s}
                          aria-pressed={seconds === s}
                          onClick={() => setSeconds(s)}
                        >
                          {seconds === s && <Check aria-hidden="true" />}
                          {s} giây
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend>Cách gõ Pinyin</legend>
                    <div className="game-modes">
                      <button
                        aria-pressed={!tones}
                        onClick={() => setTones(false)}
                      >
                        {!tones && <Check aria-hidden="true" />}
                        Không dấu
                      </button>
                      <button
                        aria-pressed={tones}
                        onClick={() => setTones(true)}
                      >
                        {tones && <Check aria-hidden="true" />}
                        Thêm số thanh
                      </button>
                    </div>
                    <TypingExample tones={tones} />
                    {chosen && lobby.toneCount > 0 && (
                      <p className="tone-reminder">
                        {tones
                          ? lobby.toneCount +
                            " từ cần sửa thanh. Gõ số sau từng âm tiết."
                          : "Gõ không dấu vẫn được điểm. " +
                            lobby.toneCount +
                            " từ sai thanh sẽ tiếp tục nằm trong Sổ tay."}
                      </p>
                    )}
                  </fieldset>
                  <button
                    className="btn play-now"
                    disabled={busy}
                    onClick={start}
                  >
                    <Play fill="currentColor" />
                    {busy ? "Đang mở…" : "Bắt đầu chơi"}
                  </button>
                  {lobby.recent && !chosen && (
                    <button
                      className="textlink"
                      disabled={busy}
                      onClick={() => display(lobby.recent!)}
                    >
                      Xem lượt gần nhất <ChevronRight />
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h2>Học 5 từ đầu tiên</h2>
                  <p>
                    Nghe phát âm, xem cách gõ rồi chơi với chính những từ vừa
                    học.
                  </p>
                  <TypingExample />
                  <button
                    className="btn play-now"
                    disabled={busy}
                    onClick={study}
                  >
                    <BookOpen /> Học nhanh 5 từ <ArrowRight />
                  </button>
                  <Link className="textlink" href="/learn">
                    Chọn bài trong lộ trình <ChevronRight />
                  </Link>
                </>
              )}
              {!initial.invalidSelection && (
                <div className="notebook-links">
                  <Link className="textlink" href={editSet}>
                    <NotebookPen size={17} />
                    {chosen ? "Chọn lại từ" : "Chọn từ trong Sổ tay"}
                  </Link>
                  {chosen &&
                    (initial.selection ? (
                      <Link className="textlink" href="/games/pinyin">
                        Từ đã học
                      </Link>
                    ) : (
                      <button className="textlink" onClick={() => choose(null)}>
                        Từ đã học
                      </button>
                    ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </MediaSettings.Provider>
  );
}
