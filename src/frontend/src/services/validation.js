import { CODE_RE, splitCodes, parseDmyToIso } from "../entities/format.js";
import { state } from "../entities/state.js";

function validateCourseCell(row, idx, field) {
  const val = String(row[field] ?? "").trim();
  if (field === "courseId") {
    if (!val) return "Cần nhập mã môn (VD: MATH101)";
    if (!CODE_RE.test(val)) return "Mã môn dùng chữ không dấu, số, gạch ngang hoặc gạch dưới";
    if (state.courses.some((r, i) => i !== idx && r.courseId.trim() === val)) return `Mã môn ${val} bị trùng`;
  } else if (field === "name") {
    if (!val) return "Cần nhập tên môn thi";
  } else if (field === "enrolled") {
    const n = Number(val);
    if (!/^\d+$/.test(val) || n < 1 || n > 1000000) return "Sĩ số từ 1 đến 1.000.000";
    const sids = splitCodes(row.studentIds);
    if (sids.length > 0 && sids.length !== n) return `Sĩ số (${n}) chưa khớp số mã SV (${sids.length})`;
  } else if (field === "durationMinutes") {
    if (val && (!/^\d+$/.test(val) || Number(val) < 1 || Number(val) > 600)) return "Số phút từ 1 đến 600";
  } else if (field === "allowedSlotIds") {
    const codes = splitCodes(val);
    const slotSet = new Set(state.slots.map((s) => s.slotId.trim()));
    const bad = codes.find((c) => !slotSet.has(c));
    if (bad) return `Chưa có mã ca ${bad} ở bảng Ca thi`;
  }
  return "";
}

function validateSlotCell(row, idx, field) {
  const val = String(row[field] ?? "").trim();
  if (field === "slotId") {
    if (!CODE_RE.test(val)) return "Mã ca dùng chữ không dấu hoặc số (VD: C1)";
    if (state.slots.some((r, i) => i !== idx && r.slotId.trim() === val)) return `Mã ca ${val} bị trùng`;
  } else if (field === "date") {
    if (!parseDmyToIso(val)) return "Nhập đúng ngày/tháng/năm (VD: 21/12/2026)";
  } else if (field === "time") {
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(val)) return "Nhập giờ 24h (VD: 07:30)";
  } else if (field === "invigilators") {
    if (!/^\d+$/.test(val)) return "Nhập số giám thị ≥ 0";
  } else if (field === "maxRooms") {
    if (!/^\d+$/.test(val) || Number(val) < 1) return "Số phòng tối đa ≥ 1";
  }
  return "";
}

function validateRoomCell(row, idx, field) {
  const val = String(row[field] ?? "").trim();
  if (field === "roomId") {
    if (!val) return "Cần nhập mã phòng (VD: A101)";
    if (!CODE_RE.test(val)) return "Mã phòng dùng chữ không dấu hoặc số";
    if (state.rooms.some((r, i) => i !== idx && r.roomId.trim() === val)) return `Mã phòng ${val} bị trùng`;
  } else if (field === "building") {
    if (!val) return "Cần nhập tên tòa nhà (VD: Tòa A)";
  } else if (field === "capacity") {
    if (!/^\d+$/.test(val) || Number(val) < 1) return "Số chỗ ngồi ≥ 1";
  } else if (field === "availableSlotIds") {
    const codes = splitCodes(val);
    const slotSet = new Set(state.slots.map((s) => s.slotId.trim()));
    const bad = codes.find((c) => !slotSet.has(c));
    if (bad) return `Chưa có mã ca ${bad} ở bảng Ca thi`;
  }
  return "";
}

export { validateCourseCell, validateRoomCell, validateSlotCell };
