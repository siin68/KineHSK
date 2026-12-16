import { z } from "zod";
import type { Report } from "./compare";
import type { Syllable } from "./reading";
import { id, request } from "@/lib/validation";

export const sourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("word"), id }).strict(),
  z.object({ kind: z.literal("example"), id }).strict(),
  z
    .object({ kind: z.literal("line"), id, position: z.int().min(0).max(100) })
    .strict(),
  z.object({ kind: z.literal("retry"), id, sentence: z.boolean() }).strict(),
]);
export type Source = z.infer<typeof sourceSchema>;
export const resultSchema = z
  .object({
    sound: z.enum(["same", "different", "missing", "unsure"]),
    tone: z.enum(["match", "adjust", "neutral", "unclear"]),
  })
  .strict();
export type Outcome = z.infer<typeof resultSchema>;
export const progressSchema = request
  .extend({
    source: sourceSchema,
    revision: z.string().min(1).max(1800),
    results: z.array(resultSchema).min(1).max(128),
  })
  .strict();
export type Change = {
  hanzi: string;
  streak: number;
  misses: number;
  state: "added" | "improved" | "cleared" | "unchanged";
};
export type Receipt = { changes: Change[]; pending: number };

export const revision = (target: { text: string; pinyin: string }) =>
  target.text + "|" + target.pinyin;
export function outcomes(report: Report): Outcome[] {
  return report.findings.flatMap((r) =>
    !r.target || r.sound === "extra"
      ? []
      : [{ sound: r.sound, tone: r.tone.status }],
  );
}
export const requiredMatches = 2;
export function assessWord(rows: Outcome[], slots: number[]) {
  const sound = rows.some(
    (r) => r.sound === "different" || r.sound === "missing",
  );
  const tones = rows.flatMap((r, i) => (r.tone === "adjust" ? [i] : []));
  const miss = sound || tones.length > 0;
  const correct =
    !miss &&
    rows.every((r) => r.sound === "same") &&
    slots.every((i) => rows[i]?.tone === "match");
  return { sound, tones, miss, correct };
}

type Lexeme = {
  id: string;
  hanzi: string;
  pinyin: string;
  reading: Syllable[];
};
export function groupWords(units: Syllable[], lexicon: Lexeme[]) {
  const ordered = lexicon
    .slice()
    .sort((a, b) => b.reading.length - a.reading.length);
  const groups: {
    hanzi: string;
    pinyin: string;
    senseId: string | null;
    offset: number;
    length: number;
  }[] = [];
  for (let i = 0; i < units.length;) {
    const match = ordered.find(
      (w) =>
        w.reading.length > 0 &&
        w.reading.every(
          (u, j) =>
            (j === 0 || !units[i + j - 1].pause) &&
            units[i + j]?.han === u.han &&
            units[i + j].sound === u.sound &&
            (units[i + j].py === u.py || u.han === "一" || u.han === "不"),
        ),
    );
    const length = match?.reading.length ?? 1;
    groups.push({
      hanzi: match?.hanzi ?? units[i].han,
      pinyin: match?.pinyin ?? units[i].py,
      senseId: match?.id ?? null,
      offset: i,
      length,
    });
    i += length;
  }
  return groups;
}
