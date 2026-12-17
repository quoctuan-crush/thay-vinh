import { Location } from "../validation";
export function columnKey(label: string) {
  return label
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d")
    .trim()
    .replace(/\s+/gu, "_");
}
const FIELD_LIMIT = 131072;
interface RecordLine {
  loc: Location;
  cells: string[];
}

// Keep the first physical line of each record even when a quoted field spans lines.
export function* csvRows(
  raw: string,
  source = "CSV",
  separator?: string,
): Generator<RecordLine, void> {
  const data = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const start = data.search(/\S/);
  const end = data.indexOf("\n", start);
  const delimiter =
    separator ??
    (data.slice(start, end < 0 ? data.length : end).includes(";") ? ";" : ",");
  let line = 1,
    cursor = 0;
  while (cursor < data.length) {
    const loc = new Location(source, line),
      cells: string[] = [];
    const bad = () =>
      loc.fail(
        "",
        "Kiểm tra dấu ngoặc kép và độ dài các ô trong dòng này.",
        "BAD_CSV",
      );
    for (;;) {
      while (data[cursor] === " ") cursor++;
      let value = "";
      if (data[cursor] === '"') {
        cursor++;
        let from = cursor;
        for (;;) {
          if (
            cursor === data.length ||
            value.length + cursor - from > 2 * FIELD_LIMIT
          )
            return bad();
          const char = data[cursor++];
          if (char === "\n") line++;
          if (char !== '"') continue;
          value += data.slice(from, cursor - 1);
          if (data[cursor] !== '"') break;
          value += '"';
          from = ++cursor;
        }
        if (
          cursor < data.length &&
          data[cursor] !== delimiter &&
          data[cursor] !== "\n"
        )
          return bad();
      } else {
        const from = cursor;
        while (
          cursor < data.length &&
          data[cursor] !== delimiter &&
          data[cursor] !== "\n"
        )
          cursor++;
        value = data.slice(from, cursor);
      }
      if (
        value.length > 2 * FIELD_LIMIT ||
        (value.length > FIELD_LIMIT && [...value].length > FIELD_LIMIT)
      )
        return bad();
      cells.push(value.trim());
      if (data[cursor] !== delimiter) break;
      cursor++;
    }
    if (data[cursor] === "\n") {
      cursor++;
      line++;
    }
    if (cells.length > 1 || cells[0]) yield { loc, cells };
  }
}
export function toRow(keys: string[], cells: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((key, index) => [key, cells[index]]));
}
