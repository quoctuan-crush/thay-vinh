import type { SolveEvent } from "../../../shared/contracts";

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
