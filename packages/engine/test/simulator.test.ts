import { describe, expect, it } from "vitest";
import {
  City,
  DoomscrollProfile,
  RecoveryProfile,
  Simulator,
  TZ,
  type SessionSummary,
  type SimDay,
} from "../src";
import { config } from "./fixtures";

const DAY_MS = 86_400_000;
const START = Date.parse("2026-01-01T05:00:00+02:00");
const simulator = new Simulator();
const doomscroll = new DoomscrollProfile("u1", START);
const recovery = new RecoveryProfile("u1", START + 30 * DAY_MS);

const replay = (city: City, days: SimDay[], start: number): City =>
  days.reduce((current, { day, sessions }) => {
    const morning = current.rollover(start + (day - 1) * DAY_MS, TZ);
    return sessions.reduce((c, s) => c.applySession(s), morning);
  }, city);

const share = (sessions: SessionSummary[], test: (s: SessionSummary) => boolean) =>
  sessions.filter(test).length / sessions.length;
const aimlessMin = (day: SimDay) => day.sessions.reduce((sum, s) => sum + s.aimless_sec, 0) / 60;

describe("Simulator", () => {
  it.each([1, 2, 3, 42])("30 doomscroll days ruin the city, 7 recovery days rebuild it (seed %i)", (seed) => {
    const bad = replay(City.create("u1", config), simulator.run(doomscroll, 30, seed), START);
    expect(bad.ruins / bad.toState().buildings_total).toBeGreaterThan(0.5);
    const good = replay(bad, simulator.run(recovery, 7, seed), START + 30 * DAY_MS);
    expect(good.ruins).toBeLessThanOrEqual(1);
    expect(good.toState().buildings_total).toBeGreaterThan(bad.toState().buildings_total);
  });

  it("gives the same output for the same seed", () => {
    expect(simulator.run(doomscroll, 5, 7)).toEqual(simulator.run(doomscroll, 5, 7));
    expect(simulator.run(doomscroll, 5, 7)).not.toEqual(simulator.run(doomscroll, 5, 8));
  });

  it("numbers the days from 1", () => {
    expect(simulator.run(recovery, 3, 1).map((d) => d.day)).toEqual([1, 2, 3]);
  });

  it("gives runs with another start their own session ids", () => {
    const later = new DoomscrollProfile("u1", START + 1);
    const ids = [doomscroll, later].flatMap((p) =>
      simulator.run(p, 2, 7).flatMap((d) => d.sessions.map((s) => s.session_id)),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("DoomscrollProfile", () => {
  const days = simulator.run(doomscroll, 100, 5);
  const sessions = days.flatMap((d) => d.sessions);

  it("has 8 to 12 sessions and 60 to 150 aimless minutes a day", () => {
    for (const day of days) {
      expect(day.sessions.length).toBeGreaterThanOrEqual(8);
      expect(day.sessions.length).toBeLessThanOrEqual(12);
      expect(aimlessMin(day)).toBeGreaterThanOrEqual(60);
      expect(aimlessMin(day)).toBeLessThanOrEqual(150);
    }
  });

  it("is mostly reflex openings that drift and get snoozed, some at night", () => {
    expect(share(sessions, (s) => s.entry_source === "launcher")).toBeCloseTo(0.7, 1);
    expect(share(sessions, (s) => s.drifted)).toBeGreaterThan(0.6);
    expect(share(sessions, (s) => s.response === "snooze10")).toBeGreaterThan(0.5);
    expect(share(sessions, (s) => s.response === "leave")).toBeLessThan(0.1);
    expect(share(sessions, (s) => s.night_aimless_sec > 0)).toBeGreaterThan(0.05);
  });
});

describe("RecoveryProfile", () => {
  const days = simulator.run(recovery, 100, 5);
  const sessions = days.flatMap((d) => d.sessions);

  it("has 6 to 8 sessions a day, mostly from notifications, rarely drifting", () => {
    for (const day of days) {
      expect(day.sessions.length).toBeGreaterThanOrEqual(6);
      expect(day.sessions.length).toBeLessThanOrEqual(8);
    }
    expect(share(sessions, (s) => s.entry_source === "notification")).toBeGreaterThan(0.6);
    expect(share(sessions, (s) => s.drifted)).toBeLessThan(0.2);
    expect(share(sessions, (s) => s.response === "leave" || s.response === "calm")).toBeGreaterThan(0.6);
  });
});
