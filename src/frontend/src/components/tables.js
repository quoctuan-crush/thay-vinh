import { icon } from "./icons.js";
import { setStatus } from "./notifications.js";
import { plainText, splitCodes, esc } from "../entities/format.js";
import { state, markEdited } from "../entities/state.js";
import { addEmptyCourse, addEmptyRoom, focusLastRowFirstInput } from "../hooks/editor.js";
import { renderApp } from "../hooks/navigation.js";
import { loadSampleDataset } from "../hooks/sample.js";
import { validateCourseCell, validateSlotCell, validateRoomCell } from "../services/validation.js";

function renderCoursesTableHtml() {
  if (state.courses.length === 0) {
    return `<div class="empty-state">
      <strong>Chưa có môn thi nào trong danh sách</strong>
      <span>Bấm <b>Thêm dòng</b> để gõ môn đầu tiên, <b>Nhập tệp</b> để tải CSV, hoặc nạp bộ dữ liệu mẫu để xem thử.</span>
      <div style="display:flex;gap:10px;margin-top:4px;">
        <button type="button" class="btn btn-soft btn-sm" id="empty-add-course">${icon("plus")} <span>Thêm môn đầu tiên</span></button>
        <button type="button" class="btn btn-outline btn-sm" id="empty-sample-course">${icon("sparkles")} <span>Nạp dữ liệu mẫu</span></button>
      </div>
    </div>`;
  }
  const q = plainText(state.findQuery.trim());
  const rowsHtml = state.courses
    .map((r, i) => {
      if (q && !plainText(`${r.courseId} ${r.name} ${r.lecturer} ${r.studentIds}`).includes(q)) return "";
      const sel = i === state.selectedCourseIdx ? "selected-row" : "";
      const eId = validateCourseCell(r, i, "courseId");
      const eName = validateCourseCell(r, i, "name");
      const eEnr = validateCourseCell(r, i, "enrolled");
      const eDur = validateCourseCell(r, i, "durationMinutes");
      const eSlot = validateCourseCell(r, i, "allowedSlotIds");
      const svCount = splitCodes(r.studentIds).length;

      return `<tr class="${sel}" data-row-idx="${i}">
        <td class="row-num">${i + 1}</td>
        <td><input class="cell-input ${eId ? "invalid" : ""}" title="${esc(eId)}" data-idx="${i}" data-field="courseId" value="${esc(r.courseId)}" placeholder="VD: MATH101" /></td>
        <td><input class="cell-input ${eName ? "invalid" : ""}" title="${esc(eName)}" data-idx="${i}" data-field="name" value="${esc(r.name)}" placeholder="Tên môn thi" /></td>
        <td style="width:88px;"><input class="cell-input ${eEnr ? "invalid" : ""}" title="${esc(eEnr)}" data-idx="${i}" data-field="enrolled" value="${esc(r.enrolled)}" placeholder="VD: 45" /></td>
        <td><input class="cell-input" data-idx="${i}" data-field="lecturer" value="${esc(r.lecturer)}" placeholder="Tùy chọn" /></td>
        <td style="width:86px;"><input class="cell-input ${eDur ? "invalid" : ""}" title="${esc(eDur)}" data-idx="${i}" data-field="durationMinutes" value="${esc(r.durationMinutes)}" placeholder="90" /></td>
        <td style="text-align:center;width:88px;"><input type="checkbox" class="cell-check" data-idx="${i}" data-field="requireLab" ${r.requireLab ? "checked" : ""} title="Đánh dấu nếu môn thi cần phòng máy tính" /></td>
        <td><input class="cell-input ${eSlot ? "invalid" : ""}" title="${esc(eSlot)}" data-idx="${i}" data-field="allowedSlotIds" value="${esc(r.allowedSlotIds)}" placeholder="Trống = mọi ca" /></td>
        <td><input class="cell-input" data-idx="${i}" data-field="conflictIds" value="${esc(r.conflictIds)}" placeholder="Mã môn khác ca" /></td>
        <td style="width:132px;">
          <button type="button" class="btn btn-soft btn-sm" style="width:100%;" data-open-roster="${i}" title="Bấm để dán danh sách mã sinh viên và tự đếm sĩ số">
            ${icon("users")} <span>${svCount > 0 ? `${svCount} mã SV` : "Nhập SV"}</span>
          </button>
        </td>
        <td style="width:42px;text-align:center;">
          <button type="button" class="btn btn-ghost btn-sm" data-del-row="${i}" title="Xóa dòng này">${icon("trash")}</button>
        </td>
      </tr>`;
    })
    .join("");

  return `<table class="data-grid">
    <thead>
      <tr>
        <th class="row-num">#</th>
        <th>Mã môn<span class="req">*</span></th>
        <th>Tên môn thi<span class="req">*</span></th>
        <th>Sĩ số<span class="req">*</span></th>
        <th>Giảng viên</th>
        <th>Số phút</th>
        <th style="text-align:center;">Phòng máy</th>
        <th>Ca cho phép</th>
        <th>Môn khác ca</th>
        <th>Danh sách SV</th>
        <th></th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>`;
}

