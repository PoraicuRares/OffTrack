import type { ReactNode } from "react";
import { Building2, CloudFog, Compass, Hammer, Moon, Sunrise, TriangleAlert, X } from "lucide-react";
import { DECISIONS_PER_BUILDING, LEAVE_BONUS, MIN_PER_POINT_DAY, POINTS_PER_RUIN } from "@offtrack/engine";
import { buildingsText, decisionWaitText, minutesToNextRuin } from "../domain/viewModels";
import { nightAt } from "../scene";
import type { OffTrack } from "../state/useOffTrack";
import { card, panelTitle, soft } from "./theme";

const RUIN_MIN = POINTS_PER_RUIN * MIN_PER_POINT_DAY;

/** "Cum funcționează": the rules, each with its live number, and the "Ai terminat?" card explained. A sheet over the app. */
export function RulesSheet({ offTrack, speed, onClose }: { offTrack: OffTrack; speed: number; onClose: () => void }) {
  const { view } = offTrack;
  const next = minutesToNextRuin(view, speed, nightAt(offTrack.now) >= 1);
  const wait = decisionWaitText(offTrack.nextGoodAt, offTrack.now);
  return (
    <div role="dialog" aria-modal="true" aria-label="Cum funcționează" className="absolute inset-0 z-50 overflow-y-auto bg-[#F3F0E8] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-10 dark:bg-[#161A18]">
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className={panelTitle}>Cum funcționează</h1>
          <p className={`text-[14px] ${soft}`}>Orașul ești tu: crește când alegi tu, se strică când derulezi din reflex.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Închide" className="grid size-11 shrink-0 place-items-center rounded-full bg-white ring-1 ring-black/10 dark:bg-[#272F2B] dark:text-[#F2EFE9] dark:ring-white/12">
          <X size={20} aria-hidden />
        </button>
      </header>

      <h2 className="mt-1 text-[13px] font-bold tracking-wide text-[#5E5E5E] uppercase dark:text-[#B3B8B4]">Regulile, pe scurt</h2>
      <Rule icon={<TriangleAlert size={20} />} tone="warn" title={`${RUIN_MIN} de minute pe Reels = o clădire cade`}>
        Se adună tot timpul de azi pe Reels. Clădirea care urmează să cadă crapă tot mai tare înainte.
        <Live>{next === null ? "Acum: toate clădirile sunt în ruine." : `Acum: încă ~${next} min de Reels până cade următoarea.`}</Live>
      </Rule>
      <Rule icon={<Moon size={20} />} tone="night" title="Noaptea ajung 15 minute">
        Între 23:00 și 05:00, minutele pe Reels contează dublu. Orașul se întunecă și apar stelele.
      </Rule>
      <Rule icon={<Building2 size={20} />} tone="good" title={`${DECISIONS_PER_BUILDING} decizii bune = o clădire nouă`}>
        „Gata, ies” și „Mod calm” sunt decizii bune. Contează cel mult una la 30 de minute, ca orașul să nu poată fi păcălit
        intrând și ieșind repede.
        <Live>{wait ?? `Acum: ${buildingsText(view)}, ${view.decisions_progress}/${DECISIONS_PER_BUILDING} decizii.`}</Live>
      </Rule>
      <Rule icon={<Hammer size={20} />} tone="good" title={`„Gata, ies” iartă ${LEAVE_BONUS * MIN_PER_POINT_DAY} minute`}>
        Pe lângă decizie, șterge {LEAVE_BONUS * MIN_PER_POINT_DAY} minute de Reels din socoteală (o treime de clădire).
      </Rule>
      <Rule icon={<Sunrise size={20} />} tone="good" title="La 05:00 orașul se repară">
        În fiecare dimineață se ridică din ruine o treime din oraș după o zi bună (sub 15 minute de Reels) și doar o șesime după o zi grea. Un oraș distrus își revine în câteva zile.
      </Rule>
      <Rule icon={<CloudFog size={20} />} tone="warn" title="Smog și flori">
        Cu cât e mai stricat orașul, cu atât e mai mult smog. Orașul sănătos și mare are flori, felinare, bănci și oameni pe străzi.
      </Rule>

      <h2 className="mt-1 text-[13px] font-bold tracking-wide text-[#5E5E5E] uppercase dark:text-[#B3B8B4]">Cardul „Ai terminat?”</h2>
      <section className={`${card} flex flex-col gap-2 p-4 text-[14px] text-[#2C2C2C] dark:text-[#F2EFE9]`}>
        <p className={soft}>Apare peste Instagram după un timp pe Reels:</p>
        <p>
          <b>Gata, ies</b>: te duce acasă. Decizie bună și {LEAVE_BONUS * MIN_PER_POINT_DAY} minute iertate.
        </p>
        <p>
          <b>Mod calm</b>: pornește-l din tab-ul Mod calm, pentru cât alegi. Mesajele rămân libere. Decizie bună când expiră.
        </p>
        <p>
          <b>Mai stau 10 min</b>: te mai întreabă o dată peste 10 minute.
        </p>
        <p className={`flex items-center gap-1.5 text-[12px] ${soft}`}>
          <Compass size={14} aria-hidden />
          Reel-ul primit de la un prieten se vede liber. Se numără abia după ce derulezi mai departe.
        </p>
      </section>

      <button type="button" onClick={onClose} className="min-h-12 rounded-2xl bg-[#1D9E75] text-[16px] font-bold text-white">
        Am înțeles
      </button>
    </div>
    </div>
  );
}

const TONES = {
  good: "bg-[#D6EFE6] text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]",
  warn: "bg-[#FBE3DA] text-[#B3261E] dark:bg-[#D85A30]/20 dark:text-[#F29B7E]",
  night: "bg-[#E3E7F6] text-[#4B5DA8] dark:bg-[#4B5DA8]/25 dark:text-[#A5B4FC]",
} as const;

function Rule({ icon, tone, title, children }: { icon: ReactNode; tone: keyof typeof TONES; title: string; children: ReactNode }) {
  return (
    <section className={`${card} flex gap-3 p-4`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${TONES[tone]}`} aria-hidden>
        {icon}
      </span>
      <div className={`text-[14px] leading-snug ${soft}`}>
        <p className="mb-0.5 text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">{title}</p>
        {children}
      </div>
    </section>
  );
}

const Live = ({ children }: { children: ReactNode }) => (
  <span className="mt-1.5 block text-[13px] font-semibold text-[#0F6E56] dark:text-[#5DCAA5]">{children}</span>
);
