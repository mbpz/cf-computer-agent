import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import "./styles/globals.css";
import { App } from "./app";

declare const document: {
  getElementById(id: string): unknown | null;
};

const root = document.getElementById("root");
if (!root) throw new Error("FRONTEND_ROOT_MISSING");
if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  // The old shell worker cached transient 500 responses for immutable assets and
  // left clients on a broken build. The app no longer uses a service worker:
  // remove every registration and its caches so the next load takes the network.
  void navigator.serviceWorker.getRegistrations()
    .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
    .then(() => (typeof caches === "undefined" ? undefined : caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))))))
    .catch(() => undefined);
}
  createRoot(root as Parameters<typeof createRoot>[0]).render(
  <StrictMode>
    {/* One app-wide switch: every Motion animation degrades to its end state when the
        visitor asks for reduced motion, including the landing reveals and button springs. */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
);
