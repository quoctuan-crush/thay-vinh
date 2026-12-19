import type { Ready } from "../../../shared/contracts";
import { request, json } from "../services/http-client";

export const sessionApi = {
  init: () => json<Ready>("init", {}),
  closeWindow: () => navigator.sendBeacon?.("/api/window-closed", "{}"),
  heartbeat: () => request("heartbeat", {}),
};
