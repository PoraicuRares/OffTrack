import useReelsSessions from "../hooks/useReelsSessions";
import useScore from "../hooks/useScore";
import { ReelsHistoryButton } from "../ui/ReelsHistoryButton";
import { ScoreBadge } from "./ScoreBadge";

/** The only useReelsSessions() caller. A sibling of the scene, so the 1 s tick never re-renders it. */
export function ReelsOverlay() {
  const sessions = useReelsSessions();
  const score = useScore(sessions);

  return (
    <>
      <ScoreBadge score={score} />
      <ReelsHistoryButton sessions={sessions} />
    </>
  );
}
