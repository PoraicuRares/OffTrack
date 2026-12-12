import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Loading } from "../ui/Loading";
import type { CityClient } from "../services/CityClient";
import { HttpWsCityClient, serverBase } from "../services/HttpWsCityClient";
import { MockCityClient } from "../services/MockCityClient";

const ClientContext = createContext<CityClient | null>(null);

/** The real server when it answers, the in-browser mock otherwise (or always with VITE_MOCK=1). */
async function pickClient(): Promise<CityClient> {
  if (import.meta.env.VITE_MOCK === "1") return new MockCityClient();
  const http = new HttpWsCityClient(serverBase(location.search));
  return (await http.isUp()) ? http : new MockCityClient();
}

export function ClientProvider({ children }: { children: ReactNode }) {
  const [client, setClient] = useState<CityClient | null>(null);
  useEffect(() => {
    let alive = true;
    void pickClient().then((picked) => alive && setClient(picked));
    return () => {
      alive = false;
    };
  }, []);
  return client ? <ClientContext value={client}>{children}</ClientContext> : <Loading />;
}

export function useCityClient(): CityClient {
  const client = useContext(ClientContext);
  if (!client) throw new Error("useCityClient needs <ClientProvider>");
  return client;
}
