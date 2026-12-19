import { code, parseAsciiInt } from "../../../utils/format";
import { nameTooLong } from "../../../../../shared/validation/identifiers";
import { courseField } from "../../../../../shared/validation/csv-fields";
import { COURSE_LIMIT } from "../../../../../shared/constants/limits";
import { type StageContext } from "../validation.types";
import { parseCsvPhysical, checkPipeCodes } from "../csv";

export function inspectCourses(
  { uploads, summaries, push }: StageContext,
  knownSlotIds: Set<string>,
) {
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
        const mapped = courseField(label);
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
          if (!cname || nameTooLong(cname)) {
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
          if (nameTooLong(lecturer)) {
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

  return { parsedCourses, csvCourseCount };
}
