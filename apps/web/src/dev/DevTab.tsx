import { useState, type ReactNode } from "react";
import { toggleDemo } from "./demo";
import { TZ } from "@busola/engine";
import { cityDayStart } from "../domain/cityDay";
import type { Busola } from "../state/useBusola";
import { card, panelTitle, soft } from "../ui/theme";
import { currentSpeed, EMPTY_DEV, setDev, useDev, type DevState } from "./devStore";

const MIN = 60_000;
const HOUR = 60 * MIN;
const clock = new Intl.DateTimeFormat("ro-RO", { timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit" });

/** Moves the app's clock so that it shows `target` (epoch ms on the app's clock). */
const jumpTo = (target: number, now: number) => setDev((s) => ({ ...s, clockOffsetMs: s.clockOffsetMs + target - now }));

/**
 * Testing only: fake Reels time and decisions, move the clock, speed the city up. Everything here goes through
 * the same rules as the phone's data. Remove this folder and its tab before the launch.
 */
export function DevTab({ busola }: { busola: Busola }) {
  const dev = useDev();
  const [demo, setDemo] = useState<string | null>(null);
  const { now, view } = busola;
  // You scroll for `minutes` from now on: the clock moves on with you, so the visit comes after earlier taps.
  const addReels = (minutes: number) =>
    setDev((s) => ({
      ...s,
      sessions: [...s.sessions, { start: now, end: now + minutes * MIN }],
      clockOffsetMs: s.clockOffsetMs + minutes * MIN,
    }));
  const decide = (kind: "leave" | "calm") => setDev((s) => ({ ...s, decisions: [...s.decisions, { at: now, kind }] }));
  const set = (patch: Partial<DevState>) => setDev((s) => ({ ...s, ...patch }));
  const day = cityDayStart(now);
  const speed = currentSpeed(dev);

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className={panelTitle}>Dev</h1>
        <p className={`text-[14px] ${soft}`}>Doar pentru testare. Datele de aici se adaugă peste cele de pe telefon.</p>
      </header>

      <Group title={demo ? `Demo: ${demo}` : "Demo pentru juriu: o săptămână în ~35 s (șterge datele de test)"}>
        <Btn onClick={() => toggleDemo(setDemo)}>{demo ? "Oprește demo" : "▶ Pornește demo"}</Btn>
      </Group>
      <Group title="Derulezi pe Reels (ceasul merge înainte)">
        <Btn tone="warn" onClick={() => addReels(1)}>+1 min</Btn>
        <Btn tone="warn" onClick={() => addReels(5)}>+5 min</Btn>
        <Btn tone="warn" onClick={() => addReels(20)}>+20 min</Btn>
      </Group>

      <Group title="Oamenii din oraș">
        <Btn onClick={() => window.dispatchEvent(new Event("busola-talk"))}>Un omuleț vorbește acum</Btn>
        <Btn onClick={() => window.dispatchEvent(new Event("busola-start"))}>Ecranul de pornire</Btn>
        <Btn onClick={() => setDev((d) => ({ ...d, testFriends: !d.testFriends }))}>{dev.testFriends ? "Ascunde prietenii de test" : "Prieteni de test"}</Btn>
      </Group>

      <Group title="Decizii (aici contează toate, fără regula de 30 min: 3 = o clădire)">
        <Btn tone="good" onClick={() => decide("leave")}>Gata, ies</Btn>
        <Btn tone="good" onClick={() => decide("calm")}>Mod calm</Btn>
      </Group>

      <Group title={`Ceas: ${clock.format(now)}${dev.clockOffsetMs ? " (mutat)" : ""}`}>
        <Btn onClick={() => jumpTo(now + HOUR, now)}>+1 oră</Btn>
        <Btn onClick={() => jumpTo(day + 18.5 * HOUR + (day + 18.5 * HOUR <= now ? 24 * HOUR : 0), now)}>La 23:30</Btn>
        <Btn onClick={() => jumpTo(day + 24 * HOUR + MIN, now)}>Mâine 05:01</Btn>
        <Btn onClick={() => set({ clockOffsetMs: 0 })}>Ora reală</Btn>
      </Group>

      <Group title={`Viteză demo: ×${speed} (Reels de acum încolo costă de ${speed} ori mai mult)`}>
        {[1, 10, 30].map((x) => (
          <Btn key={x} on={speed === x} onClick={() => setDev((s) => ({ ...s, speeds: [...s.speeds, { from: now, speed: x }] }))}>
            ×{x}
          </Btn>
        ))}
      </Group>

      <Group title="Cer">
        {(["auto", "day", "night"] as const).map((sky) => (
          <Btn key={sky} on={dev.sky === sky} onClick={() => set({ sky })}>
            {{ auto: "După ceas", day: "Zi", night: "Noapte" }[sky]}
          </Btn>
        ))}
      </Group>

      <section className={`${card} p-4`}>
        <h2 className="mb-2 text-[15px] font-bold text-[#2C2C2C]">Starea orașului</h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[13px] tabular-nums">
          {[
            ["Puncte", view.points],
            ["Ruine", view.ruins],
            ["Clădiri total", view.buildings_total],
            ["Decizii spre următoarea", `${view.decisions_progress}/3`],
            ["Sănătate", `${view.health}%`],
            ["Vizite (telefon + dev)", busola.sessions.length],
            ["Vizite dev", dev.sessions.length],
            ["Decizii dev", dev.decisions.length],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt className={soft}>{k}</dt>
              <dd className="text-right font-semibold text-[#2C2C2C]">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <button
        type="button"
        onClick={() => setDev(() => EMPTY_DEV)}
        className="min-h-12 rounded-2xl border-2 border-[#B3261E]/30 text-[15px] font-semibold text-[#B3261E]"
      >
        Șterge datele de test
      </button>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${card} p-4`}>
      <h2 className="mb-3 text-[14px] font-bold text-[#2C2C2C]">{title}</h2>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

const TONES = {
  plain: "bg-white text-[#2C2C2C] ring-1 ring-black/10",
  good: "bg-[#1D9E75] text-white",
  warn: "bg-[#D85A30] text-white",
};

function Btn({ tone = "plain", on = false, onClick, children }: { tone?: keyof typeof TONES; on?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on || undefined}
      className={`min-h-11 rounded-xl px-4 text-[15px] font-semibold active:scale-95 motion-reduce:active:scale-100 ${on ? "bg-[#0F6E56] text-white" : TONES[tone]}`}
    >
      {children}
    </button>
  );
}
