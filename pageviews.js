(() => {
  "use strict";
  // A page load, not a unique person. No visitor IDs, storage or cookies.
  if (!["www.sidsdesign.de", "sidsdesign.de"].includes(location.hostname) ||
      navigator.webdriver || /bot\b|crawler|spider|headless|curl\b/i.test(navigator.userAgent)) return;
  let counted = false;
  function countVisiblePage() {
    if (counted || document.visibilityState !== "visible") return;
    counted = true;
    document.removeEventListener("visibilitychange", countVisiblePage);
    fetch("/api/pageviews", {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      headers: {"Content-Type": "application/json"},
      body: "{}",
      keepalive: true
    }).then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!data || !Number.isSafeInteger(data.views) || data.views < 11140) return;
        const count = document.getElementById("sdg-pageview-count");
        const note = document.getElementById("sdg-pageview-note");
        if (count) count.textContent = "≈ " + data.views.toLocaleString("de-DE");
        if (note) note.textContent = "Startwert: Cloudflare-Statistik, 30 Tage bis 27.12.2026 (gerundet); seit Aktivierung fortgeschrieben. Aufrufe, keine einzelnen Personen.";
      }).catch(() => { /* Keep the clearly dated historical value. */ });
  }
  document.addEventListener("visibilitychange", countVisiblePage);
  countVisiblePage();
})();
