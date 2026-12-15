import { DECISIONS_PER_BUILDING } from "@offtrack/engine";
import { useState } from "react";
import { Building2, Flame, Moon, Timer, X } from "lucide-react";
import { buildingsText, dangerText, decisionWaitText, durationText, nextBuildingText, ruinProgress } from "../domain/viewModels";
import type { OffTrack } from "../state/useOffTrack";
import { HealthRing } from "./HealthRing";
import { card, soft } from "./theme";

const chip = `${card} flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-[#2C2C2C] dark:text-[#F2EFE9]`;

/** What sits over the city: health and today's Reels time on top; the next building as a small button that opens its card. */
export function CityHud({ offTrack, speed, night, showNext }: { offTrack: OffTrack; speed: number; night: boolean; showNext: boolean }) {
  const { view, today } = offTrack;
  const danger = ruinProgress(view);
  const [open, setOpen] = useState(false);
  const wait = decisionWaitText(offTrack.nextGoodAt, offTrack.now);
  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-[max(0.75rem,env(safe-area-inset-top))] px-4">
        <div className={`${card} flex min-w-0 items-center gap-3 py-1.5 pr-4 pl-1.5`}>
          <HealthRing health={view.health} size={60} />
          <div className="min-w-0">
            <p className="text-[15px] leading-tight font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">Sănătatea orașului</p>
            <p className={`text-[13px] ${soft}`}>{buildingsText(view)}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 whitespace-nowrap">
          <span className={chip}>
            <Timer size={15} aria-hidden className="text-[#D85A30]" />
            Azi {durationText(today.reelsSec)}
          </span>
          {today.streak > 0 && (
            <span className={chip} aria-label={today.streak === 1 ? "1 zi bună la rând" : `${today.streak} zile bune la rând`}>
              <Flame size={15} aria-hidden className="text-[#F08A3C]" fill="currentColor" />
              {today.streak}
            </span>
          )}
          {night && (
            <span className={chip}>
              <Moon size={15} aria-hidden className="text-[#4B5DA8]" />
              {/* Narrow phones: just the moon and ×2, so the chip stays on screen. */}
              <span className="max-[379px]:hidden">Noapte: Reels</span> ×2
            </span>
          )}
        </div>
      </header>

      {showNext && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Clădirea următoare: ${view.decisions_progress} din ${DECISIONS_PER_BUILDING} decizii. Deschide`}
          className={`${chip} absolute right-4 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.75rem)] z-10 min-h-11 min-w-11 justify-center py-2 active:scale-95`}
        >
          <Building2 size={16} aria-hidden className="text-[#0F6E56] dark:text-[#5DCAA5]" />
          {view.decisions_progress}/{DECISIONS_PER_BUILDING}
          {danger > 0 && <span aria-hidden className="ml-0.5 size-2 rounded-full bg-[#D85A30]" />}
        </button>
      )}
      {showNext && open && (
      <section
        aria-label="Clădirea următoare"
        className={`${card} absolute inset-x-3 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.75rem)] z-20 mx-auto max-w-md p-4`}
      >
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#D6EFE6] text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]">
            <Building2 size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">Clădirea următoare</p>
            <p className={`text-[13px] leading-snug ${soft}`}>{nextBuildingText(view)}</p>
          </div>
          <span aria-label={`${view.decisions_progress} din ${DECISIONS_PER_BUILDING} decizii`} className="flex gap-1.5">
            {Array.from({ length: DECISIONS_PER_BUILDING }, (_, i) => (
              <span
                key={i}
                className={`size-3.5 rounded-full transition-colors duration-500 ${i < view.decisions_progress ? "bg-[#1D9E75]" : "bg-[#2C2C2C]/12 dark:bg-white/15"}`}
              />
            ))}
          </span>
          <button type="button" onClick={() => setOpen(false)} aria-label="Închide" className="-mr-1 grid size-9 place-items-center rounded-full text-[#5F5E5A] active:bg-black/5 dark:text-[#B3B8B4] dark:active:bg-white/10">
            <X size={18} aria-hidden />
          </button>
        </div>
        {wait && <p className={`mt-2 text-[13px] ${soft}`}>{wait}</p>}
        <div className="mt-3 border-t border-black/5 pt-3 dark:border-white/10">
          <div className="h-2 overflow-hidden rounded-full bg-[#2C2C2C]/8 dark:bg-white/12" aria-hidden>
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FAC775] to-[#D85A30] transition-[width] duration-700 motion-reduce:transition-none"
              style={{ width: `${Math.round(danger * 100)}%` }}
            />
          </div>
          <p className={`mt-1.5 text-[13px] ${soft}`}>{dangerText(view, speed, night)}</p>
        </div>
      </section>
      )}
    </>
  );
}
