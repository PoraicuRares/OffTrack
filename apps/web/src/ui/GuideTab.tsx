import type { ReactNode } from "react";
import { Building2, CloudFog, Compass, Hammer, Moon, Smartphone, Sunrise, TriangleAlert } from "lucide-react";
import { DECISIONS_PER_BUILDING, LEAVE_BONUS, MIN_PER_POINT_DAY, POINTS_PER_RUIN } from "@busola/engine";
import { buildingsText, decisionWaitText, minutesToNextRuin } from "../domain/viewModels";
import type { Busola } from "../state/useBusola";
import type { Guard } from "../hooks/useGuard";
import { GuardCard } from "./GuardCard";
import { card, panelTitle, soft } from "./theme";

const RUIN_MIN = POINTS_PER_RUIN * MIN_PER_POINT_DAY;

/** "Busola": how the city works, each rule with its live number, and the "Ai terminat?" card explained. */
export function GuideTab({ busola, speed, guard }: { busola: Busola; speed: number; guard: Guard }) {
  const { view, onPhone } = busola;
  const next = minutesToNextRuin(view, speed);
  const wait = decisionWaitText(busola.nextGoodAt, busola.now);
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className={panelTitle}>Busola</h1>
        <p className={`text-[14px] ${soft}`}>Orașul ești tu: crește când alegi tu, se strică când derulezi din reflex.</p>
      </header>

      <GuardCard guard={guard} />

      <section className={`${card} flex items-center gap-3 p-4`}>
        <span className={`grid size-10 place-items-center rounded-2xl ${onPhone ? "bg-[#D6EFE6] text-[#0F6E56]" : "bg-[#FFF1DC] text-[#B5651D]"}`}>
          <Smartphone size={20} aria-hidden />
        </span>
        <div>
          <p className="text-[15px] font-bold text-[#2C2C2C]">{onPhone ? "Instagram e urmărit" : "Deschis în browser"}</p>
          <p className={`text-[13px] ${soft}`}>
            {onPhone
              ? "Telefonul îți trimite vizitele pe Reels și deciziile din cardul „Ai terminat?”."
              : "Aici nu vin date de pe telefon. Folosește tab-ul Dev ca să încerci orașul."}
          </p>
        </div>
      </section>

      <h2 className="mt-1 text-[13px] font-bold tracking-wide text-[#5E5E5E] uppercase">Regulile, pe scurt</h2>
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

      <h2 className="mt-1 text-[13px] font-bold tracking-wide text-[#5E5E5E] uppercase">Cardul „Ai terminat?”</h2>
      <section className={`${card} flex flex-col gap-2 p-4 text-[14px] text-[#2C2C2C]`}>
        <p className={soft}>Apare peste Instagram după un timp pe Reels:</p>
        <p>
          <b>Gata, ies</b>: te duce acasă. Decizie bună și {LEAVE_BONUS * MIN_PER_POINT_DAY} minute iertate.
        </p>
        <p>
          <b>Mod calm</b>: alegi cât ține Paza de mai sus. Mesajele rămân libere. Decizie bună când expiră.
        </p>
        <p>
          <b>Mai stau 10 min</b>: te mai întreabă o dată peste 10 minute.
        </p>
        <p className={`flex items-center gap-1.5 text-[12px] ${soft}`}>
          <Compass size={14} aria-hidden />
          Reel-ul primit de la un prieten se vede liber. Se numără abia după ce derulezi mai departe.
        </p>
      </section>
    </div>
  );
}

const TONES = {
  good: "bg-[#D6EFE6] text-[#0F6E56]",
  warn: "bg-[#FBE3DA] text-[#B3261E]",
  night: "bg-[#E3E7F6] text-[#4B5DA8]",
} as const;

function Rule({ icon, tone, title, children }: { icon: ReactNode; tone: keyof typeof TONES; title: string; children: ReactNode }) {
  return (
    <section className={`${card} flex gap-3 p-4`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${TONES[tone]}`} aria-hidden>
        {icon}
      </span>
      <div className={`text-[14px] leading-snug ${soft}`}>
        <p className="mb-0.5 text-[15px] font-bold text-[#2C2C2C]">{title}</p>
        {children}
      </div>
    </section>
  );
}

const Live = ({ children }: { children: ReactNode }) => (
  <span className="mt-1.5 block text-[13px] font-semibold text-[#0F6E56]">{children}</span>
);
