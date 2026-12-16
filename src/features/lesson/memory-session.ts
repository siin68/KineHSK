import { z } from "zod";
import type { MemoryWord } from "./memory-model";

const attempt = z.object({
  recallId: z.string().min(1),
  result: z.enum(["correct", "wrong", "skip", "tone"]),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  dueAt: z.iso.datetime().optional(),
});
const session = z.object({
  group: z.int().nonnegative(),
  ids: z.array(z.string()).min(1).max(4),
  stage: z.enum(["listen", "recall", "speak", "use", "done"]),
  index: z.int().nonnegative(),
  answers: z.record(z.string(), attempt),
  hint: z.boolean(),
  revealed: z.boolean(),
});
export type Session = z.infer<typeof session>;
export function start(group: number, words: MemoryWord[]): Session {
  return {
    group,
    ids: words.map((w) => w.id),
    stage: "listen",
    index: 0,
    answers: {},
    hint: false,
    revealed: false,
  };
}

export function restoreSession(raw: string | null, groups: MemoryWord[][]) {
  if (raw) {
    try {
      const s = session.parse(JSON.parse(raw));
      const words = groups[s.group]?.filter((w) => s.ids.includes(w.id));
      if (
        words?.length === s.ids.length &&
        words[s.index] &&
        words.every((w, i) => {
          const row = s.answers[w.id];
          if (s.stage === "listen") return !row;
          if (s.stage === "recall")
            return i === s.index || (i < s.index ? !!row : !row);
          return (
            !!row &&
            ((s.stage === "speak" && i >= s.index) ||
              !!(row.rating && row.dueAt))
          );
        })
      )
        return s;
    } catch {
      /* Discard an incomplete or obsolete tab draft. */
    }
  }
  return start(0, groups[0]);
}

export function nextStep(s: Session): Session {
  const last = s.index + 1 === s.ids.length;
  const next = {
    listen: "recall",
    recall: "speak",
    speak: "use",
    use: "done",
    done: "done",
  } as const;
  return {
    ...s,
    hint: false,
    revealed: false,
    index: last ? 0 : s.index + 1,
    stage: last ? next[s.stage] : s.stage,
  };
}
