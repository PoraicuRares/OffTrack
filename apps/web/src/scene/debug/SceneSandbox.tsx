import { useMemo, type ReactElement } from "react";
import { Leva, useControls } from "leva";
import { CityScene } from "../CityScene";
import { makeFixtureView } from "../fixtures";
import type { Mood, SceneState } from "../sceneState";

/** Dev page: the scene driven by a leva panel (hide the panel with `?demo=0`). */
export function SceneSandbox(): ReactElement {
  const showPanel = new URLSearchParams(window.location.search).get("demo") !== "0";
  const q = (key: string, fallback: number) =>
    Number(new URLSearchParams(window.location.search).get(key) ?? fallback);
  const c = useControls("Oraș", {
    buildings: { value: q("buildings", 8), min: 1, max: 19, step: 1 },
    ruins: { value: q("ruins", 0), min: 0, max: 19, step: 1 },
    smog: { value: q("smog", 0), min: 0, max: 100, step: 1 },
    traffic: { value: q("traffic", 0), min: 0, max: 100, step: 1 },
    mood: { value: "happy" as Mood, options: ["happy", "neutral", "tired", "sad"] as Mood[] },
  });
  const tools = useControls("Unelte", { posta: false, paza: false, santier: false });
  const view = useMemo(() => makeFixtureView(c.buildings, c.ruins), [c.buildings, c.ruins]);
  const scene: SceneState = { smog: c.smog, traffic: c.traffic, mood: c.mood, tools };
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <Leva hidden={!showPanel} collapsed={window.innerWidth < 600} />
      <CityScene view={view} scene={scene} />
    </div>
  );
}
