/** Decode complete NDJSON records even when a chunk splits a UTF-8 character. */
async function* readEvents(stream) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });
      const rows = buffer.split("\n");
      buffer = rows.pop();
      for (const row of rows) {
        if (row.trim()) yield JSON.parse(row);
      }
      if (done) return;
    }
  } finally {
    reader.releaseLock();
  }
}

export { readEvents };
