import type { Draft } from "../../../app/navigation";
import { code, splitCodes, parseAsciiInt } from "../../../utils/format";
import { nameTooLong } from "../../../../../shared/validation/identifiers";
import { columnKey as colKey } from "../../../../../shared/validation/csv-fields";
import { type StageContext } from "../validation.types";
import { parseCsvPhysical, checkPipeCodes } from "../csv";

export function inspectRooms(
  { uploads, summaries, push }: StageContext,
  knownSlotIds: Set<string>,
  fallbackDraft: Draft,
) {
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

          if (!row.toa_nha || nameTooLong(row.toa_nha)) {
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

  return { parsedRooms };
}
