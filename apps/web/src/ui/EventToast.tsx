import { useEffect, useState } from "react";
import type { CityData } from "../state/useCity";

const SHOW_MS = 3000;

/** Top-center message for 3 s ("O clădire s-a prăbușit"). Fade only, so it is fine with reduced motion. */
export function EventToast({ event, large }: { event: CityData["event"]; large: boolean }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!event) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), SHOW_MS);
    return () => clearTimeout(timer);
  }, [event]);
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none absolute inset-x-0 ${large ? "top-20" : "top-14"} flex justify-center px-4 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      {event && (
        <p className={`rounded-2xl bg-[#2C2C2C]/85 px-4 py-2 text-center font-semibold text-white shadow ${large ? "text-2xl" : "text-base"}`}>
          {event.text}
        </p>
      )}
    </div>
  );
}
