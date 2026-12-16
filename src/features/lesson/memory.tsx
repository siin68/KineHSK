"use client";

import {
  useState,
  useRef,
  useEffect,
  useSyncExternalStore,
  Fragment,
} from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  ChevronLeft,
  Lightbulb,
  Headphones,
  MessageCircle,
  Check,
  RotateCcw,
  CalendarClock,
  EyeOff,
} from "lucide-react";
import { api, message } from "@/lib/client";
import { ThemeToggle } from "@/components/providers";
import { Recorder } from "@/features/work/practice";
import { MediaSettings, AudioButton } from "./audio";
import { Begin, Save } from "./actions";
import {
  groupsOf,
  type MemoryWord,
  type Rating,
  type RecallResult,
} from "./memory-model";
import {
  nextStep,
  restoreSession,
  start,
  type Session,
} from "./memory-session";
import styles from "./memory.module.css";
import coachStyles from "@/features/pronunciation/coach.module.css";

type Props = {
  userId: string;
  versionId: string;
  lessonId: string;
  slug: string;
  title: string;
  words: MemoryWord[];
  prefs: {
    audioRate: number;
    voice: string;
    showPinyin: boolean;
    fontSize: number;
    timezone: string;
  };
};
const steps = ["Nghe mẫu", "Nhớ từ", "Nói câu", "Vận dụng"];
const stages = ["listen", "recall", "speak", "use", "done"];
const feedback = {
  correct: "Đúng từ rồi! Đọc lại cả câu nhé.",
  tone: "Đúng âm, cần sửa thanh điệu. Nghe lại rồi nhắc theo.",
  wrong: "Chưa khớp từ của bài. Hãy nghe và đọc lại câu này.",
  skip: "Cùng nhớ lại từ này trong câu nhé.",
};
const noSubscription = () => () => {};
export function MemoryPractice(props: Props) {
  const ready = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  return ready ? (
    <Practice {...props} />
  ) : (
    <main className="focus">
      <p role="status">Đang mở lượt học…</p>
    </main>
  );
}

function Model({
  word,
  speech = false,
  show,
}: {
  word: MemoryWord;
  speech?: boolean;
  show: boolean;
}) {
  const phrase = speech ? word.speech : word.sample;
  return (
    <div className={styles.model}>
      <div lang="zh" className={styles.sentence}>
        {phrase.text.split(word.hanzi).map((part, i) => (
          <Fragment key={i}>
            {i > 0 && <mark>{word.hanzi}</mark>}
            {part}
          </Fragment>
        ))}
      </div>
      {show && <strong>{phrase.pinyin}</strong>}
      {!speech && <p>{phrase.translationVi}</p>}
      <AudioButton full text={phrase.text} />
    </div>
  );
}

