import type { ReactNode } from "react";
import { countdownText, type Guard } from "../hooks/useGuard";
import { startDemo, stopDemo, useDemo } from "./demo";
import { TZ } from "@offtrack/engine";
import { cityDayAt, cityDayStart } from "../domain/cityDay";
import type { OffTrack } from "../state/useOffTrack";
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
export function DevTab({ offTrack, guard }: { offTrack: OffTrack; guard: Guard }) {
  const dev = useDev();
  const demo = useDemo();
  const { now, view } = offTrack;
  // You scroll for `minutes` from now on: the clock moves on with you, so the visit comes after earlier taps.
  const addReels = (minutes: number) =>
    setDev((s) => ({
      ...s,
      sessions: [...s.sessions, { start: now, end: now + minutes * MIN }],
      clockOffsetMs: s.clockOffsetMs + minutes * MIN,
    }));
  const decide = (kind: "leave") => setDev((s) => ({ ...s, decisions: [...s.decisions, { at: now, kind }] }));
  // Also the phone's own history, so the city really starts over; that cannot be undone, hence the question.
  const clearAll = () => {
    const phone = window.AndroidBridge?.clearHistory;
    if (phone && !window.confirm("Ștergi și istoricul Reels și deciziile de pe telefon? Nu se mai pot recupera.")) return;
    stopDemo();
    setDev(() => EMPTY_DEV);
    phone?.();
  };
  const set = (patch: Partial<DevState>) => setDev((s) => ({ ...s, ...patch }));
  const day = cityDayStart(now);
  const speed = currentSpeed(dev);

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className={panelTitle}>Dev</h1>
        <p className={`text-[14px] ${soft}`}>Doar pentru testare. Datele de aici se adaugă peste cele de pe telefon.</p>
      </header>

      <section className={`${card} p-4`}>
        <h2 className="text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">Demo pentru juriu</h2>
        <p className={`mb-3 text-[13px] ${soft}`}>
          {demo ? `Pasul ${demo.step}/${demo.total}: ${demo.say}. Treci mai departe cu „Următorul” din bara de pe Oraș.` : "Nouă zile, pas cu pas, pe tab-ul Oraș: o bară spune ce se întâmplă și treci la pasul următor când vrei. Pornește de la un oraș nou."}
        </p>
        <button
          type="button"
          onClick={() => (demo ? stopDemo() : startDemo())}
          className={`min-h-12 w-full rounded-2xl text-[16px] font-bold text-white ${demo ? "bg-[#B3261E]" : "bg-[#1D9E75]"}`}
        >
          {demo ? "Oprește demo" : "▶ Pornește demo"}
        </button>
      </section>

      <Group title="Simulează">
        <Row label="Derulezi pe Reels (ceasul merge înainte)">
          <Btn tone="warn" onClick={() => addReels(1)}>+1 min</Btn>
          <Btn tone="warn" onClick={() => addReels(5)}>+5 min</Btn>
          <Btn tone="warn" onClick={() => addReels(20)}>+20 min</Btn>
        </Row>
        <Row label="Decizie bună „Gata, ies” (aici contează imediat: 3 = o clădire)">
          <Btn tone="good" onClick={() => decide("leave")}>Gata, ies</Btn>
        </Row>
      </Group>

      <Group title="Mod calm">
        <Row
          label={
            guard.until > guard.now
              ? `Activ${guard.onPhone ? "" : " (simulat)"}: mai are ${countdownText(guard.until - guard.now)}. Oprit de aici contează ca decizie bună, ca la final.`
              : "Nu e pornit. Îl pornești din tab-ul Mod calm (ex. 1 minut); când se termină, contează ca decizie bună."
          }
        >
          <Btn tone="good" disabled={guard.until <= guard.now} onClick={guard.stop}>Termină Modul calm acum</Btn>
        </Row>
      </Group>

      <Group title="Timp">
        <Row label={`Ceas: ${clock.format(now)}${dev.clockOffsetMs ? " (mutat)" : ""}`}>
          <Btn onClick={() => jumpTo(now + HOUR, now)}>+1 oră</Btn>
          <Btn onClick={() => { const t = cityDayAt(day, 23, 30); jumpTo(t <= now ? cityDayAt(cityDayStart(day + 26 * HOUR), 23, 30) : t, now); }}>La 23:30</Btn>
          <Btn onClick={() => jumpTo(cityDayAt(cityDayStart(day + 26 * HOUR), 5, 1), now)}>Mâine 05:01</Btn>
          <Btn onClick={() => set({ clockOffsetMs: 0 })}>Ora reală</Btn>
        </Row>
        <Row label={`Viteză: ×${speed} (Reels de acum încolo costă de ${speed} ori mai mult)`}>
          {[1, 10, 30].map((x) => (
            <Btn key={x} on={speed === x} onClick={() => setDev((s) => ({ ...s, speeds: [...s.speeds, { from: now, speed: x }] }))}>
              ×{x}
            </Btn>
          ))}
        </Row>
        <Row label="Cer">
          {(["auto", "day", "night"] as const).map((sky) => (
            <Btn key={sky} on={dev.sky === sky} onClick={() => set({ sky })}>
              {{ auto: "După ceas", day: "Zi", night: "Noapte" }[sky]}
            </Btn>
          ))}
        </Row>
      </Group>

      <Group title="Arată">
        <Row>
          <Btn onClick={() => window.dispatchEvent(new Event("offtrack-talk"))}>Un omuleț vorbește acum</Btn>
          <Btn onClick={() => window.dispatchEvent(new Event("offtrack-start"))}>Ecranul de pornire</Btn>
          <Btn onClick={() => setDev((d) => ({ ...d, testFriends: !d.testFriends }))}>{dev.testFriends ? "Ascunde prietenii de test" : "Prieteni de test"}</Btn>
        </Row>
      </Group>

      <details className={`${card} p-4`}>
        <summary className="min-h-6 cursor-pointer text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">Starea orașului (numere)</summary>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[13px] tabular-nums">
          {[
            ["Puncte", Math.floor(view.points)],
            ["Ruine", view.ruins],
            ["Clădiri total", view.buildings_total],
            ["Decizii spre următoarea", `${view.decisions_progress}/3`],
            ["Sănătate", `${view.health}%`],
            ["Vizite (telefon + dev)", offTrack.sessions.length],
            ["Vizite dev", dev.sessions.length],
            ["Decizii dev", dev.decisions.length],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt className={soft}>{k}</dt>
              <dd className="text-right font-semibold text-[#2C2C2C] dark:text-[#F2EFE9]">{v}</dd>
            </div>
          ))}
        </dl>
      </details>

      <button
        type="button"
        onClick={clearAll}
        className="min-h-12 rounded-2xl border-2 border-[#B3261E]/30 text-[15px] font-semibold text-[#B3261E] dark:border-[#F29B7E]/40 dark:text-[#F29B7E]"
      >
        Șterge datele de test
      </button>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${card} flex flex-col gap-4 p-4`}>
      <h2 className="text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div>
      {label && <p className={`mb-2 text-[13px] ${soft}`}>{label}</p>}
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const TONES = {
  plain: "bg-white text-[#2C2C2C] ring-1 ring-black/10 dark:bg-[#272F2B] dark:text-[#F2EFE9] dark:ring-white/12",
  good: "bg-[#1D9E75] text-white",
  warn: "bg-[#D85A30] text-white",
};

function Btn({ tone = "plain", on = false, disabled = false, onClick, children }: { tone?: keyof typeof TONES; on?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on || undefined}
      className={`min-h-11 rounded-xl px-4 text-[15px] font-semibold active:scale-95 disabled:opacity-40 motion-reduce:active:scale-100 ${on ? "bg-[#0F6E56] text-white" : TONES[tone]}`}
    >
      {children}
    </button>
  );
}
