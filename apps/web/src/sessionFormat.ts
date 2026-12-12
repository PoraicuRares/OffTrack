import type { ReelsSession } from "./hooks/useReelsSessions";

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.round(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export function formatSession(session: ReelsSession): string {
  const start = new Date(session.start);
  const end = session.end == null ? null : new Date(session.end);
  const range = end
    ? `${timeFormatter.format(start)} → ${timeFormatter.format(end)}`
    : `${timeFormatter.format(start)} → in progress`;
  const duration = end ? formatDuration(end.getTime() - start.getTime()) : "in progress";

  return `${dateFormatter.format(start)}, ${range} · ${duration}`;
}
