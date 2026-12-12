import { userFrom } from "../app/route";
import { useCity } from "../state/useCity";
import { CityStage } from "../ui/CityStage";
import { DemoPanel } from "../ui/DemoPanel";

/** `/demo`: the stage panel next to the city (below it on a narrow screen). */
export function DemoPage() {
  const userId = userFrom(location.search);
  const city = useCity(userId);
  return (
    <div className="fixed inset-0 grid grid-rows-[minmax(0,1fr)_auto] bg-[#FAF8F3] md:grid-cols-[minmax(0,1fr)_26rem] md:grid-rows-1">
      <div className="min-h-0">
        <CityStage city={city} large />
      </div>
      <div className="overflow-y-auto">
        <DemoPanel userId={userId} progress={city.progress} />
      </div>
    </div>
  );
}
