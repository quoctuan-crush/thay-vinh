// Local URLs and JSON serialization live here. Screens do not depend on endpoint paths.
function post(path, payload) {
  return fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload ?? {})
  });
}

const api = {
  init: () => post("init"),
  heartbeat: () => post("heartbeat"),
  windowClosed: () => navigator.sendBeacon("/api/window-closed", "{}"),
  sample: () => fetch("/api/sample"),
  parse: (payload) => post("intake/parse", payload),
  validate: (payload) => post("intake/validate", payload),
  solve: (payload) => post("solve/stream", payload),
  cancel: () => post("solve/cancel"),
  retrySave: (payload) => post("storage/retry-save", payload),
  exportCsv: (payload) => post("export/csv", payload),
  history: () => fetch("/api/history"),
  load: (id) => fetch("/api/history/" + encodeURIComponent(id)),
  remove: (id) => fetch("/api/history/" + encodeURIComponent(id), { method: "DELETE" })
};

export { api };
