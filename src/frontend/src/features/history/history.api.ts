import type { Batch, Save, HistoryEntry } from "../../../../shared/contracts";
import { json } from "../../services/http-client";

export const historyApi = {
  retry: (data: Save) => json<{ saved: boolean }>("storage/retry-save", data),
  history: () => json<{ items: HistoryEntry[] }>("history"),
  load: (id: string) => json<Batch>("history/" + encodeURIComponent(id)),
  remove: (id: string) =>
    json("history/" + encodeURIComponent(id), undefined, "DELETE"),
};
