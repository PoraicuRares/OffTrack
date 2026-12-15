import { describe, expect, it } from "vitest";
import {
  City,
  CityConfig,
  CityViewFactory,
  DAY_START_HOUR,
  DECISIONS_PER_BUILDING,
  DayBoundary,
  LEAVE_BONUS,
  MAX_SLOTS,
  MIN_PER_POINT_DAY,
  MIN_PER_POINT_NIGHT,
  POINTS_PER_RUIN,
  START_BUILDINGS,
  TZ,
  type SessionSummary,
} from "@offtrack/engine";
import { GOOD_DAY_SEC as DAY_GOOD_SEC, cityDayStart, todayStats } from "./cityDay";
import {
  DECISION_GAP_MS,
  GOOD_DAY_SEC,
  MAX_SESSION_SEC,
  MIN_SESSION_SEC,
  countedDecisions,
  decisionSummary,
  nightSeconds,
  reelsSummary,
  replay,
} from "./cityFromReels";
import { offTrackModel } from "./offTrackModel";

const SEC = 1000;
const MIN = 60_000;
const HOUR = 3_600_000;
const config = new CityConfig();
const views = new CityViewFactory(config);

// Bucharest winter (UTC+2) helper
const roWinter = (y: number, m: number, d: number, h: number, min = 0, s = 0) => Date.UTC(y, m - 1, d, h - 2, min, s);

describe("Phase 1 — Constants match spec", () => {
  it("matches all rule constants from ARCHITECTURE.md §5 and domain", () => {
    expect(START_BUILDINGS).toBe(6);
    expect(MAX_SLOTS).toBe(61);
    expect(MIN_PER_POINT_DAY).toBe(2);
    expect(MIN_PER_POINT_NIGHT).toBe(1);
    expect(LEAVE_BONUS).toBe(5);
    expect(POINTS_PER_RUIN).toBe(15);
    expect(DECISIONS_PER_BUILDING).toBe(3);
    expect(DAY_START_HOUR).toBe(5);
    expect(TZ).toBe("Europe/Bucharest");
    expect(MIN_SESSION_SEC).toBe(10);
    expect(MAX_SESSION_SEC).toBe(4 * 3600);
    expect(GOOD_DAY_SEC).toBe(15 * 60);
    expect(DAY_GOOD_SEC).toBe(15 * 60);
    expect(DECISION_GAP_MS).toBe(30 * 60_000);
  });
});

