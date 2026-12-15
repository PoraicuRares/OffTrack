import { useSyncExternalStore } from "react";
import { cityDayAt, cityDayStart } from "../domain/cityDay";
import { devNow, EMPTY_DEV, setDev, type DevState } from "./devStore";

const MIN = 60_000;
const HOUR = 60 * MIN;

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
  const target = cityDayAt(cityDayStart(cityDayStart(now) + 26 * HOUR), hour);
  return { ...s, clockOffsetMs: s.clockOffsetMs + target - now };
};

/**
 * The stage story, one step a beat: three good days grow the city, two days of doomscrolling knock it down in smog,
 * then good days and decisions bring it back. Starts from a clean slate (friends of test stay as they are).
 */
export const DEMO: readonly { say: string; step: Step }[] = [
  { say: "Day 1: a new city", step: (s) => ({ ...EMPTY_DEV, testFriends: s.testFriends }) },
  { say: "“Done, I'm out”", step: decide() },
  { say: "“Done, I'm out”", step: decide("calm") },
  { say: "“Done, I'm out”: a new building", step: decide() },
  { say: "Day 2", step: nextDay() },
  { say: "Three good decisions", step: (s) => decide()(decide()(decide()(s))) },
  { say: "Day 3", step: nextDay() },
  { say: "Another building", step: (s) => decide()(decide()(decide()(s))) },
  { say: "Day 4: scrolling for an hour", step: (s) => reels(60)(nextDay(14)(s)) },
  { say: "…another hour", step: reels(60) },
  { say: "…and at night, at 23:30", step: (s) => ({ ...s, clockOffsetMs: s.clockOffsetMs + cityDayAt(cityDayStart(devNow(s)), 23, 30) - devNow(s) }) },
  { say: "Night counts double", step: reels(30) },
  { say: "Day 5: in the morning, part of the city rises again", step: nextDay() },
  { say: "Day 5: another hour on Reels", step: reels(60) },
  { say: "Day 6: a good day", step: nextDay() },
  { say: "Day 6: “Done, I'm out” three times", step: (s) => decide()(decide()(decide()(s))) },
  { say: "Day 7: another good day", step: nextDay() },
  { say: "Day 8: another good day", step: nextDay() },
  { say: "Day 9: the city has recovered", step: nextDay() },
  { say: "And keeps growing", step: (s) => decide()(decide()(decide()(s))) },
];

/** What the demo bar shows: the line and the step. */
export type DemoState = { say: string; step: number; total: number } | null;

let demo: DemoState = null;
const listeners = new Set<() => void>();
const show = (next: DemoState) => ((demo = next), listeners.forEach((l) => l()));

export const getDemo = (): DemoState => demo;

export const useDemo = (): DemoState =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    getDemo,
  );

export function stopDemo(): void {
  show(null);
}

/** Plays beat `i` (0-based) and waits; past the last beat the demo ends. */
function play(i: number): void {
  const beat = DEMO[i];
  if (!beat) return stopDemo();
  setDev(beat.step);
  show({ say: beat.say, step: i + 1, total: DEMO.length });
}

/** Starts the story at its first beat; the city tab shows it (see DemoBar) and `nextDemo` moves it on. */
export const startDemo = (): void => play(0);

/** The next beat, only when the presenter asks for it. */
export const nextDemo = (): void => {
  if (demo) play(demo.step);
};
