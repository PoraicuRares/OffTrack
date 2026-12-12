import { useCallback, useEffect, useRef, useState } from "react";
import type { CityView } from "@busola/engine";
import { useCityClient } from "../app/ClientProvider";
import type { CityEvent } from "../domain/cityEvents";

export type DemoProgress = { day: number; days: number; profile: string };
export type CityData = {
  status: "loading" | "ready" | "error";
  view: CityView | null;
  /** The latest event; `id` changes with every new one, so the toast shows again for a repeat. */
  event: (CityEvent & { id: number }) | null;
  progress: DemoProgress | null;
  retry: () => void;
};

/** The city of `userId`: first load, then live updates from whichever client is in use. */
export function useCity(userId: string): CityData {
  const client = useCityClient();
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Omit<CityData, "retry">>({ status: "loading", view: null, event: null, progress: null });
  const eventId = useRef(0);

  useEffect(() => {
    let alive = true;
    setData((d) => ({ ...d, status: d.view ? d.status : "loading" }));
    const stop = client.subscribe(userId, (message) => {
      if (!alive) return;
      if (message.type === "city") setData((d) => ({ ...d, status: "ready", view: message.data }));
      else if (message.type === "event") setData((d) => ({ ...d, event: { ...message.data, id: ++eventId.current } }));
      else setData((d) => ({ ...d, progress: message.data }));
    });
    client.getCity(userId).then(
      (view) => alive && setData((d) => ({ ...d, status: "ready", view })),
      () => alive && setData((d) => ({ ...d, status: d.view ? "ready" : "error" })),
    );
    return () => {
      alive = false;
      stop();
    };
  }, [client, userId, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...data, retry };
}
