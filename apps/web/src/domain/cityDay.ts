import { DAY_START_HOUR, TZ } from "@busola/engine";
import type { ReelsSession } from "../hooks/useReelsSessions";
import { GOOD_DAY_SEC, MAX_SESSION_SEC, MIN_SESSION_SEC, nightSeconds, type Decision } from "./cityFromReels";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** A day under this much Reels time is a good day (it keeps the streak going). */
export { GOOD_DAY_SEC };

const partsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

/** Bucharest wall clock at `ms`, read as if it were UTC (so Date.UTC arithmetic works on it). */
function wallClock(ms: number): number {
  const p = Object.fromEntries(partsFormat.formatToParts(ms).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!);
}

/** Start of the city day that contains `ms`: 05:00 in Bucharest (the hour the city repairs itself). */
export function cityDayStart(ms: number): number {
  const wall = wallClock(ms);
  const offset = wall - Math.floor(ms / 60_000) * 60_000; // Bucharest minus UTC
  const d = new Date(wall - DAY_START_HOUR * HOUR_MS);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), DAY_START_HOUR) - offset;
}

/** One visit clipped to what counts: open ones end now, forgotten ones are capped, glances dropped. */
function counted(session: ReelsSession, nowMs: number): { start: number; end: number } | null {
  const end = Math.min(session.end ?? nowMs, session.start + MAX_SESSION_SEC * 1000);
  return (end - session.start) / 1000 >= MIN_SESSION_SEC ? { start: session.start, end } : null;
}

const overlapSec = (a: { start: number; end: number }, from: number, to: number) =>
  Math.max(0, Math.min(a.end, to) - Math.max(a.start, from)) / 1000;

export type DayBar = { start: number; reelsSec: number };
export type TimelineVisit = { from: number; to: number }; // 0..1 of the city day
export type TodayStats = {
  dayStart: number;
  reelsSec: number;
  nightSec: number;
  visits: number;
  leave: number;
  calm: number;
  timeline: TimelineVisit[];
  pins: { at: number; kind: Decision["kind"] }[]; // `at` as 0..1 of the city day
  now: number; // 0..1 of the city day
  week: DayBar[]; // the last 7 city days, oldest first, today last
  streak: number; // good days in a row, ending today (or yesterday while today is still good)
};

/** Everything the "Azi" tab shows, from the raw visits and decisions. */
export function todayStats(sessions: ReelsSession[], decisions: Decision[], nowMs: number): TodayStats {
  const dayStart = cityDayStart(nowMs);
  const dayEnd = dayStart + DAY_MS;
  const visits = sessions.flatMap((s) => counted(s, nowMs) ?? []);
  const frac = (ms: number) => Math.min(1, Math.max(0, (ms - dayStart) / DAY_MS));

  const today = visits.filter((v) => v.end > dayStart && v.start < dayEnd);
  const todays = decisions.filter((d) => d.at >= dayStart && d.at < dayEnd);
  const week = Array.from({ length: 7 }, (_, i) => {
    const start = cityDayStart(dayStart - (6 - i) * DAY_MS + HOUR_MS); // +1 h: safe across a DST change
    return { start, reelsSec: visits.reduce((sum, v) => sum + overlapSec(v, start, start + DAY_MS), 0) };
  });
  let streak = 0;
  for (let i = week.length - 1; i >= 0 && week[i]!.reelsSec < GOOD_DAY_SEC; i--) streak++;

  return {
    dayStart,
    reelsSec: week[6]!.reelsSec,
    nightSec: today.reduce((sum, v) => sum + nightSeconds(Math.max(v.start, dayStart), Math.min(v.end, dayEnd)), 0),
    visits: today.length,
    leave: todays.filter((d) => d.kind === "leave").length,
    calm: todays.filter((d) => d.kind === "calm").length,
    timeline: today.map((v) => ({ from: frac(v.start), to: frac(v.end) })),
    pins: todays.map((d) => ({ at: frac(d.at), kind: d.kind })),
    now: frac(nowMs),
    week,
    streak,
  };
}
