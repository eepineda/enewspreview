/* EVOFORD NEWS — installable website, not an app-like mobile shell.
   The browser's own menu remains available for users who choose to install. */
(function () {
  "use strict";
  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/news/sw.js", { scope: "/news/", updateViaCache: "none" })
        .then(registration => registration.update())
        .catch(error => console.warn("Evoford News service worker update failed.", error));
    }, { once: true });
  }
  // Do not display a custom install banner or app navigation during normal browsing.
  // Users can choose "Install app" / "Add to Home screen" from their browser menu.
})();