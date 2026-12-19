import type { Draft } from "../../../app/navigation";
import { code, dmy, iso, parseAsciiInt } from "../../../utils/format";
import { columnKey as colKey } from "../../../../../shared/validation/csv-fields";
import { type StageContext, TIME_RE } from "../validation.types";
import { parseCsvPhysical } from "../csv";

export function inspectSlots(
  { uploads, summaries, push }: StageContext,
  fallbackDraft: Draft,
) {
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

  return { parsedSlots, knownSlotIds };
}
