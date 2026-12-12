import { Compass } from "lucide-react";

/** Compass spinner (no spin with reduced motion). */
export function Loading() {
  return (
    <div role="status" className="grid h-full place-items-center bg-[#FAF8F3] text-[#2C2C2C]">
      <div className="flex flex-col items-center gap-3">
        <Compass size={40} aria-hidden className="animate-spin text-[#1D9E75] [animation-duration:2s] motion-reduce:animate-none" />
        <p className="text-base">Se încarcă orașul…</p>
      </div>
    </div>
  );
}
