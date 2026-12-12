"use client";
import { useContext, useState, useRef, useEffect } from "react";
import { Contour } from "./contour";
import { AudioButton, MediaSettings } from "@/features/lesson/audio";
import { Mic, Square, Trash2 } from "lucide-react";
import { api, notify } from "@/lib/client";
import { toast } from "sonner";
import type { Phrase } from "@/features/lesson/model";
export function Recorder({ id }: { id: string }) {
  const [recording, setRecording] = useState(false),
    [url, setUrl] = useState(""),
    [error, err] = useState(""),
    [pending, wait] = useState(false);
  const ref = useRef<MediaRecorder | null>(null),
    stream = useRef<MediaStream | null>(null),
    alive = useRef(false),
    timeout = useRef<number>(0);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timeout.current);
      if (ref.current?.state === "recording") ref.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  function stop() {
    clearTimeout(timeout.current);
    if (ref.current?.state === "recording") ref.current.stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    setRecording(false);
  }
  async function start() {
    err("");
    wait(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw Error();
      const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        audio.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = audio;
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find((t) => MediaRecorder.isTypeSupported(t));
      const r = new MediaRecorder(audio, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        audio.getTracks().forEach((t) => t.stop());
        if (alive.current) {
          setRecording(false);
          setUrl(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
        }
      };
      r.onerror = () => {
        stop();
        err("Đã ngắt kết nối micro.");
      };
      r.start();
      ref.current = r;
      setUrl("");
      setRecording(true);
      timeout.current = window.setTimeout(stop, 60000);
    } catch {
      stop();
      err("Chưa dùng được micro. Kiểm tra quyền thu âm hoặc tự đọc theo mẫu.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <button
          className="btn"
          disabled={pending}
          onClick={recording ? stop : start}
        >
          {recording ? (
            <>
              <Square />
              Dừng
            </>
          ) : (
            <>
              <Mic />
              Ghi âm
            </>
          )}
        </button>
        <small>Tối đa 60 giây · Chỉ trên thiết bị này</small>
      </div>
      {error && <p role="alert">{error}</p>}
      {url && (
        <div className="row">
          <audio controls className="max-w-full" src={url} />
          <button
            className="icon"
            aria-label="Xóa bản ghi"
            onClick={() => setUrl("")}
          >
            <Trash2 />
          </button>
        </div>
      )}
      {url && <Contour key={url} url={url} />}
      <small>
        Tự nghe lại và so sánh âm đầu, vần, thanh điệu và nhịp ngắt.
      </small>
      <div className="rail">
        {["Cần luyện thêm", "Nói được khi nhìn mẫu", "Tự nói được"].map(
          (label) => (
            <button
              key={label}
              onClick={() =>
                api("me/events", {
                  type: "speak",
                  subject: id,
                  detail: label,
                  requestId: crypto.randomUUID(),
                })
                  .then(() => toast.success("Đã lưu tự đánh giá"))
                  .catch(notify)
              }
            >
              {label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
export function Script({
  lines,
  id,
  initial,
  speaking = false,
}: {
  lines: Phrase[];
  id: string;
  initial: number;
  speaking?: boolean;
}) {
  const [repeat, ask] = useState(false);
  const [py, toggle] = useState(useContext(MediaSettings).showPinyin),
    [vi, translate] = useState(true),
    [role, pick] = useState(0),
    [position, set] = useState(initial % lines.length),
    [hint, reveal] = useState(false);
  const line = lines[position];
  const mine = !speaking && position % 2 === role;
  async function advance(index: number) {
    try {
      await api("me/events", {
        type: "dialogue",
        subject: id,
        detail: String(index),
        requestId: crypto.randomUUID(),
      });
      set(index);
      reveal(false);
      ask(false);
      if (!index) toast.success("Bạn đã đi hết đoạn hội thoại.");
    } catch (e) {
      notify(e);
    }
  }
  return (
    <div className="stack">
      <div className="rail">
        <button className={py ? "active" : ""} onClick={() => toggle(!py)}>
          Pinyin
        </button>
        <button className={vi ? "active" : ""} onClick={() => translate(!vi)}>
          Bản dịch
        </button>
        {!speaking &&
          [0, 1].map((n) => (
            <button
              key={n}
              className={n === role ? "active" : ""}
              onClick={() => {
                pick(n);
                ask(false);
                reveal(false);
              }}
            >
              Vai {n ? "B" : "A"}
            </button>
          ))}
      </div>
      {!speaking && (
        <div className="between">
          <span>Nghe toàn bài</span>
          <AudioButton full text={lines.map((x) => x.text).join(" ")} />
        </div>
      )}
      <div className="panel stack">
        <div className="between">
          <strong>
            {mine ? "Đến lượt bạn" : speaking ? "Câu mẫu" : "Đối thoại"} ·{" "}
            {position + 1}/{lines.length}
          </strong>
          <AudioButton key={position} full text={line.text} />
        </div>
        {mine && !hint ? (
          <>
            <p>Nói bằng tiếng Trung</p>
            <h2>{line.translationVi}</h2>
            <button className="btn alt" onClick={() => reveal(true)}>
              Xem lời gợi ý
            </button>
          </>
        ) : (
          <>
            <h2 lang="zh" className="text-3xl">
              {line.text}
            </h2>
            {py && <strong>{line.pinyin}</strong>}
            {vi && <p>{line.translationVi}</p>}
          </>
        )}
        {mine && position > 0 && (
          <div className="stack">
            <button
              className="textlink"
              aria-expanded={repeat}
              onClick={() => ask(!repeat)}
            >
              {repeat ? "Quay lại lượt nói" : "Xin nhắc lại"}
            </button>
            {repeat && (
              <>
                <div className="between">
                  <div>
                    <h3 lang="zh">请再说一遍，好吗？</h3>
                    {py && <strong>Qǐng zài shuō yí biàn, hǎo ma?</strong>}
                    {vi && <p>Bạn nói lại một lần nữa được không?</p>}
                  </div>
                  <AudioButton text="请再说一遍，好吗？" />
                </div>
                <div className="between">
                  <div>
                    <h3 lang="zh">{lines[position - 1].text}</h3>
                    {vi && <p>{lines[position - 1].translationVi}</p>}
                  </div>
                  <AudioButton text={lines[position - 1].text} />
                </div>
              </>
            )}
          </div>
        )}
        <Recorder id={id + "-" + position} key={position} />
        <div className="between">
          <button className="textlink" onClick={() => advance(0)}>
            Từ đầu
          </button>
          <button
            className="btn"
            onClick={() => advance((position + 1) % lines.length)}
          >
            {position === lines.length - 1
              ? "Hoàn thành"
              : mine
                ? "Đáp lời và tiếp tục"
                : "Câu tiếp theo"}
          </button>
        </div>
      </div>
    </div>
  );
}