describe("Phase 1 — Threshold boundaries (+/- 1 s)", () => {
  const noon = roWinter(2026, 12, 10, 12);

  it("session length around MIN_SESSION_SEC = 10 s", () => {
    expect(reelsSummary("u", { start: noon, end: noon + 9_999 }, noon + 10_000)).toBeNull();
    expect(reelsSummary("u", { start: noon, end: noon + 10_000 }, noon + 10_000)?.aimless_sec).toBe(10);
    expect(reelsSummary("u", { start: noon, end: noon + 11_000 }, noon + 11_000)?.aimless_sec).toBe(11);
  });

  it("day points rate around 2 min = 1 pt", () => {
    const pts = (sec: number) => replay("u", [reelsSummary("u", { start: noon, end: noon + sec * SEC }, noon + sec * SEC)!], noon + sec * SEC).toState().points;
    expect(pts(119)).toBeCloseTo(119 / 120, 6);
    expect(pts(120)).toBe(1);
    expect(pts(121)).toBeCloseTo(121 / 120, 6);
  });

  it("night points rate around 1 min = 1 pt", () => {
    const night = roWinter(2026, 12, 11, 1);
    const pts = (sec: number) => replay("u", [reelsSummary("u", { start: night, end: night + sec * SEC }, night + sec * SEC)!], night + sec * SEC).toState().points;
    expect(pts(59)).toBeCloseTo(59 / 60, 6);
    expect(pts(60)).toBe(1);
    expect(pts(61)).toBeCloseTo(61 / 60, 6);
  });

  it("POINTS_PER_RUIN = 15 boundary (29m59s, 30m00s, 30m01s day)", () => {
    const ruinAt = (sec: number) => {
      const c = replay("u", [reelsSummary("u", { start: noon, end: noon + sec * SEC }, noon + sec * SEC)!], noon + sec * SEC);
      return views.create(c);
    };
    expect(ruinAt(1799).ruins).toBe(0);
    expect(ruinAt(1799).slots.some((s) => s.state === "intact" && s.damage === 9)).toBe(true);
    expect(ruinAt(1800).ruins).toBe(1);
    expect(ruinAt(1801).ruins).toBe(1);
  });

  it("MAX_SESSION_SEC = 4 h cap (14399 s, 14400 s, 14401 s, 12 h)", () => {
    expect(reelsSummary("u", { start: noon, end: noon + 14_399 * SEC }, noon)!.aimless_sec).toBe(14_399);
    expect(reelsSummary("u", { start: noon, end: noon + 14_400 * SEC }, noon)!.aimless_sec).toBe(14_400);
    expect(reelsSummary("u", { start: noon, end: noon + 14_401 * SEC }, noon)!.aimless_sec).toBe(14_400);
    const twelveH = reelsSummary("u", { start: noon, end: noon + 12 * HOUR }, noon)!;
    expect(twelveH.aimless_sec).toBe(14_400);
    // 4 h day = 120 pts, clamped on 6 buildings to 6 * 15 = 90 pts
    const city = views.create(replay("u", [twelveH], noon + 12 * HOUR));
    expect(city).toMatchObject({ points: 90, ruins: 6, health: 0 });
  });

  it("GOOD_DAY_SEC = 15 min boundary for streak and 05:00 repair (899 s vs 900 s vs 901 s)", () => {
    const d1 = roWinter(2026, 12, 10, 12);
    const d2 = roWinter(2026, 12, 11, 12);
    // 899 s (< 15 min): good day -> streak 2, repair 1/3 (2 of 6)
    const goodStats = todayStats([{ start: d1, end: d1 + 899 * SEC }], [], d2);
    expect(goodStats.streak).toBe(2);
    // 900 s (>= 15 min): bad day -> streak resets on d1, only d2 is good -> streak 1
    const eqStats = todayStats([{ start: d1, end: d1 + 900 * SEC }], [], d2);
    expect(eqStats.streak).toBe(1);
    const overStats = todayStats([{ start: d1, end: d1 + 901 * SEC }], [], d2);
    expect(overStats.streak).toBe(1);

    // Dec 9 had 60 pts (heavy) -> Dec 10 morning repairs 15 -> 45 pts.
    // Then Dec 10 adds 899s (7.4917 pts -> 52.4917) or 900s (7.5 pts -> 52.5).
    // At Dec 11 05:00: 899s is good (repairs 30 -> 22.4917), 900s is bad (repairs 15 -> 37.5).
    const heavy = reelsSummary("u", { start: roWinter(2026, 12, 9, 12), end: roWinter(2026, 12, 9, 14) }, d2)!; // 60 pts
    const s899 = reelsSummary("u", { start: d1, end: d1 + 899 * SEC }, d2)!;
    const s900 = reelsSummary("u", { start: d1, end: d1 + 900 * SEC }, d2)!;
    const pts899 = replay("u", [heavy, s899], d2).toState().points;
    const pts900 = replay("u", [heavy, s900], d2).toState().points;
    expect(pts899).toBeCloseTo(22.491667, 3);
    expect(pts900).toBe(37.5);
  });

  it("DECISION_GAP_MS = 30 min boundary (29:59, 30:00, 30:01) and out-of-order decisions", () => {
    const t0 = noon;
    expect(countedDecisions([{ at: t0, kind: "leave" }, { at: t0 + 30 * MIN - SEC, kind: "leave" }])).toHaveLength(1);
    expect(countedDecisions([{ at: t0, kind: "leave" }, { at: t0 + 30 * MIN, kind: "leave" }])).toHaveLength(2);
    expect(countedDecisions([{ at: t0, kind: "leave" }, { at: t0 + 30 * MIN + SEC, kind: "leave" }])).toHaveLength(2);
    // Out of order
    const out = countedDecisions([
      { at: t0 + 60 * MIN, kind: "calm" },
      { at: t0, kind: "leave" },
      { at: t0 + 15 * MIN, kind: "leave" },
    ]);
    expect(out.map((d) => d.at)).toEqual([t0, t0 + 60 * MIN]);
  });
});

