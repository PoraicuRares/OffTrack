import type { ReactNode } from "react";
import { Bell, Check, Eye } from "lucide-react";
import type { Permissions } from "../hooks/usePermissions";
import { soft } from "./theme";

/**
 * First thing on the phone until OffTrack may see Instagram: what each permission is for and a button that opens it.
 * Without Accessibility the app cannot see Reels, so that one is required; notifications are optional.
 */
export function StartScreen({ permissions, onOpen, onDone }: { permissions: Permissions; onOpen: (which: "accessibility" | "notifications") => void; onDone: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="start-title" className="absolute inset-0 z-50 overflow-y-auto bg-[#F3F0E8] px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-8 dark:bg-[#161A18]">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <h1 id="start-title" className="text-[26px] font-bold tracking-tight text-[#2C2C2C] dark:text-[#F2EFE9]">
          Welcome to OffTrack
        </h1>
        <p className={`text-[15px] leading-snug ${soft}`}>
          You have a small city. It grows when you leave Reels on time and crumbles when you scroll on autopilot. For it to work, your phone needs to grant permission:
        </p>

        <Step
          n={1}
          icon={<Eye size={20} />}
          done={permissions.accessibility}
          title="Accessibility (required)"
          button="Open settings"
          onClick={() => onOpen("accessibility")}
        >
          That's how OffTrack sees when you're on Reels and shows you the “Done with the feed?” card. It never reads messages and sends nothing off your phone. In settings:
          <b> Installed apps → OffTrack → Turn on</b>.
        </Step>
        <Step
          n={2}
          icon={<Bell size={20} />}
          done={permissions.notifications}
          title="Notifications (recommended)"
          button="Allow"
          onClick={() => onOpen("notifications")}
        >
          So it can let you know when something happens in the city.
        </Step>

        <button
          type="button"
          disabled={!permissions.accessibility}
          onClick={onDone}
          className="mt-2 rounded-2xl bg-[#1D9E75] py-3.5 text-[16px] font-bold text-white disabled:bg-[#2C2C2C]/15 disabled:text-[#5E5E5E] dark:disabled:bg-white/12 dark:disabled:text-[#9CA39E]"
        >
          {permissions.accessibility ? "Enter the city" : "Turn on Accessibility first"}
        </button>
        {!permissions.accessibility && (
          <button type="button" onClick={onDone} className={`py-2 text-[14px] underline ${soft}`}>
            Later
          </button>
        )}
      </div>
    </div>
  );
}

function Step({ n, icon, done, title, button, onClick, children }: { n: number; icon: ReactNode; done: boolean; title: string; button: string; onClick: () => void; children: ReactNode }) {
  return (
    <section className="flex gap-3 rounded-3xl bg-[#FAF8F3] p-4 shadow-[0_4px_16px_rgba(44,44,44,0.08)] ring-1 ring-black/5 dark:bg-[#1E2421] dark:ring-white/10">
      <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${done ? "bg-[#1D9E75] text-white" : "bg-[#D6EFE6] text-[#0F6E56] dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]"}`} aria-hidden>
        {done ? <Check size={20} /> : icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold text-[#2C2C2C] dark:text-[#F2EFE9]">
          {n}. {title}
        </p>
        <p className={`mt-0.5 text-[14px] leading-snug ${soft}`}>{children}</p>
        {done ? (
          <p className="mt-2 text-[14px] font-semibold text-[#0F6E56] dark:text-[#5DCAA5]">Done ✓</p>
        ) : (
          <button type="button" onClick={onClick} className="mt-2.5 rounded-xl bg-[#1D9E75]/12 px-4 py-2 text-[14px] font-bold text-[#0F6E56] active:bg-[#1D9E75]/20 dark:bg-[#1D9E75]/20 dark:text-[#5DCAA5]">
            {button}
          </button>
        )}
      </div>
    </section>
  );
}
