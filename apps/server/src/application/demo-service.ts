import {
  City,
  DoomscrollProfile,
  RecoveryProfile,
  Simulator,
  type CityConfig,
  type CityView,
  type Clock,
  type DayBoundary,
  type SessionSummary,
  type SimDay,
} from "@busola/engine";
import type { CityEventPublisher } from "../ports/city-event-publisher";
import { logger } from "../infrastructure/logger";
import type { CityService } from "./city-service";
import { demoSession, type DecisionKind } from "./demo-session";

const DAY_MS = 24 * 60 * 60 * 1000;
const PROFILES = { doomscroll: DoomscrollProfile, recovery: RecoveryProfile };

export type ProfileName = keyof typeof PROFILES;

export interface DemoServiceDeps {
  cities: CityService;
  publisher: CityEventPublisher;
  clock: Clock;
  config: CityConfig;
  days: DayBoundary;
}

/** Stage controls: replay fake days on a user's city, or press one button for them. */
export class DemoService {
  private readonly runs = new Map<string, NodeJS.Timeout>();

  constructor(private readonly deps: DemoServiceDeps) {}

  /** Starts replaying in the background, one simulated day per step; replaces a running replay. */
  simulate(userId: string, profile: ProfileName, days: number, durationSec: number): void {
    this.deps.cities.getCity(userId); // unknown users fail here, not inside the timer
    this.cancel(userId);
    const startedAt = this.deps.clock.now();
    const behaviour = new PROFILES[profile](userId, startedAt);
    const queue = new Simulator().run(behaviour, days, startedAt);
    const step = () => {
      try {
        const next = queue.shift()!;
        this.playDay(userId, next);
        this.deps.publisher.publishProgress(userId, { day: next.day, days, profile });
      } catch (error) {
        logger.error(`demo of ${userId} stopped`, error);
        queue.length = 0;
      }
      if (!queue.length) this.cancel(userId);
    };
    this.runs.set(userId, setInterval(step, (durationSec * 1000) / days));
  }

  decision(userId: string, kind: DecisionKind): CityView {
    return this.deps.cities.recordSession(demoSession(userId, kind, this.deps.clock.now()));
  }

  reset(userId: string): CityView {
    this.cancel(userId);
    const { cities, clock, config } = this.deps;
    return cities.replaceCity(userId, () => City.create(userId, config).rollover(clock.now(), config.tz));
  }

  /** Cancels every running replay. */
  stop(): void {
    for (const userId of [...this.runs.keys()]) this.cancel(userId);
  }

  private cancel(userId: string): void {
    clearInterval(this.runs.get(userId));
    this.runs.delete(userId);
  }

  private playDay(userId: string, { day, sessions }: SimDay): void {
    this.deps.cities.replaceCity(userId, (city) => {
      const morning = day > 1 ? this.nextMorning(city) : city;
      return sessions.reduce((c: City, s: SessionSummary) => c.applySession(s), morning);
    });
  }

  /**
   * One morning's halving without moving the real calendar: pretend the last rollover was yesterday.
   * A city dated in the future would stop halving on real mornings.
   */
  private nextMorning(city: City): City {
    const { clock, config, days } = this.deps;
    const yesterday = days.dayKey(clock.now() - DAY_MS);
    const state = { ...city.toState(), last_rollover_day: yesterday };
    return City.fromState(state, config).rollover(clock.now(), config.tz);
  }
}
