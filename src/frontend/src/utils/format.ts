import { CODE as code } from "../../../shared/validation/identifiers";
import { iso, dmy } from "../../../shared/validation/date";

export { code, iso, dmy };
export function plain(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d");
}
export function splitCodes(s: string) {
  return s
    .trim()
    .split(/[\s,|;]+/)
    .filter(Boolean);
}
export function parseSeeds(s: string) {
  const nums = splitCodes(s).map((v) => (/^\d+$/.test(v) ? Number(v) : -1));
  return !nums.length ||
    nums.some((v) => v < 0 || v > 2147483647) ||
    new Set(nums).size !== nums.length
    ? null
    : nums;
}
export function parseAsciiInt(
  raw: string,
  min: number,
  max: number,
): number | null {
  const s = raw.trim();
  if (!/^\d+$/.test(s)) return null;
  const digits = s.replace(/^0+/, "") || "0";
  if (digits.length > String(max).length) return null;
  const n = Number(digits);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}
export function download(data: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export function classify(name: string, text: string) {
  if (/\.(col|dimacs|dim|edge|txt)$/i.test(name)) return 3;
  if (!/\.csv$/i.test(name)) throw Error("Hãy chọn tệp CSV hoặc DIMACS.");
  const columns = plain(text.trim().split(/\r?\n/)[0])
    .split(/[,;]/)
    .map((x) => x.trim().replace(/"/g, "").replace(/\s+/g, "_"));
  if (columns.includes("ma_ca")) return 1;
  if (columns.includes("ma_phong")) return 2;
  if (columns.some((x) => ["ma_mon", "courseid", "ten_mon"].includes(x)))
    return 0;
  throw Error("Không nhận dạng được tiêu đề của " + name);
}
