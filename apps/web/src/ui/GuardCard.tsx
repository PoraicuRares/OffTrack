import { useState } from "react";
import { countdownText, guardMinutes, MAX_GUARD_MIN, type Guard } from "../hooks/useGuard";
import { card, soft } from "./theme";

const CHOICES = [15, 30, 60, 120];

const clock = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);

/** "Mod calm": pick a duration and start; while it runs, only the countdown (it cannot be stopped from here). */
export function GuardCard({ guard }: { guard: Guard }) {
  const [minutes, setMinutes] = useState(30);
  const [custom, setCustom] = useState("");
  const chosen = custom === "" ? minutes : guardMinutes(custom);
  const active = guard.until > guard.now;

  return (
    <section className={`${card} flex flex-col gap-3 p-4`} aria-label="Calm mode">

      {active ? (
        <>
          <p role="timer" className="text-center text-[40px] leading-none font-bold tabular-nums text-[#0F6E56] dark:text-[#5DCAA5]">
            {countdownText(guard.until - guard.now)}
          </p>
          <p className="text-center text-[15px] font-semibold text-[#2C2C2C] dark:text-[#F2EFE9]">Calm mode active until {clock(guard.until)}</p>
          <p className={`text-center text-[13px] ${soft}`}>Messages stay open. It stops on its own.</p>
        </>
      ) : (
        <>
          <p className={`text-[14px] ${soft}`}>
            Blocks Instagram feed, search, profile, and Reels. Messages stay open. Once started, you can't stop it until it expires.
          </p>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Duration">
            {CHOICES.map((m) => {
              const on = custom === "" && minutes === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (setMinutes(m), setCustom(""))}
                  className={`h-12 rounded-2xl text-[14px] font-bold ${on ? "bg-[#1D9E75] text-white" : "bg-[#D6EFE6] text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]"}`}
                >
                  {m} min
                </button>
              );
            })}
          </div>
          <label className={`flex items-center justify-between gap-3 text-[14px] ${soft}`}>
            Custom duration (minutes, max {MAX_GUARD_MIN})
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_GUARD_MIN}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              className="h-12 w-24 rounded-2xl bg-white px-3 text-[16px] text-[#2C2C2C] ring-1 ring-black/10 select-text dark:bg-[#272F2B] dark:text-[#F2EFE9] dark:ring-white/12"
            />
          </label>
          <button
            type="button"
            disabled={chosen === null}
            onClick={() => chosen !== null && guard.start(chosen)}
            className="h-12 rounded-2xl bg-[#1D9E75] text-[16px] font-bold text-white disabled:opacity-40"
          >
            Start
          </button>
          {!guard.onPhone && <p className={`text-[13px] ${soft}`}>In the browser, Calm mode is simulated: it doesn't block anything.</p>}
        </>
      )}
    </section>
  );
}
