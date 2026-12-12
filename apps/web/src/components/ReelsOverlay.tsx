import { useEffect } from "react";
import { useCityClient } from "../app/ClientProvider";
import useReelsSessions from "../hooks/useReelsSessions";
import useScore from "../hooks/useScore";
import { lostPoints } from "../score/score";
import { ReelsHistoryButton } from "../ui/ReelsHistoryButton";
import { ScoreBadge } from "./ScoreBadge";

/** The only useReelsSessions() caller; feeds the score to the city. A sibling of the scene, so the 1 s tick never re-renders it. */
export function ReelsOverlay({ userId }: { userId: string }) {
  const client = useCityClient();
  const sessions = useReelsSessions();
  const score = useScore(sessions);
  const lost = lostPoints(score);

  // The city lives off the same score: the points lost are the city's points.
  useEffect(() => client.setPoints(userId, lost), [client, userId, lost]);

  return (
    <>
      <ScoreBadge score={score} />
      <ReelsHistoryButton sessions={sessions} />
    </>
  );
}
