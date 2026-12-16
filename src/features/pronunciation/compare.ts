import {
  targetReading,
  transcriptUnits,
  type Target,
  type Syllable,
} from "./reading";
import {
  assessTone,
  noTone,
  pitchTrack,
  segment,
  type Measurement,
} from "./tone";

export type Token = { word: string; conf: number; start: number; end: number };
type Heard = ReturnType<typeof transcriptUnits>[number] & Omit<Token, "word">;
export type Finding = {
  target?: Syllable;
  heard?: Heard;
  sound: "same" | "different" | "missing" | "extra" | "unsure";
  tone: Measurement;
};
export type Report = { findings: Finding[] };
const rate = 16000;

// Vosk returns word times. Refine internal syllable boundaries at local energy
// valleys rather than assuming that all syllables have the same duration.
function boundary(samples: Float32Array, center: number, width: number) {
  let result = center,
    best = Infinity;
  const radius = Math.min(width * 0.28, 0.1);
  for (let t = center - radius; t <= center + radius; t += 0.005) {
    let energy = 0;
    const mid = Math.round(t * rate);
    for (let j = mid - 120; j < mid + 120; j++)
      energy += (samples[j] ?? 0) ** 2;
    const score = Math.log(energy + 0.001) + 1.2 * ((t - center) / radius) ** 2;
    if (score < best) {
      best = score;
      result = t;
    }
  }
  return result;
}

export function timedUnits(tokens: Token[], samples: Float32Array) {
  const heard: Heard[] = [];
  for (const { word, start, end, conf } of tokens) {
    if (
      !Number.isFinite(start + end + conf) ||
      start < 0 ||
      end <= start ||
      start >= samples.length / rate
    )
      continue;
    const parts = transcriptUnits(word);
    const width = (end - start) / parts.length;
    let from = start;
    for (const [i, p] of parts.entries()) {
      const to =
        i === parts.length - 1
          ? end
          : boundary(samples, start + width * (i + 1), width);
      const prev = heard.at(-1);
      if (p.han === "儿" && prev && /^[哪那这点玩]$/u.test(prev.han)) {
        prev.han += "儿";
        prev.sound += "r";
        prev.py += "r";
        prev.end = to;
      } else heard.push({ ...p, start: from, end: to, conf });
      from = to;
    }
  }
  return heard;
}

function equal(a: Syllable, b: Heard) {
  return (
    a.han === b.han ||
    a.sound === b.sound ||
    (a.han === "谁" && ["shui", "shei"].includes(b.sound))
  );
}

export function align(want: Syllable[], heard: Heard[]) {
  const costs = Array.from({ length: want.length + 1 }, (_, i) =>
    Array.from({ length: heard.length + 1 }, (_, j) => i + j),
  );
  const penalty = (i: number, j: number) =>
    equal(want[i - 1], heard[j - 1]) ? 0 : 1;
  for (let i = 1; i <= want.length; i++)
    for (let j = 1; j <= heard.length; j++) {
      costs[i][j] = Math.min(
        costs[i - 1][j - 1] + penalty(i, j),
        costs[i][j - 1] + 1,
        costs[i - 1][j] + 1,
      );
    }
  const rows: Finding[] = [];
  let i = want.length,
    j = heard.length;
  while (i || j) {
    if (i && j && costs[i][j] === costs[i - 1][j - 1] + penalty(i, j)) {
      const a = want[--i],
        b = heard[--j];
      const same = equal(a, b);
      const sound =
        b.conf < (same ? 0.53 : 0.76) ? "unsure" : same ? "same" : "different";
      rows.push({ target: a, heard: b, sound, tone: noTone });
    } else if (i && costs[i][j] === costs[i - 1][j] + 1) {
      rows.push({ target: want[--i], sound: "missing", tone: noTone });
    } else {
      const b = heard[--j];
      rows.push({
        heard: b,
        sound: b.conf >= 0.76 ? "extra" : "unsure",
        tone: noTone,
      });
    }
  }
  return rows.reverse();
}

export function compare(
  target: Target,
  tokens: Token[],
  samples: Float32Array,
): Report {
  const want = targetReading(target);
  const heard = timedUnits(tokens, samples);
  if (!want.length || !heard.length)
    throw Error("Chưa nghe rõ tiếng Trung. Hãy nói gần micro hơn và thử lại.");
  const findings = align(want, heard);
  const track = pitchTrack(samples);
  if (!track.length)
    throw Error("Chưa đo được giọng nói. Hãy đọc lại ở nơi yên tĩnh.");
  for (const row of findings) {
    const { target: a, heard: b } = row;
    if (!a || !b) continue;
    // In an isolated attempt we can describe the contour even if the
    // recognizer is unsure of the only syllable. Never infer pitch from text.
    const isolated = want.length === 1 && heard.length === 1;
    if (!isolated && (row.sound !== "same" || b.conf < 0.6)) continue;
    row.tone = assessTone(a, segment(track, b.start, b.end), isolated);
  }
  return { findings };
}
