import {
  City,
  CityConfig,
  CityViewFactory,
  DoomscrollProfile,
  RecoveryProfile,
  Simulator,
  type CityView,
  type SessionSummary,
  type WsMessage,
} from "@busola/engine";
import { replay } from "../domain/cityFromReels";
import { eventFor } from "../domain/cityEvents";
import type { CityClient, DemoDecision, DemoProfile, Unsubscribe } from "./CityClient";

const DAY_MS = 24 * 60 * 60 * 1000;
const SEED = 7;
const AIMLESS_SEC: Record<DemoDecision, number> = { drift20: 20 * 60, leave: 0, calm: 0 };

/** The city lives here, in the app: the engine runs in the browser, no network, state in memory. */
export class LocalCityClient implements CityClient {
  private readonly config = new CityConfig();
  private readonly views = new CityViewFactory(this.config);
  private readonly cities = new Map<string, City>();
  private readonly listeners = new Map<string, Set<(message: WsMessage) => void>>();
  private readonly runs = new Map<string, number>(); // current simulation per user, to cancel it
  private sessionCount = 0;

  async getCity(userId: string): Promise<CityView> {
    return this.view(userId);
  }

  subscribe(userId: string, onMessage: (message: WsMessage) => void): Unsubscribe {
    const set = this.listeners.get(userId) ?? new Set();
    this.listeners.set(userId, set.add(onMessage));
    // The current city arrives right after subscribing.
    queueMicrotask(() => set.has(onMessage) && onMessage({ type: "city", data: this.view(userId) }));
    return () => void set.delete(onMessage);
  }

  setSessions(userId: string, sessions: SessionSummary[], nowMs: number): void {
    const before = this.view(userId);
    this.cities.set(userId, replay(userId, sessions, nowMs, this.config));
    const after = this.view(userId);
    const same =
      before.points === after.points &&
      before.buildings_total === after.buildings_total &&
      before.decisions_progress === after.decisions_progress;
    if (!same) this.publish(userId, before);
  }

  async simulate(userId: string, profile: DemoProfile, days: number, durationSec: number): Promise<void> {
    const run = this.cancel(userId);
    const now = new Date();
    // 04:00 UTC = 06:00/07:00 in Bucharest: a clear distance from the 05:00 city-day boundary.
    const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days, 4);
    const plan = new Simulator().run(
      profile === "doomscroll" ? new DoomscrollProfile(userId, start) : new RecoveryProfile(userId, start),
      days,
      SEED,
    );
    // Forget the last rollover so the simulated days are counted from their own start.
    this.cities.set(
      userId,
      City.fromState({ ...this.city(userId).toState(), last_rollover_day: "" }, this.config).rollover(
        start,
        this.config.tz,
      ),
    );
    const stepMs = (durationSec * 1000) / days;
    plan.forEach(({ day, sessions }, i) =>
      setTimeout(() => {
        if (this.runs.get(userId) !== run) return;
        const before = this.view(userId);
        let city = sessions.reduce((c, s) => c.applySession(s), this.city(userId));
        // The next morning halves the points, except after the last day, which stays as it ended.
        if (day < days) city = city.rollover(start + day * DAY_MS + 6 * 3600_000, this.config.tz);
        this.cities.set(userId, city);
        this.emit(userId, { type: "city", data: this.view(userId) });
        this.announce(userId, before);
        this.emit(userId, { type: "demo_progress", data: { day, days, profile } });
      }, i * stepMs),
    );
  }

  async decision(userId: string, kind: DemoDecision): Promise<CityView> {
    const before = this.view(userId);
    const at = Date.now();
    const aimless = AIMLESS_SEC[kind];
    const session: SessionSummary = {
      session_id: `demo-${at}-${this.sessionCount++}`,
      user_id: userId,
      app: "instagram",
      started_at: at - (aimless + 60) * 1000,
      updated_at: at,
      ended: true,
      entry_source: "launcher",
      intent: "none",
      on_purpose_sec: 60,
      aimless_sec: aimless,
      night_aimless_sec: 0,
      drifted: aimless > 0,
      response: kind === "drift20" ? null : kind,
    };
    this.cities.set(userId, this.city(userId).applySession(session));
    return this.publish(userId, before);
  }

  async reset(userId: string): Promise<CityView> {
    this.cancel(userId);
    const before = this.view(userId);
    this.cities.set(userId, City.create(userId, this.config));
    return this.publish(userId, before, false);
  }

  private city(userId: string): City {
    let city = this.cities.get(userId);
    if (!city) this.cities.set(userId, (city = City.create(userId, this.config)));
    return city;
  }

  private view(userId: string): CityView {
    return this.views.create(this.city(userId));
  }

  /** Stops the running simulation of this user and returns the id of a new one. */
  private cancel(userId: string): number {
    const run = (this.runs.get(userId) ?? 0) + 1;
    this.runs.set(userId, run);
    return run;
  }

  private publish(userId: string, before: CityView, withEvent = true): CityView {
    const view = this.view(userId);
    this.emit(userId, { type: "city", data: view });
    if (withEvent) this.announce(userId, before);
    return view;
  }

  private announce(userId: string, before: CityView): void {
    const event = eventFor(before, this.view(userId));
    if (event) this.emit(userId, { type: "event", data: event });
  }

  private emit(userId: string, message: WsMessage): void {
    this.listeners.get(userId)?.forEach((listener) => listener(message));
  }
}
