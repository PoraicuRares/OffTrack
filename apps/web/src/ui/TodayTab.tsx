import { useState, type ReactNode } from "react";
import { CheckCircle2, HelpCircle, Leaf, Moon, Sun, Timer } from "lucide-react";
import { GOOD_DAY_SEC } from "../domain/cityDay";
import { durationText, weekdayText } from "../domain/viewModels";
import { formatSession } from "../sessionFormat";
import type { OffTrack } from "../state/useOffTrack";
import { StreakCard } from "./StreakCard";
import { card, panelTitle, soft } from "./theme";

const HOURS = [
  { at: 0, label: "05" },
  { at: 6 / 24, label: "11" },
  { at: 12 / 24, label: "17" },
  { at: 18 / 24, label: "23" },
  { at: 1, label: "05" },
];

/** "Azi": today's Reels time, the day as a timeline, the last 7 days and the full Reels history. */
export function TodayTab({ offTrack, onRules, theme }: { offTrack: OffTrack; onRules: () => void; theme?: { dark: boolean; toggle: () => void } }) {
  const { today, now, sessions } = offTrack;
  const max = Math.max(GOOD_DAY_SEC * 1.5, ...today.week.map((d) => d.reelsSec));
  const history = [...sessions].sort((a, b) => b.start - a.start);
  const [allHistory, setAllHistory] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className={panelTitle}>Azi</h1>
          <p className={`text-[14px] ${soft}`}>Ziua orașului începe la 05:00, când se repară.</p>
        </div>
        {theme && (
          <button
            type="button"
            onClick={theme.toggle}
            aria-label={theme.dark ? "Comută la tema luminoasă" : "Comută la tema întunecată"}
            className={`${card} grid size-11 shrink-0 place-items-center rounded-full text-[#2C2C2C] active:scale-95 dark:text-[#F2EFE9]`}
          >
            {theme.dark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
          </button>
        )}
      </header>

      <section className="grid grid-cols-3 gap-2" aria-label="Pe scurt">
        <Stat icon={<Timer size={18} className="text-[#D85A30]" />} value={durationText(today.reelsSec)} label="pe Reels" />
        <Stat icon={<Moon size={18} className="text-[#4B5DA8]" />} value={durationText(today.nightSec)} label="noaptea" />
        <Stat icon={<CheckCircle2 size={18} className="text-[#1D9E75]" />} value={String(today.leave + today.calm)} label="decizii bune" />
      </section>

      <StreakCard today={today} />

      <section className={`${card} p-4`} aria-label="Ziua de azi">
        <h2 className="text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">Ziua ta</h2>
        <p className={`mb-4 text-[13px] ${soft}`}>
          {today.visits === 0 ? "Nicio vizită pe Reels azi." : `${today.visits} ${today.visits === 1 ? "vizită" : "vizite"} pe Reels`}
          {today.leave > 0 && ` · ${today.leave} × „Gata, ies”`}
          {today.calm > 0 && ` · ${today.calm} × Mod calm`}
        </p>
        <div className="relative h-12">
          <div className="absolute inset-x-0 top-4 h-5 rounded-full bg-[#2C2C2C]/6 dark:bg-white/10" />
          <div
            className="absolute top-4 right-0 h-5 rounded-r-full bg-[#4B5DA8]/15"
            style={{ left: `${(18 / 24) * 100}%` }}
            title="Noaptea (23:00–05:00) costă dublu"
          />
          {today.timeline.map((v, i) => (
            <div
              key={i}
              className="absolute top-4 h-5 rounded bg-[#D85A30]"
              style={{ left: `${v.from * 100}%`, width: `max(3px, ${(v.to - v.from) * 100}%)` }}
            />
          ))}
          {today.pins.map((p, i) => (
            <span
              key={i}
              className="absolute top-0 size-3 -translate-x-1/2 rounded-full bg-[#1D9E75] ring-2 ring-[#FAF8F3] dark:ring-[#1E2421]"
              style={{ left: `${p.at * 100}%` }}
              title={p.kind === "leave" ? "Gata, ies" : "Mod calm"}
            />
          ))}
          <span className="absolute top-2.5 h-8 w-0.5 rounded bg-[#2C2C2C] dark:bg-[#F2EFE9]" style={{ left: `${today.now * 100}%` }} title="Acum" />
        </div>
        <div className={`relative mt-1 h-4 text-[11px] ${soft}`}>
          {HOURS.map((h, i) => (
            <span key={i} className="absolute -translate-x-1/2" style={{ left: `${h.at * 100}%` }}>
              {h.label}
            </span>
          ))}
        </div>
        <div className={`mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] ${soft}`}>
          <Legend className="rounded-sm bg-[#D85A30]" text="Reels" />
          <Legend className="rounded-full bg-[#1D9E75]" text="decizie bună" />
          <Legend className="rounded-sm bg-[#4B5DA8]/30" text="noapte, costă dublu" />
        </div>
      </section>

      <section className={`${card} p-4`} aria-label="Ultimele 7 zile">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">Ultimele 7 zile</h2>
        </div>
        <div className="relative flex h-32 items-end gap-2">
          <div
            className="absolute inset-x-0 border-t border-dashed border-[#1D9E75]/60"
            style={{ bottom: `${(GOOD_DAY_SEC / max) * 100}%` }}
          />
          {today.week.map((d, i) => (
            <div key={d.start} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className={`text-[10px] tabular-nums ${soft}`}>{d.reelsSec >= 60 ? Math.round(d.reelsSec / 60) : ""}</span>
              <div
                className={`w-full rounded-t-lg ${d.reelsSec < GOOD_DAY_SEC ? "bg-[#1D9E75]" : "bg-[#D85A30]"} ${i === 6 ? "" : "opacity-75"}`}
                style={{ height: `${Math.max(3, (d.reelsSec / max) * 100)}%` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-2">
          {today.week.map((d, i) => (
            <span key={d.start} className={`flex-1 text-center text-[11px] ${i === 6 ? "font-bold text-[#2C2C2C] dark:text-[#F2EFE9]" : soft}`}>
              {i === 6 ? "azi" : weekdayText(d.start)}
            </span>
          ))}
        </div>
        <p className={`mt-3 flex items-center gap-1.5 text-[12px] ${soft}`}>
          <Leaf size={14} aria-hidden className="text-[#1D9E75]" />
          Linia punctată: 15 min. Sub ea e o zi bună.
        </p>
      </section>

      <section className={`${card} p-4`} aria-label="Istoric Reels">
        <h2 className="text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">Istoric Reels</h2>
        <p className={`mb-2 text-[13px] ${soft}`}>
          {history.length} {history.length === 1 ? "vizită înregistrată" : "vizite înregistrate"} de telefon
        </p>
        {history.length === 0 ? (
          <p className={`text-[14px] ${soft}`}>Nicio vizită încă. Când intri pe Reels, apare aici.</p>
        ) : (
          <ul className={`divide-y divide-black/5 dark:divide-white/10 ${allHistory ? "max-h-72 overflow-y-auto overscroll-contain pr-1" : ""}`}>
            {history.slice(0, allHistory ? 200 : 5).map((s, i) => (
              <li key={`${s.start}-${i}`} className="py-2 text-[14px] text-[#2C2C2C] dark:text-[#F2EFE9]">
                {formatSession(s, now)}
              </li>
            ))}
          </ul>
        )}
        {history.length > 5 && (
          <button type="button" onClick={() => setAllHistory(!allHistory)} className="mt-2 min-h-11 w-full rounded-xl bg-[#2C2C2C]/5 text-[14px] font-semibold text-[#2C2C2C] dark:bg-white/10 dark:text-[#F2EFE9]">
            {allHistory ? "Arată mai puțin" : `Arată toate (${history.length})`}
          </button>
        )}
      </section>

      <RulesButton onClick={onRules} />
    </div>
  );
}

function Stat({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <div className={`${card} flex flex-col gap-1 p-3`}>
      <span aria-hidden>{icon}</span>
      <span className="text-[20px] leading-none font-bold tabular-nums text-[#2C2C2C] dark:text-[#F2EFE9]">{value}</span>
      <span className={`text-[12px] ${soft}`}>{label}</span>
    </div>
  );
}

const Legend = ({ className, text }: { className: string; text: string }) => (
  <span className="flex items-center gap-1.5">
    <span className={`inline-block size-2.5 ${className}`} aria-hidden />
    {text}
  </span>
);

/** The only way to the rules: next to the day they explain. */
const RulesButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className={`${card} flex min-h-12 items-center gap-3 p-4 text-left`}>
    <HelpCircle size={22} aria-hidden className="text-[#1D9E75]" />
    <span className="text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">Cum funcționează orașul?</span>
  </button>
);
