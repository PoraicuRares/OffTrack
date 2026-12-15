import { Shield, Smartphone } from "lucide-react";
import type { Guard } from "../hooks/useGuard";
import { GuardCard } from "./GuardCard";
import { card, panelTitle, soft } from "./theme";

/** "Mod calm": the guard alone and whether the phone is connected. */
export function GuardTab({ guard, onPhone }: { guard: Guard; onPhone: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className={`${panelTitle} flex items-center gap-2`}>
          <Shield size={24} aria-hidden className="text-[#1D9E75]" />
          Mod calm
        </h1>
        <p className={`text-[14px] ${soft}`}>O pauză de Instagram, pentru cât alegi tu.</p>
      </header>

      <GuardCard guard={guard} />

      <section className={`${card} flex items-center gap-3 p-4`}>
        <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${onPhone ? "bg-[#D6EFE6] text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]" : "bg-[#FFF1DC] text-[#B5651D] dark:bg-[#FAC775]/20 dark:text-[#FAC775]"}`}>
          <Smartphone size={20} aria-hidden />
        </span>
        <p className="text-[14px] font-semibold text-[#2C2C2C] dark:text-[#F2EFE9]">{onPhone ? "Telefonul e conectat" : "Deschis în browser: fără date de pe telefon"}</p>
      </section>

    </div>
  );
}

