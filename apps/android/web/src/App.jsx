import useReelsSessions from "./hooks/useReelsSessions";
import { formatSession } from "./sessionFormat";

export default function App() {
  const sessions = useReelsSessions();

  return (
    <main className="screen">
      <h1>Reels history</h1>
      <p className="subtitle">
        {sessions.length} recorded session{sessions.length === 1 ? "" : "s"}
      </p>

      {sessions.length === 0 ? (
        <p className="empty">No Reels visits recorded yet.</p>
      ) : (
        <ul className="events">
          {sessions.map((session, index) => (
            <li key={`${session.start}-${index}`}>{formatSession(session)}</li>
          ))}
        </ul>
      )}
    </main>
  );
}
