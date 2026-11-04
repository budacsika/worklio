import { TZDate } from "@date-fns/tz";

const LOCALE = "hu-HU";

function format(iso: string, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, ...options }).format(new Date(iso));
}

export function formatDate(iso: string, timeZone: string): string {
  return format(iso, timeZone, { year: "numeric", month: "short", day: "numeric", weekday: "short" });
}

export function formatTime(iso: string, timeZone: string): string {
  return format(iso, timeZone, { hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(iso: string, timeZone: string): string {
  return format(iso, timeZone, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRange(startIso: string, endIso: string, timeZone: string): string {
  const sameDay = toDayKey(startIso, timeZone) === toDayKey(endIso, timeZone);
  return sameDay
    ? `${formatDate(startIso, timeZone)}, ${formatTime(startIso, timeZone)}–${formatTime(endIso, timeZone)}`
    : `${formatDateTime(startIso, timeZone)} – ${formatDateTime(endIso, timeZone)}`;
}

function parts(iso: string, timeZone: string): Record<string, string> {
  const items = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  return Object.fromEntries(items.map((item) => [item.type, item.value]));
}

/** A cég időzónája szerinti nap, `YYYY-MM-DD` alakban. */
export function toDayKey(iso: string, timeZone: string): string {
  const { year, month, day } = parts(iso, timeZone);
  return `${year}-${month}-${day}`;
}

/** UTC-ből `datetime-local` mezőbe, a cég időzónájában. */
export function toLocalInput(iso: string | null, timeZone: string): string {
  if (!iso) return "";
  const { year, month, day, hour, minute } = parts(iso, timeZone);
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

/** `datetime-local` érték a cég időzónájából UTC-be. */
export function fromLocalInput(value: string, timeZone: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour = "0", minute = "0"] = match;
  const date = new TZDate(+year, +month - 1, +day, +hour, +minute, timeZone);
  return new Date(date.getTime()).toISOString();
}

/** A listák naptárlapjához: nap, rövid hónap és rövid hétnap. */
export function formatDayBlock(iso: string, timeZone: string): { day: string; month: string; weekday: string } {
  return {
    day: format(iso, timeZone, { day: "2-digit" }).replace(".", ""),
    month: format(iso, timeZone, { month: "short" }).replace(".", "").concat("."),
    weekday: format(iso, timeZone, { weekday: "short" }).toLocaleLowerCase("hu"),
  };
}
