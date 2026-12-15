import type { CityConfig } from "./city-config";

const DAY_MS = 24 * 60 * 60 * 1000;
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(tz: string): Intl.DateTimeFormat {
  let fmt = formatters.get(tz);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      hourCycle: "h23",
    });
    formatters.set(tz, fmt);
  }
  return fmt;
}

/** Maps instants to city days: a day starts at `dayStartHour` local time, not at midnight. */
export class DayBoundary {
  constructor(private readonly config: CityConfig) {}

  /** "YYYY-MM-DD" of the city day that contains `ts`. */
  dayKey(ts: number, tz = this.config.tz, dayStartHour = this.config.dayStartHour): string {
    const parts = formatterFor(tz).formatToParts(ts);
    const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
    // Calendar arithmetic in UTC, so summer time cannot shift the date.
    const day = part("day") - (part("hour") < dayStartHour ? 1 : 0);
    return new Date(Date.UTC(part("year"), part("month") - 1, day)).toISOString().slice(0, 10);
  }

  /** Number of day starts between the day `fromKey` and `toTs`; never negative. */
  boundariesCrossed(fromKey: string, toTs: number, tz = this.config.tz): number {
    return Math.max(0, (Date.parse(this.dayKey(toTs, tz)) - Date.parse(fromKey)) / DAY_MS);
  }
}
