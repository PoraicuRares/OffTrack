import type { LucideIcon } from "lucide-react";

export type TabItem<T extends string> = { key: T; label: string; icon: LucideIcon };

/** Bottom navigation, thumb-sized (≥ 48 px), the active tab in teal. */
export function TabBar<T extends string>({ tabs, active, onChange }: { tabs: TabItem<T>[]; active: T; onChange: (key: T) => void }) {
  return (
    <nav
      aria-label="Sections"
      className="absolute inset-x-0 bottom-0 z-40 border-t border-black/5 bg-[#FAF8F3]/95 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-white/10 dark:bg-[#1E2421]/95"
    >
      <ul className="mx-auto flex max-w-md">
        {tabs.map(({ key, label, icon: Icon }) => {
          const on = key === active;
          return (
            <li key={key} className="flex-1">
              <button
                type="button"
                onClick={() => onChange(key)}
                aria-current={on ? "page" : undefined}
                className={`flex h-16 w-full flex-col items-center justify-center gap-1 text-[12px] font-semibold transition-colors ${on ? "text-[#0F6E56] dark:text-[#5DCAA5]" : "text-[#5E5E5E] dark:text-[#B3B8B4]"}`}
              >
                <span className={`grid h-7 w-14 place-items-center rounded-full transition-colors ${on ? "bg-[#D6EFE6] dark:bg-[#1D9E75]/25" : ""}`}>
                  <Icon size={20} aria-hidden />
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
