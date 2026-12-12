import { describe, expect, it } from "vitest";
import { cityDayStart, GOOD_DAY_SEC, todayStats } from "./cityDay";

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
    expect(todayStats(sessions, [], now).streak).toBe(3);
  });
});
