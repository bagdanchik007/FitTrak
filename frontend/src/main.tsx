import "@fontsource-variable/manrope";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ("serviceWorker" in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => console.warn("Web-App-Cache nicht verfügbar."));
    });
  } else {
    navigator.serviceWorker
      .getRegistration("/")
      .then((reg) => {
        if (reg?.active?.scriptURL === new URL("/sw.js", location.origin).href)
          return reg.unregister();
      })
      .catch(() => {});
  }
}
