import type { SlotView } from "@offtrack/engine";
import { Hammer, Home, TriangleAlert, X } from "lucide-react";
import { buildingKind } from "../scene";
import { buildingName, storyText } from "../domain/viewModels";
import type { SlotStory } from "../domain/cityFromReels";
import { card, soft } from "./theme";

/** The card of a tapped building: its name and what happened to it. Every building is a memory. */
export function BuildingStory({
  slot,
  story,
  now,
  onClose,
}: {
  slot: SlotView;
  story: SlotStory | undefined;
  now: number;
  onClose: () => void;
}) {
  const ruin = slot.state === "ruin";
  const Icon = ruin ? TriangleAlert : story?.kind === "rebuilt" ? Hammer : Home;
  const name = buildingName(buildingKind(slot));
  return (
    <section
      role="dialog"
      aria-label={name}
      className={`${card} absolute inset-x-3 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.75rem)] z-30 mx-auto max-w-md p-4`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`grid size-11 shrink-0 place-items-center rounded-2xl ${ruin ? "bg-[#FBE3DA] text-[#B3261E] dark:bg-[#D85A30]/20 dark:text-[#F29B7E]" : "bg-[#D6EFE6] text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]"}`}
        >
          <Icon size={22} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">
            {name}
            {ruin && <span className="ml-2 text-[13px] font-semibold text-[#B3261E] dark:text-[#F29B7E]">în ruine</span>}
          </p>
          <p className={`mt-0.5 text-[14px] leading-snug ${soft}`}>{storyText(story, now)}</p>
          {slot.state === "intact" && slot.damage > 0 && (
            <p className="mt-1.5 text-[13px] font-semibold text-[#D85A30]">Are crăpături: e următoarea care cade.</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Închide"
          className="-mt-1 -mr-1 grid size-11 place-items-center rounded-full text-[#5E5E5E] hover:bg-black/5 dark:text-[#B3B8B4] dark:hover:bg-white/10"
        >
          <X size={20} aria-hidden />
        </button>
      </div>
    </section>
  );
}
