import { MAX_SLOTS, POINTS_PER_RUIN, START_BUILDINGS, type CityView } from "@busola/engine";

/**
 * Purely visual state of the city (ARCHITECTURE §8): knobs the effects read.
 * To add a knob: add it here and in DEFAULT_SCENE_STATE, derive it in sceneStateFrom, read it in an effect.
 */
export type Mood = "happy" | "neutral" | "tired" | "sad";

export type SceneState = {
  smog: number; // 0..100: grey sky, fog, faded colours, smog clouds, lamps out
  beauty: number; // 0..100: flowers, lamps, gardens, blossom, livelier colours
  mood: Mood; // warmth of the light
};

export const MOODS: readonly Mood[] = ["happy", "neutral", "tired", "sad"];

/** A clean, pleasant city. */
export const DEFAULT_SCENE_STATE: SceneState = { smog: 0, beauty: 60, mood: "happy" };

const clamp100 = (v: number) => Math.round(Math.min(100, Math.max(0, v)));

/** The default way the city's numbers turn into the visual knobs (callers may override any of them). */
export function sceneStateFrom(view: CityView): SceneState {
  const capacity = Math.max(1, view.buildings_total * POINTS_PER_RUIN);
  const growth = Math.min(1, Math.max(0, (view.buildings_total - START_BUILDINGS) / (MAX_SLOTS - START_BUILDINGS)));
  const health = view.health;
  return {
    smog: clamp100((100 * view.points) / capacity),
    beauty: clamp100(health * (0.65 + 0.35 * growth)),
    mood: health >= 80 ? "happy" : health >= 50 ? "neutral" : health >= 20 ? "tired" : "sad",
  };
}
