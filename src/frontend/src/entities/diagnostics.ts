import type {
  CourseRow,
  Draft,
  EditorView,
  RoomRow,
  SlotRow,
  Upload,
} from "../types/catalog";
import { code, dmy, iso, plain, splitCodes } from "./format";

export type IssueSeverity = "error" | "warning";
export type FileSlotIndex = 0 | 1 | 2 | 3;

export interface FileIssue {
  slot: FileSlotIndex;
  fileName: string;
  severity: IssueSeverity;
  line?: number;
  column?: string;
  code: string;
  message: string;
  hint?: string;
}

export interface FileSlotSummary {
  slot: FileSlotIndex;
  fileName: string;
  formatLabel: string;
  rowCount: number;
  errorCount: number;
  warningCount: number;
  issues: FileIssue[];
}

export interface StagedFilesReport {
  summaries: (FileSlotSummary | null)[];
  issues: FileIssue[];
  errorCount: number;
  warningCount: number;
}

export interface DraftIssue {
  id: string;
  severity: IssueSeverity;
  view: EditorView;
  row?: number;
  field?: string;
  title: string;
  message: string;
}

export interface DraftHealthReport {
  issues: DraftIssue[];
  errorCount: number;
  warningCount: number;
  byView: Record<EditorView, { errors: number; warnings: number }>;
  cellMap: Map<string, DraftIssue>;
  rowMap: Map<string, DraftIssue[]>;
  stats: {
    totalSeats: number;
    maxCourseSeats: number;
    maxSlotSeats: number;
    maxLabSlotSeats: number;
    labCourses: number;
    labRooms: number;
    conflictEdges: number;
  };
}

const COURSE_LIMIT = 10_000;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const COURSE_ALIASES: Record<string, string> = {
  courseid: "courseId",
  ma_mon: "courseId",
  name: "name",
  ten_mon: "name",
  studentid: "studentId",
  ma_sv: "studentId",
  enrolled: "enrolled",
  so_sv: "enrolled",
  si_so: "enrolled",
  so_sinh_vien: "enrolled",
  lecturer: "lecturer",
  giang_vien: "lecturer",
  durationminutes: "durationMinutes",
  thoi_luong: "durationMinutes",
  so_phut: "durationMinutes",
  thoi_luong_phut: "durationMinutes",
  allowedslotids: "allowedSlotIds",
  ca_cho_phep: "allowedSlotIds",
  requirelab: "requireLab",
  phong_may: "requireLab",
  vertex: "vertex",
  dinh: "vertex",
  vertexid: "vertex",
  conflictids: "conflictIds",
  mon_xung_dot: "conflictIds",
};

const FILE_SLOT_LABELS: Record<FileSlotIndex, string> = {
  0: "Môn thi / Đăng ký",
  1: "Ca thi",
  2: "Phòng thi",
  3: "Đồ thị xung đột",
};

function colKey(label: string): string {
  return plain(label.trim()).split(/\s+/).filter(Boolean).join("_");
}

function parseAsciiInt(raw: string, min: number, max: number): number | null {
  const s = raw.trim();
  if (!/^\d+$/.test(s)) return null;
  const digits = s.replace(/^0+/, "") || "0";
  if (digits.length > String(max).length) return null;
  const n = Number(digits);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}

interface CsvRecord {
  line: number;
  cells: string[];
}

