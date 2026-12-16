import { setStatus, toast } from "../components/notifications.js";
import { CODE_RE, plainText, parseDmyToIso, isoToDmy } from "../entities/format.js";
import { state, markEdited } from "../entities/state.js";
import { renderApp, navigate } from "./navigation.js";
import { api } from "../services/api.js";
import { CSV_HEADERS, UPLOAD_SLOTS } from "../types/catalog.js";

function classifyFileContent(filename, content) {
  const ext = (filename.split(".").pop() || "").toLowerCase();
  if (["col", "dimacs", "dim", "edge", "txt"].includes(ext)) return 3;
  if (ext !== "csv") throw new Error(`Tệp "${filename}" không phải định dạng .csv hoặc .col/DIMACS.`);
  const firstLine = content.replace(/^\uFEFF/, "").split(/\r?\n/).find((l) => l.trim().length > 0) || "";
  const cols = firstLine.split(/[,;]/).map((c) => plainText(c.trim().replace(/^"|"$/g, "")).replace(/\s+/g, "_"));
  if (cols.includes("ma_ca")) return 1;
  if (cols.includes("ma_phong")) return 2;
  if (cols.includes("ma_mon") || cols.includes("courseid") || cols.includes("ten_mon")) return 0;
  throw new Error(`Tệp "${filename}" thiếu dòng tiêu đề chuẩn (cần có ma_mon, ma_ca hoặc ma_phong). Bạn có thể tải tệp mẫu bên phải.`);
}

async function stageBrowserFiles(fileList, forcedSlot = -1) {
  if (!fileList || fileList.length === 0) return;
  try {
    for (const file of Array.from(fileList)) {
      if (file.size > 15 * 1024 * 1024) throw new Error(`Tệp "${file.name}" vượt quá giới hạn 15 MB.`);
      const text = await file.text();
      const kind = classifyFileContent(file.name, text);
      if (fileList.length === 1 && forcedSlot >= 0 && kind !== forcedSlot) {
        toast(`Đã tự động đặt "${file.name}" vào đúng ô "${UPLOAD_SLOTS[kind].title}".`);
      }
      state.stagedFiles[kind] = { name: file.name, text };
    }
    state.csvFixer = null;
    setStatus("Đã nhận tệp. Bấm nút 'Đưa dữ liệu vào bảng' để kiểm tra và nạp dữ liệu.");
    renderApp();
  } catch (err) {
    toast(err.message || String(err), true);
    setStatus(err.message || String(err), true);
  }
}

