import { POINTS_PER_RUIN, START_BUILDINGS, TZ, type CityView } from "@offtrack/engine";

/**
 * Purely visual state of the city (ARCHITECTURE §8): knobs the effects read.
 * To add a knob: add it here and in DEFAULT_SCENE_STATE, derive it in sceneStateFrom, read it in an effect.
 */
export type Mood = "happy" | "neutral" | "tired" | "sad";

export type SceneState = {
  smog: number; // 0..100: grey sky, fog, faded colours, smog clouds, lamps out
  beauty: number; // 0..100: flowers, lamps, gardens, blossom, livelier colours
  mood: Mood; // warmth of the light
  night: number; // 0..1: dark sky, stars, dimmer sun, brighter street lamps
};

export const MOODS: readonly Mood[] = ["happy", "neutral", "tired", "sad"];

/** A clean, pleasant city. */
export const DEFAULT_SCENE_STATE: SceneState = { smog: 0, beauty: 60, mood: "happy", night: 0 };

const clamp100 = (v: number) => Math.round(Math.min(100, Math.max(0, v)));

/** New buildings until the decor is complete: every one of them visibly adds flowers, lamps and benches. */
export const FULL_BEAUTY_AFTER = 12;

const hourFormat = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "numeric", hourCycle: "h23" });

/** How dark it is in Bucharest at `nowMs`: dusk 20:00–23:00, night 23:00–05:00 (the costly hours), dawn 05:00–07:00. */
export function nightAt(nowMs: number): number {
  const parts = hourFormat.formatToParts(nowMs);
  const hour = Number(parts.find((p) => p.type === "hour")?.value) + Number(parts.find((p) => p.type === "minute")?.value) / 60;
  if (hour >= 23 || hour < 5) return 1;
  if (hour >= 20) return (hour - 20) / 3;
  if (hour < 7) return 1 - (hour - 5) / 2;
  return 0;
}

/** The default way the city's numbers turn into the visual knobs (callers may override any of them). */
export function sceneStateFrom(view: CityView, nowMs?: number): SceneState {
  const capacity = Math.max(1, view.buildings_total * POINTS_PER_RUIN);
  const growth = Math.min(1, Math.max(0, (view.buildings_total - START_BUILDINGS) / FULL_BEAUTY_AFTER));
  const health = view.health;
  return {
    smog: clamp100((100 * view.points) / capacity),
    beauty: clamp100(health * (0.35 + 0.65 * growth)),
    mood: health >= 80 ? "happy" : health >= 50 ? "neutral" : health >= 20 ? "tired" : "sad",
    night: nowMs === undefined ? 0 : Math.round(nightAt(nowMs) * 100) / 100,
  };
}
