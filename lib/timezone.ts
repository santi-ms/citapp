export const DEFAULT_BUSINESS_TIMEZONE = "America/Argentina/Buenos_Aires";

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string) {
  const normalized = timeZone || DEFAULT_BUSINESS_TIMEZONE;
  const cached = formatterCache.get(normalized);
  if (cached) return cached;

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: normalized,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  formatterCache.set(normalized, formatter);
  return formatter;
}

function getZonedParts(date: Date, timeZone: string): DateParts {
  const parts = getFormatter(timeZone).formatToParts(date);
  const map = new Map(parts.map((p) => [p.type, p.value]));
  return {
    year: Number(map.get("year")),
    month: Number(map.get("month")),
    day: Number(map.get("day")),
    hour: Number(map.get("hour")),
    minute: Number(map.get("minute")),
    second: Number(map.get("second")),
  };
}

function partsAsUtcMillis(parts: DateParts) {
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

export function normalizeBusinessTimezone(timeZone?: string | null) {
  return timeZone || DEFAULT_BUSINESS_TIMEZONE;
}

export function utcDateOnlyString(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function normalizeTime(time: string): string {
  const match = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return time.replace(/\s/g, "");
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const ampm = match[3]?.toUpperCase();
  if (ampm === "PM" && hour !== 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
}

export function addDaysToDateString(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  return d.toISOString().slice(0, 10);
}

export function getDayOfWeekForDateString(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
}

export function localDateTimeToUtc(date: string, time: string, timeZone?: string | null) {
  const tz = normalizeBusinessTimezone(timeZone);
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = normalizeTime(time).split(":").map(Number);
  const expectedUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  const zonedParts = getZonedParts(new Date(expectedUtc), tz);
  const actualUtc = partsAsUtcMillis(zonedParts);
  return new Date(expectedUtc - (actualUtc - expectedUtc));
}

export function businessDateToUtcRange(date: string, timeZone?: string | null) {
  return {
    start: localDateTimeToUtc(date, "00:00", timeZone),
    end: localDateTimeToUtc(addDaysToDateString(date, 1), "00:00", timeZone),
  };
}

export function businessDateRangeToUtc(fromDate: string, toDate: string, timeZone?: string | null) {
  return {
    start: localDateTimeToUtc(fromDate, "00:00", timeZone),
    end: localDateTimeToUtc(addDaysToDateString(toDate, 1), "00:00", timeZone),
  };
}

export function utcToBusinessDateString(date: Date, timeZone?: string | null) {
  const parts = getZonedParts(date, normalizeBusinessTimezone(timeZone));
  return `${parts.year.toString().padStart(4, "0")}-${parts.month.toString().padStart(2, "0")}-${parts.day
    .toString()
    .padStart(2, "0")}`;
}

export function getBusinessMonthRange(date: Date, timeZone?: string | null) {
  const parts = getZonedParts(date, normalizeBusinessTimezone(timeZone));
  const monthStart = `${parts.year.toString().padStart(4, "0")}-${parts.month.toString().padStart(2, "0")}-01`;
  const nextMonth = new Date(Date.UTC(parts.year, parts.month, 1, 12, 0, 0)).toISOString().slice(0, 10);
  return {
    start: localDateTimeToUtc(monthStart, "00:00", timeZone),
    end: localDateTimeToUtc(nextMonth, "00:00", timeZone),
  };
}
