"use client";
import { useEffect, useRef, useState, createContext, useContext } from "react";
import { Volume2, Square } from "lucide-react";
import { api } from "@/lib/client";
export const MediaSettings = createContext({
  audioRate: 0.9,
  voice: "",
  showPinyin: true,
});
export function voices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  return window.speechSynthesis
    .getVoices()
    .filter((v) => /^zh|^cmn/i.test(v.lang) && !/^zh[-_]HK/i.test(v.lang))
    .sort(
      (a, b) =>
        Number(!/^zh[-_]cn/i.test(a.lang)) - Number(!/^zh[-_]cn/i.test(b.lang)),
    );
}
export function AudioButton({
  text,
  full = false,
  src,
  onUnavailable,
  subject,
}: {
  text: string;
  full?: boolean;
  src?: string;
  onUnavailable?: () => void;
  subject?: string;
}) {
  const prefs = useContext(MediaSettings);
  const [speed, setSpeed] = useState(prefs.audioRate),
    [playing, setPlaying] = useState(false),
    [error, setError] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null),
    speech = useRef<SpeechSynthesisUtterance | null>(null),
    played = useRef(false);
  const [available, setAvailable] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    const synth = window.speechSynthesis;
    const refresh = () => setAvailable(voices());
    refresh();
    synth?.addEventListener?.("voiceschanged", refresh);
    return () => {
      synth?.removeEventListener?.("voiceschanged", refresh);
      audio.current?.pause();
      if (speech.current) {
        speech.current.onend = null;
        speech.current.onerror = null;
        synth?.cancel();
        speech.current = null;
      }
    };
  }, [text]);
  function stop() {
    window.speechSynthesis?.cancel();
    audio.current?.pause();
    setPlaying(false);
  }
  function play() {
    if (playing) {
      stop();
      return;
    }
    setError("");
    function failed() {
      setPlaying(false);
      setError(
        "Thiết bị chưa phát được tiếng Trung. Thử cài giọng Quan thoại hoặc đọc phần chữ.",
      );
      onUnavailable?.();
    }
    function tts() {
      const list = available.length ? available : voices();
      const voice = list.find((v) => v.name === prefs.voice) ?? list[0];
      if (!voice) return failed();
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice.lang;
      u.voice = voice;
      u.rate = speed;
      u.onend = () => {
        setPlaying(false);
        speech.current = null;
      };
      u.onerror = (e) => {
        setPlaying(false);
        if (!["interrupted", "canceled"].includes(e.error)) failed();
      };
      speech.current = u;
      setPlaying(true);
      window.speechSynthesis.speak(u);
    }
    if (played.current && subject)
      void api("me/events", {
        type: "replay",
        subject,
        detail: "",
        requestId: crypto.randomUUID(),
      }).catch(() => {});
    played.current = true;
    if (!src) {
      tts();
      return;
    }
    const el = new Audio(src);
    audio.current = el;
    el.playbackRate = speed;
    el.onended = () => setPlaying(false);
    setPlaying(true);
    el.play().catch(tts);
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
              : "Nghe phát âm"
        }
        className={full ? "btn alt" : "icon tint"}
        onClick={play}
      >
        {playing ? <Square size={18} /> : <Volume2 size={20} />}
        {full && (playing ? "Dừng" : "Nghe mẫu")}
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
