import type { CityView, WsMessage } from "@busola/engine";

export type DemoProfile = "doomscroll" | "recovery";
export type DemoDecision = "drift20" | "leave" | "calm";
export type Unsubscribe = () => void;

/** Everything the UI needs from the city source (today only `LocalCityClient`; a seam for saving the city later). */
export interface CityClient {
  getCity(userId: string): Promise<CityView>;
  /** Pushes `city`, `event` and `demo_progress` messages (the current city first). */
  subscribe(userId: string, onMessage: (message: WsMessage) => void): Unsubscribe;
  /** The city's points from outside (the Reels score); clamped to what the city can hold. */
  setPoints(userId: string, points: number): void;
  simulate(userId: string, profile: DemoProfile, days: number, durationSec: number): Promise<void>;
  decision(userId: string, kind: DemoDecision): Promise<CityView>;
  reset(userId: string): Promise<CityView>;
}
