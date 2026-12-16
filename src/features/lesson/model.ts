import { z } from "zod";
import { id } from "@/lib/validation";
const option = z.object({ id, label: z.string().min(1).max(550) });
const choices = z.array(option).min(2).max(16);
const base = z.object({
  question: z.string().min(1).max(800),
  cue: z.string().max(1200),
  senseId: id.optional(),
});
export const prompt = z.discriminatedUnion("type", [
  base.extend({
    type: z.enum(["meaning", "hanzi", "pinyin", "tone", "reading", "blank"]),
    options: choices,
  }),
  base.extend({
    type: z.literal("audio"),
    audio: z.string().min(1).max(400),
    options: choices,
  }),
  base.extend({ type: z.literal("typing") }),
  base.extend({ type: z.literal("order"), options: choices }),
  base.extend({ type: z.literal("match"), options: choices, left: choices }),
  base.extend({ type: z.enum(["stroke", "speaking"]) }),
]);
export const answer = z.discriminatedUnion("type", [
  z.object({
    type: z.enum([
      "meaning",
      "hanzi",
      "pinyin",
      "tone",
      "reading",
      "blank",
      "audio",
      "typing",
    ]),
    value: z.string().trim().min(1).max(300),
  }),
  z.object({
    type: z.enum(["match", "order"]),
    value: z.array(id).min(1).max(20),
  }),
  z.object({
    type: z.enum(["stroke", "speaking"]),
    value: z.enum(["again", "ok"]),
  }),
  z.object({ type: z.enum(["skip", "unavailable"]) }),
]);
export type Prompt = z.infer<typeof prompt>;
export type Answer = z.infer<typeof answer>;
export const labels: Record<Prompt["type"], string> = {
  meaning: "Nhận diện",
  pinyin: "Pinyin",
  hanzi: "Chữ Hán",
  typing: "Gõ chữ",
  tone: "Thanh điệu",
  audio: "Nghe hiểu",
  reading: "Đọc hiểu",
  match: "Ghép cặp",
  order: "Trật tự câu",
  blank: "Điền từ",
  stroke: "Viết nét",
  speaking: "Luyện nói",
};
export type Feedback = {
  senseId?: string;
  correct: boolean | null;
  solution: string;
  explanation: string;
  example?: string;
};
export type Question = {
  id: string;
  prompt: Prompt;
  cuePinyin?: string;
  answered: boolean;
  feedback?: Feedback;
  selected?: Answer;
};
export const keySchema = z.object({
  solutions: z.array(z.union([z.string().min(1), z.array(id)])).min(1),
  display: z.string().min(1),
  example: z.string().optional(),
});
export type Key = z.infer<typeof keySchema>;
export type Phrase = { text: string; pinyin: string; translationVi: string };
export const phrase = z.object({
  text: id,
  pinyin: z.string().min(1),
  translationVi: z.string().min(1),
});
export const lessonBody = z.object({
  grammar: z.string().min(1),
  examples: z.array(phrase).min(2),
});
export type LessonBody = z.infer<typeof lessonBody>;
