import { getLang, tr, type Key } from "./i18n";

// Deadlines in the data are ISO dates, ISO date-times or "YYYY-MM"; anything else is shown as text.
// The result is the last moment that still counts: the end of that day, or of that month, on the student's clock.
export function parseDeadline(value: string | null): Date | null {
  if (!value) return null;
  const match = value.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?(T[\d:]+([+-]\d{2}:\d{2}|Z)?)?$/);
  if (!match) return null;
  const [, y, m, d, time] = match;
  const date = time ? new Date(value) : d ? new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 59) : new Date(Number(y), Number(m), 0, 23, 59, 59);
  return Number.isNaN(date.getTime()) ? null : date;
}

// True when every date in a free-text event period is over ("2026-04-24/2026-04-26"); false when it names no date.
export function eventIsOver(eventDates: string | null, now: Date): boolean {
  const days = (eventDates?.match(/\d{4}-\d{2}(?:-\d{2})?(?!\d)/g) ?? []).map(parseDeadline);
  return days.length > 0 && days.every((d) => d !== null && d < now);
}

// Whole calendar days: 0 is today, 1 is tomorrow, whatever the hour.
export function daysUntil(date: Date, now = new Date()): number {
  const midnight = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((midnight(date) - midnight(now)) / 86_400_000);
}

// Browsers have no Albanian date names, so the English date is built first and its month and weekday are translated.
export function formatDay(date: Date, parts: Intl.DateTimeFormatOptions): string {
  const english = date.toLocaleDateString("en-GB", parts).replace("Sept ", "Sep ");
  if (getLang() === "en") return english;
  return english.replace(/[A-Z][a-z]+/g, (name) => tr(`dates.${name.length > 3 || (name === "May" && parts.month === "long") ? `long${name}` : name.toLowerCase()}` as Key));
}

// "2027-03" stays "Mar 2027" (the day is not known), and a deadline with an hour shows it.
// withTime false gives the date as written in the data, the same on the server and in every time zone.
export function formatDate(value: string | null, withTime = true): string {
  if (!value) return tr("common.tba");
  const shown = withTime ? value : value.slice(0, 10);
  const date = parseDeadline(shown);
  if (!date) return value;
  if (/^\d{4}-\d{2}$/.test(shown)) return formatDay(date, { month: "short", year: "numeric" });
  const text = formatDay(date, { day: "numeric", month: "short", year: "numeric" });
  const hour = shown.includes("T") ? date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : null;
  return hour ? `${text}, ${hour}` : text;
}

const MONTHS = () => [tr("dates.jan"), tr("dates.feb"), tr("dates.mar"), tr("dates.apr"), tr("dates.may"), tr("dates.jun"), tr("dates.jul"), tr("dates.aug"), tr("dates.sep"), tr("dates.oct"), tr("dates.nov"), tr("dates.dec")];
const day = (iso: string) => ({ y: iso.slice(0, 4), m: MONTHS()[Number(iso.slice(5, 7)) - 1], d: iso.length > 7 ? String(Number(iso.slice(8, 10))) : "" });
const one = (iso: string) => {
  const x = day(iso);
  return [x.d, x.m, x.y].filter(Boolean).join(" ");
};

// Event dates are free text with ISO dates inside ("2027-09-12/2027-09-19", "RIPE 94: 2027-05-24/2027-05-28").
// This turns every date and range in it into "12–19 Sep 2027" style and leaves the words around them alone.
export function formatEventDates(value: string | null): string {
  if (!value) return tr("common.tba");
  const ISO = String.raw`\d{4}-\d{2}(?:-\d{2})?`;
  return value
    .replace(new RegExp(String.raw`(${ISO})\s*(?:/|to)\s*(${ISO})`, "g"), (_, a: string, b: string) => {
      const x = day(a);
      const y = day(b);
      if (x.y !== y.y || !x.d || !y.d) return `${one(a)} – ${one(b)}`;
      if (x.m === y.m) return `${x.d}–${y.d} ${y.m} ${y.y}`;
      return `${x.d} ${x.m} – ${y.d} ${y.m} ${y.y}`;
    })
    .replace(new RegExp(String.raw`(?<![\d–])(${ISO})(?!\d)`, "g"), (iso: string) => one(iso))
    .replace(/\b(\d{4})\/(\d{4})\b/g, "$1–$2");
}
