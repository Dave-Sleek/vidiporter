(() => {
  "use strict";

  const installBtn = document.getElementById("installAppBtn");
  const iosModal = document.getElementById("iosInstallModal");
  const iosModalCloseBtn = document.getElementById("iosInstallCloseBtn");
  const iosModalBackdrop = document.getElementById("iosInstallBackdrop");
  const offlineBanner = document.getElementById("offlineBanner");

  let deferredPrompt = null;

  function isStandaloneMode() {
    return (
      (typeof window.matchMedia === "function" &&
        window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true
    );
  }

  function isIOSDevice() {
    const ua = (navigator.userAgent || "").toLowerCase();
    return (
      /iphone|ipad|ipod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );
  }

  function updateInstallButtonVisibility() {
    if (!installBtn) return;
    if (isStandaloneMode()) {
      installBtn.hidden = true;
      return;
    }
    if (deferredPrompt || isIOSDevice()) {
      installBtn.hidden = false;
    } else {
      installBtn.hidden = true;
    }
  }

  function openIOSGuide() {
    if (!iosModal) return;
    iosModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (iosModalCloseBtn) {
      iosModalCloseBtn.focus();
    }
  }

  function closeIOSGuide() {
    if (!iosModal || iosModal.hidden) return;
    iosModal.hidden = true;
    document.body.style.overflow = "";
    if (installBtn && !installBtn.hidden) {
      installBtn.focus();
    }
  }

  function updateOnlineIndicator() {
    if (!offlineBanner) return;
    offlineBanner.hidden = navigator.onLine !== false;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    updateInstallButtonVisibility();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    updateInstallButtonVisibility();
    closeIOSGuide();
  });

  if (typeof window.matchMedia === "function") {
    const mq = window.matchMedia("(display-mode: standalone)");
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", updateInstallButtonVisibility);
    }
  }

  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (isStandaloneMode()) {
        updateInstallButtonVisibility();
        return;
      }
      if (deferredPrompt) {
        try {
          await deferredPrompt.prompt();
          const choice = await deferredPrompt.userChoice;
          if (choice && choice.outcome === "accepted") {
            deferredPrompt = null;
            updateInstallButtonVisibility();
          }
        } catch (_) {
          // Prompt dismissed or unavailable
        }
        return;
      }
      if (isIOSDevice()) {
        openIOSGuide();
      }
    });
  }

  if (iosModalCloseBtn) {
    iosModalCloseBtn.addEventListener("click", closeIOSGuide);
  }
  if (iosModalBackdrop) {
    iosModalBackdrop.addEventListener("click", closeIOSGuide);
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeIOSGuide();
    }
  });

  window.addEventListener("online", updateOnlineIndicator);
  window.addEventListener("offline", updateOnlineIndicator);

  updateInstallButtonVisibility();
  updateOnlineIndicator();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    });
  }
})();
