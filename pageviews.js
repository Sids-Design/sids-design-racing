(() => {
  "use strict";
  // A page load, not a unique person. No visitor IDs or cookies.
  if (!["www.sidsdesign.de", "sidsdesign.de"].includes(location.hostname)) return;
  const preference = "sdg-pageviews-excluded";
  const url = new URL(location.href);
  const action = url.searchParams.get("sdg-counter");
  const isSetting = action === "off" || action === "on";
  let excluded = false;
  let preferenceFailed = false;
  try {
    if (action === "off") {
      localStorage.setItem(preference, "1");
      excluded = true;
    } else if (action === "on") {
      localStorage.removeItem(preference);
    } else {
      excluded = localStorage.getItem(preference) === "1";
    }
  } catch (_) {
    preferenceFailed = isSetting;
    excluded = action === "off";
  }
  if (isSetting && !preferenceFailed) {
    // Preserve all unrelated parameters and the page anchor.
    url.searchParams.delete("sdg-counter");
    try { history.replaceState(history.state, "", url.pathname + url.search + url.hash); } catch (_) {}
  }
  const bot = navigator.webdriver || /bot\b|crawler|spider|headless|curl\b/i.test(navigator.userAgent);
  if (bot && !isSetting && !excluded) return;
  const readOnly = excluded || isSetting || bot;
  function showPreference() {
    const note = document.getElementById("sdg-pageview-note");
    if (!note) return;
    let message = "";
    if (preferenceFailed) message = "Die Ausschlusseinstellung konnte in diesem Browser nicht gespeichert werden. Dieser Aufruf wird nicht gezählt.";
    else if (excluded) message = "Eigene Aufrufe werden in diesem Browser nicht gezählt.";
    else if (action === "on") message = "Der Zähler ist in diesem Browser wieder aktiv.";
    if (message) {
      let status = document.getElementById("sdg-counter-preference");
      if (!status) {
        status = document.createElement("small");
        status.id = "sdg-counter-preference";
        note.after(status);
      }
      status.textContent = message;
    }
  }
  showPreference();
  let counted = false;
  function countVisiblePage() {
    if (counted || document.visibilityState !== "visible") return;
    counted = true;
    document.removeEventListener("visibilitychange", countVisiblePage);
    const options = {method: readOnly ? "GET" : "POST", credentials: "omit", cache: "no-store"};
    if (!readOnly) {
      options.headers = {"Content-Type": "application/json"};
      options.body = "{}";
      options.keepalive = true;
    }
    fetch("/api/pageviews", options)
      .then(response => response.ok ? response.json() : null)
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
