import type { CityConfig } from "./city-config";
import { DayBoundary } from "./day-boundary";
import { DecisionPolicy } from "./decision-policy";
import { DomainError } from "./errors";
import { PointsPolicy } from "./points-policy";
import type { CityState, SessionSummary } from "./types";

const copy = (state: CityState): CityState => ({
  ...state,
  applied: Object.fromEntries(Object.entries(state.applied).map(([id, entry]) => [id, { ...entry }])),
});

/** Immutable city aggregate: every change returns a new City. */
export class City {
  private constructor(
    private readonly state: CityState,
    private readonly config: CityConfig,
  ) {}

  /** A new city; `last_rollover_day` stays empty until the first rollover. */
  static create(userId: string, config: CityConfig): City {
    const state: CityState = {
      user_id: userId,
      points: 0,
      buildings_total: config.startBuildings,
      decisions_progress: 0,
      last_rollover_day: "",
      applied: {},
    };
    return new City(state, config);
  }

  static fromState(state: CityState, config: CityConfig): City {
    return new City(copy(state), config);
  }

  toState(): CityState {
    return copy(this.state);
  }

  get ruins(): number {
    const { buildings_total, points } = this.state;
    return Math.min(buildings_total, Math.floor(points / this.config.pointsPerRuin));
  }

  /** Idempotent upsert: re-sending a session only applies what changed since the last time. */
  applySession(s: SessionSummary): City {
    if (s.user_id !== this.state.user_id) {
      throw new DomainError(`session ${s.session_id} belongs to user ${s.user_id}`);
    }
    const decisions = new DecisionPolicy(this.config);
    const before = this.state.applied[s.session_id];
    const sessionPoints = new PointsPolicy(this.config).pointsFor(s);
    const counted = before?.decision_counted ?? false;
    const countNow = !counted && decisions.isGoodDecision(s.response);
    const bonus = countNow ? decisions.leaveBonus(s.response) : 0;
    const built = countNow ? this.withDecision() : this.state;
    const points = this.state.points + sessionPoints - (before?.points ?? 0) - bonus;
    const entry = { points: sessionPoints, decision_counted: counted || countNow };
    const next = {
      ...built,
      points: Math.max(0, Math.min(points, built.buildings_total * this.config.pointsPerRuin)),
      applied: { ...this.state.applied, [s.session_id]: entry },
    };
    return new City(next, this.config);
  }

  /** Halves the points once for every day start since the last rollover. */
  rollover(now: number, tz: string): City {
    const days = new DayBoundary(this.config);
    const last = this.state.last_rollover_day;
    const today = days.dayKey(now, tz);
    if (last >= today) return this;
    let { points } = this.state;
    for (let i = last ? days.boundariesCrossed(last, now, tz) : 0; i > 0; i--)
      points = Math.floor(points / 2);
    return new City({ ...this.state, points, last_rollover_day: today }, this.config);
  }

  private withDecision(): CityState {
    const { buildings_total, decisions_progress } = this.state;
    if (decisions_progress + 1 < this.config.decisionsPerBuilding) {
      return { ...this.state, decisions_progress: decisions_progress + 1 };
    }
    return {
      ...this.state,
      decisions_progress: 0,
      buildings_total: Math.min(this.config.maxSlots, buildings_total + 1),
    };
  }
}
