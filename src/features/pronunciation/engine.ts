import type { Model } from "vosk-browser";
import { mandarinClip } from "@/features/lesson/mandarin";
import { compare, timedUnits, align, type Token } from "./compare";
import { targetReading, type Target } from "./reading";
import { noTone } from "./tone";

const sampleRate = 16000;
const modelPath = "/speech/vosk-model-small-cn-0.22.tar.gz";
let loading: Promise<Model> | undefined;
let idle: number | undefined;
const modelError =
  "Chưa mở được gói giọng nói. Kiểm tra mạng, dung lượng lưu trữ và quyền lưu dữ liệu trang web.";

function open() {
  return import("vosk-browser").then(
    ({ Model }) =>
      new Promise<Model>((resolve, reject) => {
        const model = new Model(new URL(modelPath, location.origin).href, -1);
        const timer = window.setTimeout(fail, 90000);
        function fail() {
          clearTimeout(timer);
          model.terminate();
          reject(Error(modelError));
        }
        model.addEventListener("error", fail, { once: true });
        model.on("load", () => {
          clearTimeout(timer);
          model.removeEventListener("error", fail);
          if (!model.ready) return fail();
          resolve(model);
        });
      }),
  );
}

export function prepare() {
  clearTimeout(idle);
  if (!loading)
    loading = open().catch(() => {
      loading = undefined;
      throw Error(modelError);
    });
  idle = window.setTimeout(() => {
    const old = loading;
    loading = undefined;
    void old?.then(
      (m) => m.terminate(),
      () => {},
    );
  }, 300000);
  return loading;
}

async function decode(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("Chưa đọc được âm thanh.");
  const ctx = new OfflineAudioContext(1, sampleRate, sampleRate);
  const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  // MediaRecorder may add a short final codec frame after the 25 s stop.
  if (buffer.duration < 0.18 || buffer.duration > 25.5)
    throw Error("Hãy ghi một từ hoặc một câu từ 0,2 đến 25 giây để chấm.");
  const samples = buffer.getChannelData(0);
  let max = 0,
    squares = 0;
  for (const s of samples) {
    max = Math.max(max, Math.abs(s));
    squares += s * s;
  }
  if (max < 0.01 || squares / samples.length < 0.000004)
    throw Error("Giọng quá nhỏ. Đưa micro gần hơn rồi đọc lại.");
  const scale = Math.min(6, 0.92 / max);
  return samples.map((x) => x * scale);
}

function recognize(model: Model, samples: Float32Array, signal: AbortSignal) {
  signal.throwIfAborted();
  const recognizer = new model.KaldiRecognizer(sampleRate);
  return new Promise<Token[]>((resolve, reject) => {
    const fail = () =>
      reject(Error("Chưa nhận dạng được. Hãy thử một câu ngắn hơn."));
    const timer = window.setTimeout(() => finish(), 35000);
    const cancel = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    signal.addEventListener("abort", cancel, { once: true });
    function finish(tokens?: Token[]) {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      if (tokens) resolve(tokens);
      else fail();
    }
    recognizer.on("error", () => finish());
    recognizer.on("result", (m) => {
      if (m.event === "result") finish(m.result.result ?? []);
    });
    recognizer.setWords(true);
    recognizer.acceptWaveformFloat(samples, sampleRate);
    recognizer.retrieveFinalResult();
  }).finally(() => recognizer.remove());
}

export async function analyze(
  url: string,
  target: Target,
  signal: AbortSignal,
) {
  const samples = await decode(url, signal);
  signal.throwIfAborted();
  const model = await prepare();
  const tokens = await recognize(model, samples, signal);
  const report = compare(target, tokens, samples);
  const reference = mandarinClip(target.text);
  // If the recognizer also stumbles over a syllable in the lesson recording,
  // do not attribute that mismatch to the learner.
  if (
    reference &&
    report.findings.some((r) =>
      ["different", "missing", "extra"].includes(r.sound),
    )
  ) {
    try {
      const audio = await decode(reference, signal);
      const baseline = await recognize(model, audio, signal);
      const rows = align(targetReading(target), timedUnits(baseline, audio));
      const expected = rows.filter((r) => r.target);
      let index = 0;
      for (const row of report.findings) {
        if (!row.target) {
          if (
            rows.some((r) => !r.target && r.heard?.sound === row.heard?.sound)
          )
            row.sound = "unsure";
          continue;
        }
        const check = expected[index++];
        if (
          (row.sound === "different" || row.sound === "missing") &&
          check.sound !== "same"
        ) {
          row.sound = "unsure";
          if (report.findings.length > 1) row.tone = noTone;
        }
      }
    } catch {
      signal.throwIfAborted();
      // Reference audio is optional for newly imported lessons.
    }
  }
  return report;
}
