import { healthColor } from "../domain/viewModels";

/** The city's health as a ring with the number inside: the one number of the app. */
export function HealthRing({ health, size = 72 }: { health: number; size?: number }) {
  const r = 30;
  const length = 2 * Math.PI * r;
  const color = healthColor(health);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 72 72" width={size} height={size} aria-hidden className="-rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" className="stroke-[#2C2C2C]/10 dark:stroke-white/15" strokeWidth={7} />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - health / 100)}
          className="transition-[stroke-dashoffset,stroke] duration-700 motion-reduce:transition-none"
        />
      </svg>
      <span className="absolute text-xl font-bold tabular-nums text-[#2C2C2C] dark:text-[#F2EFE9]">
        {health}
        <span className="text-xs font-semibold">%</span>
      </span>
    </div>
  );
}
