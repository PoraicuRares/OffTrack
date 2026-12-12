import { useEffect, useState } from "react";
import type { CityView } from "@busola/engine";
import { useCityClient } from "../app/ClientProvider";
import { decisionSummary, reelsSummary } from "../domain/cityFromReels";
import useDecisions from "../hooks/useDecisions";
import useReelsSessions from "../hooks/useReelsSessions";
import useScore from "../hooks/useScore";
import { ReelsHistoryButton } from "../ui/ReelsHistoryButton";
import { ScoreBadge } from "./ScoreBadge";

const CITY_REFRESH_MS = 30_000;

/**
 * The only useReelsSessions() caller. It shows the score and history, and keeps the city in step with the
 * phone: sessions + decisions go through the engine rules, and the city's numbers go back to Kotlin.
 * A sibling of the scene, so the 1 s score tick never re-renders it.
 */
export function ReelsOverlay({ userId, view }: { userId: string; view: CityView | null }) {
  const client = useCityClient();
  const decisions = useDecisions(); // before useReelsSessions(): its onAppReady() makes Kotlin send both
  const sessions = useReelsSessions();
  const score = useScore(sessions);
  const [tick, setTick] = useState(0);

  // Open sessions keep adding points and the 05:00 halving comes with time, so look again now and then.
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), CITY_REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const now = Date.now();
    const reels = sessions.flatMap((s) => reelsSummary(userId, s, now) ?? []);
    client.setSessions(userId, [...reels, ...decisions.map((d) => decisionSummary(userId, d))], now);
  }, [client, userId, sessions, decisions, tick]);

  const points = view?.points;
  const buildings = view?.buildings_total;
  useEffect(() => {
    if (points !== undefined && buildings !== undefined) window.AndroidBridge?.onCityChanged?.(points, buildings);
  }, [points, buildings]);

  return (
    <>
      <ScoreBadge score={score} />
      <ReelsHistoryButton sessions={sessions} />
    </>
  );
}
