import { type FileSlotIndex } from "./validation.types";
import { parseCsvPhysical } from "./csv";

interface FilePreviewRow {
  line: number;
  cells: string[];
}

interface FilePreviewTable {
  headers: string[];
  rows: FilePreviewRow[];
  totalRows: number;
}

export function parseFilePreview(
  slot: FileSlotIndex,
  raw: string,
  limit = 60,
): FilePreviewTable {
  if (slot === 3) {
    const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
    const rows: FilePreviewRow[] = [];
    lines.forEach((line, idx) => {
      const parts = line.trim().split(/\s+/).filter(Boolean);
      if (!parts.length || parts[0] === "c") return;
      rows.push({
        line: idx + 1,
        cells: [
          parts[0],
          parts[1] ?? "",
          parts[2] ?? "",
          parts.slice(3).join(" "),
        ],
      });
    });
    return {
      headers: ["Loại dòng", "Tham số 1", "Tham số 2", "Tham số 3"],
      rows: rows.slice(0, limit),
      totalRows: rows.length,
    };
  }

  const { records } = parseCsvPhysical(raw);
  if (!records.length) {
    return { headers: [], rows: [], totalRows: 0 };
  }
  const headers = records[0].cells;
  const dataRows = records.slice(1);
  return {
    headers,
    rows: dataRows.slice(0, limit),
    totalRows: dataRows.length,
  };
}
