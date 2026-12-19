import { code } from "../../utils/format";

export interface CsvRecord {
  line: number;
  cells: string[];
}

export function parseCsvPhysical(raw: string): {
  records: CsvRecord[];
  syntaxIssues: { line: number; message: string }[];
} {
  const text = raw.replace(/^\uFEFF/, "");
  const firstNonEmpty =
    text.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "";
  const delim = firstNonEmpty.includes(";") ? ";" : ",";

  const records: CsvRecord[] = [];
  const syntaxIssues: { line: number; message: string }[] = [];

  let i = 0;
  let physLine = 1;
  const n = text.length;

  while (i < n) {
    const startLine = physLine;
    const cells: string[] = [];
    let cell = "";
    let inQuotes = false;
    let atCellStart = true;
    let rowBad = false;

    while (i < n) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < n && text[i + 1] === '"') {
            cell += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i++;
          while (i < n && (text[i] === " " || text[i] === "\t")) i++;
          if (
            i < n &&
            text[i] !== delim &&
            text[i] !== "\n" &&
            text[i] !== "\r"
          ) {
            rowBad = true;
          }
          continue;
        }
        if (ch === "\r") {
          physLine++;
          if (i + 1 < n && text[i + 1] === "\n") i++;
          cell += "\n";
          i++;
          continue;
        }
        if (ch === "\n") {
          physLine++;
          cell += "\n";
          i++;
          continue;
        }
        cell += ch;
        i++;
      } else {
        if (atCellStart && (ch === " " || ch === "\t")) {
          i++;
          continue;
        }
        if (atCellStart && ch === '"') {
          inQuotes = true;
          atCellStart = false;
          i++;
          continue;
        }
        if (ch === '"') {
          rowBad = true;
          cell += ch;
          atCellStart = false;
          i++;
          continue;
        }
        if (ch === delim) {
          cells.push(cell.trim());
          cell = "";
          atCellStart = true;
          i++;
          continue;
        }
        if (ch === "\r" || ch === "\n") {
          if (ch === "\r" && i + 1 < n && text[i + 1] === "\n") i++;
          physLine++;
          i++;
          break;
        }
        cell += ch;
        atCellStart = false;
        i++;
      }
    }

    if (inQuotes) {
      syntaxIssues.push({
        line: startLine,
        message:
          'Dấu ngoặc kép chưa được đóng. Kiểm tra lại chuỗi có xuống dòng hoặc thiếu dấu ".',
      });
      break;
    }

    cells.push(cell.trim());
    if (rowBad) {
      syntaxIssues.push({
        line: startLine,
        message:
          'Dấu ngoặc kép đặt sai vị trí trong ô CSV. Hãy bọc toàn bộ ô bằng "..." và nhân đôi "" bên trong.',
      });
    }

    if (cells.length > 1 || (cells.length === 1 && cells[0] !== "")) {
      records.push({ line: startLine, cells });
    }
  }

  return { records, syntaxIssues };
}

export function checkPipeCodes(
  raw: string,
  label: string,
): { values: string[]; error?: string; hint?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { values: [] };
  if (/[,;]/.test(trimmed)) {
    return {
      values: [],
      error: `${label} trong tệp CSV phải phân tách bằng dấu | (không dùng dấu phẩy hoặc chấm phẩy).`,
      hint: `Ví dụ hợp lệ: ${trimmed
        .split(/[\s,|;]+/)
        .filter(Boolean)
        .slice(0, 3)
        .join("|")}`,
    };
  }
  const parts = trimmed.split("|").map((x) => x.trim());
  const seen = new Set<string>();
  for (const v of parts) {
    if (!code.test(v)) {
      return {
        values: [],
        error: `${label} "${v || "(trống)"}" không hợp lệ. Chỉ dùng chữ không dấu, số, dấu chấm, gạch ngang/dưới và phân tách bằng dấu |.`,
      };
    }
    if (seen.has(v)) {
      return {
        values: [],
        error: `${label} "${v}" bị lặp lại trong cùng một ô.`,
      };
    }
    seen.add(v);
  }
  return { values: parts };
}

export function escapeCsvCell(cell: string): string {
  if (/[",\r\n]/.test(cell)) {
    return `"${cell.replace(/"/g, '""')}"`;
  }
  return cell;
}
