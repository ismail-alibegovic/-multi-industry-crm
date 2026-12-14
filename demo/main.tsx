import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../src/index.css";
import App from "./App.tsx";

// The demo builds a fresh database on every page load, so a phone cache
// saved on an earlier visit would show records that no longer exist.
localStorage.removeItem("REACT_QUERY_OFFLINE_CACHE");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
