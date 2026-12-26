"use client";
import {
  useState,
  useRef,
  useEffect,
  useEffectEvent,
  useCallback,
  useSyncExternalStore,
} from "react";
import { create } from "zustand";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronsUp,
  Flag,
  Info,
  LoaderCircle,
  SkipForward,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import type { advanceLink } from "@/lib/stages";
import { api, ApiError, message } from "@/lib/client";
import { AudioButton } from "./audio";
import { WordCue } from "./word-cue";
import { TaskCard } from "./task-card";
import { AnswerReview, Explanation } from "./answer-review";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/providers";
import { local } from "./local";
import { Ordering } from "./sort";
import { Save } from "./actions";
import { labels, type Prompt, type Feedback, type Answer } from "./model";
import type { SessionView } from "@/server/services/attempts";

const useTemporary = create<{ busy: boolean; set: (busy: boolean) => void }>(
  (set) => ({ busy: false, set: (busy) => set({ busy }) }),
);
function subscribeFastFlow(cb: () => void) {
  window.addEventListener("kine-fast-flow", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("kine-fast-flow", cb);
    window.removeEventListener("storage", cb);
  };
}
function readFastFlow() {
  try {
    return localStorage.getItem("kine-fast-flow") === "1";
  } catch {
    return false;
  }
}
function toggleFastFlow(current: boolean) {
  try {
    localStorage.setItem("kine-fast-flow", current ? "0" : "1");
  } catch {}
  window.dispatchEvent(new Event("kine-fast-flow"));
}
function Input({
  q,
  value,
  change,
  onEnter,
}: {
  q: Prompt;
  value: string | string[];
  change: (a: string | string[]) => void;
  onEnter?: () => void;
}) {
  const list = Array.isArray(value) ? value : [];
  if (q.type === "typing")
    return (
      <input
        placeholder="Nhập chữ Hán"
        aria-label="Câu trả lời"
        value={value}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onEnter?.();
          }
        }}
      />
    );
  if (q.type === "order")
    return <Ordering options={q.options} value={list} change={change} />;
  if (q.type === "match")
    return (
      <div className="stack">
        {q.left.map((left, i) => (
          <label className="between" key={left.id}>
            {left.label}
            <select
              value={list[i] ?? ""}
              onChange={(e) => {
                const a = [...list];
                a[i] = e.target.value;
                change(a);
              }}
            >
              <option value="">Chọn nghĩa</option>
              {q.options.map((o) => (
                <option
                  key={o.id}
                  value={o.id}
                  disabled={list.includes(o.id) && list[i] !== o.id}
                >
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    );
  const choices =
    "options" in q
      ? q.options
      : [
          { id: "ok", label: "Tự làm được" },
          { id: "again", label: "Cần luyện thêm" },
        ];
  return (
    <div
      className="answers"
      data-short={choices.every((o) => o.label.length <= 12)}
    >
      {choices.map((o, i) => (
        <button
          key={o.id}
          className="option"
          aria-pressed={o.id === value}
          onClick={() => change(o.id)}
        >
          <span className="number">{String.fromCharCode(65 + i)}</span>
          <span lang={/\p{Script=Han}/u.test(o.label) ? "zh-Hans" : undefined}>
            {o.label}
          </span>
        </button>
      ))}
    </div>
  );
}
export function Player({
  data,
  userId,
  advance,
}: {
  data: SessionView;
  userId: string;
  advance?: ReturnType<typeof advanceLink>;
}) {
  const [items, update] = useState(data.items),
    [cursor, move] = useState(data.cursor),
    [flags, mark] = useState(data.flags);
  const item = items[cursor],
    q = item.prompt,
    exam = data.mode === "exam";
  const selected = item.selected;
  const [value, choose] = useState<string | string[]>(
    selected && "value" in selected ? selected.value : "",
  );
  const [failed, fail] = useState(""),
    [retrying, retry] = useState(false),
    [noAudio, setAudio] = useState(false),
    [conflict, setConflict] = useState(false);
  const fastFlow = useSyncExternalStore(
    subscribeFastFlow,
    readFastFlow,
    () => false,
  );
  const [remaining, time] = useState(
    Math.max(0, Math.ceil(((data.deadline ?? data.now) - data.now) / 1000)),
  );
  const { busy, set } = useTemporary(),
    router = useRouter(),
    heading = useRef<HTMLHeadingElement>(null);
  const base = "attempts/" + data.id;
  const deadline = useRef<number | null>(null);
  const requestId = useRef(""),
    finishId = useRef(""),
    sent = useRef(false);
  const feedback = retrying ? undefined : item.feedback;
  const valid =
    q.type === "match" || q.type === "order"
      ? Array.isArray(value) &&
        value.filter(Boolean).length === q.options.length
      : typeof value === "string" && !!value.trim();
  const draftKey = "kine-draft-" + userId + "-" + data.id + "-" + item.id;
  const saved =
    !!selected &&
    ("value" in selected
      ? JSON.stringify(selected.value) === JSON.stringify(value)
      : !value);
  const exit =
    data.examId === "placement"
      ? "/onboarding"
      : data.examId
        ? "/exams"
        : "/learn/" + data.slug;
  const finish = useCallback(
    async (auto = false) => {
      if (sent.current) return;
      if (
        !auto &&
        exam &&
        items.some((i) => !i.answered) &&
        !confirm("Bạn còn câu chưa trả lời. Nộp bài ngay?")
      )
        return;
      sent.current = true;
      set(true);
      fail("");
      try {
        finishId.current ||= crypto.randomUUID();
        await api(base + "/submit", { requestId: finishId.current });
        try {
          for (const i of items)
            sessionStorage.removeItem(
              "kine-draft-" + userId + "-" + data.id + "-" + i.id,
            );
        } catch {}
        router.replace("/session/" + data.id + "/result");
      } catch (e) {
        sent.current = false;
        fail(message(e));
      } finally {
        set(false);
      }
    },
    [base, data.id, exam, items, router, set, userId],
  );
  useEffect(() => {
    if (!data.deadline) return;
    const end = (deadline.current ??= Date.now() + data.deadline - data.now);
    const timer = setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000);
      time(Math.max(left, 0));
      if (left <= 0) {
        clearInterval(timer);
        void finish(true);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [data.deadline, data.now, finish]);
  useEffect(() => {
    heading.current?.focus();
    try {
      const text = sessionStorage.getItem(draftKey);
      if (text !== null) {
        const v = JSON.parse(text);
        if (
          typeof v === "string" ||
          (Array.isArray(v) &&
            "options" in q &&
            v.every((id) => id === null || q.options.some((x) => x.id === id)))
        )
          queueMicrotask(() => choose(v));
      }
    } catch {}
  }, [draftKey, q]);
  const save = useCallback(
    async (payload: {
      exerciseId: string;
      requestId: string;
      answer: unknown;
    }) => {
      const response = await api<Feedback>(base + "/answers", payload);
      update((rows) =>
        rows.map((i) =>
          i.id === payload.exerciseId
            ? {
                ...i,
                selected: payload.answer as Answer,
                answered: true,
                feedback: exam ? undefined : response,
              }
            : i,
        ),
      );
      await local.pending.delete(payload.requestId).catch(() => {});
      try {
        sessionStorage.removeItem(
          "kine-draft-" + userId + "-" + data.id + "-" + payload.exerciseId,
        );
      } catch {}
      requestId.current = "";
      retry(false);
      fail("");
    },
    [base, exam, data.id, userId],
  );
  useEffect(() => {
    let live = true,
      delay = 1200,
      timer: ReturnType<typeof setTimeout>;
    async function restore() {
      const pending = await local.pending
        .where("attemptId")
        .equals(data.id)
        .toArray()
        .catch(() => []);
      for (const p of pending.filter((x) => x.userId === userId)) {
        if (!live) return;
        try {
          await save(p);
        } catch (e) {
          if (e instanceof ApiError && e.status === 409) {
            setConflict(true);
            break;
          }
          if (navigator.onLine) {
            delay = Math.min(30000, delay * 2);
            timer = setTimeout(restore, delay);
          }
          break;
        }
      }
    }
    void restore();
    window.addEventListener("online", restore);
    return () => {
      live = false;
      clearTimeout(timer);
      window.removeEventListener("online", restore);
    };
  }, [userId, data.id, save]);
  async function submit(answer: unknown) {
    if (busy) return;
    set(true);
    fail("");
    requestId.current ||= crypto.randomUUID();
    const pending = {
      userId,
      attemptId: data.id,
      exerciseId: item.id,
      requestId: requestId.current,
      answer,
    };
    try {
      await local.pending.put(pending).catch(() => {});
      await save(pending);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setConflict(true);
      fail(message(e));
    } finally {
      set(false);
    }
  }
  function change(next: string | string[]) {
    if (busy) return;
    choose(next);
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(next));
    } catch {}
    const singleChoice =
      q.type !== "typing" && q.type !== "order" && q.type !== "match";
    if (fastFlow && !exam && singleChoice) {
      void submit({ type: q.type, value: next });
      return;
    }
    if (!exam || q.type === "typing") return;
    if (
      Array.isArray(next) &&
      "options" in q &&
      next.filter(Boolean).length !== q.options.length
    )
      return;
    void submit({ type: q.type, value: next });
  }
  const step = useCallback(
    async (index: number, nextFlags = flags) => {
      set(true);
      fail("");
      try {
        await api(
          base + "/progress",
          { cursor: index, flags: nextFlags },
          "PUT",
        );
        mark(nextFlags);
        if (index !== cursor) {
          move(index);
          const a = items[index].selected;
          choose(a && "value" in a ? a.value : "");
          retry(false);
          setAudio(false);
          requestId.current = "";
        }
      } catch (e) {
        fail(message(e));
      } finally {
        set(false);
      }
    },
    [base, cursor, flags, items, set],
  );
  useEffect(() => {
    if (!fastFlow || exam || busy || conflict || feedback?.correct !== true)
      return;
    const timer = window.setTimeout(() => {
      if (cursor === items.length - 1) void finish();
      else void step(cursor + 1);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [
    fastFlow,
    exam,
    busy,
    conflict,
    feedback,
    cursor,
    items.length,
    finish,
    step,
  ]);
  const answered = items.filter((x) => x.answered).length;
  const onShortcut = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || busy || conflict)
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
    if (document.querySelector('[role="dialog"]')) return;
    if ((e.key === "r" || e.key === "R") && q.type === "audio") {
      const audioBtn = document.querySelector<HTMLButtonElement>(
        ".task .audio button",
      );
      if (audioBtn) {
        e.preventDefault();
        audioBtn.click();
      }
      return;
    }
    if (
      !feedback &&
      q.type !== "typing" &&
      q.type !== "order" &&
      q.type !== "match"
    ) {
      const choices =
        "options" in q
          ? q.options
          : [
              { id: "ok", label: "Tự làm được" },
              { id: "again", label: "Cần luyện thêm" },
            ];
      let pickedIndex = -1;
      if (/^[1-9]$/.test(e.key)) pickedIndex = Number(e.key) - 1;
      else if (/^[a-dA-D]$/.test(e.key))
        pickedIndex = e.key.toLowerCase().charCodeAt(0) - 97;
      if (pickedIndex >= 0 && pickedIndex < choices.length) {
        e.preventDefault();
        change(choices[pickedIndex].id);
        return;
      }
    }
    if (e.key === "Enter" && !target?.closest("button, a")) {
      if (feedback || (exam && saved)) {
        e.preventDefault();
        if (cursor === items.length - 1) void finish();
        else void step(cursor + 1);
      } else if (
        valid &&
        (!exam || (!saved && (q.type === "typing" || !!failed)))
      ) {
        e.preventDefault();
        void submit({ type: q.type, value });
      }
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);
  return (
    <main className="focus">
      <header className={advance ? "with-advance" : ""}>
        <button
          className="icon"
          aria-label="Thoát và lưu"
          disabled={busy}
          onClick={() => router.push(exit)}
        >
          <X />
        </button>
        <div className="grow">
          <small>
            {data.title} · {cursor + 1}/{items.length}
          </small>
          <Progress
            value={(answered / items.length) * 100}
            aria-label="Tiến độ làm bài"
          />
        </div>
        {data.deadline && (
          <strong>
            {Math.floor(remaining / 60)}:
            {String(remaining % 60).padStart(2, "0")}
          </strong>
        )}
        {advance && (
          <button
            className="btn alt jump"
            disabled={busy || conflict || !!failed}
            title={"Học vượt lên " + advance.next}
            onClick={() => router.push(advance.href)}
          >
            <ChevronsUp /> Học vượt
          </button>
        )}
        <ThemeToggle />
      </header>
      {exam && (
        <nav
          className="rail questions"
          aria-label="Danh sách câu hỏi"
          data-long={items.length > 12}
        >
          {items.map((i, n) => (
            <button
              aria-label={"Câu " + (n + 1)}
              aria-current={cursor === n ? "step" : undefined}
              aria-describedby={"question-status-" + n}
              data-answered={i.answered}
              className={cursor === n ? "active" : ""}
              key={i.id}
              disabled={busy}
              onClick={() => step(n)}
            >
              {n + 1}
              {i.answered && <span className="answered">✓</span>}
              {flags.includes(i.id) && <span className="flagged">⚑</span>}
              <span id={"question-status-" + n} className="sr-only">
                {i.answered ? "Đã trả lời" : "Chưa trả lời"}
                {flags.includes(i.id) && ", đã đánh dấu"}
              </span>
            </button>
          ))}
        </nav>
      )}
      <section key={item.id} className="stack exercise">
        <TaskCard>
          <div className="eyebrow">{labels[q.type]}</div>
          <h1 tabIndex={-1} ref={heading}>
            {q.question}
          </h1>
          {q.type === "audio" ? (
            <AudioButton
              full
              text={q.audio}
              onUnavailable={() => setAudio(true)}
              subject={item.id}
            />
          ) : q.type === "meaning" && item.cuePinyin ? (
            <WordCue
              key={retrying ? "retry" : "prompt"}
              word={q.cue}
              pinyin={item.cuePinyin}
            />
          ) : (
            q.cue && (
              <div className={q.cue.length < 6 ? "han" : "text-xl"}>
                {q.cue}
              </div>
            )
          )}
        </TaskCard>
        {!feedback && (
          <>
            {!exam &&
              q.type !== "typing" &&
              q.type !== "order" &&
              q.type !== "match" && (
                <div className="between">
                  <small>
                    {fastFlow
                      ? "Chọn là chấm ngay · tự qua câu khi đúng"
                      : "Phím nhanh: 1–4 chọn · Enter kiểm tra"}
                  </small>
                  <button
                    type="button"
                    className="choice"
                    aria-pressed={fastFlow}
                    onClick={() => toggleFastFlow(fastFlow)}
                  >
                    <Zap size={15} /> Học nhanh 1 chạm
                  </button>
                </div>
              )}
            <fieldset className="min-w-0" disabled={busy}>
              <Input
                q={q}
                value={value}
                change={change}
                onEnter={() => {
                  if (!busy && valid) void submit({ type: q.type, value });
                }}
              />
            </fieldset>
          </>
        )}
        {exam && (
          <div className="between exam-tools">
            <small
              role="status"
              className={saved && !busy ? "saved" : undefined}
            >
              {busy ? (
                <LoaderCircle size={16} />
              ) : (
                saved && <CheckCircle2 size={16} />
              )}
              {busy
                ? "Đang lưu…"
                : saved
                  ? "Đã lưu đáp án"
                  : valid
                    ? "Chưa lưu"
                    : "Chọn đủ đáp án để tự động lưu"}
            </small>
            <button
              className="choice"
              disabled={busy}
              aria-pressed={flags.includes(item.id)}
              onClick={() =>
                step(
                  cursor,
                  flags.includes(item.id)
                    ? flags.filter((id) => id !== item.id)
                    : [...flags, item.id],
                )
              }
            >
              <Flag
                size={16}
                fill={flags.includes(item.id) ? "currentColor" : "none"}
              />
              Đánh dấu
            </button>
          </div>
        )}
        {feedback && (
          <div
            className={"stack " + (feedback.correct === false ? "bad" : "good")}
            role="status"
          >
            <div className="between">
              <h2 className="row">
                {feedback.correct === true ? (
                  <>
                    <CheckCircle2 />
                    Chính xác!
                  </>
                ) : feedback.correct === null ? (
                  <>
                    <Info />
                    Không tính điểm
                  </>
                ) : (
                  <>
                    <XCircle />
                    Cùng xem lại
                  </>
                )}
              </h2>
              {feedback.senseId && <Save id={feedback.senseId} />}
            </div>
            {feedback.correct === false && <AnswerReview item={item} />}
            <h3>{feedback.solution}</h3>
            <Explanation item={item} />
            {feedback.example && <p>{feedback.example}</p>}
            {q.type === "audio" && <div lang="zh">{q.audio}</div>}
            {feedback.correct === false && (
              <button
                className="btn outline"
                onClick={() => {
                  retry(true);
                  choose("");
                }}
              >
                Thử lại
              </button>
            )}
          </div>
        )}
      </section>
      {failed && <p role="alert">{failed} Nhấn lại để thử.</p>}
      {conflict && (
        <div className="panel stack">
          <p>
            Máy chủ có trạng thái khác. Bạn có thể gửi lại hoặc dùng bản trên
            máy chủ.
          </p>
          <button
            className="btn"
            onClick={async () => {
              await local.pending.where("attemptId").equals(data.id).delete();
              location.reload();
            }}
          >
            Dùng bản trên máy chủ
          </button>
        </div>
      )}
      <footer className="between">
        {!feedback && !exam && (
          <button
            className="textlink"
            disabled={busy}
            onClick={() => submit({ type: noAudio ? "unavailable" : "skip" })}
          >
            <SkipForward /> {noAudio ? "Đổi câu, không tính điểm" : "Bỏ qua"}
          </button>
        )}
        {exam && (
          <button
            className="btn outline"
            disabled={busy}
            onClick={() => finish()}
          >
            Nộp bài
          </button>
        )}
        {noAudio && exam && !item.answered && (
          <button
            className="textlink"
            disabled={busy}
            onClick={() => submit({ type: "unavailable" })}
          >
            Không phát được âm thanh
          </button>
        )}
        {!feedback &&
          (!exam || (!saved && (q.type === "typing" || !!failed))) && (
            <button
              className="btn ml-auto"
              disabled={busy || !valid}
              aria-busy={busy}
              onClick={() => submit({ type: q.type, value })}
            >
              {busy ? <LoaderCircle /> : <Check />}
              {busy ? "Đang lưu…" : exam ? "Lưu đáp án" : "Kiểm tra"}
            </button>
          )}
        {(feedback || (exam && saved)) && (
          <button
            className="btn ml-auto"
            disabled={busy}
            onClick={() =>
              cursor === items.length - 1 ? finish() : step(cursor + 1)
            }
          >
            {cursor === items.length - 1 ? "Hoàn thành" : "Tiếp tục"}
            {busy ? <LoaderCircle /> : <ArrowRight />}
          </button>
        )}
      </footer>
    </main>
  );
}
