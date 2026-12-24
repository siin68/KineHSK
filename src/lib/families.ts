import { RADICAL_VI } from "./tones";

export type FamilyWord = {
  id?: string;
  simplified: string;
  pinyin: string;
  meaningVi: string;
  track?: string;
};

export type RadicalFamily = {
  radical: string;
  meaningVi: string;
  chars: string[];
  words: FamilyWord[];
};

export function buildRadicalFamilies(
  words: FamilyWord[],
  radicals: Record<string, string>,
  minWords = 2,
): RadicalFamily[] {
  const byRadical = new Map<
    string,
    { chars: Set<string>; words: Map<string, FamilyWord> }
  >();

  for (const word of words) {
    const clean = word.simplified.trim();
    if (!clean) continue;
    const wordKey = clean + "|" + word.pinyin.trim();
    for (const ch of clean) {
      const rad = radicals[ch];
      if (!rad) continue;
      let group = byRadical.get(rad);
      if (!group) {
        group = { chars: new Set(), words: new Map() };
        byRadical.set(rad, group);
      }
      group.chars.add(ch);
      if (!group.words.has(wordKey)) {
        group.words.set(wordKey, word);
      }
    }
  }

  return [...byRadical.entries()]
    .map(([radical, group]) => ({
      radical,
      meaningVi: RADICAL_VI[radical] || "",
      chars: [...group.chars],
      words: [...group.words.values()],
    }))
    .filter((f) => f.words.length >= minWords)
    .sort(
      (a, b) =>
        b.words.length - a.words.length || a.radical.localeCompare(b.radical),
    );
}
