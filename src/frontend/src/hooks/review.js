import { setStatus, toast } from "../components/notifications.js";
import { splitCodes, parseDmyToIso, isoToDmy } from "../entities/format.js";
import { state } from "../entities/state.js";
import { addEmptyCourse, addEmptyRoom } from "./editor.js";
import { renderApp, navigate } from "./navigation.js";
import { api } from "../services/api.js";
import { validateSlotCell, validateRoomCell } from "../services/validation.js";

async function proceedToReview() {
  if (state.courses.length === 0) {
    addEmptyCourse();
    navigate("courses");
    toast("Hãy nhập ít nhất 1 môn thi trước khi tiếp tục.", true);
    return;
  }
  if (state.slots.length < 2) {
    navigate("slots");
    toast("Cần có ít nhất 2 ca thi trong một ngày để xếp lịch.", true);
    return;
  }
  if (state.rooms.length === 0) {
    addEmptyRoom();
    navigate("rooms");
    toast("Tiếp theo hãy khai báo ít nhất 1 phòng thi (mã phòng và số chỗ).", true);
    return;
  }

  // Validate slots locally
  const parsedSlots = [];
  const byDate = {};
  for (let i = 0; i < state.slots.length; i++) {
    const s = state.slots[i];
    for (const f of ["slotId", "date", "time", "invigilators", "maxRooms"]) {
      const err = validateSlotCell(s, i, f);
      if (err) {
        navigate("slots");
        toast(`Bảng Ca thi dòng ${i + 1}: ${err}`, true);
        return;
      }
    }
    const iso = parseDmyToIso(s.date);
    byDate[iso] = (byDate[iso] || 0) + 1;
    if (parsedSlots.some((p) => p.date === iso && p.time === s.time.trim())) {
      navigate("slots");
      toast(`Bảng Ca thi dòng ${i + 1}: Trùng ngày và giờ bắt đầu với ca khác.`, true);
      return;
    }
    parsedSlots.push({
      slotId: s.slotId.trim(),
      date: iso,
      time: s.time.trim(),
      invigilators: Number(s.invigilators),
      maxRooms: Number(s.maxRooms)
    });
  }
  for (const [d, cnt] of Object.entries(byDate)) {
    if (cnt < 2 || cnt > 6) {
      navigate("slots");
      toast(`Ngày ${isoToDmy(d)} đang có ${cnt} ca. Mỗi ngày thi cần từ 2 đến 6 ca.`, true);
      return;
    }
  }
  parsedSlots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const allSlotIds = parsedSlots.map((s) => s.slotId);

  // Validate rooms locally
  const parsedRooms = [];
  for (let i = 0; i < state.rooms.length; i++) {
    const r = state.rooms[i];
    for (const f of ["roomId", "building", "capacity", "availableSlotIds"]) {
      const err = validateRoomCell(r, i, f);
      if (err) {
        navigate("rooms");
        toast(`Bảng Phòng thi dòng ${i + 1}: ${err}`, true);
        return;
      }
    }
    const avail = splitCodes(r.availableSlotIds);
    parsedRooms.push({
      roomId: r.roomId.trim(),
      building: r.building.trim(),
      capacity: Number(r.capacity),
      lab: Boolean(r.lab),
      availableSlotIds: avail.length ? avail : allSlotIds
    });
  }

  // Validate courses via Python intake engine
  setStatus("Đang kiểm tra tính hợp lệ của dữ liệu...");
  const resp = await api.validate({ slots: parsedSlots, rows: state.courses });

  const data = await resp.json();
  if (!resp.ok || data.type === "error") {
    navigate("courses");
    if (data.line) state.selectedCourseIdx = Math.max(0, data.line - 1);
    toast(`Bảng Môn thi${data.line ? " dòng " + data.line : ""}: ${data.message}`, true);
    setStatus(data.message, true);
    renderApp();
    return;
  }

  const courses = data.rows.map((x) => ({
    courseId: x.courseId,
    name: x.name,
    lecturer: x.lecturer,
    enrolled: x.enrolled,
    durationMinutes: x.durationMinutes,
    requireLab: x.requireLab,
    allowedSlotIds: x.allowedSlotIds,
    conflictIds: x.conflictIds
  }));
  const enrollments = data.rows.flatMap((x) =>
    (x.studentIds || []).map((sid) => ({ courseId: x.courseId, studentId: sid }))
  );

  state.preparedCatalog = {
    invigilatorsPerRoom: state.invigilatorsPerRoom,
    slots: parsedSlots,
    rooms: parsedRooms,
    courses,
    enrollments
  };
  state.solveError = "";
  setStatus("Dữ liệu hợp lệ! Kiểm tra tóm tắt rồi bấm 'Bắt đầu xếp lịch tự động'.");
  navigate("review");
}

export { proceedToReview };
