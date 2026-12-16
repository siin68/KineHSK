import type { Phrase } from "./model";
import { judge } from "@/features/pinyin/rules";

export type MemoryWord = {
  id: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
  sample: Phrase;
  speech: Phrase;
  prompt?: { task: string; frame: string; pinyin: string; tip: string };
};

export function examplesFor(hanzi: string, phrases: Phrase[]) {
  const candidates = phrases.filter(
    (e) => e.text.includes(hanzi) && e.translationVi && e.pinyin,
  );
  const standalone = candidates.filter(
    ({ text }) =>
      !(
        (hanzi === "合格" && text.includes("不合格")) ||
        (hanzi === "你" && text.includes("你好")) ||
        (hanzi === "水" && text.includes("水果"))
      ),
  );
  return (standalone.length ? standalone : candidates).sort((a, b) => {
    const rank = (s: string) => {
      const start = s.indexOf(hanzi);
      return s.length + (s.indexOf(hanzi, start + hanzi.length) >= 0 ? 30 : 0);
    };
    return (
      rank(a.text) - rank(b.text) ||
      (a.text < b.text ? -1 : a.text > b.text ? 1 : 0)
    );
  });
}

export function groupsOf<T>(words: T[]) {
  const groups: T[][] = [];
  for (let i = 0; i < words.length;) {
    const group = words.slice(i, words.length - i === 4 ? i + 4 : i + 3);
    groups.push(group);
    i += group.length;
  }
  return groups;
}

export function recallResult(
  guess: string | null,
  hanzi: string,
  reading: { pinyin: string; pinyinNumbered: string },
) {
  if (guess?.trim() === hanzi) return "correct";
  return judge(guess, reading, false);
}
export type RecallResult = ReturnType<typeof recallResult>;
export type Rating = 1 | 2 | 3;

export function intervalGrade(
  rating: Rating,
  recall: RecallResult,
  hint: boolean,
) {
  if (rating === 1) return 1;
  return hint || recall !== "correct" ? 2 : rating;
}