function renderSlotsTableHtml() {
  const q = plainText(state.findQuery.trim());
  const rowsHtml = state.slots
    .map((r, i) => {
      if (q && !plainText(`${r.slotId} ${r.date} ${r.time}`).includes(q)) return "";
      const eId = validateSlotCell(r, i, "slotId");
      const eDate = validateSlotCell(r, i, "date");
      const eTime = validateSlotCell(r, i, "time");
      const eInv = validateSlotCell(r, i, "invigilators");
      const eMax = validateSlotCell(r, i, "maxRooms");
      return `<tr data-row-idx="${i}">
        <td class="row-num">${i + 1}</td>
        <td><input class="cell-input ${eId ? "invalid" : ""}" title="${esc(eId)}" data-idx="${i}" data-field="slotId" value="${esc(r.slotId)}" placeholder="C1" /></td>
        <td><input class="cell-input ${eDate ? "invalid" : ""}" title="${esc(eDate)}" data-idx="${i}" data-field="date" value="${esc(r.date)}" placeholder="21/12/2026" /></td>
        <td><input class="cell-input ${eTime ? "invalid" : ""}" title="${esc(eTime)}" data-idx="${i}" data-field="time" value="${esc(r.time)}" placeholder="07:30" /></td>
        <td><input class="cell-input ${eInv ? "invalid" : ""}" title="${esc(eInv)}" data-idx="${i}" data-field="invigilators" value="${esc(r.invigilators)}" placeholder="6" /></td>
        <td><input class="cell-input ${eMax ? "invalid" : ""}" title="${esc(eMax)}" data-idx="${i}" data-field="maxRooms" value="${esc(r.maxRooms)}" placeholder="3" /></td>
        <td style="width:42px;text-align:center;">
          <button type="button" class="btn btn-ghost btn-sm" data-del-row="${i}" title="Xóa ca này">${icon("trash")}</button>
        </td>
      </tr>`;
    })
    .join("");

  return `<table class="data-grid">
    <thead>
      <tr>
        <th class="row-num">#</th>
        <th>Mã ca<span class="req">*</span></th>
        <th>Ngày thi (ngày/tháng/năm)<span class="req">*</span></th>
        <th>Giờ bắt đầu (24h)<span class="req">*</span></th>
        <th>Tổng giám thị trực<span class="req">*</span></th>
        <th>Số phòng tối đa<span class="req">*</span></th>
        <th></th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>`;
}

