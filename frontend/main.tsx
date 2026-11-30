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
  // Check for the shell worker immediately; the v3 worker deletes every older
  // cache, including assets and error responses cached by v2. Reload once after a
  // controller change so a page controlled by the old worker stops using its cache.
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (sessionStorage.getItem("memory-garden-sw-reloaded") === "1") return;
    sessionStorage.setItem("memory-garden-sw-reloaded", "1");
    location.reload();
  });
  void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
    .then((registration) => registration.update())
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
