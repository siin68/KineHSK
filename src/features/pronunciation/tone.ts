import type { Syllable, Tone } from "./reading";
import { pitchContour } from "@/features/work/pitch";

export const instructions = [
  "Đọc ngắn và nhẹ, đừng nhấn mạnh.",
  "Giữ giọng cao vừa sức và ngang từ đầu đến cuối.",
  "Bắt đầu ở quãng giữa rồi nâng giọng rõ về cuối.",
  "Hạ giọng xuống thấp. Khi đọc riêng, nhấc nhẹ lên ở cuối.",
  "Bắt đầu cao rồi hạ nhanh, dứt khoát.",
];
export const direction = ["nhẹ", "ngang", "đi lên", "xuống thấp", "đi xuống"];
export type Pattern = "level" | "up" | "down" | "dip" | "low" | "unclear";
export type Measurement = {
  status: "match" | "adjust" | "unclear" | "neutral";
  pattern: Pattern;
  trace: number[];
};
const median = (values: number[]) => {
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
};
export const noTone: Measurement = {
  status: "unclear",
  pattern: "unclear",
  trace: [],
};

export function pitchTrack(samples: Float32Array) {
  // Pitch is expressed in semitones relative to this recording, never to a
  // reference speaker's absolute Hz. The frame centre is 22.5 ms after onset.
  const raw = pitchContour(samples, 16000, true);
  const voiced = raw.filter((v): v is number => v !== null);
  if (voiced.length < 8) return [];
  const center = median(voiced);
  return raw.map((h, i) => {
    if (!h || h / center < 0.53 || h / center > 1.87) return null;
    const neighbours = raw
      .slice(Math.max(0, i - 1), i + 2)
      .filter((v): v is number => !!v && Math.abs(Math.log2(v / h)) < 0.21);
    return neighbours.length < 2
      ? null
      : 12 * Math.log2(median(neighbours) / center);
  });
}

export function segment(track: (number | null)[], start: number, end: number) {
  return track.slice(
    Math.max(0, Math.ceil(100 * start - 2.25)),
    Math.ceil(100 * end - 2.25),
  );
}

// The beginning of a word window may include a few frames of the previous
// vowel before an unvoiced consonant. Keep a clearly dominant vowel only.
function vowel(frames: (number | null)[]) {
  const runs: number[][] = [];
  let gap = 0;
  for (const value of frames) {
    if (value === null) {
      gap++;
      continue;
    }
    const last = runs.at(-1);
    if (
      !last ||
      gap >= 5 ||
      (gap >= 2 && Math.abs(value - last[last.length - 1]) > 4.5)
    ) {
      runs.push([value]);
    } else last.push(value);
    gap = 0;
  }
  const [main = [], ...other] = runs.sort((a, b) => b.length - a.length);
  const rest = other.reduce((n, run) => n + run.length, 0);
  if (main.length < 2 * rest || rest > 7) return [];
  return main;
}

export function assessTone(
  reading: Pick<Syllable, "tone" | "variable">,
  frames: (number | null)[],
  isolated = false,
): Measurement {
  const expected: Tone = reading.tone;
  if (expected === 0) return { ...noTone, status: "neutral" };
  if (reading.variable || frames.length < 9) return noTone;
  const voiced = vowel(frames);
  if (voiced.length < 8 || voiced.length < frames.length * 0.24) return noTone;
  if (voiced.some((v, i) => i > 0 && Math.abs(v - voiced[i - 1]) > 4.5))
    return noTone;
  const bins = Math.min(10, Math.floor(voiced.length / 2));
  const trace = Array.from({ length: bins }, (_, i) =>
    median(
      voiced.slice(
        Math.floor((i * voiced.length) / bins),
        Math.floor(((i + 1) * voiced.length) / bins),
      ),
    ),
  );
  const start = trace[0],
    end = trace[trace.length - 1];
  const bottom = Math.min(...trace),
    top = Math.max(...trace);
  const rising = end - bottom,
    falling = top - end,
    drop = start - bottom;
  const movement = trace
    .slice(1)
    .reduce((sum, v, i) => sum + Math.abs(v - trace[i]), 0);
  if (top - bottom > 14 || movement > 2 * (top - bottom) + 4) return noTone;
  const dip = drop >= 2.5 && rising >= 2.4 && trace.indexOf(bottom) > 0;
  const level = top - bottom <= 2.3;
  const low = !isolated && median(trace) < -1.6;
  const up = rising >= 2.3 && end - start > 1.1 && falling < 1.5;
  const down = falling >= 3.3 && end - start < -2.2 && rising < 1.6;
  const pattern: Pattern = dip
    ? "dip"
    : up
      ? "up"
      : down
        ? "down"
        : level
          ? low
            ? "low"
            : "level"
          : "unclear";
  let status: Measurement["status"] = "unclear";
  if (expected === 1) {
    if (level && !low) status = "match";
    else if ((down && falling > 4.5) || (up && rising > 3.8) || dip)
      status = "adjust";
  } else if (expected === 2) {
    if (up || (dip && rising >= 3.5 && end > start)) status = "match";
    else if (
      (down && falling > 4.2) ||
      (level && !low && voiced.length >= 15 && top - bottom < 1.3)
    )
      status = "adjust";
  } else if (expected === 3) {
    if (dip || (low && (!up || end < 1)) || (down && end < -1.5 && start < 3))
      status = "match";
    else if (
      (up && end - start > 4 && drop < 1.2) ||
      (down && falling > 8 && start > 3.5)
    )
      status = "adjust";
  } else if (expected === 4) {
    if (down) status = "match";
    else if (
      (up && rising >= 3.1) ||
      (level && top - bottom < 1.5 && voiced.length >= 14)
    )
      status = "adjust";
  }
  return { status, pattern, trace };
}
