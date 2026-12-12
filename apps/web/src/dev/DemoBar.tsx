import { useEffect, useState } from "react";
import { Square } from "lucide-react";
import { stopDemo, useDemo } from "./demo";

const clock = new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", weekday: "short", hour: "2-digit", minute: "2-digit" });

/** The running demo over the city: what happens now, the app's clock, step, time left, and a stop button. */
export function DemoBar({ now }: { now: number }) {
  const demo = useDemo();
  const [real, setReal] = useState(() => Date.now());
  useEffect(() => {
    if (!demo) return;
    const id = setInterval(() => setReal(Date.now()), 250);
    return () => clearInterval(id);
  }, [demo]);
  if (!demo) return null;
  const left = Math.max(0, Math.ceil((demo.endsAt - real) / 1000));
  return (
    <section
      aria-live="polite"
      className="pointer-events-auto absolute inset-x-3 bottom-[calc(9rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-3xl bg-[#2C2C2C]/90 p-3 text-white shadow-lg backdrop-blur"
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-white/70 tabular-nums">
            Demo · pas {demo.step}/{demo.total} · ceas {clock.format(now)} · încă {left} s
          </p>
          <p className="truncate text-[17px] font-bold">{demo.say}</p>
        </div>
        <button type="button" onClick={stopDemo} aria-label="Oprește demo" className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15">
          <Square size={18} aria-hidden fill="currentColor" />
        </button>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-[#5DCAA5] transition-[width] duration-500" style={{ width: `${(demo.step / demo.total) * 100}%` }} />
      </div>
    </section>
  );
}
