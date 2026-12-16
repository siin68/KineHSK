import { z } from "zod";
import { nfc } from "@/lib/normalization";

export const durations = [30, 60, 120] as const;
export const duration = z.union([z.literal(30), z.literal(60), z.literal(120)]);
export type Duration = z.infer<typeof duration>;
export type Result = "correct" | "wrong" | "tone" | "skip";
export type Reading = { pinyin: string; pinyinNumbered: string };

export const maxPicks = 500;
export const picks = z
  .array(
    z
      .object({
        source: z.enum(["favorite", "speech", "typing"]),
        id: z.string().trim().min(1).max(128),
      })
      .strict(),
  )
  .min(1)
  .max(maxPicks);
export type PickedWord = z.infer<typeof picks>[number];

function compact(raw: string) {
  return nfc(raw)
    .replace(/[\s’']/gu, "")
    .replace(/ü|u:/g, "v");
}
export function typingKeys(word: Reading, tones: boolean) {
  return tones ? compact(word.pinyinNumbered) : latinKeys(word.pinyin);
}
export function latinKeys(raw: string) {
  return compact(raw)
    .replace(/[ǖǘǚǜ]/g, "v")
    .normalize("NFD")
    .replace(/[\u0300\u0301\u0304\u030c1-5]/gu, "");
}

// Compare with this sense's reading. A missing tone and a supplied wrong tone
// are different answers. A neutral syllable may use 5 or no mark.
export function judge(
  guess: string | null,
  word: Reading,
  tones: boolean,
): Result {
  if (guess === null) return "skip";
  const input = compact(guess);
  const marked = compact(word.pinyin);
  if (input === marked || (!tones && input === latinKeys(marked)))
    return "correct";
  const numbers = compact(word.pinyinNumbered);
  if (
    /^(?:[a-z]+[1-5])+$/.test(numbers) &&
    latinKeys(numbers) === latinKeys(marked) &&
    new RegExp("^" + numbers.replaceAll("5", "5?") + "$").test(input)
  )
    return "correct";
  return latinKeys(input) === latinKeys(marked) ? "tone" : "wrong";
}

export function points(streak: number) {
  return 10 + Math.min(5, streak) * 2;
}