function parseCsvPhysical(raw: string): {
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

function checkPipeCodes(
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

export function inspectStagedFiles(
  uploads: (Upload | null)[],
  fallbackDraft: Draft,
): StagedFilesReport {
  const summaries: (FileSlotSummary | null)[] = [null, null, null, null];
  const allIssues: FileIssue[] = [];

  const push = (issue: FileIssue) => {
    allIssues.push(issue);
    summaries[issue.slot]?.issues.push(issue);
  };

  for (let s = 0; s < 4; s++) {
    const file = uploads[s];
    if (!file) continue;
    const slot = s as FileSlotIndex;
    summaries[slot] = {
      slot,
      fileName: file.name,
      formatLabel: FILE_SLOT_LABELS[slot],
      rowCount: 0,
      errorCount: 0,
      warningCount: 0,
      issues: [],
    };
  }

  // 1. Validate Slot CSV (slot 1) first so known slot IDs are available for Rooms & Courses
  let knownSlotIds = new Set<string>(
    fallbackDraft.slots
      .map((s) => s.slotId.trim())
      .filter((id) => code.test(id)),
  );
  const parsedSlots: {
    slotId: string;
    invigilators: number;
    maxRooms: number;
  }[] = [];

  if (uploads[1]) {
    const file = uploads[1];
    const { records, syntaxIssues } = parseCsvPhysical(file.text);
    for (const syn of syntaxIssues) {
      push({
        slot: 1,
        fileName: file.name,
        severity: "error",
        line: syn.line,
        code: "BAD_CSV",
        message: syn.message,
      });
    }
    if (!records.length) {
      push({
        slot: 1,
        fileName: file.name,
        severity: "error",
        line: 1,
        code: "EMPTY_CSV",
        message: "Tệp Ca thi đang trống. Cần dòng tiêu đề và ít nhất 2 ca thi.",
      });
    } else {
      const header = records[0];
      const required = [
        "ma_ca",
        "ngay_thi",
        "gio_bat_dau",
        "so_giam_thi",
        "so_phong_toi_da",
      ];
      const keys = header.cells.map(colKey);
      for (const req of required) {
        if (!keys.includes(req)) {
          push({
            slot: 1,
            fileName: file.name,
            severity: "error",
            line: header.line,
            column: req,
            code: "MISSING_HEADER",
            message: `Thiếu cột bắt buộc "${req}" ở dòng tiêu đề.`,
          });
        }
      }
      keys.forEach((k, idx) => {
        if (!required.includes(k)) {
          push({
            slot: 1,
            fileName: file.name,
            severity: "error",
            line: header.line,
            column: header.cells[idx] || `Cột ${idx + 1}`,
            code: "UNKNOWN_HEADER",
            message: `Không nhận ra cột "${header.cells[idx] || idx + 1}".`,
          });
        } else if (keys.indexOf(k) !== idx) {
          push({
            slot: 1,
            fileName: file.name,
            severity: "error",
            line: header.line,
            column: k,
            code: "DUPLICATE_HEADER",
            message: `Cột "${k}" bị khai báo trùng.`,
          });
        }
      });

      const seenIds = new Map<string, number>();
      const byDate = new Map<string, { time: string; line: number }[]>();
      const dataRows = records.slice(1);
      summaries[1]!.rowCount = dataRows.length;

      if (!dataRows.length) {
        push({
          slot: 1,
          fileName: file.name,
          severity: "error",
          line: header.line,
          code: "EMPTY_CSV",
          message: "Tệp Ca thi chỉ có tiêu đề, chưa có dòng dữ liệu nào.",
        });
      }

      if (required.every((r) => keys.includes(r))) {
        const uploadedIds = new Set<string>();
        for (const rec of dataRows) {
          if (rec.cells.length !== keys.length) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              code: "COLUMN_COUNT",
              message: `Dòng có ${rec.cells.length} cột nhưng tiêu đề có ${keys.length} cột.`,
            });
            continue;
          }
          const row = Object.fromEntries(
            keys.map((k, idx) => [k, rec.cells[idx]]),
          );
          const sid = row.ma_ca;
          if (!code.test(sid)) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ma_ca",
              code: "INVALID_ID",
              message: `Mã ca "${sid || "(trống)"}" không hợp lệ (dùng 1–64 ký tự chữ không dấu, số, ., -, _).`,
            });
          } else if (seenIds.has(sid)) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ma_ca",
              code: "DUPLICATE_ID",
              message: `Mã ca "${sid}" bị trùng với dòng ${seenIds.get(sid)}.`,
            });
          } else {
            seenIds.set(sid, rec.line);
            uploadedIds.add(sid);
          }

          const day = iso(row.ngay_thi);
          if (!day) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ngay_thi",
              code: "INVALID_DATE",
              message: `Ngày thi "${row.ngay_thi || "(trống)"}" không hợp lệ. Dùng định dạng dd/mm/yyyy (ví dụ 04/01/2027).`,
            });
          }
          const time = row.gio_bat_dau;
          if (!TIME_RE.test(time)) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "gio_bat_dau",
              code: "INVALID_TIME",
              message: `Giờ bắt đầu "${time || "(trống)"}" không hợp lệ. Dùng định dạng 24 giờ HH:MM (ví dụ 07:30).`,
            });
          }
          if (day && TIME_RE.test(time)) {
            const list = byDate.get(day) ?? [];
            const dup = list.find((x) => x.time === time);
            if (dup) {
              push({
                slot: 1,
                fileName: file.name,
                severity: "error",
                line: rec.line,
                column: "gio_bat_dau",
                code: "DUPLICATE_TIME",
                message: `Trùng ngày ${row.ngay_thi} và giờ ${time} với dòng ${dup.line}.`,
              });
            } else {
              list.push({ time, line: rec.line });
              byDate.set(day, list);
            }
          }

          const inv = parseAsciiInt(row.so_giam_thi, 0, 1_000_000);
          if (inv === null) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "so_giam_thi",
              code: "INVALID_VALUE",
              message: `Số giám thị "${row.so_giam_thi}" phải là số nguyên từ 0 đến 1.000.000.`,
            });
          } else if (inv === 0) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "warning",
              line: rec.line,
              column: "so_giam_thi",
              code: "ZERO_STAFF",
              message: `Ca ${sid} có 0 giám thị nên sẽ không thể mở phòng thi nào.`,
            });
          }

          const maxR = parseAsciiInt(row.so_phong_toi_da, 1, 1_000_000);
          if (maxR === null) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "so_phong_toi_da",
              code: "INVALID_VALUE",
              message: `Số phòng tối đa "${row.so_phong_toi_da}" phải là số nguyên từ 1 đến 1.000.000.`,
            });
          }

          if (code.test(sid) && inv !== null && maxR !== null) {
            parsedSlots.push({
              slotId: sid,
              invigilators: inv,
              maxRooms: maxR,
            });
          }
        }

        for (const [day, list] of byDate) {
          if (list.length < 2) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: list[0].line,
              column: "ngay_thi",
              code: "TOO_FEW_SLOTS",
              message: `Ngày ${dmy(day)} mới có 1 ca thi. Mỗi ngày thi bắt buộc có từ 2 đến 6 ca.`,
            });
          } else if (list.length > 6) {
            push({
              slot: 1,
              fileName: file.name,
              severity: "error",
              line: list[6].line,
              column: "ngay_thi",
              code: "TOO_MANY_SLOTS",
              message: `Ngày ${dmy(day)} có ${list.length} ca thi (vượt mức tối đa 6 ca/ngày).`,
            });
          }
        }

        if (uploadedIds.size > 0) {
          knownSlotIds = uploadedIds;
        }
      }
    }
  } else {
    for (const s of fallbackDraft.slots) {
      const inv = parseAsciiInt(s.invigilators, 0, 1_000_000);
      const maxR = parseAsciiInt(s.maxRooms, 1, 1_000_000);
      if (code.test(s.slotId.trim()) && inv !== null && maxR !== null) {
        parsedSlots.push({
          slotId: s.slotId.trim(),
          invigilators: inv,
          maxRooms: maxR,
        });
      }
    }
  }

  // 2. Validate Room CSV (slot 2)
  const parsedRooms: {
    roomId: string;
    capacity: number;
    lab: boolean;
    availableSlotIds: string[];
  }[] = [];

  if (uploads[2]) {
    const file = uploads[2];
    const { records, syntaxIssues } = parseCsvPhysical(file.text);
    for (const syn of syntaxIssues) {
      push({
        slot: 2,
        fileName: file.name,
        severity: "error",
        line: syn.line,
        code: "BAD_CSV",
        message: syn.message,
      });
    }
    if (!records.length) {
      push({
        slot: 2,
        fileName: file.name,
        severity: "error",
        line: 1,
        code: "EMPTY_CSV",
        message: "Tệp Phòng thi đang trống.",
      });
    } else {
      const header = records[0];
      const required = ["ma_phong", "toa_nha", "so_cho"];
      const optional = ["phong_may", "ca_mo_phong"];
      const keys = header.cells.map(colKey);

      for (const req of required) {
        if (!keys.includes(req)) {
          push({
            slot: 2,
            fileName: file.name,
            severity: "error",
            line: header.line,
            column: req,
            code: "MISSING_HEADER",
            message: `Thiếu cột bắt buộc "${req}" trong tệp Phòng thi.`,
          });
        }
      }
      keys.forEach((k, idx) => {
        if (!required.includes(k) && !optional.includes(k)) {
          push({
            slot: 2,
            fileName: file.name,
            severity: "error",
            line: header.line,
            column: header.cells[idx] || `Cột ${idx + 1}`,
            code: "UNKNOWN_HEADER",
            message: `Không nhận ra cột "${header.cells[idx] || idx + 1}".`,
          });
        } else if (keys.indexOf(k) !== idx) {
          push({
            slot: 2,
            fileName: file.name,
            severity: "error",
            line: header.line,
            column: k,
            code: "DUPLICATE_HEADER",
            message: `Cột "${k}" bị khai báo trùng.`,
          });
        }
      });

      const dataRows = records.slice(1);
      summaries[2]!.rowCount = dataRows.length;
      if (!dataRows.length) {
        push({
          slot: 2,
          fileName: file.name,
          severity: "error",
          line: header.line,
          code: "EMPTY_CSV",
          message: "Tệp Phòng thi chỉ có tiêu đề, chưa có phòng thi nào.",
        });
      }

      if (required.every((r) => keys.includes(r))) {
        const seenRooms = new Map<string, number>();
        for (const rec of dataRows) {
          if (rec.cells.length !== keys.length) {
            push({
              slot: 2,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              code: "COLUMN_COUNT",
              message: `Dòng có ${rec.cells.length} cột nhưng tiêu đề có ${keys.length} cột.`,
            });
            continue;
          }
          const row = Object.fromEntries(
            keys.map((k, idx) => [k, rec.cells[idx]]),
          );
          const rid = row.ma_phong;
          if (!code.test(rid)) {
            push({
              slot: 2,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ma_phong",
              code: "INVALID_ID",
              message: `Mã phòng "${rid || "(trống)"}" không hợp lệ.`,
            });
          } else if (seenRooms.has(rid)) {
            push({
              slot: 2,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ma_phong",
              code: "DUPLICATE_ID",
              message: `Mã phòng "${rid}" bị trùng với dòng ${seenRooms.get(rid)}.`,
            });
          } else {
            seenRooms.set(rid, rec.line);
          }

          if (!row.toa_nha || row.toa_nha.length > 160) {
            push({
              slot: 2,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "toa_nha",
              code: "INVALID_BUILDING",
              message: "Tên tòa nhà phải có từ 1 đến 160 ký tự.",
            });
          }

          const cap = parseAsciiInt(row.so_cho, 1, 1_000_000);
          if (cap === null) {
            push({
              slot: 2,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "so_cho",
              code: "INVALID_CAPACITY",
              message: `Số chỗ "${row.so_cho}" phải là số nguyên từ 1 đến 1.000.000.`,
            });
          }

          const labRaw = (row.phong_may ?? "").toLowerCase();
          if (!["", "0", "1", "true", "false"].includes(labRaw)) {
            push({
              slot: 2,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "phong_may",
              code: "INVALID_LAB",
              message: `Cột phong_may "${row.phong_may}" chỉ nhận giá trị 0, 1, true hoặc false.`,
            });
          }

          const availCheck = checkPipeCodes(
            row.ca_mo_phong ?? "",
            "Mã ca mở phòng",
          );
          if (availCheck.error) {
            push({
              slot: 2,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ca_mo_phong",
              code: "INVALID_ID",
              message: availCheck.error,
              hint: availCheck.hint,
            });
          } else if (knownSlotIds.size > 0) {
            for (const sId of availCheck.values) {
              if (!knownSlotIds.has(sId)) {
                push({
                  slot: 2,
                  fileName: file.name,
                  severity: "error",
                  line: rec.line,
                  column: "ca_mo_phong",
                  code: "UNKNOWN_SLOT",
                  message: `Ca "${sId}" trong ca_mo_phong chưa tồn tại trong danh sách Ca thi (${uploads[1] ? "tệp Ca thi đang chọn" : "bảng Ca thi hiện tại"}).`,
                });
              }
            }
          }

          if (code.test(rid) && cap !== null && !availCheck.error) {
            parsedRooms.push({
              roomId: rid,
              capacity: cap,
              lab: labRaw === "1" || labRaw === "true",
              availableSlotIds: availCheck.values.length
                ? availCheck.values
                : [...knownSlotIds],
            });
          }
        }
      }
    }
  } else {
    for (const r of fallbackDraft.rooms) {
      const cap = parseAsciiInt(r.capacity, 1, 1_000_000);
      const list = splitCodes(r.availableSlotIds);
      if (code.test(r.roomId.trim()) && cap !== null) {
        parsedRooms.push({
          roomId: r.roomId.trim(),
          capacity: cap,
          lab: r.lab,
          availableSlotIds: list.length ? list : [...knownSlotIds],
        });
      }
    }
  }

  // 3. Validate Course / Registration CSV (slot 0)
  let csvCourseCount: number | null = null;
  const parsedCourses: {
    courseId: string;
    enrolled: number;
    requireLab: boolean;
    allowedSlotIds: string[];
    line: number;
  }[] = [];

  if (uploads[0]) {
    const file = uploads[0];
    const { records, syntaxIssues } = parseCsvPhysical(file.text);
    for (const syn of syntaxIssues) {
      push({
        slot: 0,
        fileName: file.name,
        severity: "error",
        line: syn.line,
        code: "BAD_CSV",
        message: syn.message,
      });
    }
    if (!records.length) {
      push({
        slot: 0,
        fileName: file.name,
        severity: "error",
        line: 1,
        code: "EMPTY_CSV",
        message: "Tệp CSV môn thi / đăng ký đang trống.",
      });
    } else {
      const header = records[0];
      const mappedKeys: string[] = [];
      let headerValid = true;

      header.cells.forEach((label, idx) => {
        const mapped = COURSE_ALIASES[colKey(label)];
        if (!mapped) {
          headerValid = false;
          push({
            slot: 0,
            fileName: file.name,
            severity: "error",
            line: header.line,
            column: label || `Cột ${idx + 1}`,
            code: "UNKNOWN_HEADER",
            message: `Không nhận ra cột "${label || idx + 1}". Kiểm tra lại tiêu đề CSV.`,
          });
        } else if (mappedKeys.includes(mapped)) {
          headerValid = false;
          push({
            slot: 0,
            fileName: file.name,
            severity: "error",
            line: header.line,
            column: label,
            code: "DUPLICATE_HEADER",
            message: `Trùng cột dữ liệu "${label}".`,
          });
        } else {
          mappedKeys.push(mapped);
        }
      });

      const hasCourse = mappedKeys.includes("courseId");
      const hasName = mappedKeys.includes("name");
      const hasEnrolled = mappedKeys.includes("enrolled");
      const hasStudent = mappedKeys.includes("studentId");

      if (!hasCourse || !hasName || (!hasEnrolled && !hasStudent)) {
        headerValid = false;
        push({
          slot: 0,
          fileName: file.name,
          severity: "error",
          line: header.line,
          code: "MISSING_HEADER",
          message:
            "Tiêu đề cần đủ ma_mon, ten_mon và ít nhất một trong hai cột so_sv hoặc ma_sv.",
        });
      }

      const dataRows = records.slice(1);
      summaries[0]!.rowCount = dataRows.length;
      if (!dataRows.length) {
        push({
          slot: 0,
          fileName: file.name,
          severity: "error",
          line: header.line,
          code: "EMPTY_CSV",
          message: "Tệp CSV chỉ có dòng tiêu đề, chưa có môn thi nào.",
        });
      }

      if (headerValid && dataRows.length > 0) {
        interface AggCourse {
          line: number;
          name: string;
          lecturer: string;
          enrolled: number;
          requireLab: boolean;
          durationMinutes: number | null;
          allowedSlotIds: string[];
          conflictIds: string[];
          vertex: number | null;
          rosters: Map<string, number>;
        }
        const courses = new Map<string, AggCourse>();
        const vertexOwners = new Map<number, string>();

        for (const rec of dataRows) {
          if (rec.cells.length !== mappedKeys.length) {
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              code: "COLUMN_COUNT",
              message: `Dòng có ${rec.cells.length} cột nhưng tiêu đề có ${mappedKeys.length} cột.`,
            });
            continue;
          }
          const row = Object.fromEntries(
            mappedKeys.map((k, idx) => [k, rec.cells[idx]]),
          );
          const cid = row.courseId ?? "";
          let rowOk = true;

          if (!code.test(cid)) {
            rowOk = false;
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ma_mon",
              code: "INVALID_ID",
              message: `Mã môn "${cid || "(trống)"}" không hợp lệ (bắt đầu bằng chữ không dấu hoặc số, tối đa 64 ký tự).`,
            });
          }

          const cname = (row.name ?? "").trim();
          if (!cname || cname.length > 160) {
            rowOk = false;
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ten_mon",
              code: "INVALID_NAME",
              message: "Tên môn phải có từ 1 đến 160 ký tự.",
            });
          }

          const lecturer = (row.lecturer ?? "")
            .normalize("NFC")
            .trim()
            .replace(/\s+/g, " ");
          if (lecturer.length > 160) {
            rowOk = false;
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "giang_vien",
              code: "INVALID_LECTURER",
              message: "Tên giảng viên vượt quá 160 ký tự.",
            });
          }

          let size: number | null = 0;
          if (hasEnrolled) {
            size = parseAsciiInt(row.enrolled ?? "", 1, 1_000_000);
            if (size === null) {
              rowOk = false;
              push({
                slot: 0,
                fileName: file.name,
                severity: "error",
                line: rec.line,
                column: "so_sv",
                code: "INVALID_ENROLLED",
                message: `Sĩ số "${row.enrolled || "(trống)"}" của môn ${cid || "?"} phải là số nguyên từ 1 đến 1.000.000.`,
              });
            }
          }

          const labRaw = (row.requireLab ?? "").toLowerCase();
          if (!["", "0", "1", "true", "false"].includes(labRaw)) {
            rowOk = false;
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "phong_may",
              code: "INVALID_LAB",
              message: `Cột phong_may "${row.requireLab}" chỉ nhận 0 hoặc 1.`,
            });
          }

          let duration: number | null = null;
          if (row.durationMinutes) {
            duration = parseAsciiInt(row.durationMinutes, 1, 600);
            if (duration === null) {
              rowOk = false;
              push({
                slot: 0,
                fileName: file.name,
                severity: "error",
                line: rec.line,
                column: "thoi_luong",
                code: "INVALID_DURATION",
                message: `Thời lượng "${row.durationMinutes}" phải từ 1 đến 600 phút.`,
              });
            }
          }

          const allowedCheck = checkPipeCodes(
            row.allowedSlotIds ?? "",
            "Mã ca cho phép",
          );
          if (allowedCheck.error) {
            rowOk = false;
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "ca_cho_phep",
              code: "INVALID_ID",
              message: allowedCheck.error,
              hint: allowedCheck.hint,
            });
          } else if (knownSlotIds.size > 0) {
            for (const sId of allowedCheck.values) {
              if (!knownSlotIds.has(sId)) {
                rowOk = false;
                push({
                  slot: 0,
                  fileName: file.name,
                  severity: "error",
                  line: rec.line,
                  column: "ca_cho_phep",
                  code: "UNKNOWN_SLOT",
                  message: `Ca "${sId}" không có trong danh sách Ca thi (${uploads[1] ? "tệp Ca thi" : "bảng Ca thi hiện tại"}).`,
                });
              }
            }
          }

          const conflictCheck = checkPipeCodes(
            row.conflictIds ?? "",
            "Mã môn xung đột",
          );
          if (conflictCheck.error) {
            rowOk = false;
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "mon_xung_dot",
              code: "INVALID_ID",
              message: conflictCheck.error,
              hint: conflictCheck.hint,
            });
          } else if (cid && conflictCheck.values.includes(cid)) {
            rowOk = false;
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: rec.line,
              column: "mon_xung_dot",
              code: "SELF_CONFLICT",
              message: `Môn "${cid}" không thể khai báo xung đột với chính nó.`,
            });
          }

          let student: string | undefined;
          if (hasStudent) {
            student = row.studentId ?? "";
            if (!code.test(student)) {
              rowOk = false;
              push({
                slot: 0,
                fileName: file.name,
                severity: "error",
                line: rec.line,
                column: "ma_sv",
                code: "INVALID_ID",
                message: `Mã sinh viên "${student || "(trống)"}" không hợp lệ.`,
              });
            }
          }

          let vertex: number | null = null;
          if (row.vertex) {
            vertex = parseAsciiInt(row.vertex, 1, COURSE_LIMIT);
            if (vertex === null) {
              rowOk = false;
              push({
                slot: 0,
                fileName: file.name,
                severity: "error",
                line: rec.line,
                column: "dinh",
                code: "INVALID_VERTEX",
                message: `Số đỉnh "${row.vertex}" phải là số nguyên từ 1 đến 10.000.`,
              });
            }
          }

          if (!rowOk || size === null) continue;

          const sortedAllowed = allowedCheck.values.length
            ? [...allowedCheck.values].sort()
            : [...knownSlotIds].sort();
          const sortedConflicts = [...conflictCheck.values].sort();
          const reqLab = labRaw === "1" || labRaw === "true";

          const existing = courses.get(cid);
          if (existing) {
            if (!student) {
              push({
                slot: 0,
                fileName: file.name,
                severity: "error",
                line: rec.line,
                column: "ma_mon",
                code: "DUPLICATE_ID",
                message: `Trùng mã môn "${cid}" với dòng ${existing.line}.`,
              });
              continue;
            }
            if (existing.rosters.has(student)) {
              push({
                slot: 0,
                fileName: file.name,
                severity: "error",
                line: rec.line,
                column: "ma_sv",
                code: "DUPLICATE_REGISTRATION",
                message: `Sinh viên "${student}" đã đăng ký môn "${cid}" ở dòng ${existing.rosters.get(student)}.`,
              });
              continue;
            }
            if (
              existing.name !== cname ||
              existing.lecturer !== lecturer ||
              existing.enrolled !== size ||
              existing.requireLab !== reqLab ||
              existing.durationMinutes !== duration ||
              existing.vertex !== vertex ||
              existing.allowedSlotIds.join("|") !== sortedAllowed.join("|") ||
              existing.conflictIds.join("|") !== sortedConflicts.join("|")
            ) {
              push({
                slot: 0,
                fileName: file.name,
                severity: "error",
                line: rec.line,
                column: "ma_mon",
                code: "INCONSISTENT_COURSE",
                message: `Thông tin môn "${cid}" ở dòng này không đồng nhất với dòng ${existing.line}.`,
              });
              continue;
            }
            existing.rosters.set(student, rec.line);
          } else {
            if (vertex !== null) {
              if (vertexOwners.has(vertex)) {
                push({
                  slot: 0,
                  fileName: file.name,
                  severity: "error",
                  line: rec.line,
                  column: "dinh",
                  code: "DUPLICATE_VERTEX",
                  message: `Đỉnh ${vertex} đã được gắn cho môn "${vertexOwners.get(vertex)}".`,
                });
              } else {
                vertexOwners.set(vertex, cid);
              }
            }
            const rosters = new Map<string, number>();
            if (student) rosters.set(student, rec.line);
            courses.set(cid, {
              line: rec.line,
              name: cname,
              lecturer,
              enrolled: size,
              requireLab: reqLab,
              durationMinutes: duration,
              allowedSlotIds: sortedAllowed,
              conflictIds: sortedConflicts,
              vertex,
              rosters,
            });
          }
        }

        csvCourseCount = courses.size;

        for (const [cid, c] of courses) {
          if (vertexOwners.size > 0 && (!c.vertex || c.vertex > courses.size)) {
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: c.line,
              column: "dinh",
              code: "MISSING_VERTEX",
              message: `Cột dinh của môn "${cid}" phải đánh số đủ từ 1 đến ${courses.size} hoặc để trống toàn bộ.`,
            });
          }
          if (
            c.rosters.size > 0 &&
            c.enrolled > 0 &&
            c.enrolled !== c.rosters.size
          ) {
            push({
              slot: 0,
              fileName: file.name,
              severity: "error",
              line: c.line,
              column: "so_sv",
              code: "ENROLLMENT_MISMATCH",
              message: `Sĩ số khai báo của môn "${cid}" (${c.enrolled}) không khớp với ${c.rosters.size} mã sinh viên đăng ký.`,
            });
          }
          for (const other of c.conflictIds) {
            if (!courses.has(other)) {
              push({
                slot: 0,
                fileName: file.name,
                severity: "error",
                line: c.line,
                column: "mon_xung_dot",
                code: "UNKNOWN_CONFLICT",
                message: `Môn xung đột "${other}" được khai báo ở môn "${cid}" không tồn tại trong tệp.`,
              });
            }
          }

          parsedCourses.push({
            courseId: cid,
            enrolled: c.rosters.size > 0 ? c.rosters.size : c.enrolled,
            requireLab: c.requireLab,
            allowedSlotIds: c.allowedSlotIds,
            line: c.line,
          });
        }
      }
    }
  }

  // 4. Validate DIMACS Graph (slot 3)
  if (uploads[3]) {
    const file = uploads[3];
    const lines = file.text.replace(/^\uFEFF/, "").split(/\r?\n/);
    let headerLine: number | null = null;
    let nVertices = 0;
    let declaredEdges = 0;
    const seenEdges = new Set<string>();

    lines.forEach((rawLine, idx) => {
      const lineNo = idx + 1;
      const parts = rawLine.trim().split(/\s+/).filter(Boolean);
      if (!parts.length || parts[0] === "c") return;

      if (parts[0] === "p") {
        if (headerLine !== null) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "DUPLICATE_HEADER",
            message: `Chỉ được có duy nhất một dòng khai báo "p" (đã có ở dòng ${headerLine}).`,
          });
          return;
        }
        headerLine = lineNo;
        if (parts.length !== 4 || (parts[1] !== "edge" && parts[1] !== "col")) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "BAD_HEADER",
            message:
              'Dòng khai báo phải có dạng "p edge n m" hoặc "p col n m".',
          });
          return;
        }
        const n = parseAsciiInt(parts[2], 1, COURSE_LIMIT);
        if (n === null) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "BAD_HEADER",
            message: `Số đỉnh "${parts[2]}" không hợp lệ (cần từ 1 đến 10.000).`,
          });
          return;
        }
        nVertices = n;
        const m = parseAsciiInt(parts[3], 0, Math.floor((n * (n - 1)) / 2));
        if (m === null) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "BAD_HEADER",
            message: `Số cạnh "${parts[3]}" không hợp lệ với đồ thị ${n} đỉnh.`,
          });
          return;
        }
        declaredEdges = m;

        if (
          csvCourseCount !== null &&
          csvCourseCount > 0 &&
          csvCourseCount !== n
        ) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "VERTEX_COUNT",
            message: `Đồ thị khai báo ${n} đỉnh nhưng tệp CSV có ${csvCourseCount} môn thi. Số đỉnh phải khớp số môn.`,
          });
        }
        return;
      }

      if (headerLine === null) {
        push({
          slot: 3,
          fileName: file.name,
          severity: "error",
          line: lineNo,
          code: "MISSING_HEADER",
          message:
            'Cần đặt dòng "p edge n m" hoặc "p col n m" trước danh sách các cạnh.',
        });
        return;
      }

      if (parts.length !== 3 || parts[0] !== "e") {
        push({
          slot: 3,
          fileName: file.name,
          severity: "error",
          line: lineNo,
          code: "INVALID_EDGE",
          message: `Cú pháp dòng cạnh "${rawLine.trim()}" không hợp lệ. Mỗi cạnh phải có dạng "e u v".`,
        });
        return;
      }

      if (nVertices > 0) {
        const u = parseAsciiInt(parts[1], 1, nVertices);
        const v = parseAsciiInt(parts[2], 1, nVertices);
        if (u === null || v === null) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "INVALID_EDGE",
            message: `Hai đỉnh "${parts[1]}", "${parts[2]}" phải là số nguyên từ 1 đến ${nVertices}.`,
          });
          return;
        }
        if (u === v) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "SELF_CONFLICT",
            message: `Cạnh khuyên "e ${u} ${v}" không hợp lệ (môn không thể xung đột với chính nó).`,
          });
          return;
        }
        const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
        if (seenEdges.has(key)) {
          push({
            slot: 3,
            fileName: file.name,
            severity: "error",
            line: lineNo,
            code: "DUPLICATE_EDGE",
            message: `Cạnh giữa đỉnh ${Math.min(u, v)} và ${Math.max(u, v)} bị khai báo trùng.`,
          });
          return;
        }
        seenEdges.add(key);
      }
    });

    summaries[3]!.rowCount = seenEdges.size;

    if (headerLine === null) {
      push({
        slot: 3,
        fileName: file.name,
        severity: "error",
        line: 1,
        code: "MISSING_HEADER",
        message: 'Thiếu dòng khai báo "p edge n m" hoặc "p col n m".',
      });
    } else if (nVertices > 0 && seenEdges.size !== declaredEdges) {
      push({
        slot: 3,
        fileName: file.name,
        severity: "error",
        line: headerLine,
        code: "EDGE_COUNT",
        message: `Dòng ${headerLine} khai báo ${declaredEdges} cạnh nhưng thực tế đọc được ${seenEdges.size} cạnh hợp lệ.`,
      });
    }

    if (!uploads[0] && headerLine !== null) {
      push({
        slot: 3,
        fileName: file.name,
        severity: "warning",
        line: headerLine,
        code: "DIMACS_WITHOUT_CSV",
        message: `Đồ thị ${nVertices} đỉnh chưa kèm CSV môn thi: sau khi nhập sẽ tạo nháp M1..M${nVertices} chưa có sĩ số.`,
      });
    }
  }

  // 5. Cross-file feasibility warnings on staged courses vs rooms/slots
  if (
    parsedCourses.length > 0 &&
    parsedRooms.length > 0 &&
    parsedSlots.length > 0
  ) {
    const hasLabRoom = parsedRooms.some((r) => r.lab);
    for (const c of parsedCourses) {
      if (c.requireLab && !hasLabRoom && uploads[0]) {
        push({
          slot: 0,
          fileName: uploads[0].name,
          severity: "warning",
          line: c.line,
          column: "phong_may",
          code: "NO_LAB_ROOM",
          message: `Môn "${c.courseId}" yêu cầu phòng máy nhưng danh sách Phòng thi chưa có phòng máy nào.`,
        });
      }
    }
  }

  let errorCount = 0;
  let warningCount = 0;
  for (const sum of summaries) {
    if (!sum) continue;
    sum.errorCount = sum.issues.filter((i) => i.severity === "error").length;
    sum.warningCount = sum.issues.filter(
      (i) => i.severity === "warning",
    ).length;
    errorCount += sum.errorCount;
    warningCount += sum.warningCount;
  }

  return { summaries, issues: allIssues, errorCount, warningCount };
}

