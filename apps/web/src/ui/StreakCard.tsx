import { useState } from "react";
import { ChevronDown, Flame } from "lucide-react";
import { GOOD_DAY_SEC, type TodayStats } from "../domain/cityDay";
import { card, soft } from "./theme";

const MILESTONES = [3, 7, 14, 30, 60, 100];
const days = (n: number) => (n === 1 ? "1 zi" : `${n} zile`);

/** The streak with its flame: good days in a row, the record, and the last four weeks as dots. */
export function StreakCard({ today }: { today: TodayStats }) {
  const { streak, best, goodDays, trackedDays, month, reelsSec } = today;
  const lit = streak > 0;
  const [open, setOpen] = useState(false);
  const next = MILESTONES.find((m) => m > streak);
  const leftMin = Math.ceil((GOOD_DAY_SEC - reelsSec) / 60);
  const todayLine =
    reelsSec >= GOOD_DAY_SEC
      ? "Azi ai trecut de 15 minute pe Reels. Mâine pornește o serie nouă."
      : `O zi bună = sub 15 minute pe Reels. Azi mai ai ${leftMin} min.`;
  return (
    <section className={`${card} p-4`} aria-label="Seria de zile bune">
      <div className="flex items-center gap-3">
        <span className={`grid size-14 shrink-0 place-items-center rounded-2xl ${lit ? "bg-gradient-to-b from-[#FFD27A] to-[#F08A3C] text-white" : "bg-[#2C2C2C]/8 text-[#9A9A9A] dark:bg-white/10 dark:text-[#8E9691]"}`} aria-hidden>
          <Flame size={30} fill={lit ? "currentColor" : "none"} className={lit ? "motion-safe:animate-pulse" : ""} />
        </span>
        <div className="min-w-0">
          <p className="text-[22px] leading-tight font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">{lit ? `${streak === 1 ? "1 zi bună" : `${streak} zile bune`} la rând` : "Nicio serie încă"}</p>
          <p className={`text-[13px] leading-snug ${soft}`}>{todayLine}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="mt-3 flex min-h-11 w-full items-center justify-center gap-1 rounded-xl bg-[#2C2C2C]/5 text-[14px] font-semibold text-[#2C2C2C] dark:bg-white/10 dark:text-[#F2EFE9]"
      >
        {open ? "Ascunde statisticile" : "Vezi statisticile"}
        <ChevronDown size={16} aria-hidden className={open ? "rotate-180" : ""} />
      </button>

      {open && (
      <>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Number value={best} label="record" />
        <Number value={goodDays} label={`zile bune din ${trackedDays}`} />
        <Number value={trackedDays ? `${Math.round((goodDays / trackedDays) * 100)}%` : "–"} label="din zile" />
      </div>

      <div className="mt-4" aria-label="Ultimele 4 săptămâni">
        <div className="mx-auto grid max-w-64 grid-cols-7 gap-1">
          {month.map((d, i) => (
            <span
              key={i}
              className={`aspect-square rounded-md ${d === "good" ? "bg-[#1D9E75]" : d === "bad" ? "bg-[#D85A30]/80" : "bg-[#2C2C2C]/6 dark:bg-white/10"} ${i === month.length - 1 ? "ring-2 ring-[#2C2C2C]/40 ring-offset-1 dark:ring-white/50 dark:ring-offset-[#1E2421]" : ""}`}
              title={d === "good" ? "zi bună" : d === "bad" ? "peste 15 min" : "fără date"}
            />
          ))}
        </div>
        <p className={`mt-2 text-[12px] ${soft}`}>
          Ultimele 4 săptămâni (azi e încercuit). Verde = zi bună, portocaliu = peste 15 min.
          {next && ` Încă ${days(next - streak)} până la ${next} 🔥.`}
        </p>
      </div>
      </>
      )}
    </section>
  );
}

const Number = ({ value, label }: { value: number | string; label: string }) => (
  <div className="rounded-2xl bg-[#2C2C2C]/4 px-2 py-2 dark:bg-white/6">
    <p className="text-[18px] font-bold text-[#2C2C2C] tabular-nums dark:text-[#F2EFE9]">{value}</p>
    <p className={`text-[11px] leading-tight ${soft}`}>{label}</p>
  </div>
);
