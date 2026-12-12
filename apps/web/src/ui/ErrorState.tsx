import { Compass } from "lucide-react";

/** Friendly failure screen: never shows raw errors. */
export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="grid h-full place-items-center bg-[#FAF8F3] p-6 text-center text-[#2C2C2C]">
      <div className="flex flex-col items-center gap-4">
        <Compass size={40} aria-hidden className="text-[#D85A30]" />
        <p className="text-base">Nu găsim serverul. Verifică conexiunea.</p>
        <button
          type="button"
          onClick={onRetry}
          className="min-h-12 rounded-xl bg-[#1D9E75] px-6 font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2C2C2C]"
        >
          Reîncearcă
        </button>
      </div>
    </div>
  );
}
