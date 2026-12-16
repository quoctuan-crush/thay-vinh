import { icon } from "../components/icons.js";
import { toast } from "../components/notifications.js";
import { renderInlineSlotPlannerHtml, bindInlineSlotPlanner } from "../components/planner.js";
import { renderInlineRosterDrawerHtml, bindInlineRosterDrawer } from "../components/roster.js";
import { renderCoursesTableHtml, renderSlotsTableHtml, renderRoomsTableHtml, bindTableInputs } from "../components/tables.js";
import { esc } from "../entities/format.js";
import { state, markEdited } from "../entities/state.js";
import { addEmptyCourse, addEmptySlot, addEmptyRoom, focusLastRowFirstInput } from "../hooks/editor.js";
import { renderApp, navigate } from "../hooks/navigation.js";

function renderEditorView(container) {
  const tab = state.view; // courses | slots | rooms
  const missingEnrolled = tab === "courses" ? state.courses.filter((c) => !c.enrolled || Number(c.enrolled) <= 0).length : 0;

  // Beginner contextual guide banner
  const tips = {
    courses: "Các cột có dấu (*) là bắt buộc. Cột 'Ca cho phép' và 'Môn khác ca' để trống nghĩa là môn được xếp linh hoạt vào mọi ca.",
    slots: "Mỗi ngày thi cần có từ 2 đến 6 ca thi. Bấm 'Tạo nhanh ca nhiều ngày' để sinh lịch tự động không cần gõ từng dòng.",
    rooms: "Đánh dấu 'Phòng máy' cho phòng thực hành máy tính. Để trống 'Ca mở phòng' nếu phòng mở cửa phục vụ mọi ca thi."
  };

  const selectedCourse = state.courses[state.selectedCourseIdx] || null;
  const showRosterSide = tab === "courses" && state.rosterDrawerOpen && selectedCourse;

  container.innerHTML = `
    <div class="view-animate">
      <div class="guide-banner">
        <div class="guide-banner-text">${icon("sparkles")} <span>${esc(tips[tab])}</span></div>
        ${missingEnrolled > 0 ? `
          <div style="display:inline-flex;align-items:center;gap:6px;flex-shrink:0;">
            <span style="font-size:12.5px;color:var(--amber-ink);font-weight:700;">${missingEnrolled} môn thiếu sĩ số:</span>
            <input type="number" id="bulk-size-val" class="field-input" value="35" min="1" style="width:74px;height:31px;" />
            <button type="button" id="btn-fill-sizes" class="btn btn-soft btn-sm">Điền đồng loạt</button>
          </div>
        ` : ""}
      </div>

      <div class="paper-card editor-card">
        <div class="toolbar-row">
          <div class="tab-pills" role="tablist">
            <button type="button" class="tab-pill ${tab === "courses" ? "active" : ""}" data-tab-switch="courses">1. Môn thi (${state.courses.length})</button>
            <button type="button" class="tab-pill ${tab === "slots" ? "active" : ""}" data-tab-switch="slots">2. Ca thi (${state.slots.length})</button>
            <button type="button" class="tab-pill ${tab === "rooms" ? "active" : ""}" data-tab-switch="rooms">3. Phòng thi (${state.rooms.length})</button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${tab === "courses" && state.courses.length > 0 ? `
              <button type="button" id="btn-toggle-roster" class="btn ${state.rosterDrawerOpen ? "btn-forest" : "btn-outline"} btn-sm">
                ${icon("users")} <span>${state.rosterDrawerOpen ? "Đóng khung SV" : "Nhập mã SV (F4)"}</span>
              </button>` : ""}
            ${tab === "slots" ? `
              <button type="button" id="btn-toggle-planner" class="btn ${state.slotPlannerOpen ? "btn-forest" : "btn-outline"} btn-sm">
                ${icon("play")} <span>${state.slotPlannerOpen ? "Ẩn tạo nhanh ca" : "Tạo nhanh ca nhiều ngày"}</span>
              </button>` : ""}

            <div class="search-input-wrap">
              ${icon("search")}
              <input type="search" id="table-find-input" class="search-input" placeholder="Lọc nhanh trong bảng..." value="${esc(state.findQuery)}" />
            </div>

            <button type="button" id="btn-import-more" class="btn btn-ghost btn-sm">${icon("upload")} <span>Nhập tệp</span></button>
            <button type="button" id="btn-add-row" class="btn btn-soft btn-sm">${icon("plus")} <span>Thêm dòng</span></button>
          </div>
        </div>

        ${tab === "slots" ? `
          <div style="display:flex;align-items:center;gap:12px;font-size:13px;color:var(--dim);flex-shrink:0;">
            <label style="display:inline-flex;align-items:center;gap:8px;font-weight:600;color:var(--ink);">
              Số giám thị cần cho mỗi phòng thi:
              <input type="number" id="staff-per-room" class="field-input" min="1" max="50" value="${state.invigilatorsPerRoom}" style="width:76px;height:32px;" />
            </label>
            <span>(Hệ thống tự tính số phòng tối đa có thể mở dựa trên tổng giám thị trực mỗi ca)</span>
          </div>
        ` : ""}

        ${tab === "slots" && state.slotPlannerOpen ? renderInlineSlotPlannerHtml() : ""}

        <div class="editor-body-split ${showRosterSide ? "with-side" : ""}">
          <div class="table-scroll">
            ${tab === "courses" ? renderCoursesTableHtml() : tab === "slots" ? renderSlotsTableHtml() : renderRoomsTableHtml()}
          </div>

          ${showRosterSide ? renderInlineRosterDrawerHtml(selectedCourse) : ""}
        </div>
      </div>
    </div>`;

  // Bind tab switching
  container.querySelectorAll("[data-tab-switch]").forEach((b) => {
    b.addEventListener("click", () => {
      state.findQuery = "";
      navigate(b.getAttribute("data-tab-switch"));
    });
  });

  document.getElementById("btn-import-more").addEventListener("click", () => navigate("sources"));
  document.getElementById("btn-add-row").addEventListener("click", () => {
    markEdited();
    if (tab === "courses") addEmptyCourse();
    else if (tab === "slots") addEmptySlot();
    else addEmptyRoom();
    renderApp();
    focusLastRowFirstInput();
  });

  const findInput = document.getElementById("table-find-input");
  findInput.addEventListener("input", () => {
    state.findQuery = findInput.value;
    const pos = findInput.selectionStart;
    renderApp();
    const nf = document.getElementById("table-find-input");
    if (nf) {
      nf.focus();
      nf.setSelectionRange(pos, pos);
    }
  });

  const fillBtn = document.getElementById("btn-fill-sizes");
  if (fillBtn) {
    fillBtn.addEventListener("click", () => {
      const v = Number(document.getElementById("bulk-size-val").value);
      if (!v || v < 1) {
        toast("Nhập sĩ số hợp lệ từ 1 trở lên.", true);
        return;
      }
      let filled = 0;
      state.courses.forEach((c) => {
        if (!c.enrolled || Number(c.enrolled) <= 0) {
          c.enrolled = String(v);
          filled++;
        }
      });
      markEdited();
      toast(`Đã điền sĩ số ${v} cho ${filled} môn thi.`);
      renderApp();
    });
  }

  const staffInput = document.getElementById("staff-per-room");
  if (staffInput) {
    staffInput.addEventListener("change", () => {
      state.invigilatorsPerRoom = Math.max(1, Number(staffInput.value) || 2);
      markEdited();
    });
  }

  const rosterBtn = document.getElementById("btn-toggle-roster");
  if (rosterBtn) {
    rosterBtn.addEventListener("click", () => {
      state.rosterDrawerOpen = !state.rosterDrawerOpen;
      renderApp();
    });
  }

  const plannerBtn = document.getElementById("btn-toggle-planner");
  if (plannerBtn) {
    plannerBtn.addEventListener("click", () => {
      state.slotPlannerOpen = !state.slotPlannerOpen;
      renderApp();
    });
  }

  bindTableInputs(container, tab);
  if (tab === "slots" && state.slotPlannerOpen) bindInlineSlotPlanner();
  if (showRosterSide) bindInlineRosterDrawer();
}

export { renderEditorView };
