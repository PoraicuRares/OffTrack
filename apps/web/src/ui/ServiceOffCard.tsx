import { TriangleAlert } from "lucide-react";

/** Shown over every tab while the phone says our Accessibility service is off: nothing is seen or counted then. */
export function ServiceOffCard({ onOpen }: { onOpen: () => void }) {
  return (
    <section role="alert" className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-40 mx-auto max-w-md rounded-2xl bg-[#B3261E] p-4 text-white shadow-lg">
      <p className="flex items-center gap-2 text-[16px] font-bold">
        <TriangleAlert size={20} aria-hidden /> OffTrack is off
      </p>
      <p className="mt-1 text-[14px] leading-snug">Without Accessibility, it can't see when you're on Reels.</p>
      <button type="button" onClick={onOpen} className="mt-3 min-h-12 w-full rounded-xl bg-white text-[15px] font-bold text-[#B3261E]">
        Open settings
      </button>
    </section>
  );
}
