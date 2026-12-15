import { ChevronRight, Square } from "lucide-react";
import { nextDemo, stopDemo, useDemo } from "./demo";

const clock = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Bucharest", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });

/** The running demo over the city: what happens now, the app's clock, the step, next and stop buttons. */
export function DemoBar({ now }: { now: number }) {
  const demo = useDemo();
  if (!demo) return null;
  const last = demo.step === demo.total;
  return (
    <section
      aria-live="polite"
      className="pointer-events-auto absolute inset-x-3 bottom-[calc(9rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-3xl bg-[#2C2C2C]/90 p-3 text-white shadow-lg backdrop-blur"
    >
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-[12px] text-white/70 tabular-nums">
          Demo · step {demo.step}/{demo.total} · clock {clock.format(now)}
        </p>
        <button
          type="button"
          onClick={nextDemo}
          className="flex h-11 shrink-0 items-center gap-1 rounded-full bg-[#1D9E75] pr-3 pl-4 text-[15px] font-bold"
        >
          {last ? "Done" : "Next"}
          {!last && <ChevronRight size={18} aria-hidden />}
        </button>
        <button type="button" onClick={stopDemo} aria-label="Stop demo" className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15">
          <Square size={18} aria-hidden fill="currentColor" />
        </button>
      </div>
      <p className="mt-2 text-[15px] leading-snug font-bold">{demo.say}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-[#5DCAA5] transition-[width] duration-500" style={{ width: `${(demo.step / demo.total) * 100}%` }} />
      </div>
    </section>
  );
}
