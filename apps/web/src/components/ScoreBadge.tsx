/** Floating score label below the HUD chips and event toast; never takes pointer events. */
export function ScoreBadge({ score }: { score: number }) {
  const color = score >= 60 ? "text-[#0F6E56]" : score >= 30 ? "text-[#8A5300]" : "text-[#B3261E]";

  return (
    <div
      className={`pointer-events-none fixed top-[calc(max(0.75rem,env(safe-area-inset-top))_+_6rem)] right-[max(1rem,env(safe-area-inset-right))] z-[1000] rounded-full border border-black/10 bg-[#FAF8F3]/95 px-4 py-2 text-lg font-semibold tabular-nums shadow-lg ${color}`}
    >
      Scor {score.toFixed(1)}
    </div>
  );
}
