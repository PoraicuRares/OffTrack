import { useEffect, useRef, useState } from "react";
import { devNow, setDev, useDev } from "../dev/devStore";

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
  /** True on the phone; in a browser the Dev tab's pretend guard stands in. */
  onPhone: boolean;
  start: (minutes: number) => void;
  /** Dev only: end it now; it counts as a good decision, as when it runs out. */
  stop: () => void;
};

/**
 * The phone's "Mod calm", from `guardUntil()` and the `offtrack-guard` event `{ until, open }`; `open` means the user asked
 * for this screen over Instagram. Call it BEFORE useOffTrack(), whose onAppReady() makes Kotlin send the event.
 * In a browser it is a pretend guard in the Dev store, so everything can be tried without a phone.
 */
export function useGuard(onOpen: () => void): Guard {
  const onPhone = !!window.AndroidBridge?.startGuard;
  const read = () => window.AndroidBridge?.guardUntil?.() ?? 0;
  const [phoneUntil, setPhoneUntil] = useState(read);
  const dev = useDev();
  const until = onPhone ? phoneUntil : dev.guardUntil;
  const [now, setNow] = useState(() => Date.now());
  const open = useRef(onOpen);
  open.current = onOpen;

  useEffect(() => {
    const handle = (event: Event) => {
      const detail = (event as CustomEvent<{ until?: unknown; open?: unknown }>).detail;
      setPhoneUntil(typeof detail?.until === "number" ? detail.until : 0);
      setNow(Date.now());
      if (detail?.open === true) open.current();
    };
    window.addEventListener("offtrack-guard", handle);
    return () => window.removeEventListener("offtrack-guard", handle);
  }, []);

  useEffect(() => {
    if (until <= 0) return;
    const tick = () => {
      setNow(Date.now());
      if (Date.now() < until) return;
      // Asking when it runs out also makes the phone record the good decision; the pretend one records its own.
      if (onPhone) setPhoneUntil(read());
      else setDev((s) => (s.guardUntil > 0 ? { ...s, guardUntil: 0, decisions: [...s.decisions, { at: devNow(s), kind: "calm" }] } : s));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [until, onPhone]);

  return {
    until,
    now,
    onPhone,
    start: (minutes) =>
      onPhone ? window.AndroidBridge?.startGuard?.(minutes) : setDev((s) => ({ ...s, guardUntil: Date.now() + minutes * 60_000 })),
    stop: () => (onPhone ? window.AndroidBridge?.stopGuard?.() : setDev((s) => ({ ...s, guardUntil: Date.now() }))),
  };
}
