"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AudioLines,
  Check,
  ChevronRight,
  Headphones,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { AudioButton } from "@/features/lesson/audio";
import { mandarinClip } from "@/features/lesson/mandarin";
import type { Finding, Report } from "./compare";
import type { Target } from "./reading";
import { direction, instructions, type Pattern } from "./tone";
import styles from "./coach.module.css";
import Link from "next/link";
import { api, message } from "@/lib/client";
import {
  outcomes,
  revision,
  requiredMatches,
  type Source,
  type Receipt,
} from "./progress";

const event = "kine-pronunciation";
let preference: boolean | undefined;
function enabled() {
  if (preference !== undefined) return preference;
  try {
    return sessionStorage.getItem(event) === "on";
  } catch {
    return false;
  }
}
function toggle() {
  preference = !enabled();
  try {
    sessionStorage.setItem(event, preference ? "on" : "off");
  } catch {}
  window.dispatchEvent(new Event(event));
}
function subscribe(notify: () => void) {
  window.addEventListener(event, notify);
  return () => window.removeEventListener(event, notify);
}
export function useCoaching() {
  return useSyncExternalStore(subscribe, enabled, () => false);
}
type Props = {
  target: Target;
  url: string;
  revealed: boolean;
  source?: Source;
  requestId?: string;
  onSaved?: (receipt: Receipt) => void;
};
export function Coach({
  target,
  url,
  revealed,
  on,
  onRetry,
  source,
  requestId,
  onSaved,
}: Props & { on: boolean; onRetry?: () => void }) {
  return (
    <div className={styles.coach}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Chấm phát âm tự động"
        className={styles.toggle}
        onClick={toggle}
      >
        <AudioLines size={20} />
        <b>Chấm phát âm tự động</b>
        <span aria-hidden="true" />
      </button>
      {on ? (
        <Analysis
          key={url + "|" + target.text + "|" + target.pinyin}
          target={target}
          url={url}
          revealed={revealed}
          source={source}
          requestId={requestId}
          onSaved={onSaved}
        />
      ) : (
        <small>
          Miễn phí · Tải khoảng 46 MB lần đầu. Giọng của bạn chỉ được xử lý trên
          máy. Sổ tay lưu từ cần sửa và tiến độ, không lưu bản ghi.
        </small>
      )}
      {on && url && revealed && onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          <RotateCcw size={17} />
          Đọc lại và chấm
        </button>
      )}
    </div>
  );
}

function Analysis({
  target,
  url,
  revealed,
  source,
  requestId,
  onSaved,
}: Props) {
  const [state, set] = useState<"loading" | "ready" | "checking" | Report>(
    "loading",
  );
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const [syncError, failed] = useState("");
  const [receipt, saved] = useState<Receipt | null>(null);
  const [resend, again] = useState(0);
  const store = useEffectEvent((report: Report) => {
    if (!source || !requestId) return;
    return api<Receipt>("me/pronunciation", {
      requestId,
      source,
      revision: revision(target),
      results: outcomes(report),
    });
  });
  const accept = useEffectEvent((result: Receipt) => {
    saved(result);
    onSaved?.(result);
  });
  useEffect(() => {
    if (typeof state === "string") return;
    let active = true;
    void store(state)?.then(
      (result) => {
        if (active) accept(result);
      },
      (error) => {
        if (active) failed(message(error));
      },
    );
    return () => {
      active = false;
    };
  }, [state, resend]);
  const { text, pinyin } = target;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function run() {
      const engine = await import("./engine");
      signal.throwIfAborted();
      await engine.prepare();
      signal.throwIfAborted();
      if (!url) {
        set("ready");
        return;
      }
      set("checking");
      const result = await engine.analyze(url, { text, pinyin }, signal);
      if (!signal.aborted) set(result);
    }
    void run().catch((e) => {
      if (!signal.aborted)
        fail(
          e instanceof Error && /^(Chưa |Giọng |Hãy )/u.test(e.message)
            ? e.message
            : "Chưa phân tích được bản ghi. Thử lại bằng Chrome hoặc Edge phiên bản mới.",
        );
    });
    return () => controller.abort();
  }, [pinyin, text, url, attempt]);
  if (error)
    return (
      <div className={styles.warning}>
        <span role="alert">{error}</span>
        <button
          type="button"
          className="textlink"
          onClick={() => {
            fail("");
            set("loading");
            retry((n) => n + 1);
          }}
        >
          <RotateCcw size={16} />
          Thử lại
        </button>
      </div>
    );
  if (typeof state === "string")
    return (
      <small role="status">
        {state === "loading"
          ? "Đang mở bộ nhận diện tiếng Trung…"
          : state === "ready"
            ? "Đọc đúng câu hoặc từ mẫu trong tối đa 25 giây. Dừng ghi để xem góp ý."
            : "Đang đối chiếu từng âm và đo thanh điệu…"}
      </small>
    );
  if (!revealed)
    return (
      <small role="status">
        Đã phân tích. Mở câu mẫu để xem từng âm cần sửa.
      </small>
    );
  return (
    <>
      {syncError ? (
        <div role="alert" className={styles.warning}>
          Chưa lưu được vào Sổ tay. {syncError}
          <button
            className="textlink"
            onClick={() => {
              failed("");
              again((n) => n + 1);
            }}
          >
            Lưu lại kết quả
          </button>
        </div>
      ) : source && !receipt ? (
        <small role="status">Đang cập nhật Sổ tay…</small>
      ) : receipt && receipt.changes.length > 0 ? (
        <div className={styles.receipt} role="status">
          {receipt.changes.map((c) => (
            <span key={c.hanzi}>
              <b lang="zh">{c.hanzi}</b> ·{" "}
              {c.state === "added"
                ? "Đã lưu để luyện lại"
                : c.state === "cleared"
                  ? "Đã sửa"
                  : c.state === "improved"
                    ? "Đọc đúng " + c.streak + "/" + requiredMatches
                    : "Chưa đủ rõ, giữ tiến độ " +
                      c.streak +
                      "/" +
                      requiredMatches}
            </span>
          ))}
          {source?.kind !== "retry" && (
            <Link className="textlink" href="/notebook?tab=speech">
              Luyện phát âm trong Sổ tay <ChevronRight size={16} />
            </Link>
          )}
        </div>
      ) : null}
      <Feedback report={state} target={target} url={url} />
    </>
  );
}

