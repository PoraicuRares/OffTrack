import { useState } from "react";
import { useCityClient } from "../app/ClientProvider";
import { DEMO_ACTIONS, type DemoAction } from "../domain/demoActions";
import { progressText } from "../domain/viewModels";
import type { DemoProgress } from "../state/useCity";

const TONES: Record<DemoAction["tone"], string> = {
  calm: "bg-[#1D9E75] text-white",
  warn: "bg-[#D85A30] text-white",
  plain: "bg-white text-[#2C2C2C] ring-2 ring-[#2C2C2C]/20",
};

/** Big projector-friendly buttons (labels ≥ 24 px) that drive the city through the client. */
export function DemoPanel({ userId, progress }: { userId: string; progress: DemoProgress | null }) {
  const client = useCityClient();
  const [failed, setFailed] = useState(false);
  const press = (action: DemoAction) => {
    setFailed(false);
    action.run(client, userId).catch(() => setFailed(true));
  };
  return (
    <section aria-label="Panou demo" className="flex flex-col gap-3 p-4">
      {DEMO_ACTIONS.map((action) => (
        <button
          key={action.key}
          type="button"
          onClick={() => press(action)}
          className={`min-h-16 rounded-xl px-4 py-2 text-2xl font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FAC775] ${TONES[action.tone]}`}
        >
          {action.label}
        </button>
      ))}
      <p aria-live="polite" className="min-h-8 text-2xl text-[#2C2C2C]">
        {failed ? "Nu a mers. Încearcă din nou." : progress && progressText(progress)}
      </p>
    </section>
  );
}
