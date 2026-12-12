import { z } from "zod";
export const id = z.string().trim().min(1).max(128);
export const email = z
  .email("Nhập địa chỉ email hợp lệ.")
  .max(254)
  .toLowerCase();
export const login = z.object({
  email,
  password: z
    .string()
    .min(10, "Dùng ít nhất 10 ký tự.")
    .max(128, "Tối đa 128 ký tự."),
});
export const signup = login.extend({
  name: z.string().trim().min(1, "Nhập tên của bạn.").max(64),
});
export const recovery = login.extend({
  code: z.string().trim().min(20).max(120),
});
export const tracks = {
  pinyin: "Phát âm",
  hsk: "HSK",
  daily: "Đời sống",
  hanzi: "Chữ Hán",
  office: "Văn phòng",
  factory: "Nhà máy",
};
export const settings = z
  .strictObject({
    dailyGoalMinutes: z.union([
      z.literal(10),
      z.literal(15),
      z.literal(30),
      z.literal(45),
    ]),
    timezone: z
      .string()
      .max(80)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat("vi", { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }),
    audioRate: z.number().min(0.7).max(1.2),
    voice: z.string().max(180),
    fontSize: z.int().min(44).max(96),
    theme: z.enum(["light", "system", "dark"]),
    showPinyin: z.boolean(),
    knownPinyin: z.boolean(),
    track: z.enum(["daily", "pinyin", "hsk", "hanzi", "office", "factory"]),
    goal: z.string().trim().min(1).max(60),
    newLimit: z.int().min(5).max(20),
    onboarding: z.int().min(0).max(4),
  })
  .partial();
export function safeReturn(raw?: string) {
  if (!raw || !/^\/(?![\/\\])[\w\-\u3400-\u9fff%/?&=.]*$/u.test(raw))
    return "/dashboard";
  return raw;
}
export const eventInput = z.object({
  type: z.enum([
    "write",
    "speak",
    "translate",
    "dialogue",
    "report",
    "replay",
    "hard",
  ]),
  subject: id,
  detail: z.string().max(800),
  requestId: z.uuid(),
});
export const request = z.object({ requestId: z.uuid() });
export const roles = z.enum(["LEARNER", "EDITOR", "REVIEWER", "ADMIN"]);
export const direction = z.enum(["READ", "RECALL", "LISTEN"]);