export function inspectDraft(draft: Draft): DraftHealthReport {
  const issues: DraftIssue[] = [];
  const byView: Record<EditorView, { errors: number; warnings: number }> = {
    courses: { errors: 0, warnings: 0 },
    slots: { errors: 0, warnings: 0 },
    rooms: { errors: 0, warnings: 0 },
  };
  const cellMap = new Map<string, DraftIssue>();
  const rowMap = new Map<string, DraftIssue[]>();

  const add = (issue: Omit<DraftIssue, "id">) => {
    const full: DraftIssue = {
      ...issue,
      id: `${issue.view}:${issue.row ?? "all"}:${issue.field ?? "row"}:${issues.length}`,
    };
    issues.push(full);
    if (full.severity === "error") byView[full.view].errors++;
    else byView[full.view].warnings++;

    if (full.row !== undefined) {
      const rKey = `${full.view}:${full.row}`;
      const list = rowMap.get(rKey) ?? [];
      list.push(full);
      rowMap.set(rKey, list);

      if (full.field) {
        const cKey = `${full.view}:${full.row}:${full.field}`;
        const prev = cellMap.get(cKey);
        if (
          !prev ||
          (prev.severity === "warning" && full.severity === "error")
        ) {
          cellMap.set(cKey, full);
        }
      }
    }
  };

  const staffPerRoom = draft.invigilatorsPerRoom;
  if (!Number.isInteger(staffPerRoom) || staffPerRoom < 1) {
    add({
      severity: "error",
      view: "rooms",
      title: "Giám thị / phòng không hợp lệ",
      message: "Số giám thị mỗi phòng phải là số nguyên dương (từ 1 trở lên).",
    });
  }

  // 1. Inspect Slots
  const validSlotIds = new Set<string>();
  const slotMeta = new Map<
    string,
    { date: string; invigilators: number; maxRooms: number }
  >();
  const dateRows = new Map<string, { time: string; row: number }[]>();
  const seenSlotIds = new Map<string, number>();

  if (!draft.slots.length) {
    add({
      severity: "error",
      view: "slots",
      title: "Chưa có ca thi",
      message: "Hãy thêm ít nhất 2 ca thi trong cùng một ngày.",
    });
  }

  draft.slots.forEach((s: SlotRow, i: number) => {
    const sid = s.slotId.trim();
    const date = iso(s.date.trim());
    const time = s.time.trim();

    if (!code.test(sid)) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "slotId",
        title: `Ca thi dòng ${i + 1} · Mã ca sai`,
        message:
          "Mã ca phải gồm 1–64 ký tự chữ không dấu, số, dấu chấm hoặc gạch ngang/dưới.",
      });
    } else if (seenSlotIds.has(sid)) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "slotId",
        title: `Ca thi dòng ${i + 1} · Trùng mã ca`,
        message: `Mã ca "${sid}" đã xuất hiện ở dòng ${seenSlotIds.get(sid)! + 1}.`,
      });
    } else {
      seenSlotIds.set(sid, i);
      validSlotIds.add(sid);
    }

    if (!date) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "date",
        title: `Ca thi dòng ${i + 1} · Ngày thi không hợp lệ`,
        message: "Nhập ngày hợp lệ theo dạng dd/mm/yyyy (ví dụ 15/06/2027).",
      });
    }

    if (!TIME_RE.test(time)) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "time",
        title: `Ca thi dòng ${i + 1} · Giờ bắt đầu sai`,
        message:
          "Nhập giờ theo định dạng 24 giờ HH:MM (ví dụ 07:30 hoặc 13:30).",
      });
    }

    if (date && TIME_RE.test(time)) {
      const list = dateRows.get(date) ?? [];
      const dup = list.find((x) => x.time === time);
      if (dup) {
        add({
          severity: "error",
          view: "slots",
          row: i,
          field: "time",
          title: `Ca thi dòng ${i + 1} · Trùng ngày và giờ`,
          message: `Thời điểm ${s.date.trim()} · ${time} bị trùng với dòng ${dup.row + 1}.`,
        });
      } else {
        list.push({ time, row: i });
        dateRows.set(date, list);
      }
    }

    const inv = parseAsciiInt(s.invigilators, 0, 1_000_000);
    if (inv === null) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "invigilators",
        title: `Ca thi dòng ${i + 1} · Giám thị không hợp lệ`,
        message: "Số giám thị phải là số nguyên không âm.",
      });
    } else if (
      Number.isInteger(staffPerRoom) &&
      staffPerRoom >= 1 &&
      inv < staffPerRoom
    ) {
      add({
        severity: "warning",
        view: "slots",
        row: i,
        field: "invigilators",
        title: `Ca thi dòng ${i + 1} · Thiếu giám thị mở phòng`,
        message: `Ca có ${inv} giám thị nhưng cần ${staffPerRoom} giám thị/phòng nên ca này sẽ mở được 0 phòng.`,
      });
    }

    const maxR = parseAsciiInt(s.maxRooms, 1, 1_000_000);
    if (maxR === null) {
      add({
        severity: "error",
        view: "slots",
        row: i,
        field: "maxRooms",
        title: `Ca thi dòng ${i + 1} · Phòng tối đa không hợp lệ`,
        message: "Giới hạn số phòng mỗi ca phải là số nguyên từ 1 trở lên.",
      });
    }

    if (code.test(sid) && date && inv !== null && maxR !== null) {
      slotMeta.set(sid, { date, invigilators: inv, maxRooms: maxR });
    }
  });

  for (const [date, list] of dateRows) {
    if (list.length < 2) {
      add({
        severity: "error",
        view: "slots",
        row: list[0].row,
        field: "date",
        title: `Ngày ${dmy(date)} chưa đủ ca`,
        message: `Ngày ${dmy(date)} mới có 1 ca. Mỗi ngày thi cần từ 2 đến 6 ca.`,
      });
    } else if (list.length > 6) {
      add({
        severity: "error",
        view: "slots",
        row: list[6].row,
        field: "date",
        title: `Ngày ${dmy(date)} vượt quá 6 ca`,
        message: `Ngày ${dmy(date)} đang có ${list.length} ca (tối đa 6 ca mỗi ngày).`,
      });
    }
  }

  // 2. Inspect Rooms
  const seenRoomIds = new Map<string, number>();
  const validRooms: {
    roomId: string;
    capacity: number;
    lab: boolean;
    available: Set<string>;
  }[] = [];

  if (!draft.rooms.length) {
    add({
      severity: "error",
      view: "rooms",
      title: "Chưa có phòng thi",
      message: "Hãy thêm ít nhất một phòng thi vào bảng Phòng thi.",
    });
  }

  draft.rooms.forEach((r: RoomRow, i: number) => {
    const rid = r.roomId.trim();
    const building = r.building.trim();
    const availList = splitCodes(r.availableSlotIds);

    if (!code.test(rid)) {
      add({
        severity: "error",
        view: "rooms",
        row: i,
        field: "roomId",
        title: `Phòng thi dòng ${i + 1} · Mã phòng sai`,
        message:
          "Mã phòng cần bắt đầu bằng chữ không dấu hoặc số, tối đa 64 ký tự.",
      });
    } else if (seenRoomIds.has(rid)) {
      add({
        severity: "error",
        view: "rooms",
        row: i,
        field: "roomId",
        title: `Phòng thi dòng ${i + 1} · Trùng mã phòng`,
        message: `Mã phòng "${rid}" đã có ở dòng ${seenRoomIds.get(rid)! + 1}.`,
      });
    } else {
      seenRoomIds.set(rid, i);
    }

    if (!building || building.length > 160) {
      add({
        severity: "error",
        view: "rooms",
        row: i,
        field: "building",
        title: `Phòng thi dòng ${i + 1} · Thiếu tòa nhà`,
        message: "Nhập tên tòa nhà từ 1 đến 160 ký tự.",
      });
    }

    const cap = parseAsciiInt(r.capacity, 1, 1_000_000);
    if (cap === null) {
      add({
        severity: "error",
        view: "rooms",
        row: i,
        field: "capacity",
        title: `Phòng thi dòng ${i + 1} · Số chỗ không hợp lệ`,
        message: "Sức chứa phòng phải là số nguyên dương (từ 1 trở lên).",
      });
    }

    let slotsOk = true;
    const seenAvail = new Set<string>();
    for (const sId of availList) {
      if (
        !code.test(sId) ||
        (validSlotIds.size > 0 && !validSlotIds.has(sId))
      ) {
        slotsOk = false;
        add({
          severity: "error",
          view: "rooms",
          row: i,
          field: "availableSlotIds",
          title: `Phòng thi dòng ${i + 1} · Mã ca mở phòng không tồn tại`,
          message: `Ca "${sId}" chưa có trong bảng Ca thi.`,
        });
        break;
      }
      if (seenAvail.has(sId)) {
        slotsOk = false;
        add({
          severity: "error",
          view: "rooms",
          row: i,
          field: "availableSlotIds",
          title: `Phòng thi dòng ${i + 1} · Trùng mã ca`,
          message: `Ca "${sId}" bị lặp lại trong cột Ca mở phòng.`,
        });
        break;
      }
      seenAvail.add(sId);
    }

    if (code.test(rid) && building && cap !== null && slotsOk) {
      validRooms.push({
        roomId: rid,
        capacity: cap,
        lab: r.lab,
        available: availList.length
          ? new Set(availList)
          : new Set(validSlotIds),
      });
    }
  });

  // Precompute per-slot capacity bounds (matching Python rooms/capacity.py)
  const effStaff =
    Number.isInteger(staffPerRoom) && staffPerRoom >= 1 ? staffPerRoom : 1;
  const slotCapacity = new Map<
    string,
    {
      roomLimit: number;
      allSeats: number;
      labSeats: number;
      singleMax: number;
      singleLabMax: number;
    }
  >();
  let maxSlotSeats = 0;
  let maxLabSlotSeats = 0;

  for (const [sid, meta] of slotMeta) {
    const openRooms = validRooms
      .filter((r) => r.available.has(sid))
      .sort((a, b) => b.capacity - a.capacity);
    const openLabs = openRooms.filter((r) => r.lab);
    const roomLimit = Math.min(
      meta.maxRooms,
      Math.floor(meta.invigilators / effStaff),
      openRooms.length,
    );
    const labLimit = Math.min(roomLimit, openLabs.length);
    const allSeats = openRooms
      .slice(0, roomLimit)
      .reduce((sum, r) => sum + r.capacity, 0);
    const labSeats = openLabs
      .slice(0, labLimit)
      .reduce((sum, r) => sum + r.capacity, 0);
    const singleMax = roomLimit > 0 && openRooms[0] ? openRooms[0].capacity : 0;
    const singleLabMax = labLimit > 0 && openLabs[0] ? openLabs[0].capacity : 0;

    slotCapacity.set(sid, {
      roomLimit,
      allSeats,
      labSeats,
      singleMax,
      singleLabMax,
    });
    if (allSeats > maxSlotSeats) maxSlotSeats = allSeats;
    if (labSeats > maxLabSlotSeats) maxLabSlotSeats = labSeats;
  }

  // 3. Inspect Courses
  const seenCourseIds = new Map<string, number>();
  interface ParsedDraftCourse {
    row: number;
    courseId: string;
    enrolled: number;
    lecturerKey: string;
    requireLab: boolean;
    allowed: string[];
    conflicts: string[];
    students: string[];
  }
  const parsedCourses: ParsedDraftCourse[] = [];

  if (!draft.courses.length) {
    add({
      severity: "error",
      view: "courses",
      title: "Chưa có môn thi",
      message:
        "Thêm ít nhất một môn thi vào bảng hoặc nạp từ tệp CSV / dữ liệu mẫu.",
    });
  }

  draft.courses.forEach((c: CourseRow, i: number) => {
    const cid = c.courseId.trim();
    const cname = c.name.trim();
    const lecturer = c.lecturer.normalize("NFC").trim().replace(/\s+/g, " ");

    let idOk = true;
    if (!code.test(cid)) {
      idOk = false;
      add({
        severity: "error",
        view: "courses",
        row: i,
        field: "courseId",
        title: `Môn thi dòng ${i + 1} · Mã môn chưa hợp lệ`,
        message:
          "Mã môn phải bắt đầu bằng chữ không dấu hoặc số (tối đa 64 ký tự).",
      });
    } else if (seenCourseIds.has(cid)) {
      idOk = false;
      add({
        severity: "error",
        view: "courses",
        row: i,
        field: "courseId",
        title: `Môn thi dòng ${i + 1} · Trùng mã môn`,
        message: `Mã môn "${cid}" đã có ở dòng ${seenCourseIds.get(cid)! + 1}.`,
      });
    } else {
      seenCourseIds.set(cid, i);
    }

    if (!cname || cname.length > 160) {
      add({
        severity: "error",
        view: "courses",
        row: i,
        field: "name",
        title: `Môn thi dòng ${i + 1} · Thiếu tên môn`,
        message: "Tên môn phải có từ 1 đến 160 ký tự.",
      });
    }

    if (lecturer.length > 160) {
      add({
        severity: "error",
        view: "courses",
        row: i,
        field: "lecturer",
        title: `Môn thi dòng ${i + 1} · Tên giảng viên quá dài`,
        message: "Tên giảng viên tối đa 160 ký tự.",
      });
    }

    const size = parseAsciiInt(c.enrolled, 1, 1_000_000);
    if (size === null) {
      add({
        severity: "error",
        view: "courses",
        row: i,
        field: "enrolled",
        title: `Môn thi dòng ${i + 1} · Sĩ số chưa hợp lệ`,
        message: "Nhập sĩ số là số nguyên từ 1 đến 1.000.000.",
      });
    }

    if (c.durationMinutes.trim()) {
      const dur = parseAsciiInt(c.durationMinutes, 1, 600);
      if (dur === null) {
        add({
          severity: "error",
          view: "courses",
          row: i,
          field: "durationMinutes",
          title: `Môn thi dòng ${i + 1} · Số phút không hợp lệ`,
          message: "Thời lượng thi phải nằm trong khoảng 1 đến 600 phút.",
        });
      }
    }

    const allowedRaw = splitCodes(c.allowedSlotIds);
    let allowedOk = true;
    const seenAllowed = new Set<string>();
    for (const sId of allowedRaw) {
      if (
        !code.test(sId) ||
        (validSlotIds.size > 0 && !validSlotIds.has(sId))
      ) {
        allowedOk = false;
        add({
          severity: "error",
          view: "courses",
          row: i,
          field: "allowedSlotIds",
          title: `Môn thi dòng ${i + 1} · Ca cho phép không tồn tại`,
          message: `Mã ca "${sId}" chưa có trong bảng Ca thi.`,
        });
        break;
      }
      if (seenAllowed.has(sId)) {
        allowedOk = false;
        add({
          severity: "error",
          view: "courses",
          row: i,
          field: "allowedSlotIds",
          title: `Môn thi dòng ${i + 1} · Trùng mã ca cho phép`,
          message: `Mã ca "${sId}" bị nhập lặp lại.`,
        });
        break;
      }
      seenAllowed.add(sId);
    }

    const conflictRaw = splitCodes(c.conflictIds);
    const seenConf = new Set<string>();
    for (const other of conflictRaw) {
      if (!code.test(other)) {
        add({
          severity: "error",
          view: "courses",
          row: i,
          field: "conflictIds",
          title: `Môn thi dòng ${i + 1} · Mã môn xung đột không hợp lệ`,
          message: `Mã "${other}" chứa ký tự không hợp lệ.`,
        });
        break;
      }
      if (idOk && other === cid) {
        add({
          severity: "error",
          view: "courses",
          row: i,
          field: "conflictIds",
          title: `Môn thi dòng ${i + 1} · Tự xung đột`,
          message: `Môn "${cid}" không thể xung đột với chính nó.`,
        });
        break;
      }
      if (seenConf.has(other)) {
        add({
          severity: "error",
          view: "courses",
          row: i,
          field: "conflictIds",
          title: `Môn thi dòng ${i + 1} · Trùng mã môn xung đột`,
          message: `Mã môn "${other}" bị nhập lặp lại.`,
        });
        break;
      }
      seenConf.add(other);
    }

    const studentsRaw = splitCodes(c.studentIds);
    let studentsOk = true;
    const seenStu = new Set<string>();
    for (const stu of studentsRaw) {
      if (!code.test(stu)) {
        studentsOk = false;
        add({
          severity: "error",
          view: "courses",
          row: i,
          title: `Môn thi dòng ${i + 1} · Mã sinh viên không hợp lệ`,
          message: `Mã sinh viên "${stu}" trong danh sách F4 không hợp lệ.`,
        });
        break;
      }
      if (seenStu.has(stu)) {
        studentsOk = false;
        add({
          severity: "error",
          view: "courses",
          row: i,
          title: `Môn thi dòng ${i + 1} · Trùng mã sinh viên`,
          message: `Mã sinh viên "${stu}" bị lặp trong danh sách sinh viên của môn.`,
        });
        break;
      }
      seenStu.add(stu);
    }

    if (
      studentsOk &&
      studentsRaw.length > 0 &&
      size !== null &&
      studentsRaw.length !== size
    ) {
      add({
        severity: "error",
        view: "courses",
        row: i,
        field: "enrolled",
        title: `Môn thi dòng ${i + 1} · Lệch sĩ số & danh sách sinh viên`,
        message: `Đang có ${studentsRaw.length} mã sinh viên (F4) nhưng cột Sĩ số là ${size}. Hãy đồng bộ hai số này hoặc xóa trống danh sách mã.`,
      });
    }

    if (idOk && size !== null && allowedOk) {
      parsedCourses.push({
        row: i,
        courseId: cid,
        enrolled: size,
        lecturerKey: lecturer ? plain(lecturer) : "",
        requireLab: c.requireLab,
        allowed: allowedRaw.length ? allowedRaw : [...validSlotIds],
        conflicts: [...seenConf],
        students: studentsOk ? studentsRaw : [],
      });
    }
  });

  // Cross-reference conflictIds & build conflict graph
  const courseById = new Map(parsedCourses.map((c) => [c.courseId, c]));
  const adj = new Map<string, Set<string>>();
  for (const c of parsedCourses) adj.set(c.courseId, new Set());

  const link = (a: string, b: string) => {
    if (a !== b && adj.has(a) && adj.has(b)) {
      adj.get(a)!.add(b);
      adj.get(b)!.add(a);
    }
  };

  for (const c of parsedCourses) {
    for (const other of c.conflicts) {
      if (!courseById.has(other)) {
        if (!seenCourseIds.has(other)) {
          add({
            severity: "error",
            view: "courses",
            row: c.row,
            field: "conflictIds",
            title: `Môn thi dòng ${c.row + 1} · Không tìm thấy môn xung đột`,
            message: `Mã môn xung đột "${other}" không có trong bảng Môn thi.`,
          });
        }
      } else {
        link(c.courseId, other);
      }
    }
  }

  // Student-shared & lecturer-shared conflict edges
  const studentCourses = new Map<string, string[]>();
  const lecturerCourses = new Map<string, string[]>();
  for (const c of parsedCourses) {
    for (const stu of c.students) {
      const list = studentCourses.get(stu) ?? [];
      for (const prev of list) link(prev, c.courseId);
      list.push(c.courseId);
      studentCourses.set(stu, list);
    }
    if (c.lecturerKey) {
      const list = lecturerCourses.get(c.lecturerKey) ?? [];
      for (const prev of list) link(prev, c.courseId);
      list.push(c.courseId);
      lecturerCourses.set(c.lecturerKey, list);
    }
  }

  // Capacity & Fixed-slot feasibility checks (when slots & rooms are valid)
  if (slotCapacity.size > 0 && validRooms.length > 0) {
    const fixedBySlot = new Map<string, ParsedDraftCourse[]>();
    const hasAnyLab = validRooms.some((r) => r.lab);

    for (const c of parsedCourses) {
      if (c.requireLab && !hasAnyLab) {
        add({
          severity: "error",
          view: "courses",
          row: c.row,
          field: "requireLab",
          title: `Môn "${c.courseId}" thiếu phòng máy`,
          message: `Môn yêu cầu phòng máy nhưng bảng Phòng thi chưa có phòng nào đánh dấu Phòng máy.`,
        });
      } else {
        const domainCaps = c.allowed
          .map((sid) => slotCapacity.get(sid))
          .filter((x): x is NonNullable<typeof x> => Boolean(x));

        if (domainCaps.length > 0) {
          const bestSeats = Math.max(
            ...domainCaps.map((cap) =>
              c.requireLab ? cap.labSeats : cap.allSeats,
            ),
          );
          if (c.enrolled > bestSeats) {
            add({
              severity: "error",
              view: "courses",
              row: c.row,
              field: "enrolled",
              title: `Môn "${c.courseId}" vượt sức chứa phòng/ca`,
              message: `Sĩ số ${c.enrolled} vượt tổng số ghế khả dụng tối đa (${bestSeats} chỗ) trong các ca cho phép (tính theo giới hạn phòng và giám thị).`,
            });
          } else {
            const bestSingle = Math.max(
              ...domainCaps.map((cap) =>
                c.requireLab ? cap.singleLabMax : cap.singleMax,
              ),
            );
            if (c.enrolled > bestSingle && bestSingle > 0) {
              add({
                severity: "warning",
                view: "courses",
                row: c.row,
                field: "enrolled",
                title: `Môn "${c.courseId}" sẽ cần ghép nhiều phòng`,
                message: `Sĩ số ${c.enrolled} lớn hơn phòng đơn lớn nhất (${bestSingle} chỗ) nên bộ giải sẽ tự động tách sang từ 2 phòng trở lên.`,
              });
            }
          }
        }
      }

      if (c.allowed.length === 1) {
        const onlySlot = c.allowed[0];
        const prevFixed = fixedBySlot.get(onlySlot) ?? [];
        for (const other of prevFixed) {
          if (adj.get(c.courseId)?.has(other.courseId)) {
            add({
              severity: "error",
              view: "courses",
              row: c.row,
              field: "allowedSlotIds",
              title: `Xung đột ca cố định (${onlySlot})`,
              message: `Môn "${c.courseId}" và "${other.courseId}" xung đột với nhau nhưng cùng bị khóa cố định vào duy nhất ca ${onlySlot}.`,
            });
          }
        }
        prevFixed.push(c);
        fixedBySlot.set(onlySlot, prevFixed);
      }
    }

    // Global resource bound check (matching Python graph/bounds.py)
    if (parsedCourses.length > 0) {
      let totalCapacityAllSlots = 0;
      let totalRoomOpenings = 0;
      for (const cap of slotCapacity.values()) {
        totalCapacityAllSlots += cap.allSeats;
        totalRoomOpenings += cap.roomLimit;
      }
      const totalEnrolled = parsedCourses.reduce((s, c) => s + c.enrolled, 0);
      if (totalEnrolled > totalCapacityAllSlots) {
        add({
          severity: "error",
          view: "rooms",
          title: "Toàn kỳ thiếu tổng số ghế khả dụng",
          message: `Tổng lượt dự thi (${totalEnrolled}) lớn hơn tổng số ghế tối đa mở được trên mọi ca (${totalCapacityAllSlots}). Hãy thêm ca thi, phòng thi hoặc giám thị.`,
        });
      } else if (parsedCourses.length > totalRoomOpenings) {
        add({
          severity: "error",
          view: "slots",
          title: "Toàn kỳ không đủ lượt mở phòng",
          message: `Có ${parsedCourses.length} môn thi nhưng toàn kỳ chỉ mở được tối đa ${totalRoomOpenings} lượt phòng. Hãy tăng giới hạn phòng hoặc giám thị mỗi ca.`,
        });
      }

      // Greedy clique domain bound check (matching Python graph/bounds.py)
      const ordered = [...parsedCourses].sort(
        (a, b) => a.allowed.length - b.allowed.length,
      );
      let reportedClique = false;
      for (const start of ordered) {
        if (reportedClique) break;
        const clique = [start];
        const union = new Set(start.allowed);
        let candidates = new Set(adj.get(start.courseId) ?? []);
        while (candidates.size > 0) {
          if (union.size >= clique.length + candidates.size) break;
          let best: ParsedDraftCourse | null = null;
          for (const cid of candidates) {
            const item = courseById.get(cid);
            if (!item) continue;
            if (
              !best ||
              item.allowed.length < best.allowed.length ||
              (item.allowed.length === best.allowed.length &&
                (adj.get(item.courseId)?.size ?? 0) >
                  (adj.get(best.courseId)?.size ?? 0))
            ) {
              best = item;
            }
          }
          if (!best) break;
          clique.push(best);
          for (const s of best.allowed) union.add(s);
          if (union.size < clique.length) {
            reportedClique = true;
            add({
              severity: "error",
              view: "courses",
              row: start.row,
              field: "allowedSlotIds",
              title: `Nhóm ${clique.length} môn xung đột thiếu ca cho phép`,
              message: `Các môn (${clique.map((x) => x.courseId).join(", ")}) đôi một xung đột nhưng chỉ cho phép tổng cộng ${union.size} ca (${[...union].join(", ")}).`,
            });
            break;
          }
          const nextNeighbors = adj.get(best.courseId) ?? new Set<string>();
          candidates = new Set(
            [...candidates].filter((id) => nextNeighbors.has(id)),
          );
        }
      }
    }
  }

  let conflictEdges = 0;
  for (const neighbors of adj.values()) conflictEdges += neighbors.size;
  conflictEdges = Math.floor(conflictEdges / 2);

  const totalSeats = parsedCourses.reduce((s, c) => s + c.enrolled, 0);
  const maxCourseSeats = parsedCourses.reduce(
    (m, c) => Math.max(m, c.enrolled),
    0,
  );

  const errorCount =
    byView.courses.errors + byView.slots.errors + byView.rooms.errors;
  const warningCount =
    byView.courses.warnings + byView.slots.warnings + byView.rooms.warnings;

  return {
    issues,
    errorCount,
    warningCount,
    byView,
    cellMap,
    rowMap,
    stats: {
      totalSeats,
      maxCourseSeats,
      maxSlotSeats,
      maxLabSlotSeats,
      labCourses: parsedCourses.filter((c) => c.requireLab).length,
      labRooms: validRooms.filter((r) => r.lab).length,
      conflictEdges,
    },
  };
}

