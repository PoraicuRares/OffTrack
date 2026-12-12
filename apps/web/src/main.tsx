import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

// TODO(web-app lane): ClientProvider + CityPage / DemoPage, see tasks/04-web-app.md.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <p>Busola</p>
  </StrictMode>,
);
