import { DECISIONS_PER_BUILDING } from "@busola/engine";
import { Building2, Moon, Timer } from "lucide-react";
import { buildingsText, dangerText, durationText, nextBuildingText, ruinProgress } from "../domain/viewModels";
import type { Busola } from "../state/useBusola";
import { HealthRing } from "./HealthRing";
import { card, soft } from "./theme";

const chip = `${card} flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-[#2C2C2C]`;

/** What sits over the city: health and today's Reels time on top, the next building and the next ruin below. */
export function CityHud({ busola, speed, night, showNext }: { busola: Busola; speed: number; night: boolean; showNext: boolean }) {
  const { view, today } = busola;
  const danger = ruinProgress(view);
  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-[max(0.75rem,env(safe-area-inset-top))] px-4">
        <div className={`${card} flex shrink-0 items-center gap-3 py-1.5 pr-4 pl-1.5 whitespace-nowrap`}>
          <HealthRing health={view.health} size={60} />
          <div>
            <p className="text-[15px] leading-tight font-bold text-[#2C2C2C]">Sănătatea orașului</p>
            <p className={`text-[13px] ${soft}`}>{buildingsText(view)}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={chip}>
            <Timer size={15} aria-hidden className="text-[#D85A30]" />
            Azi {durationText(today.reelsSec)}
          </span>
          {night && (
            <span className={chip}>
              <Moon size={15} aria-hidden className="text-[#4B5DA8]" />
              Noapte ×2
            </span>
          )}
        </div>
      </header>

      {showNext && (
      <section
        aria-label="Clădirea următoare"
        className={`${card} pointer-events-none absolute inset-x-3 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.75rem)] z-10 mx-auto max-w-md p-4`}
      >
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#D6EFE6] text-[#0F6E56]">
            <Building2 size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-[#2C2C2C]">Clădirea următoare</p>
            <p className={`text-[13px] leading-snug ${soft}`}>{nextBuildingText(view)}</p>
          </div>
          <span aria-label={`${view.decisions_progress} din ${DECISIONS_PER_BUILDING} decizii`} className="flex gap-1.5">
            {Array.from({ length: DECISIONS_PER_BUILDING }, (_, i) => (
              <span
                key={i}
                className={`size-3.5 rounded-full transition-colors duration-500 ${i < view.decisions_progress ? "bg-[#1D9E75]" : "bg-[#2C2C2C]/12"}`}
              />
            ))}
          </span>
        </div>
        <div className="mt-3 border-t border-black/5 pt-3">
          <div className="h-2 overflow-hidden rounded-full bg-[#2C2C2C]/8" aria-hidden>
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FAC775] to-[#D85A30] transition-[width] duration-700 motion-reduce:transition-none"
              style={{ width: `${Math.round(danger * 100)}%` }}
            />
          </div>
          <p className={`mt-1.5 text-[13px] ${soft}`}>{dangerText(view, speed)}</p>
        </div>
      </section>
      )}
    </>
  );
}
