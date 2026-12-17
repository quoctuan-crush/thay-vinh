import type {
  Catalog,
  Config,
  Batch,
  Run,
  Draft,
  Slot,
  Save,
  Intake,
  HistoryEntry,
  Ready,
  Failure,
  SolveEvent,
} from "../../../shared/contracts";
import { download } from "../entities/format";
export class ApiError extends Error {
  constructor(public detail: Failure) {
    super(detail.message);
  }
}
async function request(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
) {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok)
    throw new ApiError(
      await r
        .json()
        .catch(() => ({ message: "Không nhận được phản hồi hợp lệ." })),
    );
  return r;
}
async function json<T>(
  path: string,
  data?: unknown,
  method?: string,
): Promise<T> {
  return (await request(path, data, method)).json();
}
export const api = {
  init: () => json<Ready>("init", {}),
  closeWindow: () => navigator.sendBeacon?.("/api/window-closed", "{}"),
  heartbeat: () => request("heartbeat", {}),
  sample: () => json<Draft>("sample"),
  parse: (data: {
    csv?: string;
    slotCsv?: string;
    roomCsv?: string;
    dimacs?: string;
    slots: Pick<Slot, "slotId">[];
  }) => json<Intake>("intake/parse", data),
  validate: (data: { rows: Draft["courses"]; slots: Slot[] }) =>
    json<Intake>("intake/validate", data),
  solve: (catalog: Catalog, config: Config) =>
    request("solve/stream", { catalog, config }),
  cancel: () => request("solve/cancel", {}),
  retry: (data: Save) => json<{ saved: boolean }>("storage/retry-save", data),
  history: () => json<{ items: HistoryEntry[] }>("history"),
  load: (id: string) => json<Batch>("history/" + encodeURIComponent(id)),
  remove: (id: string) =>
    json("history/" + encodeURIComponent(id), undefined, "DELETE"),
  async export({ catalog, config }: Batch, run: Run, byRoom: boolean) {
    const res = await request("export/csv", {
      catalog,
      run,
      byRoom,
      config: config?.weights
        ? { weights: config.weights, roomIds: config.roomIds }
        : undefined,
    });
    download(
      await res.blob(),
      res.headers
        .get("content-disposition")
        ?.match(/filename="([^"]+)"/)?.[1] ?? "Lich-thi.csv",
    );
  },
};
export async function* readEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<SolveEvent> {
  const reader = body.getReader(),
    decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done
        ? decoder.decode() + "\n"
        : decoder.decode(value, { stream: true });
      const rows = buffer.split("\n");
      buffer = rows.pop() ?? "";
      for (const row of rows) if (row.trim()) yield JSON.parse(row);
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
