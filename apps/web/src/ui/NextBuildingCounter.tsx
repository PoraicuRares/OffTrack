import { DECISIONS_PER_BUILDING, type CityView } from "@busola/engine";
import { nextBuildingText } from "../domain/viewModels";

/** "Clădirea următoare: n/3 decizii" with one dot per good decision. */
export function NextBuildingCounter({ view, large }: { view: CityView; large: boolean }) {
  const place = large
    ? "left-1/2 -translate-x-1/2"
    : "right-[max(1rem,env(safe-area-inset-right))] max-w-[55%]";
  return (
    <div
      className={`pointer-events-none absolute bottom-[max(1rem,env(safe-area-inset-bottom))] ${place} flex items-center gap-2 rounded-2xl bg-[#FAF8F3]/90 px-3 py-2 font-semibold text-[#2C2C2C] shadow backdrop-blur ${large ? "text-2xl" : "text-[13px]"}`}
    >
      <span>{nextBuildingText(view)}</span>
      <span aria-hidden className="flex gap-1">
        {Array.from({ length: DECISIONS_PER_BUILDING }, (_, i) => (
          <span key={i} className={`size-2.5 rounded-full ${i < view.decisions_progress ? "bg-[#1D9E75]" : "bg-[#2C2C2C]/20"}`} />
        ))}
      </span>
    </div>
  );
}
