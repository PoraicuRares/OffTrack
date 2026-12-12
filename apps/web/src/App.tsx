import { ClientProvider } from "./app/ClientProvider";
import { pageFor } from "./app/route";
import { CityPage } from "./pages/CityPage";
import { DemoPage } from "./pages/DemoPage";
import { SceneSandbox } from "./scene/debug/SceneSandbox";

/** Picks the page from the address (no router needed for three pages). */
export function App() {
  const page = pageFor(location.pathname, location.hash);
  if (page === "sandbox") return <SceneSandbox />; // dev tool for the scene, no data needed
  return <ClientProvider>{page === "demo" ? <DemoPage /> : <CityPage />}</ClientProvider>;
}
