import { pageFor } from "./app/route";
import { MainPage } from "./pages/MainPage";
import { SceneSandbox } from "./scene/debug/SceneSandbox";

/** Picks the page from the address (no router needed for two pages). */
export function App() {
  return pageFor(location.pathname, location.hash) === "sandbox" ? <SceneSandbox /> : <MainPage />;
}
