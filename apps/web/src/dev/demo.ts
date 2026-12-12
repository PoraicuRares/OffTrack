import { useSyncExternalStore } from "react";
import { cityDayStart } from "../domain/cityDay";
import { devNow, EMPTY_DEV, setDev, type DevState } from "./devStore";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

type Step = (s: DevState) => DevState;

/** Scroll for `minutes`: the clock moves on with you. */
const reels = (minutes: number): Step => (s) => {
  const now = devNow(s);
  return { ...s, sessions: [...s.sessions, { start: now, end: now + minutes * MIN }], clockOffsetMs: s.clockOffsetMs + minutes * MIN };
};
/** A good decision, then a short break (Dev decisions count at once). */
const decide = (kind: "leave" | "calm" = "leave"): Step => (s) => {
  const now = devNow(s);
  return { ...s, decisions: [...s.decisions, { at: now, kind }], clockOffsetMs: s.clockOffsetMs + 2 * MIN };
};
/** To `hour` o'clock of the next city day: 05:00 passes and the city repairs. */
const nextDay = (hour = 10): Step => (s) => {
  const now = devNow(s);
  const target = cityDayStart(now) + DAY + (hour - 5) * HOUR;
  return { ...s, clockOffsetMs: s.clockOffsetMs + target - now };
};

/**
 * The stage story, one step a beat: three good days grow the city, two days of doomscrolling knock it down in smog,
 * then good days and decisions bring it back. Starts from a clean slate (friends of test stay as they are).
 */
export const DEMO: readonly { say: string; step: Step }[] = [
  { say: "Ziua 1: un oraș nou", step: (s) => ({ ...EMPTY_DEV, testFriends: s.testFriends }) },
  { say: "„Gata, ies”", step: decide() },
  { say: "„Gata, ies”", step: decide("calm") },
  { say: "„Gata, ies”: o clădire nouă", step: decide() },
  { say: "Ziua 2", step: nextDay() },
  { say: "Trei decizii bune", step: (s) => decide()(decide()(decide()(s))) },
  { say: "Ziua 3", step: nextDay() },
  { say: "Încă o clădire", step: (s) => decide()(decide()(decide()(s))) },
  { say: "Ziua 4: derulezi o oră", step: (s) => reels(60)(nextDay(14)(s)) },
  { say: "…încă o oră", step: reels(60) },
  { say: "…și noaptea, la 23:30", step: (s) => ({ ...s, clockOffsetMs: s.clockOffsetMs + cityDayStart(devNow(s)) + 18.5 * HOUR - devNow(s) }) },
  { say: "Noaptea costă dublu", step: reels(30) },
  { say: "Ziua 5: dimineața se ridică o parte din oraș", step: nextDay() },
  { say: "Ziua 5: din nou o oră pe Reels", step: reels(60) },
  { say: "Ziua 6: o zi bună", step: nextDay() },
  { say: "Ziua 6: „Gata, ies” de trei ori", step: (s) => decide()(decide()(decide()(s))) },
  { say: "Ziua 7: încă o zi bună", step: nextDay() },
  { say: "Ziua 8: încă o zi bună", step: nextDay() },
  { say: "Ziua 9: orașul și-a revenit", step: nextDay() },
  { say: "Și crește mai departe", step: (s) => decide()(decide()(decide()(s))) },
];

const BEAT_MS = 3500;

/** What the demo bar shows: the line, the step, and when it all ends (real time). */
export type DemoState = { say: string; step: number; total: number; endsAt: number } | null;

let demo: DemoState = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const show = (next: DemoState) => ((demo = next), listeners.forEach((l) => l()));

export const useDemo = (): DemoState =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => demo,
  );

export function stopDemo(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  show(null);
}

/** Plays the story one beat every few seconds; the city tab shows it (see DemoBar). */
export function startDemo(): void {
  stopDemo();
  const endsAt = Date.now() + DEMO.length * BEAT_MS;
  const play = (i: number) => {
    const beat = DEMO[i];
    if (!beat) return stopDemo();
    setDev(beat.step);
    show({ say: beat.say, step: i + 1, total: DEMO.length, endsAt });
    timer = setTimeout(() => play(i + 1), BEAT_MS);
  };
  play(0);
}
