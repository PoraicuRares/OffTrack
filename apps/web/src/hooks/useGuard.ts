import { useEffect, useRef, useState } from "react";

export const MAX_GUARD_MIN = 240;

/** A whole number of minutes within 1..240; null for anything else. */
export function guardMinutes(value: string | number): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, MAX_GUARD_MIN) : null;
}

/** `h:mm:ss` or `m:ss` left. */
export function countdownText(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return h > 0 ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

export type Guard = {
  /** When the running guard ends, epoch ms; 0 = none. */
  until: number;
  now: number;
  /** False in a browser: only the phone can block Instagram. */
  available: boolean;
  start: (minutes: number) => void;
};

/**
 * The phone's "Paza", from `guardUntil()` and the `busola-guard` event `{ until, open }`; `open` means the user asked
 * for this screen over Instagram. Call it BEFORE useBusola(), whose onAppReady() makes Kotlin send the event.
 */
export function useGuard(onOpen: () => void): Guard {
  const read = () => window.AndroidBridge?.guardUntil?.() ?? 0;
  const [until, setUntil] = useState(read);
  const [now, setNow] = useState(() => Date.now());
  const open = useRef(onOpen);
  open.current = onOpen;

  useEffect(() => {
    const handle = (event: Event) => {
      const detail = (event as CustomEvent<{ until?: unknown; open?: unknown }>).detail;
      setUntil(typeof detail?.until === "number" ? detail.until : 0);
      setNow(Date.now());
      if (detail?.open === true) open.current();
    };
    window.addEventListener("busola-guard", handle);
    return () => window.removeEventListener("busola-guard", handle);
  }, []);

  useEffect(() => {
    if (until === 0) return;
    const id = setInterval(() => {
      setNow(Date.now());
      // Asking when it runs out also makes the phone record the good decision.
      if (Date.now() >= until) setUntil(read());
    }, 1000);
    return () => clearInterval(id);
  }, [until]);

  return { until, now, available: !!window.AndroidBridge?.startGuard, start: (minutes) => window.AndroidBridge?.startGuard?.(minutes) };
}