describe("Phase 1 — Cross-boundary sessions (23:00, midnight, 05:00) & tiny sessions", () => {
  it("splits 22:45..23:15 into 15 min day + 15 min night = 22.5 pts", () => {
    const start = roWinter(2026, 12, 10, 22, 45);
    const end = start + 30 * MIN;
    const s = reelsSummary("u", { start, end }, end)!;
    expect(s.night_aimless_sec).toBe(15 * 60);
    expect(replay("u", [s], end).toState().points).toBe(22.5);
  });

  it("counts 23:50..00:10 across midnight as 20 night minutes on the same city day", () => {
    const start = roWinter(2026, 12, 10, 23, 50);
    const end = start + 20 * MIN;
    const s = reelsSummary("u", { start, end }, end)!;
    expect(s.night_aimless_sec).toBe(20 * 60);
    expect(replay("u", [s], end).toState().points).toBe(20);
    expect(cityDayStart(start)).toBe(cityDayStart(end));
  });

  it("BUG check: sub-minute boundary crossing 22:59:30..23:01:30 (30s day + 90s night)", () => {
    const start = roWinter(2026, 12, 10, 22, 59, 30);
    const end = start + 120 * SEC;
    // Exact night seconds in [22:59:30, 23:01:30) is 90 s (23:00:00..23:01:30)
    expect(nightSeconds(start, end)).toBe(90);
  });

  it("BUG check: session crossing 05:00 (04:50..05:10 = 20 min total) consistency between todayStats and mornings", () => {
    const start = roWinter(2026, 12, 11, 4, 50);
    const end = start + 20 * MIN; // 10 min before 05:00, 10 min after 05:00
    const now = roWinter(2026, 12, 11, 12);
    const stats = todayStats([{ start, end }], [], now);
    // todayStats splits the visit: 10 min yesterday (< 15 min -> good day) and 10 min today (< 15 min -> good day)
    expect(stats.week[5]!.reelsSec).toBe(600);
    expect(stats.week[6]!.reelsSec).toBe(600);
    expect(stats.streak).toBe(2);

    // Meanwhile, replay/mornings attributes all 20 min (1200 s >= 900 s) to yesterday -> only 1/6 repair instead of 1/3
    const day0 = reelsSummary("u", { start: roWinter(2026, 12, 10, 12), end: roWinter(2026, 12, 10, 14) }, now)!; // 60 pts
    const crossing = reelsSummary("u", { start, end }, now)!; // 10 night + 10 day = 15 pts
    const pts = replay("u", [day0, crossing], now).toState().points;
    // Day 10 had 60 pts (bad) -> morning 11 repairs 15 -> 45 + 15 = 60? Wait: day0 is on Dec 10, crossing is started_at 04:50 Dec 11 (still Dec 10 city day!)
    // So Dec 10 had day0 + crossing (bad), Dec 11 had 0 -> 1 morning crossed (Dec 10 -> Dec 11).
    // Better check: Dec 9 heavy (60 pts), Dec 10 empty until 04:50 Dec 11 (crossing 20 min):
    const dec9Heavy = reelsSummary("u", { start: roWinter(2026, 12, 9, 12), end: roWinter(2026, 12, 9, 14) }, now)!;
    const ptsFromDec9 = replay("u", [dec9Heavy, crossing], now).toState().points;
    // On Dec 10 (city day), todayStats says 10 min (good -> 30 pts repair at Dec 11 05:00).
    // mornings() sees 20 min on Dec 10 (bad -> 15 pts repair at Dec 11 05:00).
    expect(ptsFromDec9).toBe(45 - 30 + 15); // expected if consistent with 10 min on Dec 10 = 30, actual = 45 (45 - 15 + 15)
  });

  it("handles 100 tiny sessions of 10 s vs 100 sessions of 9 s", () => {
    const start = roWinter(2026, 12, 10, 10);
    const tiny10 = Array.from({ length: 100 }, (_, i) => ({ start: start + i * 20_000, end: start + i * 20_000 + 10_000 }));
    const tiny9 = Array.from({ length: 100 }, (_, i) => ({ start: start + i * 20_000, end: start + i * 20_000 + 9_000 }));
    const end = start + 100 * 20_000;
    const m10 = offTrackModel("u", tiny10, [], end);
    const m9 = offTrackModel("u", tiny9, [], end);
    expect(m10.view.points).toBeCloseTo(1000 / 120, 5);
    expect(m10.today.reelsSec).toBe(1000);
    expect(m9.view.points).toBe(0);
    expect(m9.today.reelsSec).toBe(0);
  });
});

