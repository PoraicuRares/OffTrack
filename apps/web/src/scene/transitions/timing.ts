/** Pure timing of the scene's animations, so it can be tested without a canvas. */
import type { SlotState } from "@busola/engine";

export const COLLAPSE_SEC = 0.6;
export const SCAFFOLD_SEC = 1.5;
export const GROW_SEC = 0.45;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export type Transition = "collapse" | "rebuild";

export function transitionFor(prev: SlotState, next: SlotState): Transition | null {
  if (prev === "intact" && next === "ruin") return "collapse";
  return prev !== "intact" && next === "intact" ? "rebuild" : null;
}

/** How a collapsing building looks `t` seconds in: sink and dust are 0..1, shake is in world units. */
export function collapsePose(t: number, reduced: boolean) {
  const p = clamp01(t / COLLAPSE_SEC);
  return {
    sink: p * p,
    shake: reduced ? 0 : Math.sin(t * 60) * 0.07 * (1 - p),
    dust: reduced ? 0 : Math.sin(Math.PI * p),
    done: p >= 1,
  };
}

/** Scale of a building `t` seconds into a rebuild: hidden, then grown (with overshoot unless reduced). */
export function growScale(t: number, reduced: boolean): number {
  const p = clamp01((t - SCAFFOLD_SEC) / GROW_SEC);
  if (reduced) return p * p * (3 - 2 * p);
  const back = 1.70158;
  return p === 0 ? 0 : 1 + (back + 1) * (p - 1) ** 3 + back * (p - 1) ** 2;
}

/** Frame-rate independent easing towards a target. */
export function damp(current: number, target: number, dt: number, rate = 3): number {
  const next = target + (current - target) * Math.exp(-rate * dt);
  return Math.abs(next - target) < 0.02 ? target : next;
}
