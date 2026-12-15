import { describe, expect, it } from "vitest";
import { City, CityConfig, CityViewFactory, MAX_SLOTS, SeededRandom, TZ, type Response, type SessionSummary } from "..";
import { offTrackModel } from "../../domain/offTrackModel";

const config = new CityConfig();
const views = new CityViewFactory(config);
const DAY_MS = 86_400_000;

describe("Phase 7 — Exploratory Chaos (fuzz + 10-year scale)", () => {
  it("fuzzes the engine with 1000 random histories and verifies all invariants", () => {
    const rng = new SeededRandom(20261214);
    const tBase = Date.parse("2026-01-01T05:00:00+02:00");
    const responses: Response[] = [null, "leave", "snooze10", "calm"];

    for (let run = 0; run < 1000; run++) {
      const n = Math.floor(rng.next() * 25);
      let city = City.create(`fuzz-${run}`, config);
      const history: SessionSummary[] = [];
      let t = tBase;
      for (let i = 0; i < n; i++) {
        t += Math.floor(rng.next() * 3 * DAY_MS);
        const aimless = Math.floor(rng.next() * 14_400);
        const night = Math.floor(rng.next() * (aimless + 1));
        const s: SessionSummary = {
          session_id: `s-${run}-${i}`,
          user_id: `fuzz-${run}`,
          app: "instagram",
          started_at: t,
          updated_at: t + aimless * 1000,
          ended: true,
          entry_source: "launcher",
          intent: "none",
          on_purpose_sec: Math.floor(rng.next() * 600),
          aimless_sec: aimless,
          night_aimless_sec: night,
          drifted: aimless > 0,
          response: responses[Math.floor(rng.next() * responses.length)]!,
        };
        history.push(s);
        city = city.rollover(t, TZ).applySession(s);
        const st = city.toState();
        expect(st.buildings_total).toBeGreaterThanOrEqual(0);
        expect(st.buildings_total).toBeLessThanOrEqual(MAX_SLOTS);
        expect(st.points).toBeGreaterThanOrEqual(0);
        expect(Number.isFinite(st.points)).toBe(true);
        expect(Number.isNaN(st.points)).toBe(false);
        expect(city.ruins).toBeGreaterThanOrEqual(0);
        expect(city.ruins).toBeLessThanOrEqual(st.buildings_total);
      }

      // Determinism: replaying same sequence produces identical state and view
      let replayCity = City.create(`fuzz-${run}`, config);
      for (const s of history) replayCity = replayCity.rollover(s.started_at, TZ).applySession(s);
      expect(views.create(replayCity)).toEqual(views.create(city));
    }
  }, 20_000);

  it("measures engine vs offTrackModel on 365 days and 10 years of history", () => {
    const t0 = Date.parse("2020-01-01T12:00:00+02:00");
    const makeDays = (days: number) => {
      const sessions = Array.from({ length: days }, (_, d) => ({
        start: t0 + d * DAY_MS,
        end: t0 + d * DAY_MS + 25 * 60_000,
      }));
      const decisions = Array.from({ length: days }, (_, d) => ({
        at: t0 + d * DAY_MS + 30 * 60_000,
        kind: (d % 2 === 0 ? "leave" : "calm") as "leave" | "calm",
      }));
      return { sessions, decisions };
    };

    const y1 = makeDays(365);
    const s1 = performance.now();
    const m1 = offTrackModel("scale-1y", y1.sessions, y1.decisions, t0 + 365 * DAY_MS);
    const t1 = performance.now() - s1;
    expect(m1.view.buildings_total).toBe(MAX_SLOTS);
    expect(t1).toBeLessThan(5_000);

    // Pure engine (3,650 sessions across 10 years)
    const y10 = makeDays(3650);
    const s10Engine = performance.now();
    let city = City.create("scale-10y", config);
    for (let d = 0; d < 3650; d++) {
      city = city.rollover(t0 + d * DAY_MS, TZ).applySession({
        session_id: `s-${d}`,
        user_id: "scale-10y",
        app: "instagram",
        started_at: y10.sessions[d]!.start,
        updated_at: y10.sessions[d]!.end,
        ended: true,
        entry_source: "launcher",
        intent: "none",
        on_purpose_sec: 0,
        aimless_sec: 25 * 60,
        night_aimless_sec: 0,
        drifted: true,
        response: y10.decisions[d]!.kind,
      });
    }
    const t10Engine = performance.now() - s10Engine;
    expect(city.toState().buildings_total).toBe(MAX_SLOTS);
    expect(Number.isFinite(city.toState().points)).toBe(true);
    // Pure engine alone hits O(N^2) because City.applySession deep-copies state.applied on every call
    expect(t10Engine).toBeLessThan(1_000);
  }, 30_000);
});
