import { useEffect, useState } from "react";
import { Hammer, Sparkles, TriangleAlert } from "lucide-react";
import type { OffTrack } from "../state/useOffTrack";

const SHOW_MS = 3500;
const ICONS = { built: Sparkles, rebuilt: Hammer, ruin: TriangleAlert } as const;

/** A short message when the city changes ("O clădire s-a prăbușit"). Fade only, fine with reduced motion. */
export function EventToast({ event }: { event: OffTrack["event"] }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!event) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), SHOW_MS);
    return () => clearTimeout(timer);
  }, [event]);
  const Icon = event && event.kind in ICONS ? ICONS[event.kind as keyof typeof ICONS] : Sparkles;
  const bad = event?.kind === "ruin";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none absolute inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+5.5rem)] z-20 flex justify-center px-4 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      {event && (
        <p
          className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-base font-semibold text-white shadow-lg ${bad ? "bg-[#B3261E]/90" : "bg-[#0F6E56]/90"}`}
        >
          <Icon size={18} aria-hidden />
          {event.text}
        </p>
      )}
    </div>
  );
}
