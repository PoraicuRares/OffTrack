import {
  City,
  type CityConfig,
  type CityView,
  type CityViewFactory,
  type Clock,
  type DayBoundary,
  type SessionSummary,
} from "@busola/engine";
import type { CityEventPublisher } from "../ports/city-event-publisher";
import type { CityRepository } from "../ports/city-repository";
import type { SessionRepository } from "../ports/session-repository";
import type { UserRepository } from "../ports/user-repository";
import { sessionEvents, viewEvents } from "./city-events";
import { UnknownUserError } from "./errors";

export interface CityServiceDeps {
  users: UserRepository;
  cities: CityRepository;
  sessions: SessionRepository;
  publisher: CityEventPublisher;
  clock: Clock;
  config: CityConfig;
  views: CityViewFactory;
  days: DayBoundary;
}

/** Loads, changes, saves and announces cities. All city rules stay in the engine. */
export class CityService {
  constructor(private readonly deps: CityServiceDeps) {}

  /** The city as of now; a new day since the last visit is saved and announced. */
  getCity(userId: string): CityView {
    const { stored, current } = this.load(userId);
    return current === stored ? this.deps.views.create(current) : this.commit(stored, current);
  }

  /** For demo controls: saves and broadcasts the changed city, without event toasts. */
  replaceCity(userId: string, change: (city: City) => City): CityView {
    return this.save(change(this.load(userId).current));
  }

  recordSession(s: SessionSummary): CityView {
    const previous = this.listSessions(s.user_id, this.deps.days.dayKey(s.started_at)).find(
      (other) => other.session_id === s.session_id,
    );
    // A retried, older snapshot must not take points back.
    if (previous && previous.updated_at > s.updated_at) return this.getCity(s.user_id);
    const { stored, current } = this.load(s.user_id);
    const next = current.applySession(s);
    this.deps.sessions.upsert(s);
    const counted = (city: City) => city.toState().applied[s.session_id]?.decision_counted ?? false;
    const view = this.commit(stored, next);
    for (const e of sessionEvents(s, previous, counted(next) && !counted(current))) {
      this.deps.publisher.publishEvent(s.user_id, e);
    }
    return view;
  }

  listSessions(userId: string, dayKey = this.today()): SessionSummary[] {
    this.requireUser(userId);
    return this.deps.sessions.listByDay(userId, dayKey);
  }

  today(): string {
    return this.deps.days.dayKey(this.deps.clock.now());
  }

  private requireUser(userId: string): void {
    if (!this.deps.users.get(userId)) throw new UnknownUserError(userId);
  }

  private load(userId: string): { stored: City; current: City } {
    this.requireUser(userId);
    const { cities, config, clock } = this.deps;
    const state = cities.get(userId);
    const stored = state ? City.fromState(state, config) : City.create(userId, config);
    return { stored, current: stored.rollover(clock.now(), config.tz) };
  }

  private save(city: City): CityView {
    this.deps.cities.save(city.toState());
    const view = this.deps.views.create(city);
    this.deps.publisher.publishCity(view);
    return view;
  }

  private commit(from: City, to: City): CityView {
    const { views, publisher } = this.deps;
    const view = this.save(to);
    for (const e of viewEvents(views.create(from), view)) publisher.publishEvent(view.user_id, e);
    return view;
  }
}