async function applyStagedFiles() {
  const count = state.stagedFiles.filter(Boolean).length;
  if (count === 0) return;
  setStatus("Đang đọc và kiểm tra dữ liệu tệp...");
  const currentSlotsIso = state.slots
    .map((s) => ({
      slotId: s.slotId.trim(),
      date: parseDmyToIso(s.date) || "2027-01-04",
      time: s.time.trim() || "07:30",
      invigilators: Number(s.invigilators) || 4,
      maxRooms: Number(s.maxRooms) || 2
    }))
    .filter((s) => CODE_RE.test(s.slotId));

  const payload = {
    csv: state.stagedFiles[0]?.text ?? null,
    slotCsv: state.stagedFiles[1]?.text ?? null,
    roomCsv: state.stagedFiles[2]?.text ?? null,
    dimacs: state.stagedFiles[3]?.text ?? null,
    slots: currentSlotsIso.length ? currentSlotsIso : [{ slotId: "C1" }, { slotId: "C2" }]
  };

  const resp = await api.parse(payload);

  const data = await resp.json();

  if (!resp.ok || data.type === "error") {
    const srcMap = { "CSV": 0, "Ca thi": 1, "Phòng thi": 2, "DIMACS": 3 };
    const which = srcMap[data.source];
    if (which !== undefined && state.stagedFiles[which]) {
      state.csvFixer = {
        which,
        source: data.source,
        line: data.line || 1,
        message: data.message,
        text: state.stagedFiles[which].text
      };
      setStatus(`Phát hiện lỗi ở dòng ${data.line || 1} (${data.source}). Bạn có thể sửa ngay trong khung bên dưới!`, true);
      renderApp();
      return;
    }
    toast(data.message || "Không đọc được tệp dữ liệu.", true);
    setStatus(data.message || "Không đọc được tệp dữ liệu.", true);
    return;
  }

  // Populate tables cleanly
  if (Array.isArray(data.slots) && data.slots.length > 0) {
    state.slots = data.slots.map((s) => ({
      slotId: s.slotId,
      date: isoToDmy(s.date),
      time: s.time,
      invigilators: String(s.invigilators),
      maxRooms: String(s.maxRooms)
    }));
  }
  const allSlotIds = state.slots.map((s) => s.slotId);
  const compactAllowed = (arr) => {
    if (!Array.isArray(arr) || arr.length === 0) return "";
    if (arr.length === allSlotIds.length && allSlotIds.every((id) => arr.includes(id))) return "";
    return arr.join(", ");
  };

  if (Array.isArray(data.rooms) && data.rooms.length > 0) {
    state.rooms = data.rooms.map((r) => ({
      roomId: r.roomId,
      building: r.building,
      capacity: String(r.capacity),
      lab: Boolean(r.lab),
      availableSlotIds: compactAllowed(r.availableSlotIds)
    }));
  }
  if (payload.csv !== null || payload.dimacs !== null) {
    state.courses = (data.rows || []).map((c) => ({
      courseId: c.courseId,
      name: c.name,
      enrolled: c.enrolled > 0 ? String(c.enrolled) : "",
      lecturer: c.lecturer || "",
      durationMinutes: c.durationMinutes ? String(c.durationMinutes) : "90",
      requireLab: Boolean(c.requireLab),
      allowedSlotIds: compactAllowed(c.allowedSlotIds),
      conflictIds: Array.isArray(c.conflictIds) ? c.conflictIds.join(", ") : "",
      studentIds: Array.isArray(c.studentIds) ? c.studentIds.join(", ") : ""
    }));
  }

  state.stagedFiles = [null, null, null, null];
  state.csvFixer = null;
  markEdited();
  toast(`Đã nạp thành công: ${state.courses.length} môn · ${state.slots.length} ca · ${state.rooms.length} phòng!`);
  setStatus(`Đã nạp ${state.courses.length} môn · ${state.slots.length} ca · ${state.rooms.length} phòng. Kiểm tra bảng rồi bấm Tiếp tục xếp lịch.`);
  navigate(payload.csv !== null || payload.dimacs !== null ? "courses" : payload.slotCsv !== null ? "slots" : "rooms");
}

function downloadTemplateCsv(index) {
  const names = ["Mau-danh-sach-mon.csv", "Mau-dang-ky-sinh-vien.csv", "Mau-ca-thi.csv", "Mau-phong-thi.csv"];
  const examples = [
    CSV_HEADERS[0] + "\r\nMATH101,Toán cao cấp,45,Trần Minh,90,,0,\r\nWEB201,Lập trình Web,30,Lê Thu,60,,1,\r\n",
    CSV_HEADERS[1] + "\r\nSV001,MATH101,Toán cao cấp\r\nSV002,MATH101,Toán cao cấp\r\nSV002,WEB201,Lập trình Web\r\n",
    CSV_HEADERS[2] + "\r\nC1,21/12/2026,07:30,6,3\r\nC2,21/12/2026,13:30,6,3\r\n",
    CSV_HEADERS[3] + "\r\nA101,Tòa A,45,0,\r\nLAB01,Tòa Công nghệ,32,1,\r\n"
  ];
  const blob = new Blob(["\uFEFF" + examples[index]], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = names[index];
  a.click();
  URL.revokeObjectURL(a.href);
  toast(`Đã tải tệp mẫu "${names[index]}" (có sẵn ví dụ minh họa mở bằng Excel).`);
}

export { applyStagedFiles, classifyFileContent, downloadTemplateCsv, stageBrowserFiles };
