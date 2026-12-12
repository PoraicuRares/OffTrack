import { useState } from "react";
import { Shield } from "lucide-react";
import { countdownText, guardMinutes, MAX_GUARD_MIN, type Guard } from "../hooks/useGuard";
import { card, soft } from "./theme";

const CHOICES = [15, 30, 60, 120];

const clock = (ms: number) =>
  new Intl.DateTimeFormat("ro-RO", { hour: "2-digit", minute: "2-digit" }).format(ms);

/** "Paza": pick a duration and start; while it runs, only the countdown (it cannot be stopped from here). */
export function GuardCard({ guard }: { guard: Guard }) {
  const [minutes, setMinutes] = useState(30);
  const [custom, setCustom] = useState("");
  const chosen = custom === "" ? minutes : guardMinutes(custom);
  const active = guard.until > guard.now;

  return (
    <section className={`${card} flex flex-col gap-3 p-4`} aria-label="Paza">
      <h2 className="flex items-center gap-2 text-[17px] font-bold text-[#2C2C2C]">
        <Shield size={20} aria-hidden className="text-[#1D9E75]" />
        Paza
      </h2>

      {active ? (
        <>
          <p role="timer" className="text-center text-[40px] leading-none font-bold tabular-nums text-[#0F6E56]">
            {countdownText(guard.until - guard.now)}
          </p>
          <p className="text-center text-[15px] font-semibold text-[#2C2C2C]">Paza activă până {clock(guard.until)}</p>
          <p className={`text-center text-[13px] ${soft}`}>Mesajele rămân libere. Se oprește singură.</p>
        </>
      ) : (
        <>
          <p className={`text-[14px] ${soft}`}>
            Închide feedul, căutarea, profilul și Reels din Instagram. Mesajele rămân libere. După ce pornește, nu o poți
            opri până expiră.
          </p>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Durată">
            {CHOICES.map((m) => {
              const on = custom === "" && minutes === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (setMinutes(m), setCustom(""))}
                  className={`h-12 rounded-2xl text-[14px] font-bold ${on ? "bg-[#1D9E75] text-white" : "bg-[#D6EFE6] text-[#0F6E56]"}`}
                >
                  {m} min
                </button>
              );
            })}
          </div>
          <label className={`flex items-center justify-between gap-3 text-[14px] ${soft}`}>
            Altă durată (minute, max {MAX_GUARD_MIN})
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_GUARD_MIN}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              className="h-12 w-24 rounded-2xl bg-white px-3 text-[16px] text-[#2C2C2C] ring-1 ring-black/10 select-text"
            />
          </label>
          <button
            type="button"
            disabled={!guard.available || chosen === null}
            onClick={() => chosen !== null && guard.start(chosen)}
            className="h-12 rounded-2xl bg-[#1D9E75] text-[16px] font-bold text-white disabled:opacity-40"
          >
            Pornește
          </button>
          {!guard.available && <p className={`text-[13px] ${soft}`}>Paza merge doar pe telefon.</p>}
        </>
      )}
    </section>
  );
}
