import { userFrom } from "../app/route";
import { useCity } from "../state/useCity";
import { CityStage } from "../ui/CityStage";
import { ReelsHistoryButton } from "../ui/ReelsHistoryButton";

/** `/`: the city full screen with its HUD (`?user=`, default `demo`). */
export function CityPage() {
  const city = useCity(userFrom(location.search));
  return (
    <div className="fixed inset-0">
      <CityStage city={city} />
      <ReelsHistoryButton />
    </div>
  );
}
