import { describe, expect, it } from "vitest";
import { cityDayAt, cityDayStart, GOOD_DAY_SEC, todayStats } from "./cityDay";

const MIN = 60_000;
const at = (d: number, h: number, min = 0) => Date.UTC(2026, 11, d, h - 2, min); // Bucharest winter time (UTC+2)

describe("cityDayStart", () => {
  it("starts the day at 05:00 Bucharest", () => {
    expect(cityDayStart(at(12, 15))).toBe(at(12, 5));
    expect(cityDayStart(at(12, 5))).toBe(at(12, 5));
    expect(cityDayStart(at(12, 4, 59))).toBe(at(11, 5));
    expect(cityDayStart(at(13, 1))).toBe(at(12, 5));
  });

  it("follows summer time too", () => {
    expect(cityDayStart(Date.UTC(2026, 5, 15, 12))).toBe(Date.UTC(2026, 5, 15, 2)); // UTC+3
  });

  it("lands on exact 05:00 across Bucharest DST transitions", () => {
    // Spring forward: 2026-03-29 03:00 EET -> 04:00 EEST. At 04:30 EEST (01:30 UTC), day started 2026-03-28 05:00 EET (03:00 UTC).
    expect(cityDayStart(Date.UTC(2026, 2, 29, 1, 30))).toBe(Date.UTC(2026, 2, 28, 3, 0));
    // Fall back: 2026-10-25 04:00 EEST -> 03:00 EET. At 04:30 EET (02:30 UTC), day started 2026-10-24 05:00 EEST (02:00 UTC).
    expect(cityDayStart(Date.UTC(2026, 9, 25, 2, 30))).toBe(Date.UTC(2026, 9, 24, 2, 0));
    // Next-day 05:01 and 23:30 on fall-back day stay exact local wall clock.
    const oct24Start = Date.UTC(2026, 9, 24, 2, 0);
    expect(cityDayAt(oct24Start, 23, 30)).toBe(Date.UTC(2026, 9, 24, 20, 30));
    expect(cityDayAt(oct24Start + 26 * 3_600_000, 5, 1)).toBe(Date.UTC(2026, 9, 25, 3, 1));
  });
});

describe("todayStats", () => {
  const now = at(12, 15);

  it("counts today's Reels time, night time, visits and decisions", () => {
    const stats = todayStats(
      [
        { start: at(12, 14), end: at(12, 14, 20) },
        { start: at(12, 2), end: at(12, 2, 10) }, // last night: yesterday's city day
        { start: at(12, 14, 50), end: null }, // still open: counts up to now
        { start: at(12, 14, 55), end: at(12, 14, 55) + 5000 }, // a glance
      ],
      [
        { at: at(12, 14, 20), kind: "leave" },
        { at: at(12, 14, 30), kind: "calm" },
        { at: at(11, 14), kind: "leave" },
      ],
      now,
    );
    expect(stats.reelsSec).toBe(30 * 60);
    expect(stats.nightSec).toBe(0);
    expect(stats.visits).toBe(2);
    expect([stats.leave, stats.calm]).toEqual([1, 1]);
    expect(stats.timeline).toHaveLength(2);
    expect(stats.now).toBeCloseTo(10 / 24);
    expect(stats.week[5]!.reelsSec).toBe(10 * 60);
  });

  it("counts night minutes after 23:00", () => {
    const late = at(12, 23, 30);
    const stats = todayStats([{ start: at(12, 22, 50), end: at(12, 23, 10) }], [], late);
    expect(stats.nightSec).toBe(10 * 60);
  });

  it("keeps a streak of good days", () => {
    const sessions = [
      { start: at(9, 12), end: at(9, 12) + GOOD_DAY_SEC * 1000 + MIN }, // a bad day
      { start: at(10, 12), end: at(10, 12, 5) },
      { start: at(11, 12), end: at(11, 12, 5) },
    ];
    const stats = todayStats(sessions, [], now);
    expect(stats.streak).toBe(3);
    expect([stats.best, stats.goodDays, stats.trackedDays]).toEqual([3, 3, 4]);
    expect(stats.month.slice(-4)).toEqual(["bad", "good", "good", "good"]);
    expect(stats.month[0]).toBe("none");
  });

  it("a new user has no streak yet: days before any data do not count", () => {
    expect(todayStats([], [], now)).toMatchObject({ streak: 0, best: 0, goodDays: 0, trackedDays: 0 });
    const first = todayStats([], [{ at: now - MIN, kind: "leave" }], now);
    expect(first).toMatchObject({ streak: 1, trackedDays: 1 });
  });

  it("remembers the best run after it breaks", () => {
    const bad = (d: number) => ({ start: at(d, 12), end: at(d, 12) + GOOD_DAY_SEC * 1000 + MIN });
    const fine = (d: number) => ({ start: at(d, 12), end: at(d, 12, 1) });
    const stats = todayStats([fine(5), fine(6), fine(7), fine(8), bad(9), fine(10)], [], at(10, 20));
    expect([stats.streak, stats.best, stats.goodDays, stats.trackedDays]).toEqual([1, 4, 5, 6]);
  });
});
