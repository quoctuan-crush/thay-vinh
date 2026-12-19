import type { CourseRow } from "../../../app/navigation";
import { code, splitCodes, parseAsciiInt } from "../../../utils/format";
import { nameTooLong } from "../../../../../shared/validation/identifiers";
import { lecturerKey } from "../../../../../shared/validation/lecturer";
import { type DraftContext } from "../validation.types";

export function inspectCourses(
  { draft, add }: DraftContext,
  validSlotIds: Set<string>,
) {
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

    if (!cname || nameTooLong(cname)) {
      add({
        severity: "error",
        view: "courses",
        row: i,
        field: "name",
        title: `Môn thi dòng ${i + 1} · Thiếu tên môn`,
        message: "Tên môn phải có từ 1 đến 160 ký tự.",
      });
    }

    if (nameTooLong(lecturer)) {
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
        lecturerKey: lecturerKey(lecturer),
        requireLab: c.requireLab,
        allowed: allowedRaw.length ? allowedRaw : [...validSlotIds],
        conflicts: [...seenConf],
        students: studentsOk ? studentsRaw : [],
      });
    }
  });

  return { parsedCourses, seenCourseIds };
}
