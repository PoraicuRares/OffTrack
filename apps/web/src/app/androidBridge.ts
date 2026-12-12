import { useEffect, useState } from "react";
import { MOODS, type SceneState } from "../scene";

declare global {
  interface Window {
    /** Called by Kotlin (`evaluateJavascript`) to override parts of the visual state. */
    updateCity?: (partial: unknown) => void;
  }
}

const level = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? Math.round(Math.min(100, Math.max(0, value))) : undefined;

/** Keeps only the valid fields of what Kotlin sent (smog, beauty 0..100, a known mood); the rest is ignored. */
export function parseSceneOverrides(input: unknown): Partial<SceneState> {
  if (typeof input !== "object" || input === null) return {};
  const { smog, beauty, mood } = input as Record<string, unknown>;
  const out: Partial<SceneState> = {};
  if (level(smog) !== undefined) out.smog = level(smog)!;
  if (level(beauty) !== undefined) out.beauty = level(beauty)!;
  if (MOODS.includes(mood as SceneState["mood"])) out.mood = mood as SceneState["mood"];
  return out;
}

/** Installs `window.updateCity(partial)`; the returned overrides win over the state derived from the city. */
export function useSceneOverrides(): Partial<SceneState> {
  const [overrides, setOverrides] = useState<Partial<SceneState>>({});
  useEffect(() => {
    window.updateCity = (partial) => setOverrides((current) => ({ ...current, ...parseSceneOverrides(partial) }));
    return () => {
      delete window.updateCity;
    };
  }, []);
  return overrides;
}
