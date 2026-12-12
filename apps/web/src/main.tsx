import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { SceneSandbox } from "./scene/debug/SceneSandbox";
import { ReelsHistoryButton } from "./ui/ReelsHistoryButton";

// TODO(web-app lane): ClientProvider + CityPage / DemoPage, see tasks/04-web-app.md. Until then: the 3D sandbox.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SceneSandbox />
    <ReelsHistoryButton />
  </StrictMode>,
);
