import type { CityView } from "@busola/engine";
import { buildingsText, healthText } from "../domain/viewModels";

const chip = "rounded-2xl bg-[#FAF8F3]/90 px-3 py-1.5 font-semibold text-[#2C2C2C] shadow backdrop-blur";

/** Top chips: how healthy the city is and how many buildings stand. `large` = projector size (≥ 24 px). */
export function Hud({ view, large }: { view: CityView; large: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap justify-center gap-2 p-[max(0.75rem,env(safe-area-inset-top))]">
      <span className={`${chip} ${large ? "text-2xl" : "text-[13px]"}`}>{healthText(view)}</span>
      <span className={`${chip} ${large ? "text-2xl" : "text-[13px]"}`}>{buildingsText(view)}</span>
    </div>
  );
}
