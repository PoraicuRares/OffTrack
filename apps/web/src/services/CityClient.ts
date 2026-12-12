import type { CityView, SessionSummary, WsMessage } from "@busola/engine";

export type DemoProfile = "doomscroll" | "recovery";
export type DemoDecision = "drift20" | "leave" | "calm";
export type Unsubscribe = () => void;

/** Everything the UI needs from the city source (today only `LocalCityClient`; a seam for saving the city later). */
export interface CityClient {
  getCity(userId: string): Promise<CityView>;
  /** Pushes `city`, `event` and `demo_progress` messages (the current city first). */
  subscribe(userId: string, onMessage: (message: WsMessage) => void): Unsubscribe;
  /** Rebuilds the city from what happened on the phone (see `replay`); a no-op when nothing visible changed. */
  setSessions(userId: string, sessions: SessionSummary[], nowMs: number): void;
  simulate(userId: string, profile: DemoProfile, days: number, durationSec: number): Promise<void>;
  decision(userId: string, kind: DemoDecision): Promise<CityView>;
  reset(userId: string): Promise<CityView>;
}
