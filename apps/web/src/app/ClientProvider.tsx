import { createContext, useContext, useState, type ReactNode } from "react";
import type { CityClient } from "../services/CityClient";
import { LocalCityClient } from "../services/LocalCityClient";

const ClientContext = createContext<CityClient | null>(null);

/** One local city source for the whole app. */
export function ClientProvider({ children }: { children: ReactNode }) {
  const [client] = useState<CityClient>(() => new LocalCityClient());
  return <ClientContext value={client}>{children}</ClientContext>;
}

export function useCityClient(): CityClient {
  const client = useContext(ClientContext);
  if (!client) throw new Error("useCityClient needs <ClientProvider>");
  return client;
}