export interface FilePreviewRow {
  line: number;
  cells: string[];
}

export interface FilePreviewTable {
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

function normalizeDateToken(raw: string): string {
  const s = raw.trim();
  if (iso(s)) return s;
  const isoMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (isoMatch) {
    const candidate = `${isoMatch[3].padStart(2, "0")}/${isoMatch[2].padStart(2, "0")}/${isoMatch[1]}`;
    if (iso(candidate)) return candidate;
  }
  const dmyMatch = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (dmyMatch) {
    const candidate = `${dmyMatch[1].padStart(2, "0")}/${dmyMatch[2].padStart(2, "0")}/${dmyMatch[3]}`;
    if (iso(candidate)) return candidate;
  }
  return s;
}

function normalizeTimeToken(raw: string): string {
  const s = raw.trim();
  if (TIME_RE.test(s)) return s;
  const m = /^(\d{1,2})[:hH.](\d{1,2})$/.exec(s);
  if (m) {
    const hh = m[1].padStart(2, "0");
    const mm = m[2].padStart(2, "0");
    const candidate = `${hh}:${mm}`;
    if (TIME_RE.test(candidate)) return candidate;
  }
  return s;
}

function normalizeLabToken(raw: string): string {
  const s = plain(raw.trim());
  if (!s) return raw.trim();
  if (["1", "true", "co", "yes", "x"].includes(s)) return "1";
  if (["0", "false", "khong", "no"].includes(s)) return "0";
  return raw.trim();
}

function escapeCsvCell(cell: string): string {
  if (/[",\r\n]/.test(cell)) {
    return `"${cell.replace(/"/g, '""')}"`;
  }
  return cell;
}

export function autoFixStagedFile(
  slot: FileSlotIndex,
  raw: string,
): { text: string; fixedCount: number } {
  let fixedCount = 0;

  if (slot === 3) {
    const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
    let pKind = "edge";
    let nVertices = 0;
    let hasHeader = false;
    const comments: string[] = [];
    const edges: [number, number][] = [];
    const seen = new Set<string>();

    for (const line of lines) {
      const parts = line.trim().split(/\s+/).filter(Boolean);
      if (!parts.length) continue;
      if (parts[0] === "c") {
        comments.push(parts.join(" "));
        continue;
      }
      if (parts[0] === "p" && !hasHeader && parts.length >= 3) {
        const n = parseAsciiInt(parts[2], 1, COURSE_LIMIT);
        if (n !== null) {
          hasHeader = true;
          pKind = parts[1] === "col" ? "col" : "edge";
          nVertices = n;
          continue;
        }
      }
      if (parts[0] === "e" && parts.length === 3 && nVertices > 0) {
        const u = parseAsciiInt(parts[1], 1, nVertices);
        const v = parseAsciiInt(parts[2], 1, nVertices);
        if (u !== null && v !== null) {
          if (u === v) {
            fixedCount++;
            continue;
          }
          const a = Math.min(u, v);
          const b = Math.max(u, v);
          const key = `${a}-${b}`;
          if (seen.has(key)) {
            fixedCount++;
            continue;
          }
          seen.add(key);
          edges.push([u, v]);
        }
      }
    }

    if (!hasHeader) {
      const trimmed = lines
        .map((l) => l.trim())
        .filter(Boolean)
        .join("\n");
      if (trimmed !== raw.trim()) fixedCount++;
      return { text: trimmed, fixedCount };
    }

    const rebuilt = [
      ...comments,
      `p ${pKind} ${nVertices} ${edges.length}`,
      ...edges.map(([u, v]) => `e ${u} ${v}`),
    ].join("\n");
    if (rebuilt !== raw.replace(/^\uFEFF/, "").trim()) fixedCount++;
    return { text: rebuilt, fixedCount };
  }

  const { records, syntaxIssues } = parseCsvPhysical(raw);
  if (syntaxIssues.length > 0 || !records.length) {
    return { text: raw, fixedCount: 0 };
  }

  const headerCells = records[0].cells.map((c) => c.trim());
  const keys = headerCells.map(colKey);

  const outRows: string[][] = [headerCells];

  for (const rec of records.slice(1)) {
    const nextCells = rec.cells.map((cell, idx) => {
      let val = cell.trim();
      const k = keys[idx] ?? "";
      const mapped = COURSE_ALIASES[k] ?? k;

      if (k === "ngay_thi") {
        const norm = normalizeDateToken(val);
        if (norm !== val) {
          val = norm;
          fixedCount++;
        }
      } else if (k === "gio_bat_dau") {
        const norm = normalizeTimeToken(val);
        if (norm !== val) {
          val = norm;
          fixedCount++;
        }
      } else if (mapped === "requireLab" || k === "phong_may") {
        const norm = normalizeLabToken(val);
        if (norm !== val) {
          val = norm;
          fixedCount++;
        }
      } else if (
        mapped === "allowedSlotIds" ||
        mapped === "conflictIds" ||
        k === "ca_mo_phong"
      ) {
        if (val) {
          const unique = [...new Set(splitCodes(val.replace(/\|/g, " ")))];
          const joined = unique.join("|");
          if (joined !== val) {
            val = joined;
            fixedCount++;
          }
        }
      }
      if (val !== cell) fixedCount++;
      return val;
    });
    outRows.push(nextCells);
  }

  const rebuilt = outRows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
  if (rebuilt !== raw.replace(/^\uFEFF/, "").trim() && fixedCount === 0) {
    fixedCount = 1;
  }
  return { text: rebuilt, fixedCount };
}

export function autoFixDraft(draft: Draft): {
  draft: Draft;
  fixedCount: number;
} {
  let fixedCount = 0;

  const slots = draft.slots.map((s) => {
    const slotId = s.slotId.trim();
    const date = normalizeDateToken(s.date);
    const time = normalizeTimeToken(s.time);
    const invigilators = s.invigilators.trim();
    const maxRooms = s.maxRooms.trim();
    if (
      slotId !== s.slotId ||
      date !== s.date ||
      time !== s.time ||
      invigilators !== s.invigilators ||
      maxRooms !== s.maxRooms
    ) {
      fixedCount++;
    }
    return { slotId, date, time, invigilators, maxRooms };
  });

  const rooms = draft.rooms.map((r) => {
    const roomId = r.roomId.trim();
    const building = r.building.trim().replace(/\s+/g, " ");
    const capacity = r.capacity.trim();
    const availableSlotIds = [...new Set(splitCodes(r.availableSlotIds))].join(
      ", ",
    );
    if (
      roomId !== r.roomId ||
      building !== r.building ||
      capacity !== r.capacity ||
      availableSlotIds !== r.availableSlotIds
    ) {
      fixedCount++;
    }
    return { ...r, roomId, building, capacity, availableSlotIds };
  });

  const courses = draft.courses.map((c) => {
    const courseId = c.courseId.trim();
    const name = c.name.trim().replace(/\s+/g, " ");
    const lecturer = c.lecturer.trim().replace(/\s+/g, " ");
    const durationMinutes = c.durationMinutes.trim();
    const allowedSlotIds = [...new Set(splitCodes(c.allowedSlotIds))].join(
      ", ",
    );
    const conflictList = [...new Set(splitCodes(c.conflictIds))].filter(
      (id) => id !== courseId,
    );
    const conflictIds = conflictList.join(", ");
    const studentList = [...new Set(splitCodes(c.studentIds))];
    const studentIds = studentList.join(", ");
    let enrolled = c.enrolled.trim();
    if (studentList.length > 0 && enrolled !== String(studentList.length)) {
      enrolled = String(studentList.length);
    }
    if (
      courseId !== c.courseId ||
      name !== c.name ||
      lecturer !== c.lecturer ||
      durationMinutes !== c.durationMinutes ||
      allowedSlotIds !== c.allowedSlotIds ||
      conflictIds !== c.conflictIds ||
      studentIds !== c.studentIds ||
      enrolled !== c.enrolled
    ) {
      fixedCount++;
    }
    return {
      ...c,
      courseId,
      name,
      lecturer,
      durationMinutes,
      allowedSlotIds,
      conflictIds,
      studentIds,
      enrolled,
    };
  });

  return {
    draft: { ...draft, slots, rooms, courses },
    fixedCount,
  };
}

export function exportDiagnosticsCsv(
  fileReport: StagedFilesReport | null,
  draftReport: DraftHealthReport,
): string {
  const rows: string[][] = [
    ["Khu vực", "Bảng / Tệp", "Mức độ", "Dòng", "Cột / Trường", "Chi tiết"],
  ];

  if (fileReport) {
    for (const iss of fileReport.issues) {
      rows.push([
        "Tệp chờ nhập",
        iss.fileName,
        iss.severity === "error" ? "Lỗi" : "Lưu ý",
        iss.line !== undefined ? String(iss.line) : "",
        iss.column ?? "",
        iss.message,
      ]);
    }
  }

  const viewNames: Record<EditorView, string> = {
    courses: "Bảng Môn thi",
    slots: "Bảng Ca thi",
    rooms: "Bảng Phòng thi",
  };
  for (const iss of draftReport.issues) {
    rows.push([
      "Bảng dữ liệu",
      viewNames[iss.view],
      iss.severity === "error" ? "Lỗi" : "Lưu ý",
      iss.row !== undefined ? String(iss.row + 1) : "",
      iss.field ?? "",
      `${iss.title} - ${iss.message}`,
    ]);
  }

  return (
    "\uFEFF" +
    rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n") +
    "\r\n"
  );
}