describe("Phase 1 — Caps, clamps, multi-day rollover, open session across 05:00", () => {
  it("caps buildings at MAX_SLOTS = 61 and never drops points below 0 on leave", () => {
    const t0 = roWinter(2026, 12, 1, 10);
    const manyDecisions = Array.from({ length: 300 }, (_, i) => ({ at: t0 + i * HOUR, kind: "leave" as const }));
    const model = offTrackModel("u", [], manyDecisions, t0 + 301 * HOUR);
    expect(model.view.buildings_total).toBe(MAX_SLOTS);
    expect(model.view.points).toBe(0);

    // Points < 5 with leave bonus clamps to 0
    const small = offTrackModel("u", [{ start: t0, end: t0 + 6 * MIN }], [{ at: t0 + 10 * MIN, kind: "leave" }], t0 + 11 * MIN);
    expect(small.view.points).toBe(0); // 3 - 5 -> 0
  });

  it("multi-day rollover (1, 2, 7, 30 days) processes skipped days once", () => {
    const t0 = roWinter(2026, 12, 1, 12);
    const heavy = reelsSummary("u", { start: t0, end: t0 + 4 * HOUR }, t0 + 4 * HOUR)!; // 90 pts clamped (6 buildings)
    const after = (days: number) => replay("u", [heavy], t0 + days * 24 * HOUR).toState().points;
    expect(after(1)).toBe(75); // 90 - 15 (1/6 of 6 = 1 building)
    expect(after(2)).toBe(45); // 75 - 30 (1/3 of 6 = 2 buildings)
    expect(after(7)).toBe(0);
    expect(after(30)).toBe(0);

    // Engine City.rollover halves once per day
    const c = City.create("u", config).rollover(t0, TZ).applySession(heavy);
    expect(c.rollover(t0 + 24 * HOUR, TZ).toState().points).toBe(45);
    expect(c.rollover(t0 + 2 * 24 * HOUR, TZ).toState().points).toBe(22);
    expect(c.rollover(t0 + 7 * 24 * HOUR, TZ).toState().points).toBe(0);
  });

  it("rollover exactly at 05:00:00 and open session running across 05:00", () => {
    const b = new DayBoundary(config);
    const before = roWinter(2026, 12, 11, 4, 59, 59);
    const exact = roWinter(2026, 12, 11, 5, 0, 0);
    expect(b.dayKey(before)).toBe("2026-12-10");
    expect(b.dayKey(exact)).toBe("2026-12-11");

    const openStart = roWinter(2026, 12, 11, 4, 30);
    const openNow = roWinter(2026, 12, 11, 5, 30);
    const m = offTrackModel("u", [{ start: openStart, end: null }], [], openNow);
    // 30m night (30 pts) + 30m day (15 pts) = 45 pts; started on Dec 10 city day, then Dec 11 05:00 crossed -> 45 - 15 = 30 pts
    expect(m.view.points).toBe(30);
    expect(m.today.reelsSec).toBe(30 * 60); // 05:00..05:30 on Dec 11
  });
});

