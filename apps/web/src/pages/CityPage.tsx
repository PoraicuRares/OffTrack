import { userFrom } from "../app/route";
import { useCity } from "../state/useCity";
import { CityStage } from "../ui/CityStage";
import { ReelsOverlay } from "../components/ReelsOverlay";

/** `/`: the city full screen with its HUD (`?user=`, default `demo`). */
export function CityPage() {
  const userId = userFrom(location.search);
  const city = useCity(userId);
  return (
    <div className="fixed inset-0">
      <CityStage city={city} />
      <ReelsOverlay userId={userId} view={city.view} />
    </div>
  );
}
