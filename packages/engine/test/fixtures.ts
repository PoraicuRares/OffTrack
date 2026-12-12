import { City, CityConfig, type CityState, type SessionSummary } from "../src";

export const config = new CityConfig();

export function session(overrides: Partial<SessionSummary> = {}): SessionSummary {
  return {
    session_id: "s1",
    user_id: "u1",
    app: "instagram",
    started_at: 0,
    updated_at: 0,
    ended: true,
    entry_source: "launcher",
    intent: "none",
    on_purpose_sec: 0,
    aimless_sec: 0,
    night_aimless_sec: 0,
    drifted: false,
    response: null,
    ...overrides,
  };
}

export function cityWith(overrides: Partial<CityState> = {}): City {
  return City.fromState({ ...City.create("u1", config).toState(), ...overrides }, config);
}
