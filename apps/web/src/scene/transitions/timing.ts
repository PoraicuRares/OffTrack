/** Pure timing of the slot animations, so it can be tested without a canvas. */
import type { SlotState } from "@offtrack/engine";

export const COLLAPSE_SEC = 0.6;
export const SCAFFOLD_SEC = 1.2;
export const GROW_SEC = 0.45;
export const CRACK_SEC = 0.35;
export const UPGRADE_SEC = 0.5;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export type Look = { state: SlotState; damage: number; level: number };
export type Change = "appear" | "rebuild" | "collapse" | "crack" | "upgrade";

/** Which animation a slot plays when its look changes (null = just swap). */
export function changeFor(prev: Look, next: Look): Change | null {
  if (prev.state === "empty") return next.state === "intact" ? "appear" : null;
  if (prev.state === "ruin" && next.state === "intact") return "rebuild";
  if (prev.state === "intact" && next.state === "ruin") return "collapse";
  if (next.state !== "empty" && next.damage > prev.damage) return "crack";
  if (next.state === "intact" && next.level > prev.level) return "upgrade";
  return null;
}

export const changeSeconds = (c: Change) =>
  ({ appear: GROW_SEC, rebuild: SCAFFOLD_SEC + GROW_SEC, collapse: COLLAPSE_SEC, crack: CRACK_SEC, upgrade: UPGRADE_SEC })[c];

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

/** A short shiver and a puff when a standing building cracks further. */
export function crackPose(t: number, reduced: boolean) {
  const p = clamp01(t / CRACK_SEC);
  return { shake: reduced ? 0 : Math.sin(t * 70) * 0.04 * (1 - p), dust: reduced ? 0 : 0.6 * Math.sin(Math.PI * p) };
}

/** Scale of a building `t` seconds in, after `delay` seconds hidden (with overshoot unless reduced). */
export function growScale(t: number, reduced: boolean, delay = SCAFFOLD_SEC): number {
  const p = clamp01((t - delay) / GROW_SEC);
  if (reduced) return p * p * (3 - 2 * p);
  const back = 1.70158;
  return p === 0 ? 0 : 1 + (back + 1) * (p - 1) ** 3 + back * (p - 1) ** 2;
}

/** A small "breath" when a building develops a level. */
export const upgradeScale = (t: number, reduced: boolean) =>
  reduced ? 1 : 1 + 0.08 * Math.sin(Math.PI * clamp01(t / UPGRADE_SEC));

/** Frame-rate independent easing towards a target. */
export function damp(current: number, target: number, dt: number, rate = 3, snap = 0.02): number {
  const next = target + (current - target) * Math.exp(-rate * dt);
  return Math.abs(next - target) < snap ? target : next;
}