const descriptions: Record<Pattern, string> = {
  level: "giữ ngang",
  down: "đi xuống",
  up: "đi lên",
  low: "giữ ở quãng thấp",
  dip: "hạ rồi nhấc lên",
  unclear: "chưa rõ",
};
const similarTone = { level: 1, up: 2, dip: 3, down: 4, low: 0, unclear: 0 };
function status(row: Finding) {
  if (row.sound === "different") return "Khác âm";
  if (row.sound === "extra") return "Có thể thừa";
  if (row.sound === "missing") return "Có thể thiếu";
  if (row.tone.status === "adjust") return "Sửa thanh";
  if (row.sound === "unsure") return "Chưa rõ";
  if (row.tone.status === "match") return "Khớp";
  if (row.tone.status === "neutral") return "Thanh nhẹ";
  return "Khớp âm";
}
function needsWork(row: Finding) {
  return (
    ["different", "extra", "missing"].includes(row.sound) ||
    row.tone.status === "adjust"
  );
}
function Guidance({ row }: { row: Finding }) {
  const { target, heard, sound, tone } = row;
  if (!target)
    return (
      <p>
        {sound === "extra" ? "Có thể bạn đã đọc thêm" : "Máy chưa chắc về âm"} “
        {heard?.han}” ({heard?.py}). Nghe lại đoạn này rồi bám theo câu mẫu.
      </p>
    );
  const goal = target.tone
    ? "thanh " + target.tone + " · " + direction[target.tone]
    : "thanh nhẹ";
  return (
    <>
      <div className={styles.reading}>
        <b lang="zh">{target.han}</b>
        <b>{target.py}</b>
        <span>{goal}</span>
      </div>
      {sound === "different" && (
        <p>
          Máy nghe gần giống{" "}
          <b>
            {heard?.han} ({heard?.py})
          </b>
          . Thử đọc lại âm <b>{target.py}</b> ở vị trí này.
        </p>
      )}
      {sound === "missing" && (
        <p>
          Máy chưa nghe thấy <b>{target.py}</b>. Hãy đọc rõ âm này khi nối câu.
        </p>
      )}
      {sound === "unsure" && (
        <p>
          Máy chưa xác định chắc âm này. Thử nói chậm hơn và tránh tiếng nền.
        </p>
      )}
      {target.rule && <p>{target.rule}</p>}
      {tone.trace.length > 0 && (
        <div className={styles.trace}>
          <svg
            viewBox="0 0 132 48"
            role="img"
            aria-label={"Cao độ đo được " + descriptions[tone.pattern]}
          >
            <path
              d="M4 8H128M4 24H128M4 40H128"
              stroke="currentColor"
              opacity=".2"
              strokeDasharray="3 3"
            />
            <polyline
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeWidth={3}
              points={tone.trace
                .map((v, i) =>
                  [
                    4 + (124 * i) / (tone.trace.length - 1),
                    24 - Math.min(7, Math.max(-7, v)) * 3,
                  ].join(","),
                )
                .join(" ")}
            />
          </svg>
          <span>
            Cao độ của bạn {descriptions[tone.pattern]}
            {tone.status === "adjust" && similarTone[tone.pattern]
              ? ", gần thanh " + similarTone[tone.pattern]
              : ""}
            .
          </span>
        </div>
      )}
      {sound === "same" && tone.status === "unclear" && !target.variable && (
        <p>
          Chưa đủ tín hiệu để kết luận về thanh. Thử kéo dài phần vần một chút.
        </p>
      )}
      <p>
        {tone.status === "adjust" ? (
          <b>Thử lại với thanh {target.tone}. </b>
        ) : null}
        {instructions[target.tone]}
      </p>
    </>
  );
}

