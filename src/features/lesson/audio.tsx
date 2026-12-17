"use client";
import { useEffect, useRef, useState, createContext, useContext } from "react";
import { Volume2, Square } from "lucide-react";
import { api } from "@/lib/client";
import { playMandarin } from "./mandarin";
export const MediaSettings = createContext({
  audioRate: 0.9,
  voice: "",
  showPinyin: true,
});
export function AudioButton({
  text,
  full = false,
  label,
  src,
  onUnavailable,
  subject,
}: {
  text: string;
  full?: boolean;
  label?: string;
  src?: string;
  onUnavailable?: () => void;
  subject?: string;
}) {
  const prefs = useContext(MediaSettings);
  const [speed, setSpeed] = useState(prefs.audioRate),
    [playing, setPlaying] = useState(false),
    [error, setError] = useState("");
  const stopRef = useRef<(() => void) | null>(null);
  const played = useRef(false);
  useEffect(() => {
    return () => {
      stopRef.current?.();
      stopRef.current = null;
      played.current = false;
    };
  }, [text, src]);
  function stop() {
    stopRef.current?.();
  }
  function play() {
    if (playing) return stop();
    setError("");
    setPlaying(true);
    stopRef.current = playMandarin({
      text,
      src,
      speed,
      voice: prefs.voice,
      onStarted() {
        if (played.current && subject)
          void api("me/events", {
            type: "replay",
            subject,
            detail: "",
            requestId: crypto.randomUUID(),
          }).catch(() => {});
        played.current = true;
      },
      onFinish(failed) {
        setPlaying(false);
        if (failed) {
          setError(
            "Chưa phát được âm thanh. Hãy kiểm tra kết nối và thử lại hoặc chọn giọng Quan thoại trong Cài đặt.",
          );
          onUnavailable?.();
        }
      },
    });
  }
  return (
    <span className="audio">
      <button
        type="button"
        aria-label={
          playing
            ? "Dừng nghe"
            : full
              ? "Nghe mẫu · Nghe phát âm"
              : (label ?? "Nghe phát âm")
        }
        className={full || label ? "btn alt" : "icon tint"}
        data-playing={playing}
        onClick={play}
      >
        {playing ? (
          <Square size={18} fill="currentColor" />
        ) : (
          <Volume2 size={20} />
        )}
        {(full || label) && (playing ? "Dừng nghe" : (label ?? "Nghe mẫu"))}
      </button>
      {full && (
        <select
          aria-label="Tốc độ phát"
          value={speed}
          onChange={(e) => {
            stop();
            setSpeed(Number(e.target.value));
          }}
        >
          {[0.7, 0.8, 0.9, 1, 1.1, 1.2].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
      )}
      {error && (
        <small role="status" className="audio-msg">
          {error}
        </small>
      )}
    </span>
  );
}
