import { useEffect, useMemo, useRef, useState } from "react";
import { devNow, speedAt, useDev } from "../dev/devStore";
import { offTrackModel, type OffTrackModel } from "../domain/offTrackModel";
import { nextDecisionAt } from "../domain/cityFromReels";
import { DECISIONS_PER_BUILDING } from "@offtrack/engine";
import { eventFor, type CityEvent } from "../domain/cityEvents";
import { minutesToNextRuin } from "../domain/viewModels";
import useDecisions from "../hooks/useDecisions";
import useReelsSessions, { type ReelsSession } from "../hooks/useReelsSessions";

const REFRESH_MS = 30_000;

export type OffTrack = OffTrackModel & {
  now: number;
  /** The latest change worth a toast; `id` changes with every new one. */
  event: (CityEvent & { id: number }) | null;
  /** Running inside the Android app (data comes from the phone). */
  onPhone: boolean;
  /** Every Reels visit (phone + Dev tab), as recorded. */
  sessions: ReelsSession[];
};

/**
 * The one place the app's data comes together: visits and decisions from the phone (plus Dev tab test data)
 * become the city, its stories and today's numbers. The city's numbers go back to Kotlin for the card text.
 */
export function useOffTrack(userId: string): OffTrack {
  const decisions = useDecisions(); // before useReelsSessions(): its onAppReady() makes Kotlin send both
  const sessions = useReelsSessions();
  const dev = useDev();
  const [tick, setTick] = useState(0);

  // Open visits keep adding points and 05:00 comes with time, so look again now and then.
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  // `tick` is a dependency on purpose: it re-reads the clock every 30 s.
  const now = useMemo(() => devNow(dev), [dev, tick]);
  const all = useMemo(() => [...sessions, ...dev.sessions], [sessions, dev.sessions]);
  const model = useMemo(
    () => offTrackModel(userId, all, decisions, now, (start) => speedAt(dev, start), dev.decisions),
    [userId, all, decisions, dev, now],
  );

  const previous = useRef(model.view);
  const eventId = useRef(0);
  const [event, setEvent] = useState<OffTrack["event"]>(null);
  useEffect(() => {
    const happened = eventFor(previous.current, model.view);
    previous.current = model.view;
    if (happened) setEvent({ ...happened, id: ++eventId.current });
  }, [model.view]);

  // The card on the phone words these numbers; the rules stay here.
  const card = JSON.stringify({
    minutesToRuin: minutesToNextRuin(model.view),
    decisions: model.view.decisions_progress,
    perBuilding: DECISIONS_PER_BUILDING,
    // Only the phone's real decisions: Dev tab ones may sit at a moved (future) clock.
    nextGoodAt: nextDecisionAt(decisions),
  });
  useEffect(() => {
    window.AndroidBridge?.onCardInfo?.(card);
  }, [card]);

  return { ...model, now, event, onPhone: typeof window.AndroidBridge !== "undefined", sessions: all };
}
