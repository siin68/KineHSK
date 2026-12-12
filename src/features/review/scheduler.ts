import {
  createEmptyCard,
  fsrs,
  TypeConvert,
  type CardInput,
  type Grade,
} from "ts-fsrs";
export const schedulerVersion = "ts-fsrs@5.4.2";
const engine = fsrs({ enable_fuzz: false });
export const fresh = (now = new Date()) => createEmptyCard(now);
export const restore = (state: unknown) => TypeConvert.card(state as CardInput);
export function preview(state: unknown, now: Date) {
  const options = engine.repeat(restore(state), now);
  return ([1, 2, 3, 4] as Grade[]).map((value) => options[value].card);
}
