import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { Leva, button, useControls } from "leva";
import { CityScene } from "../CityScene";
import { makeFixtureView } from "../fixtures";
import type { Mood, SceneState } from "../sceneState";
import { STORIES, between, type Values } from "./stories";

const STEPS = 12;
const STEP_MS = 600;
const MOODS: Mood[] = ["happy", "neutral", "tired", "sad"];

const params = new URLSearchParams(window.location.search);
const num = (key: string, fallback: number) => Number(params.get(key) ?? fallback);

/** The city sliders plus story buttons that move them gradually. */
function useCityControls() {
  const timer = useRef(0);
  const current = useRef<Values>({ buildings: 8, ruins: 0, smog: 0, traffic: 0 });
  const [values, set] = useControls("Oraș", () => ({
    buildings: { value: num("buildings", 8), min: 1, max: 19, step: 1 },
    ruins: { value: num("ruins", 0), min: 0, max: 19, step: 1 },
    smog: { value: num("smog", 0), min: 0, max: 100, step: 1 },
    traffic: { value: num("traffic", 0), min: 0, max: 100, step: 1 },
    mood: { value: (params.get("mood") ?? "happy") as Mood, options: MOODS },
  }));
  current.current = values;
  const play = (to: Values) => {
    window.clearInterval(timer.current);
    const from = current.current;
    let step = 0;
    timer.current = window.setInterval(() => {
      set(between(from, to, ++step, STEPS));
      if (step === STEPS) window.clearInterval(timer.current);
    }, STEP_MS);
  };
  useControls("Povești", () =>
    Object.fromEntries(Object.entries(STORIES).map(([name, to]) => [name, button(() => play(to))])),
  );
  useEffect(() => () => window.clearInterval(timer.current), []);
  return values;
}

/** Dev page: the scene driven by a leva panel (hide the panel with `?demo=0`). */
export function SceneSandbox(): ReactElement {
  const c = useCityControls();
  const tools = useControls("Unelte", {
    posta: params.has("posta"),
    paza: params.has("paza"),
    santier: params.has("santier"),
  });
  const view = useMemo(() => makeFixtureView(c.buildings, c.ruins), [c.buildings, c.ruins]);
  const scene: SceneState = { smog: c.smog, traffic: c.traffic, mood: c.mood, tools };
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <Leva hidden={params.get("demo") === "0"} collapsed={window.innerWidth < 600} />
      <CityScene view={view} scene={scene} />
    </div>
  );
}
