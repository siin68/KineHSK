import {
  prompt,
  keySchema,
  answer,
  type Prompt,
} from "@/features/lesson/model";
import { typed } from "@/lib/normalization";
import { check, digest } from "./security";
export function shuffled<T extends { id: string }>(items: T[], seed: string) {
  return [...items].sort((a, b) =>
    digest(seed + a.id).localeCompare(digest(seed + b.id)),
  );
}
export function publicPrompt(raw: unknown, seed: string): Prompt {
  const p = prompt.parse(raw);
  if ("options" in p) p.options = shuffled(p.options, seed);
  return p;
}
export function grade(raw: unknown, secret: unknown, input: unknown) {
  const q = prompt.parse(raw),
    a = answer.parse(input),
    key = keySchema.parse(secret);
  if (a.type === "unavailable") {
    check(q.type === "audio", 400);
    return null;
  }
  if (a.type === "skip")
    return ["speaking", "stroke"].includes(q.type) ? null : false;
  check(
    "value" in a && a.type === q.type,
    400,
    "Kiểu câu trả lời không hợp lệ.",
  );
  if (q.type === "stroke" || q.type === "speaking") return null;
  const value = a.value;
  if ("options" in q) {
    const ids = Array.isArray(value) ? value : [value];
    check(
      ids.length ===
        (["match", "order"].includes(q.type) ? q.options.length : 1) &&
        new Set(ids).size === ids.length &&
        ids.every((i) => q.options.some((o) => o.id === i)),
      400,
      "Hãy chọn đầy đủ các mục.",
    );
  }
  return key.solutions.some((s) =>
    Array.isArray(s)
      ? JSON.stringify(s) === JSON.stringify(value)
      : typeof value === "string" &&
        (q.type === "typing" ? typed(s) === typed(value) : s === value),
  );
}
export function weighted(rows: { correct: boolean | null; weight: number }[]) {
  const total = rows.reduce(
    (n, r) => n + (r.correct === null ? 0 : r.weight),
    0,
  );
  return total
    ? Math.round(
        (100 * rows.reduce((n, r) => n + (r.correct ? r.weight : 0), 0)) /
          total,
      )
    : null;
}
