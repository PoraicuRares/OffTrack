import { useEffect, useRef, useState } from "react";
import type { CityView } from "@busola/engine";
import { useCityClient } from "../app/ClientProvider";
import type { CityEvent } from "../domain/cityEvents";

export type DemoProgress = { day: number; days: number; profile: string };
export type CityData = {
  view: CityView | null; // null only for the first moment
  /** The latest event; `id` changes with every new one, so the toast shows again for a repeat. */
  event: (CityEvent & { id: number }) | null;
  progress: DemoProgress | null;
};

/** The city of `userId` and its live updates (events, demo progress). */
export function useCity(userId: string): CityData {
  const client = useCityClient();
  const [data, setData] = useState<CityData>({ view: null, event: null, progress: null });
  const eventId = useRef(0);

  useEffect(() => {
    return client.subscribe(userId, (message) => {
      if (message.type === "city") setData((d) => ({ ...d, view: message.data }));
      else if (message.type === "event") setData((d) => ({ ...d, event: { ...message.data, id: ++eventId.current } }));
      else setData((d) => ({ ...d, progress: message.data }));
    });
  }, [client, userId]);

  return data;
}
