// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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
it("Service Worker xử lý đúng yêu cầu Range (HTTP 206) cho MP3 mà không lỗi cache.put", async () => {
  const swSource = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");
  const listeners = new Map<string, (e: unknown) => void>();
  const store = new Map<string, Response>();
  const fakeCache = {
    addAll: vi.fn(async () => {}),
    match: vi.fn(async (req: string | Request) => {
      const k = typeof req === "string" ? req : new URL(req.url).pathname;
      const found = store.get(k);
      return found ? found.clone() : undefined;
    }),
    put: vi.fn(async (req: string | Request, res: Response) => {
      if (res.status === 206) {
        throw new TypeError(
          "Partial response (status code 206) is unsupported",
        );
      }
      const k = typeof req === "string" ? req : new URL(req.url).pathname;
      store.set(k, res.clone());
    }),
  };
  const fakeSelf = {
    location: { origin: "https://kine-hsk.vercel.app" },
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
    addEventListener: (type: string, fn: (e: unknown) => void) =>
      listeners.set(type, fn),
  };
  const payload = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const fakeFetch = vi.fn(async (input: string | Request) => {
    const isRange =
      typeof input !== "string" && input.headers.get("range") !== null;
    if (isRange) {
      return new Response(payload, {
        status: 206,
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Range": "bytes 0-9/10",
        },
      });
    }
    return new Response(payload, {
      status: 200,
      headers: { "Content-Type": "audio/mpeg" },
    });
  });

  const runSw = new Function("self", "caches", "fetch", swSource);
  runSw(
    fakeSelf,
    {
      open: async () => fakeCache,
      keys: async () => [],
      delete: async () => true,
    },
    fakeFetch,
  );

  const onFetch = listeners.get("fetch")!;
  let responded!: Promise<Response>;
  const bg: Promise<unknown>[] = [];
  onFetch({
    request: new Request(
      "https://kine-hsk.vercel.app/audio/zh-v1/3740207014.mp3",
      { headers: { Range: "bytes=0-" } },
    ),
    respondWith: (p: Promise<Response>) => {
      responded = p;
    },
    waitUntil: (p: Promise<unknown>) => bg.push(p),
  });

  const first = await responded;
  expect(first.status).toBe(206);
  await Promise.all(bg);
  expect(store.has("/audio/zh-v1/3740207014.mp3")).toBe(true);

  // Second request (now offline from cache) with partial Range returns valid 206 slice.
  fakeFetch.mockRejectedValue(new Error("offline"));
  onFetch({
    request: new Request(
      "https://kine-hsk.vercel.app/audio/zh-v1/3740207014.mp3",
      { headers: { Range: "bytes=2-5" } },
    ),
    respondWith: (p: Promise<Response>) => {
      responded = p;
    },
    waitUntil: () => {},
  });
  const cached = await responded;
  expect(cached.status).toBe(206);
  expect(cached.headers.get("Content-Range")).toBe("bytes 2-5/10");
  expect(new Uint8Array(await cached.arrayBuffer())).toEqual(
    new Uint8Array([3, 4, 5, 6]),
  );
});
