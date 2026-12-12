import { useMemo } from "react";
import { useSceneOverrides } from "../app/androidBridge";
import { CityScene, sceneStateFrom } from "../scene";
import type { CityData } from "../state/useCity";
import { ErrorState } from "./ErrorState";
import { EventToast } from "./EventToast";
import { Hud } from "./Hud";
import { Loading } from "./Loading";
import { NextBuildingCounter } from "./NextBuildingCounter";

/** The city with its HUD, or the loading / error screen. Shared by the city page and /demo. */
export function CityStage({ city, large = false }: { city: CityData; large?: boolean }) {
  const overrides = useSceneOverrides();
  const { view } = city;
  const scene = useMemo(() => view && { ...sceneStateFrom(view), ...overrides }, [view, overrides]);
  if (city.status === "error") return <ErrorState onRetry={city.retry} />;
  if (!view || !scene) return <Loading />;
  return (
    <div className="relative h-full w-full overflow-hidden">
      <CityScene view={view} scene={scene} />
      <Hud view={view} large={large} />
      <EventToast event={city.event} large={large} />
      <NextBuildingCounter view={view} large={large} />
    </div>
  );
}
