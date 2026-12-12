import { describe, expect, it } from "vitest";
import { City, CityConfig, DomainError, MAX_SLOTS } from "..";
import { cityWith, config, session } from "./fixtures";

const newCity = () => City.create("u1", config);
const minutes = (n: number) => n * 60;

describe("Engine — City", () => {
  it("1. Normal use changes nothing", () => {
    const city = newCity().applySession(session({ on_purpose_sec: 1800 }));
    expect(city.toState().points).toBe(0);
    expect(city.ruins).toBe(0);
  });

  it("2. Day points", () => {
    const city = newCity().applySession(session({ aimless_sec: minutes(40) }));
    expect(city.toState().points).toBe(20);
    expect(city.ruins).toBe(1);
  });

  it("3. Night points count double", () => {
    const night = session({ aimless_sec: minutes(20), night_aimless_sec: minutes(20) });
    expect(newCity().applySession(night).toState().points).toBe(20);
  });

  it("4. Idempotent upsert", () => {
    const first = session({ aimless_sec: minutes(20) });
    const twice = newCity().applySession(first).applySession(first);
    expect(twice.toState().points).toBe(10);
    const larger = twice.applySession(session({ aimless_sec: minutes(30) }));
    expect(larger.toState().points).toBe(15);
  });

  it("5. Leave bonus once", () => {
    const leave = session({ response: "leave" });
    const city = cityWith({ points: 30 }).applySession(leave).applySession(leave);
    expect(city.toState()).toMatchObject({ points: 25, decisions_progress: 1 });
  });

  it("6. Snooze is neutral", () => {
    const snooze = session({ aimless_sec: minutes(10), response: "snooze10" });
    const city = cityWith({ points: 30 }).applySession(snooze);
    expect(city.toState()).toMatchObject({ points: 35, decisions_progress: 0 });
  });

  it("7. Three decisions build", () => {
    const city = cityWith({ decisions_progress: 2 }).applySession(session({ response: "calm" }));
    expect(city.toState()).toMatchObject({ buildings_total: 7, decisions_progress: 0 });
  });

  it("8. Build cap", () => {
    const full = cityWith({ buildings_total: MAX_SLOTS, decisions_progress: 2 });
    const city = full.applySession(session({ response: "calm" }));
    expect(city.toState()).toMatchObject({ buildings_total: MAX_SLOTS, decisions_progress: 0 });
  });

  it("9. Clamp", () => {
    const city = newCity().applySession(session({ aimless_sec: minutes(300) }));
    expect(city.toState().points).toBe(90);
    expect(city.ruins).toBe(6);
  });
});

describe("City details", () => {
  it("starts empty with 6 buildings", () => {
    expect(newCity().toState()).toEqual({
      user_id: "u1",
      points: 0,
      buildings_total: 6,
      decisions_progress: 0,
      last_rollover_day: "",
      applied: {},
    });
  });

  it("never drops points below zero on the leave bonus", () => {
    const city = newCity().applySession(session({ response: "leave" }));
    expect(city.toState().points).toBe(0);
  });

  it("counts a decision that arrives in a later snapshot of the same session", () => {
    const running = session({ aimless_sec: minutes(20), ended: false });
    const city = newCity()
      .applySession(running)
      .applySession({ ...running, ended: true, response: "leave" });
    expect(city.toState()).toMatchObject({ points: 5, decisions_progress: 1 });
  });

  it("is immutable, also through toState and fromState", () => {
    const city = newCity();
    city.applySession(session({ aimless_sec: minutes(40) }));
    const state = city.applySession(session({ aimless_sec: minutes(2) })).toState();
    const restored = City.fromState(state, config);
    state.points = 99;
    state.applied.s1!.points = 99;
    expect(city.toState().points).toBe(0);
    expect(restored.toState()).toMatchObject({ points: 1, applied: { s1: { points: 1 } } });
  });

  it("rejects a session that belongs to another user", () => {
    expect(() => newCity().applySession(session({ user_id: "u2" }))).toThrow(DomainError);
  });

  it("takes its rule numbers from the config", () => {
    const city = City.create("u1", new CityConfig({ startBuildings: 2, pointsPerRuin: 1 }));
    expect(city.applySession(session({ aimless_sec: minutes(40) })).ruins).toBe(2);
  });
});