function renderRoomsTableHtml() {
  if (state.rooms.length === 0) {
    return `<div class="empty-state">
      <strong>Chưa có phòng thi nào</strong>
      <span>Hãy thêm ít nhất 1 phòng thi (mã phòng, tòa nhà và số chỗ ngồi) để hệ thống xếp chỗ cho sinh viên.</span>
      <button type="button" class="btn btn-soft btn-sm" id="empty-add-room">${icon("plus")} <span>Thêm phòng thi đầu tiên</span></button>
    </div>`;
  }
  const q = plainText(state.findQuery.trim());
  const rowsHtml = state.rooms
    .map((r, i) => {
      if (q && !plainText(`${r.roomId} ${r.building} ${r.availableSlotIds}`).includes(q)) return "";
      const eId = validateRoomCell(r, i, "roomId");
      const eBld = validateRoomCell(r, i, "building");
      const eCap = validateRoomCell(r, i, "capacity");
      const eSlot = validateRoomCell(r, i, "availableSlotIds");
      return `<tr data-row-idx="${i}">
        <td class="row-num">${i + 1}</td>
        <td><input class="cell-input ${eId ? "invalid" : ""}" title="${esc(eId)}" data-idx="${i}" data-field="roomId" value="${esc(r.roomId)}" placeholder="VD: A101" /></td>
        <td><input class="cell-input ${eBld ? "invalid" : ""}" title="${esc(eBld)}" data-idx="${i}" data-field="building" value="${esc(r.building)}" placeholder="VD: Tòa A" /></td>
        <td style="width:120px;"><input class="cell-input ${eCap ? "invalid" : ""}" title="${esc(eCap)}" data-idx="${i}" data-field="capacity" value="${esc(r.capacity)}" placeholder="45" /></td>
        <td style="text-align:center;width:110px;"><input type="checkbox" class="cell-check" data-idx="${i}" data-field="lab" ${r.lab ? "checked" : ""} /></td>
        <td><input class="cell-input ${eSlot ? "invalid" : ""}" title="${esc(eSlot)}" data-idx="${i}" data-field="availableSlotIds" value="${esc(r.availableSlotIds)}" placeholder="Để trống = mở mọi ca" /></td>
        <td style="width:42px;text-align:center;">
          <button type="button" class="btn btn-ghost btn-sm" data-del-row="${i}" title="Xóa phòng này">${icon("trash")}</button>
        </td>
      </tr>`;
    })
    .join("");

  return `<table class="data-grid">
    <thead>
      <tr>
        <th class="row-num">#</th>
        <th>Mã phòng<span class="req">*</span></th>
        <th>Tòa nhà<span class="req">*</span></th>
        <th>Số chỗ ngồi<span class="req">*</span></th>
        <th style="text-align:center;">Phòng máy tính</th>
        <th>Ca mở phòng (tùy chọn)</th>
        <th></th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>`;
}

function bindTableInputs(container, tab) {
  const list = tab === "courses" ? state.courses : tab === "slots" ? state.slots : state.rooms;
  const validator = tab === "courses" ? validateCourseCell : tab === "slots" ? validateSlotCell : validateRoomCell;

  const emptyAddCourse = document.getElementById("empty-add-course");
  if (emptyAddCourse) emptyAddCourse.addEventListener("click", () => { markEdited(); addEmptyCourse(); renderApp(); focusLastRowFirstInput(); });
  const emptySample = document.getElementById("empty-sample-course");
  if (emptySample) emptySample.addEventListener("click", loadSampleDataset);
  const emptyAddRoom = document.getElementById("empty-add-room");
  if (emptyAddRoom) emptyAddRoom.addEventListener("click", () => { markEdited(); addEmptyRoom(); renderApp(); focusLastRowFirstInput(); });

  container.querySelectorAll(".cell-input[data-idx]").forEach((inp) => {
    inp.addEventListener("focus", () => {
      const idx = Number(inp.getAttribute("data-idx"));
      if (tab === "courses") state.selectedCourseIdx = idx;
    });
    inp.addEventListener("input", () => {
      const idx = Number(inp.getAttribute("data-idx"));
      const field = inp.getAttribute("data-field");
      list[idx][field] = inp.value;
      markEdited();
      const err = validator(list[idx], idx, field);
      inp.classList.toggle("invalid", Boolean(err));
      inp.title = err;
      if (err) setStatus(`Dòng ${idx + 1}: ${err}`, true);
      else setStatus("");
    });
  });

  container.querySelectorAll(".cell-check[data-idx]").forEach((chk) => {
    chk.addEventListener("change", () => {
      const idx = Number(chk.getAttribute("data-idx"));
      const field = chk.getAttribute("data-field");
      list[idx][field] = chk.checked;
      markEdited();
    });
  });

  container.querySelectorAll("[data-open-roster]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedCourseIdx = Number(btn.getAttribute("data-open-roster"));
      state.rosterDrawerOpen = true;
      renderApp();
    });
  });

  container.querySelectorAll("[data-del-row]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-del-row"));
      list.splice(idx, 1);
      if (state.selectedCourseIdx >= state.courses.length) {
        state.selectedCourseIdx = Math.max(0, state.courses.length - 1);
      }
      markEdited();
      renderApp();
    });
  });
}

// Inline Roster Side Panel (replaces old F4 modal window!)

export { bindTableInputs, renderCoursesTableHtml, renderRoomsTableHtml, renderSlotsTableHtml };
