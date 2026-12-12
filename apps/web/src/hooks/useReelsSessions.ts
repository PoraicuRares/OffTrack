import { useEffect, useState } from "react";

declare global {
    interface Window {
        AndroidBridge?: {
            onAppReady?: () => void;
        };
    }
}

//TODO: proper type
type Event = any;

/** Owns all Kotlin <-> React communication for Reels sessions. */
export default function useReelsSessions() {
    const [sessions, setSessions] = useState([]);

    useEffect(() => {
        function handleSessions(event: Event) {
            setSessions(Array.isArray(event.detail) ? event.detail : []);
        }

        window.addEventListener("reels-events", handleSessions);
        // The listener must exist before Kotlin pushes the initial payload.
        window.AndroidBridge?.onAppReady?.();

        return () => window.removeEventListener("reels-events", handleSessions);
    }, []);

    return sessions;
}
