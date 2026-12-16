import { state } from "../entities/state.js";
import { renderApp, navigate } from "./navigation.js";
import { api } from "../services/api.js";

function setupGlobalEvents() {
  document.getElementById("brand-btn").addEventListener("click", () => navigate("home"));
  document.getElementById("collapse-btn").addEventListener("click", () => {
    state.collapsed = !state.collapsed;
    document.querySelector(".collapse-label").textContent = state.collapsed ? "Mở rộng" : "Thu gọn";
    renderApp();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (state.solving) {
        api.cancel();
      } else if (state.rosterDrawerOpen) {
        state.rosterDrawerOpen = false;
        renderApp();
      } else if (state.slotPlannerOpen) {
        state.slotPlannerOpen = false;
        renderApp();
      }
    } else if (e.key === "F1") {
      e.preventDefault();
      navigate("help");
    } else if (e.key === "F4" && state.view === "courses" && state.courses.length > 0) {
      e.preventDefault();
      state.rosterDrawerOpen = !state.rosterDrawerOpen;
      renderApp();
    } else if (e.key === "Insert" && ["courses", "slots", "rooms"].includes(state.view)) {
      if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      e.preventDefault();
      document.getElementById("btn-add-row")?.click();
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      const primary = document.querySelector("#topbar-actions .btn-primary:not(:disabled)");
      if (primary) primary.click();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "h") {
      e.preventDefault();
      navigate("history");
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
      e.preventDefault();
      navigate("sources");
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      const searchEl = document.getElementById("res-search") || document.getElementById("table-find-input");
      if (searchEl) {
        e.preventDefault();
        searchEl.focus();
        searchEl.select();
      }
    }
  });

  // Keep Python server alive while window is open; notify when window closes
  setInterval(() => {
    api.heartbeat().catch(() => {});
  }, 5000);

  window.addEventListener("beforeunload", (event) => {
    if (state.solving || state.pendingSaves.length) {
      event.preventDefault();
      event.returnValue = true;
    }
  });

  window.addEventListener("pagehide", () => {
    if (navigator.sendBeacon) {
      api.windowClosed();
    }
  });
}

export { setupGlobalEvents };
