import { useEffect, useState } from "react";

declare global {
    interface Window {
        AndroidBridge?: {
            onAppReady?: () => void;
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