describe("Phase 1 — Determinism, ties & malformed inputs", () => {
  it("same history always produces identical CityView", () => {
    const t0 = roWinter(2026, 12, 10, 12);
    const sessions = [
      { start: t0, end: t0 + 40 * MIN },
      { start: t0 + 2 * HOUR, end: t0 + 3 * HOUR },
    ];
    const decisions = [
      { at: t0 + 45 * MIN, kind: "leave" as const },
      { at: t0 + 4 * HOUR, kind: "calm" as const },
    ];
    const m1 = offTrackModel("user-det", sessions, decisions, t0 + 5 * HOUR);
    const m2 = offTrackModel("user-det", [...sessions].reverse(), [...decisions].reverse(), t0 + 5 * HOUR);
    expect(m1.view).toEqual(m2.view);
    expect(m1.today.reelsSec).toBe(m2.today.reelsSec);
    expect(m1.today.streak).toBe(m2.today.streak);
    expect(m1.today.week).toEqual(m2.today.week);
  });

  it("BUG check: same-millisecond decisions of different kind depend on input order", () => {
    const t = roWinter(2026, 12, 10, 12);
    const s = [{ start: t - 30 * MIN, end: t }]; // 15 pts
    const a = offTrackModel("u", s, [{ at: t, kind: "leave" }, { at: t, kind: "calm" }], t + MIN);
    const b = offTrackModel("u", s, [{ at: t, kind: "calm" }, { at: t, kind: "leave" }], t + MIN);
    expect(a.view.points).toBe(b.view.points);
  });

  it("BUG check: replay order sensitivity when Reels and leave share exact started_at with < 5 pts", () => {
    const t = roWinter(2026, 12, 10, 12);
    const r = reelsSummary("u", { start: t, end: t + 30 * MIN }, t + 30 * MIN)!; // 15 pts
    const d = decisionSummary("u", { at: t, kind: "leave" }); // -5 pts
    expect(replay("u", [r, d], t + 31 * MIN).toState().points).toBe(replay("u", [d, r], t + 31 * MIN).toState().points);
  });

  it("BUG check: duplicate sessions with identical start in offTrackModel vs todayStats", () => {
    const t = roWinter(2026, 12, 10, 12);
    const dup = [{ start: t, end: t + 20 * MIN }, { start: t, end: t + 20 * MIN }];
    const m = offTrackModel("u", dup, [], t + 25 * MIN);
    // City deduplicates by session_id (`reels-${start}`), counting 20 min = 10 pts once
    expect(m.view.points).toBe(10);
    // todayStats does not deduplicate, counting 40 min instead of 20 min
    expect(m.today.reelsSec).toBe(20 * 60);
  });

  it("handles empty, end < start, future, clock-backwards, and NaN sessions safely", () => {
    const now = roWinter(2026, 12, 10, 15);
    expect(offTrackModel("u", [], [], now).view).toMatchObject({ points: 0, ruins: 0, buildings_total: 6 });
    expect(reelsSummary("u", { start: now, end: now - 60_000 }, now)).toBeNull();
    expect(reelsSummary("u", { start: Number.NaN, end: now }, now)).toBeNull();
    expect(reelsSummary("u", { start: now, end: Number.NaN }, now)).toBeNull();
    expect(reelsSummary("u", { start: now + HOUR, end: null }, now)).toBeNull();
    // Clock moved backwards after rollover day
    const city = City.create("u", config).rollover(now + 48 * HOUR, TZ);
    expect(city.rollover(now, TZ).toState().last_rollover_day).toBe(new DayBoundary(config).dayKey(now + 48 * HOUR));
  });

  it("BUG check: NaN in decision.at crashes offTrackModel via DayBoundary.dayKey", () => {
    const now = roWinter(2026, 12, 10, 15);
    expect(() => offTrackModel("u", [], [{ at: Number.NaN, kind: "leave" }], now)).not.toThrow();
  });

  it("ignores timestamps in seconds (1970) when nowMs is modern instead of inflating streak to 400", () => {
    const now = roWinter(2026, 12, 10, 15);
    const inSeconds = 1_797_085_472; // 1970-01-21
    const stats = todayStats([{ start: inSeconds, end: inSeconds + 60_000 }], [], now);
    expect(stats.trackedDays).toBe(0);
    expect(stats.streak).toBe(0);
  });
});

