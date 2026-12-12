import { useState } from "react";
import { History } from "lucide-react";
import type { ReelsSession } from "../hooks/useReelsSessions";
import { formatSession } from "../sessionFormat";

/** Floating Reels log, matching the old Android WebView screen. */
export function ReelsHistoryButton({ sessions }: { sessions: ReelsSession[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {open && <ReelsHistoryPanel sessions={sessions} />}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="reels-history"
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-[1000] flex h-12 items-center gap-2 rounded-xl bg-[#1D9E75] px-4 text-sm font-semibold text-white shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF8F3] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1D9E75]"
      >
        <History size={18} aria-hidden />
        Reels history
      </button>
    </>
  );
}

function ReelsHistoryPanel({ sessions }: { sessions: ReelsSession[] }) {
  return (
    <section
      id="reels-history"
      aria-label="Reels history"
      className="fixed bottom-[calc(max(1rem,env(safe-area-inset-bottom))_+_4rem)] left-[max(1rem,env(safe-area-inset-left))] z-[1000] max-h-[50vh] w-[min(22rem,calc(100vw_-_2rem))] overflow-y-auto rounded-2xl border border-black/10 bg-[#FAF8F3]/95 p-4 text-[#2C2C2C] shadow-xl backdrop-blur"
    >
      <h2 className="text-base font-semibold">Reels history</h2>
      <p className="mb-3 text-[13px] text-[#5E5E5E]">
        {sessions.length} recorded session{sessions.length === 1 ? "" : "s"}
      </p>

      {sessions.length === 0 ? (
        <p className="text-sm text-[#5E5E5E]">No Reels visits recorded yet.</p>
      ) : (
        <ul className="grid list-disc gap-2 pl-5 text-sm">
          {sessions.map((session, index) => (
            <li key={`${session.start}-${index}`}>{formatSession(session)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
