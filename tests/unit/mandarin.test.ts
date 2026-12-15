// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { mandarinClip, playMandarin, voices } from "@/features/lesson/mandarin";
import lessons from "../../content/lessons.json";
import usage from "../../content/usage.json";
import academic from "../../content/academic.json";
import ids from "../../content/mandarin.json";

const opts = () => ({
  text: "我",
  speed: 0.9,
  voice: "",
  onStarted: vi.fn(),
  onFinish: vi.fn(),
});
const clips: Clip[] = [];
class Clip {
  src = "";
  playbackRate = 1;
  onplaying?: () => void;
  onended?: () => void;
  onerror?: () => void;
  pause = vi.fn();
  play = vi.fn(() => Promise.resolve());
  constructor() {
    clips.push(this);
  }
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  clips.length = 0;
});
it("khớp mã âm thanh của từ, ví dụ, hội thoại và đoạn đọc", () => {
  const texts = new Set([
    ...lessons.flatMap((l) => [
      ...l.words.map((w) => w.simplified),
      ...l.examples.map((x) => x.text),
      l.examples
        .slice(0, 4)
        .map((x) => x.text)
        .join(" "),
    ]),
    ...usage.map((x) => x.text),
    ...Object.values(academic).map((x) => x.text),
    "请再说一遍，好吗？",
  ]);
  const paths = new Set([...texts].map(mandarinClip));
  expect(paths.has(undefined)).toBe(false);
  expect(paths.size).toBe(texts.size);
  expect(paths.size).toBe(ids.length);
  expect(mandarinClip("我")).toBe("/audio/zh-v1/346471100.mp3");
  expect(mandarinClip("nội dung cá nhân")).toBeUndefined();
});
it("giữ tốc độ, dừng thẻ cũ và bỏ qua lỗi phát đến muộn", () => {
  vi.stubGlobal("Audio", Clip);
  const first = opts(),
    second = opts();
  const stop = playMandarin(first);
  const stale = clips[0].onerror!;
  clips[0].onplaying!();
  expect(clips[0].playbackRate).toBe(0.9);
  expect(first.onStarted).toHaveBeenCalledOnce();
  const stopSecond = playMandarin({ ...second, text: "你好" });
  expect(clips[0].pause).toHaveBeenCalledOnce();
  stale();
  stop();
  expect(first.onFinish).toHaveBeenCalledExactlyOnceWith(false);
  expect(second.onFinish).not.toHaveBeenCalled();
  stopSecond();
  expect(clips[1].pause).toHaveBeenCalledOnce();
});
it("tệp riêng hỏng chuyển sang mẫu có sẵn, chỉ báo lỗi khi mọi cách đều thất bại", () => {
  vi.stubGlobal("Audio", Clip);
  vi.stubGlobal("speechSynthesis", undefined);
  const config = opts();
  playMandarin({ ...config, src: "/unavailable.mp3" });
  expect(clips[0].src).toBe("/unavailable.mp3");
  clips[0].onerror!();
  expect(clips[1].src).toBe(mandarinClip("我"));
  expect(config.onFinish).not.toHaveBeenCalled();
  clips[1].onerror!();
  expect(config.onFinish).toHaveBeenCalledExactlyOnceWith(true);
});
it("chuyển sang MP3 nếu giọng được chọn không bắt đầu đọc", () => {
  vi.useFakeTimers();
  vi.stubGlobal("Audio", Clip);
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  const synth = {
    getVoices: () => [
      { lang: "en-US", name: "English" },
      { lang: "zh-CN", name: "Han" },
    ],
    speak: vi.fn(),
    cancel: vi.fn(),
  };
  vi.stubGlobal("speechSynthesis", synth);
  expect(voices()).toHaveLength(1);
  const config = opts();
  playMandarin({ ...config, voice: "Han" });
  expect(synth.speak).toHaveBeenCalledOnce();
  expect(clips).toHaveLength(0);
  vi.advanceTimersByTime(3000);
  expect(clips[0].src).toBe(mandarinClip("我"));
  clips[0].onended!();
  expect(config.onFinish).toHaveBeenCalledExactlyOnceWith(false);
});
