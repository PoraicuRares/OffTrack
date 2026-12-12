import { HelpCircle, Shield, Smartphone } from "lucide-react";
import type { Guard } from "../hooks/useGuard";
import { GuardCard } from "./GuardCard";
import { card, panelTitle, soft } from "./theme";

/** "Paza": the guard alone, whether the phone is connected, and the way to the rules. */
export function GuardTab({ guard, onPhone, onRules }: { guard: Guard; onPhone: boolean; onRules: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className={`${panelTitle} flex items-center gap-2`}>
          <Shield size={24} aria-hidden className="text-[#1D9E75]" />
          Paza
        </h1>
        <p className={`text-[14px] ${soft}`}>O pauză de Instagram, pentru cât alegi tu.</p>
      </header>

      <GuardCard guard={guard} />

      <section className={`${card} flex items-center gap-3 p-4`}>
        <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${onPhone ? "bg-[#D6EFE6] text-[#0F6E56]" : "bg-[#FFF1DC] text-[#B5651D]"}`}>
          <Smartphone size={20} aria-hidden />
        </span>
        <p className="text-[14px] font-semibold text-[#2C2C2C]">{onPhone ? "Telefonul e conectat" : "Deschis în browser: fără date de pe telefon"}</p>
      </section>

      <RulesButton onClick={onRules} />
    </div>
  );
}

/** One way to the rules from any sheet. */
export const RulesButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className={`${card} flex min-h-12 items-center gap-3 p-4 text-left`}>
    <HelpCircle size={22} aria-hidden className="text-[#1D9E75]" />
    <span className="text-[15px] font-bold text-[#2C2C2C]">Cum funcționează orașul?</span>
  </button>
);