function Practice({
  versionId,
  userId,
  lessonId,
  title,
  slug,
  words,
  prefs,
}: Props) {
  const groups = groupsOf(words);
  const key = "kine-memory-" + userId + "-" + versionId;
  const [s, set] = useState(() => {
    let raw = null;
    try {
      raw = sessionStorage.getItem(key);
    } catch {}
    return restoreSession(raw, groups);
  });
  const [guess, type] = useState(""),
    [busy, wait] = useState(false),
    [error, err] = useState("");
  const [pinyin, show] = useState(prefs.showPinyin);
  const [covered, cover] = useState(false);
  const [temporary, warn] = useState(false);
  const query = useQueryClient();
  const request = useRef({ body: "", id: "" });
  const heading = useRef<HTMLHeadingElement>(null);
  const group = groups[s.group].filter((w) => s.ids.includes(w.id));
  const word = group[s.index],
    row = s.answers[word.id];
  const last = s.index === group.length - 1;
  const stage = stages.indexOf(s.stage);
  const finished = s.stage === "done" && !groups[s.group + 1];
  const restart = finished ? 0 : s.group;
  const turn = s.group + "-" + s.stage + "-" + word.id;
  const target = group.find((w) => w.prompt) ?? group[0];
  const errors = group.filter(
    (w) =>
      s.answers[w.id]?.result !== "correct" || s.answers[w.id]?.rating !== 3,
  );
  const recalls = group.filter(
    (w) => s.answers[w.id]?.result === "correct",
  ).length;
  const spoken = group.filter((w) => s.answers[w.id]?.rating === 3).length;
  const earliest = group
    .map((w) => s.answers[w.id]?.dueAt)
    .filter((d): d is string => !!d)
    .sort()[0];
  useEffect(() => {
    if (
      s.stage === "recall" &&
      !row &&
      window.matchMedia("(pointer:fine)").matches
    ) {
      document.getElementById("missing-word")?.focus({ preventScroll: true });
    } else heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [turn, s.stage, row]);
  function save(next: Session) {
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
    set(next);
    err("");
    type("");
    cover(false);
  }
  async function submit(
    answer:
      | { action: "recall"; guess: string | null }
      | { action: "speak"; rating: Rating },
  ) {
    if (busy) return;
    const data = {
      versionId,
      senseId: word.id,
      ...answer,
      ...(answer.action === "speak"
        ? { hint: s.hint, recallId: row.recallId }
        : {}),
    };
    const body = JSON.stringify(data);
    if (request.current.body !== body)
      request.current = { body, id: crypto.randomUUID() };
    const payload = { ...data, requestId: request.current.id };
    wait(true);
    err("");
    try {
      if (answer.action === "recall") {
        const result = await api<{ result: RecallResult; recallId: string }>(
          "me/memory",
          payload,
        );
        save({ ...s, answers: { ...s.answers, [word.id]: result } });
      } else {
        const { dueAt, rating } = await api<{ dueAt: string; rating: Rating }>(
          "me/memory",
          payload,
        );
        save(
          nextStep({
            ...s,
            answers: { ...s.answers, [word.id]: { ...row, rating, dueAt } },
          }),
        );
        void query.invalidateQueries({ queryKey: [userId, "due"] });
      }
      request.current = { body: "", id: "" };
    } catch (e) {
      err(message(e));
    } finally {
      wait(false);
    }
  }
  function next(label: string) {
    return (
      <button className={"btn " + styles.cta} onClick={() => save(nextStep(s))}>
        {label}
        <ArrowRight size={19} />
      </button>
    );
  }
  return (
    <MediaSettings.Provider value={prefs}>
      <main
        className={"focus " + styles.page}
        style={{ "--zh": prefs.fontSize + "px" } as React.CSSProperties}
      >
        <header>
          <Link className="textlink" href={"/learn/" + slug}>
            <ChevronLeft size={18} />
            Bài học
          </Link>
          <span className={styles.title}>{title}</span>
          <ThemeToggle />
        </header>
        <div className="between">
          <h1 tabIndex={-1} ref={heading}>
            Nhớ từ, nói câu
            <span className="sr-only">
              {" "}
              · {steps[stage] ?? "Kết quả"} {stage < 3 && s.index + 1}
            </span>
          </h1>
          <span className={styles.group}>
            Nhóm {s.group + 1}/{groups.length}
          </span>
        </div>
        <ol className={styles.steps} aria-label="Các bước luyện tập">
          {steps.map((label, i) => (
            <li
              key={label}
              aria-current={stage === i ? "step" : undefined}
              data-past={stage > i}
            >
              <span>{stage > i ? <Check size={15} /> : i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        <section className={"panel " + styles.card} key={turn}>
          {stage < 3 && (
            <div className="between">
              <span className={styles.tag}>
                {s.stage === "listen" ? (
                  <Headphones size={17} />
                ) : s.stage === "speak" ? (
                  <MessageCircle size={17} />
                ) : (
                  <Lightbulb size={17} />
                )}
                {
                  ["Nghe và nhắc lại", "Điền từ còn thiếu", "Nói trọn câu"][
                    stage
                  ]
                }{" "}
                · {s.index + 1}/{group.length}
              </span>
              {s.stage === "listen" && <Save id={word.id} />}
              {(s.stage === "listen" ||
                (row &&
                  (s.stage === "recall" || (s.revealed && !covered)))) && (
                <button
                  className="textlink"
                  aria-pressed={pinyin}
                  onClick={() => show(!pinyin)}
                >
                  {pinyin ? "Ẩn" : "Hiện"} Pinyin
                </button>
              )}
            </div>
          )}
          {s.stage === "listen" && (
            <>
              <div className={"banner " + styles.word}>
                <div className="row">
                  <b className="han" lang="zh">
                    {word.hanzi}
                  </b>
                  <AudioButton text={word.hanzi} />
                </div>
                <div>
                  {pinyin && <strong>{word.pinyin} · </strong>}
                  {word.meaning}
                </div>
              </div>
              <Model word={word} show={pinyin} />
              <details className={coachStyles.practice}>
                <summary>Luyện phát âm từ này</summary>
                <Recorder
                  compact
                  id={word.id}
                  target={{ text: word.hanzi, pinyin: word.pinyin }}
                  source={{ kind: "word", id: word.id }}
                />
              </details>
              {next(last ? "Bắt đầu nhớ từ" : "Từ tiếp theo")}
            </>
          )}
          {s.stage === "recall" &&
            (!row ? (
              <form
                className={styles.form}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (guess.trim())
                    void submit({ action: "recall", guess: guess.trim() });
                }}
              >
                <div className={styles.question}>
                  <div lang="zh" className={styles.sentence}>
                    {word.sample.text.replaceAll(word.hanzi, "＿＿")}
                  </div>
                  <p>{word.sample.translationVi}</p>
                </div>
                <div>
                  <label htmlFor="missing-word">
                    Từ có nghĩa là <b>“{word.meaning}”</b>
                  </label>
                  <input
                    id="missing-word"
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    maxLength={96}
                    value={guess}
                    disabled={busy}
                    onChange={(e) => type(e.target.value)}
                    placeholder="Pinyin hoặc chữ Hán"
                    aria-describedby="latin"
                  />
                  <small id="latin">
                    Gõ liền không dấu cũng được. Dùng v thay cho ü.
                  </small>
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className="btn outline"
                    disabled={busy}
                    onClick={() =>
                      void submit({ action: "recall", guess: null })
                    }
                  >
                    Chưa nhớ
                  </button>
                  <button
                    className="btn"
                    type="submit"
                    disabled={busy || !guess.trim()}
                  >
                    Kiểm tra
                    <ArrowRight size={18} />
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div
                  className={styles.feedback}
                  data-ok={row.result === "correct"}
                  role="status"
                >
                  <b>{feedback[row.result]}</b>
                  <div className="row">
                    <b lang="zh">{word.hanzi}</b>
                    {word.pinyin} · {word.meaning}
                    <AudioButton text={word.hanzi} />
                  </div>
                </div>
                <Model word={word} show={pinyin} />
                {next(last ? "Bắt đầu nói câu" : "Câu tiếp theo")}
              </>
            ))}
          {s.stage === "speak" && (
            <>
              <div className={styles.question}>
                <h2>{word.speech.translationVi}</h2>
                <p>
                  Hãy nói bằng tiếng Trung với từ mang nghĩa “{word.meaning}”.
                </p>
                {!s.revealed &&
                  (s.hint ? (
                    <div className="row">
                      <b lang="zh">{word.hanzi}</b> {word.pinyin}{" "}
                      <AudioButton text={word.hanzi} />
                    </div>
                  ) : (
                    <button
                      className="textlink"
                      onClick={() => save({ ...s, hint: true })}
                    >
                      <Lightbulb size={17} />
                      Gợi ý từ
                    </button>
                  ))}
              </div>
              <Recorder
                compact
                id={word.id}
                target={word.speech}
                source={{ kind: "example", id: word.id }}
                revealed={s.revealed && !covered}
              />
              {!s.revealed ? (
                <button
                  className={"btn " + styles.cta}
                  onClick={() => save({ ...s, revealed: true })}
                >
                  Đối chiếu câu mẫu
                  <ArrowRight size={18} />
                </button>
              ) : (
                <>
                  {!covered && <Model word={word} speech show={pinyin} />}
                  <button className="textlink" onClick={() => cover(!covered)}>
                    <EyeOff size={17} />
                    {covered ? "Xem lại mẫu" : "Che mẫu, nói lại"}
                  </button>
                  <div className={styles.grade}>
                    <h3>Trước khi xem mẫu, bạn đã nói được chưa?</h3>
                    <small>
                      Tự đánh giá để lên lịch ôn. Cách nói khác đúng ý và có
                      dùng từ vừa học cũng được.
                    </small>
                    <div className={styles.actions}>
                      {(
                        ["Chưa nói được", "Cần gợi ý", "Tự nói được"] as const
                      ).map((label, i) =>
                        s.hint && i === 2 ? null : (
                          <button
                            key={label}
                            className={i === 2 ? "btn" : "btn outline"}
                            disabled={busy}
                            onClick={() =>
                              void submit({
                                action: "speak",
                                rating: (i + 1) as Rating,
                              })
                            }
                          >
                            {label}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
          {s.stage === "use" && (
            <>
              <span className={styles.tag}>
                <MessageCircle size={18} />
                Đến lượt bạn
              </span>
              <div className={styles.question}>
                <h2>
                  {target.prompt?.task ??
                    "Hãy đặt một câu về chính bạn với từ vừa học."}
                </h2>
                <p>Thử dùng từ mang nghĩa “{target.meaning}”.</p>
                <button
                  className="textlink"
                  onClick={() => save({ ...s, hint: !s.hint })}
                >
                  <Lightbulb size={17} />
                  {s.hint ? "Ẩn từ" : "Gợi ý từ"}
                </button>
                {s.hint && (
                  <div className="row">
                    <b lang="zh">{target.hanzi}</b>
                    {target.pinyin}
                    <AudioButton text={target.hanzi} />
                  </div>
                )}
              </div>
              <Recorder compact id={"use-" + target.id} />
              <small>
                Đây là câu tự đặt. Bạn có thể diễn đạt theo nhiều cách nên phần
                này chỉ ghi âm để tự nghe lại.
              </small>
              {target.prompt && (
                <details className={styles.example}>
                  <summary>Gợi ý cách đặt câu</summary>
                  <div className={styles.frame}>
                    <div lang="zh" className={styles.sentence}>
                      {target.prompt.frame}
                    </div>
                    <strong>{target.prompt.pinyin}</strong>
                    <p>{target.prompt.tip}</p>
                    <small>
                      Thử nói một lần theo khung rồi đóng gợi ý và nói lại.
                    </small>
                  </div>
                </details>
              )}
              <details className={styles.example}>
                <summary>Xem lại ví dụ trong bài</summary>
                <Model word={target} show={pinyin} />
              </details>
              <p>
                Nghe lại hoặc tự kiểm tra. Bạn đã dùng từ vừa học và nói đúng
                điều mình muốn chưa?
              </p>
              <button
                className={"btn " + styles.cta}
                onClick={() => save({ ...s, stage: "done" })}
              >
                Xem kết quả nhóm
                <ArrowRight size={18} />
              </button>
            </>
          )}
          {s.stage === "done" && (
            <>
              <div>
                <span className={styles.tag}>
                  <Check size={18} />
                  Xong nhóm {s.group + 1}
                </span>
                <h2 className="mt-3">
                  {errors.length
                    ? "Luyện thêm " + errors.length + " từ để nói trôi chảy hơn"
                    : "Bạn đã tự nhớ và nói được cả nhóm!"}
                </h2>
              </div>
              <div className={styles.scores}>
                <div>
                  <b>
                    {recalls}/{group.length}
                  </b>
                  Điền từ đúng
                </div>
                <div>
                  <b>
                    {spoken}/{group.length}
                  </b>
                  Tự nói được <small>(tự đánh giá)</small>
                </div>
              </div>
              {!!errors.length && (
                <div className="row">
                  {errors.map((w) => (
                    <span className={styles.tag} key={w.id}>
                      <b lang="zh">{w.hanzi}</b>
                      {w.pinyin}
                    </span>
                  ))}
                </div>
              )}
              {earliest && (
                <div className={styles.due}>
                  <CalendarClock size={21} />
                  <div>
                    <b>
                      Ôn câu sớm nhất lúc{" "}
                      {new Date(earliest).toLocaleString("vi-VN", {
                        timeZone: prefs.timezone,
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                      })}
                    </b>
                    <p>
                      Vào{" "}
                      <Link href="/review" className="underline">
                        Ôn tập
                      </Link>{" "}
                      khi đến hạn để thử nói lại từ trí nhớ.
                    </p>
                  </div>
                </div>
              )}
              <div className="row">
                {!!errors.length && (
                  <button
                    className="btn outline"
                    onClick={() => save(start(s.group, errors))}
                  >
                    <RotateCcw size={17} />
                    Ôn lại từ khó
                  </button>
                )}
                {groups[s.group + 1] ? (
                  <button
                    className="btn"
                    onClick={() =>
                      save(start(s.group + 1, groups[s.group + 1]))
                    }
                  >
                    Học nhóm tiếp
                    <ArrowRight size={18} />
                  </button>
                ) : (
                  <Begin lessonId={lessonId} label="Làm bài tập" />
                )}
              </div>
            </>
          )}
          {error && (
            <p role="alert">{error} Hãy thử lại hoặc mở lại bài học.</p>
          )}
        </section>
        <div className="between">
          <small>
            {temporary
              ? "Trình duyệt không lưu được vị trí trong bài."
              : "Bạn có thể quay lại học tiếp trong thẻ trình duyệt này."}
          </small>
          <button
            className="textlink"
            disabled={busy}
            onClick={() => save(start(restart, groups[restart]))}
          >
            <RotateCcw size={16} />
            {finished ? "Học lại từ đầu" : "Học lại nhóm"}
          </button>
        </div>
      </main>
    </MediaSettings.Provider>
  );
}
