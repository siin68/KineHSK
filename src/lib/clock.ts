import { subDays, format } from "date-fns";
export function day(d: Date, tz: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
export function dates(tz: string, size: number, now = new Date()) {
  const end = new Date(day(now, tz) + "T12:00:00");
  return Array.from({ length: size }, (_, i) =>
    format(subDays(end, size - i - 1), "yyyy-MM-dd"),
  );
}
export function streak(active: Set<string>, tz: string, now = new Date()) {
  const days = dates(tz, active.size + 2, now).reverse();
  if (!active.has(days[0])) days.shift();
  return days.findIndex((d) => !active.has(d));
}
