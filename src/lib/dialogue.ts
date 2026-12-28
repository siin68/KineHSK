export type DialogueLine = {
  text: string;
  pinyin: string;
  translationVi: string;
};

export type DialogueScenario = {
  slug: string;
  title: string;
  track: string;
  objective: string;
  lines: DialogueLine[];
};

export type SpeakingSituation = {
  slug: string;
  lessonTitle: string;
  track: string;
  term: string;
  task: string;
  frame: string;
  pinyin: string;
  tip: string;
  sample?: DialogueLine;
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Pick natural multiple-choice response options for silent / guided conversation practice.
 * Always includes `target` plus up to `count - 1` distinct distractors close in length/track.
 */
export function buildResponseChoices(
  allLines: (DialogueLine & { track?: string })[],
  target: DialogueLine & { track?: string },
  count = 3,
): DialogueLine[] {
  const seen = new Set<string>([target.text]);
  const pool = allLines
    .filter((line) => {
      if (seen.has(line.text)) return false;
      seen.add(line.text);
      return true;
    })
    .map((line) => {
      const sameTrack = target.track && line.track === target.track ? 0 : 1;
      const lenDiff = Math.abs(line.text.length - target.text.length);
      const tie = hashSeed(target.text + "|" + line.text) % 17;
      return { line, score: sameTrack * 12 + lenDiff * 2 + tie };
    })
    .sort((a, b) => a.score - b.score);

  const picked: DialogueLine[] = [
    {
      text: target.text,
      pinyin: target.pinyin,
      translationVi: target.translationVi,
    },
    ...pool.slice(0, Math.max(0, count - 1)).map(({ line }) => ({
      text: line.text,
      pinyin: line.pinyin,
      translationVi: line.translationVi,
    })),
  ];

  // Deterministic shuffle per target line so answer position varies naturally without flicker.
  return picked.sort(
    (a, b) =>
      hashSeed(target.text + ":" + a.text) -
      hashSeed(target.text + ":" + b.text),
  );
}

export const DIALOGUE_TRACKS: readonly [string, string][] = [
  ["all", "Tất cả"],
  ["daily", "Đời sống"],
  ["office", "Văn phòng"],
  ["factory", "Nhà máy"],
  ["hsk", "HSK"],
];

export function filterByTrack<T extends { track: string }>(
  items: readonly T[],
  track: string,
): T[] {
  if (track === "all") return [...items];
  return items.filter((item) => item.track === track);
}
