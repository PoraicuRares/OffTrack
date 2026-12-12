/** Purely visual state of the city (ARCHITECTURE §8). Derived in web-app, never stored. */
export type Mood = "happy" | "neutral" | "tired" | "sad";
export type ToolName = "posta" | "paza" | "santier";

export type SceneState = {
  smog: number; // 0..100
  traffic: number; // 0..100
  mood: Mood;
  tools: Record<ToolName, boolean>;
};

/** A clean, happy city. */
export const DEFAULT_SCENE_STATE: SceneState = {
  smog: 0,
  traffic: 0,
  mood: "happy",
  tools: { posta: false, paza: false, santier: false },
};