function Playback({
  url,
  heard,
}: {
  url: string;
  heard: NonNullable<Finding["heard"]>;
}) {
  const clip = useRef<HTMLAudioElement | null>(null);
  const [playing, set] = useState(false);
  const [error, fail] = useState(false);
  useEffect(
    () => () => {
      clip.current?.pause();
    },
    [],
  );
  async function play() {
    if (playing) {
      clip.current?.pause();
      set(false);
      return;
    }
    fail(false);
    const audio = new Audio(url);
    clip.current = audio;
    audio.playbackRate = 0.85;
    audio.currentTime = Math.max(0, heard.start - 0.05);
    let timer: number;
    audio.onplaying = () => {
      timer = window.setTimeout(
        () => audio.pause(),
        (1000 * (heard.end + 0.06 - audio.currentTime)) / audio.playbackRate,
      );
    };
    audio.onended = audio.onpause = () => {
      clearTimeout(timer);
      set(false);
    };
    try {
      set(true);
      await audio.play();
    } catch {
      set(false);
      fail(true);
    }
  }
  return (
    <>
      <button type="button" className="btn outline" onClick={play}>
        <Headphones size={17} />
        {playing ? "Dừng đoạn" : "Nghe mình đọc"}
      </button>
      {error && (
        <small role="alert">Hãy dùng thanh phát bản ghi phía trên.</small>
      )}
    </>
  );
}

function Feedback({
  report,
  target,
  url,
}: {
  report: Report;
  target: Target;
  url: string;
}) {
  const { findings } = report;
  const issues = findings.flatMap((row, i) => (needsWork(row) ? [i] : []));
  const [index, select] = useState(issues[0] ?? 0);
  const item = findings[index];
  const good = findings.filter((r) => r.sound === "same").length;
  const clear = findings.filter((r) => r.target && r.sound !== "unsure").length;
  const heard = findings
    .map((r) => (r.sound === "unsure" ? "…" : (r.heard?.han ?? "")))
    .join("");
  const measured = findings.filter(
    (r) => r.tone.status === "adjust" || r.tone.status === "match",
  );
  const matched = measured.filter((r) => r.tone.status === "match").length;
  const sample =
    item.target?.han && !item.target.rule && mandarinClip(item.target.han)
      ? item.target.han
      : target.text;
  const next = issues.find((i) => i > index) ?? issues[0];
  return (
    <div className={styles.results}>
      <div className={styles.scores} role="status">
        <b>{clear ? "Khớp âm " + good + "/" + clear : "Chưa rõ âm"}</b>
        <b>
          {measured.length
            ? "Khớp thanh " + matched + "/" + measured.length
            : "Chưa đo rõ thanh"}
        </b>
      </div>
      <small>
        Chỉ tính các âm và thanh đủ rõ.
        {clear > 0 && (
          <>
            {" "}
            Máy nghe gần giống <span lang="zh">{heard}</span>
          </>
        )}
      </small>
      <div
        className={styles.tiles}
        role="group"
        aria-label="Chọn âm để xem góp ý"
      >
        {findings.map((r, i) => {
          const unit = r.target ?? r.heard!;
          return (
            <button
              type="button"
              key={i}
              aria-pressed={i === index}
              onClick={() => select(i)}
              data-state={
                needsWork(r) ? "warn" : r.sound === "same" ? "ok" : "unsure"
              }
            >
              <span lang="zh">{unit.han}</span>
              <b>{unit.py}</b>
              <span>{status(r)}</span>
            </button>
          );
        })}
      </div>
      <div
        key={index}
        className={styles.detail}
        data-issue={needsWork(item)}
        aria-live="polite"
      >
        <div className={styles.kicker}>
          {needsWork(item) ? (
            <TriangleAlert size={16} />
          ) : item.sound === "same" ? (
            <Check size={16} />
          ) : (
            <AudioLines size={16} />
          )}
          {status(item)} · Vị trí {index + 1}
        </div>
        <Guidance row={item} />
        <div className="row">
          {item.heard && <Playback heard={item.heard} url={url} />}
          <AudioButton
            text={sample}
            label={sample === target.text ? "Nghe mẫu" : "Nghe âm mẫu"}
          />
          {next !== undefined && next !== index && (
            <button
              type="button"
              className="textlink"
              onClick={() => select(next)}
            >
              Chỗ cần sửa tiếp
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      </div>
      <small>
        Gợi ý tự động có thể nhầm từ hoặc ranh giới âm. Hãy so với mẫu rồi ghi
        âm lại.
      </small>
    </div>
  );
}