describe("Phase 1 — Time zones and DST (Europe/Bucharest & America/New_York)", () => {
  it("DayBoundary handles spring forward and fall back in Europe/Bucharest and America/New_York", () => {
    const ro = new DayBoundary(new CityConfig({ tz: "Europe/Bucharest" }));
    // Bucharest 2026-03-29: 03:00 -> 04:00 (23h day)
    expect(ro.dayKey(Date.parse("2026-03-29T04:59:59+03:00"))).toBe("2026-03-28");
    expect(ro.dayKey(Date.parse("2026-03-29T05:00:00+03:00"))).toBe("2026-03-29");
    expect(ro.boundariesCrossed("2026-03-28", Date.parse("2026-03-29T05:00:00+03:00"))).toBe(1);
    // Bucharest 2026-10-25: 04:00 -> 03:00 (25h day)
    expect(ro.dayKey(Date.parse("2026-10-25T04:59:59+02:00"))).toBe("2026-10-24");
    expect(ro.dayKey(Date.parse("2026-10-25T05:00:00+02:00"))).toBe("2026-10-25");
    expect(ro.boundariesCrossed("2026-10-24", Date.parse("2026-10-25T05:00:00+02:00"))).toBe(1);

    const ny = new DayBoundary(new CityConfig({ tz: "America/New_York" }));
    // NY 2026-03-08: 02:00 -> 03:00
    expect(ny.dayKey(Date.parse("2026-03-08T04:59:59-04:00"), "America/New_York")).toBe("2026-03-07");
    expect(ny.dayKey(Date.parse("2026-03-08T05:00:00-04:00"), "America/New_York")).toBe("2026-03-08");
    // NY 2026-11-01: 02:00 -> 01:00
    expect(ny.dayKey(Date.parse("2026-11-01T04:59:59-05:00"), "America/New_York")).toBe("2026-10-31");
    expect(ny.dayKey(Date.parse("2026-11-01T05:00:00-05:00"), "America/New_York")).toBe("2026-11-01");
  });

  it("todayStats handles 23h and 25h Bucharest DST days without overlap", () => {
    // Spring-forward 23h city day: 2026-03-28 05:00+02:00 to 2026-03-29 05:00+03:00
    const d28 = Date.parse("2026-03-28T05:00:00+02:00");
    const d29 = Date.parse("2026-03-29T05:00:00+03:00");
    const s = todayStats(
      [
        { start: d28 + 3_600_000, end: d28 + 3_600_000 + 10 * MIN }, // on 28th
        { start: d29 + 60_000, end: d29 + 60_000 + 10 * MIN }, // on 29th right after 05:00
      ],
      [],
      d29 + 3_600_000,
    );
    expect(s.week[5]!.reelsSec).toBe(600);
    expect(s.week[6]!.reelsSec).toBe(600);
    // Night window across spring-forward (23:00 EET to 05:00 EEST = 5 real hours = 300 min)
    expect(nightSeconds(Date.parse("2026-03-28T23:00:00+02:00"), Date.parse("2026-03-29T05:00:00+03:00"))).toBe(5 * 3600);
    // Night window across fall-back (23:00 EEST to 05:00 EET = 7 real hours = 420 min)
    expect(nightSeconds(Date.parse("2026-10-24T23:00:00+03:00"), Date.parse("2026-10-25T05:00:00+02:00"))).toBe(7 * 3600);
  });
});
