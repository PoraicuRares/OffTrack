import { useEffect, useState } from "react";

declare global {
    interface Window {
        AndroidBridge?: {
            onAppReady?: () => void;
            /** JSON `{ minutesToRuin, decisions, perBuilding, nextGoodAt }` for the "Ai terminat?" card text. */
            onCardInfo?: (json: string) => void;
            /** JSON `{ accessibility: boolean, notifications: boolean }`. */
            permissions?: () => string;
            /** Opens the system settings for "accessibility" or "notifications". */
            openSettings?: (which: "accessibility" | "notifications") => void;
            /** Starts "Mod calm"; ignored while one is running. */
            startGuard?: (minutes: number) => void;
            /** When the running "Mod calm" ends, epoch ms; 0 = none. */
            guardUntil?: () => number;
            /** Dev only: ends the running guard now (it then counts as a good decision). */
            stopGuard?: () => void;
            /** Dev only: forgets the phone's Reels visits and decisions. */
            clearHistory?: () => void;
        };
    }
}

export type ReelsSession = {
    start: number;
    end: number | null;
};

/** Owns all Kotlin <-> React communication for Reels sessions. */
export default function useReelsSessions() {
    const [sessions, setSessions] = useState<ReelsSession[]>([]);

    useEffect(() => {
        function handleSessions(event: Event) {
            const detail = (event as CustomEvent<ReelsSession[]>).detail;
            setSessions(Array.isArray(detail) ? detail : []);
        }

        window.addEventListener("reels-events", handleSessions);
        // The listener must exist before Kotlin pushes the initial payload.
        window.AndroidBridge?.onAppReady?.();

        return () => window.removeEventListener("reels-events", handleSessions);
    }, []);

    return sessions;
}
