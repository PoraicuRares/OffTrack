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
    <div role="dialog" aria-modal="true" aria-label="How it works" className="absolute inset-0 z-50 overflow-y-auto bg-[#F3F0E8] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-10 dark:bg-[#161A18]">
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className={panelTitle}>How it works</h1>
          <p className={`text-[14px] ${soft}`}>The city is you: it grows when you choose, and crumbles when you scroll on autopilot.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full bg-white ring-1 ring-black/10 dark:bg-[#272F2B] dark:text-[#F2EFE9] dark:ring-white/12">
          <X size={20} aria-hidden />
        </button>
      </header>

      <h2 className="mt-1 text-[13px] font-bold tracking-wide text-[#5E5E5E] uppercase dark:text-[#B3B8B4]">The rules, in short</h2>
      <Rule icon={<TriangleAlert size={20} />} tone="warn" title={`${RUIN_MIN} minutes on Reels = one building falls`}>
        All of today's time on Reels adds up. The next building in line cracks more and more before falling.
        <Live>{next === null ? "Now: every building is in ruins." : `Now: ~${next} min of Reels left until the next one falls.`}</Live>
      </Rule>
      <Rule icon={<Moon size={20} />} tone="night" title="At night, 15 minutes is enough">
        Between 23:00 and 05:00, Reels minutes count double. The city grows dark and the stars come out.
      </Rule>
      <Rule icon={<Building2 size={20} />} tone="good" title={`${DECISIONS_PER_BUILDING} good decisions = a new building`}>
        “Done, I'm out” and “Calm mode” are good decisions. At most one counts per 30 minutes, so the city can't be gamed
        by opening and closing quickly.
        <Live>{wait ?? `Now: ${buildingsText(view)}, ${view.decisions_progress}/${DECISIONS_PER_BUILDING} decisions.`}</Live>
      </Rule>
      <Rule icon={<Hammer size={20} />} tone="good" title={`“Done, I'm out” forgives ${LEAVE_BONUS * MIN_PER_POINT_DAY} minutes`}>
        On top of the decision, it clears {LEAVE_BONUS * MIN_PER_POINT_DAY} minutes of Reels from the tally (one third of a building).
      </Rule>
      <Rule icon={<Sunrise size={20} />} tone="good" title="At 05:00 the city repairs itself">
        Every morning, one third of the ruins rise again after a good day (under 15 minutes of Reels), and only one sixth after a heavy day. A ruined city recovers in a few days.
      </Rule>
      <Rule icon={<CloudFog size={20} />} tone="warn" title="Smog and flowers">
        The more damaged the city, the thicker the smog. A healthy, growing city has flowers, streetlamps, benches, and people on the streets.
      </Rule>

      <h2 className="mt-1 text-[13px] font-bold tracking-wide text-[#5E5E5E] uppercase dark:text-[#B3B8B4]">The “Done with the feed?” card</h2>
      <section className={`${card} flex flex-col gap-2 p-4 text-[14px] text-[#2C2C2C] dark:text-[#F2EFE9]`}>
        <p className={soft}>Appears over Instagram after a little while on Reels:</p>
        <p>
          <b>Done, I'm out</b>: takes you home. Counts as a good decision and forgives {LEAVE_BONUS * MIN_PER_POINT_DAY} minutes.
        </p>
        <p>
          <b>Calm mode</b>: start it from the Calm mode tab for as long as you choose. Messages stay open. Good decision when it expires.
        </p>
        <p>
          <b>Stay 10 more min</b>: asks you again in 10 minutes.
        </p>
        <p className={`flex items-center gap-1.5 text-[12px] ${soft}`}>
          <Compass size={14} aria-hidden />
          A reel sent by a friend plays freely. Counting only starts if you swipe onward.
        </p>
      </section>

      <button type="button" onClick={onClose} className="min-h-12 rounded-2xl bg-[#1D9E75] text-[16px] font-bold text-white">
        Got it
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
