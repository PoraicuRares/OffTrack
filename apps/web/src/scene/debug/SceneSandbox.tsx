import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { Leva, button, useControls } from "leva";
import { MAX_SLOTS, POINTS_PER_RUIN } from "@offtrack/engine";
import { CityScene } from "../CityScene";
import { MOODS, sceneStateFrom, type Mood, type SceneState } from "../sceneState";
import { fixtureView } from "./fixtures";
import { STORIES, between, type Values } from "./stories";

const STEPS = 14;
const STEP_MS = 450;
const params = new URLSearchParams(window.location.search);
const num = (key: string, fallback: number) => Number(params.get(key) ?? fallback);

/** City numbers (as the engine has them) plus story buttons that move them step by step. */
function useCityControls() {
  const timer = useRef(0);
  const current = useRef<Values>({ buildings: 12, points: 0 });
  const [values, set] = useControls("City", () => ({
    user: { value: params.get("user") ?? "demo", label: "seed (user)" },
    buildings: { value: num("buildings", 12), min: 1, max: MAX_SLOTS, step: 1 },
    points: { value: num("points", 0), min: 0, max: MAX_SLOTS * POINTS_PER_RUIN, step: 1 },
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
  useControls("Stories", () =>
    Object.fromEntries(Object.entries(STORIES).map(([name, to]) => [name, button(() => play(to(current.current)))])),
  );
  useEffect(() => () => window.clearInterval(timer.current), []);
  return values;
}

/** Dev page: the real engine view driven by a leva panel (hide the panel with `?demo=0`). */
export function SceneSandbox(): ReactElement {
  const c = useCityControls();
  const view = useMemo(() => fixtureView(c.user, c.buildings, c.points), [c.user, c.buildings, c.points]);
  const derived = sceneStateFrom(view);
  const look = useControls("Atmosphere", {
    auto: { value: !params.has("smog") && !params.has("beauty"), label: "from city" },
    smog: { value: num("smog", derived.smog), min: 0, max: 100, step: 1 },
    beauty: { value: num("beauty", derived.beauty), min: 0, max: 100, step: 1 },
    mood: { value: (params.get("mood") ?? derived.mood) as Mood, options: [...MOODS] },
  });
  const scene: SceneState = look.auto ? derived : { smog: look.smog, beauty: look.beauty, mood: look.mood, night: 0 };
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <Leva hidden={params.get("demo") === "0"} collapsed={window.innerWidth < 600} />
      <CityScene view={view} scene={scene} />
    </div>
  );
}
