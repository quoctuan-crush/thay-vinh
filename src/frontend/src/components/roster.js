import { icon } from "./icons.js";
import { toast } from "./notifications.js";
import { CODE_RE, splitCodes, esc } from "../entities/format.js";
import { state, markEdited } from "../entities/state.js";
import { renderApp } from "../hooks/navigation.js";

function renderInlineRosterDrawerHtml(course) {
  const title = course.courseId ? `${course.courseId} · ${course.name || "Môn đang chọn"}` : `Môn dòng #${state.selectedCourseIdx + 1}`;
  return `
    <div class="inline-drawer" style="height:100%;display:flex;flex-direction:column;">
      <div class="card-header">
        <strong style="font-size:14px;color:var(--forest);">Mã sinh viên · ${esc(title)}</strong>
        <button type="button" id="roster-close" class="btn btn-ghost btn-sm">${icon("x")}</button>
      </div>
      <small style="color:var(--dim);">Dán cột mã sinh viên từ Excel hoặc gõ cách nhau bằng dấu phẩy / xuống dòng. Sĩ số môn sẽ tự động cập nhật!</small>
      <textarea id="roster-textarea" class="field-textarea" style="flex:1;" placeholder="VD:\nSV001\nSV002\nSV003">${esc(splitCodes(course.studentIds).join("\n"))}</textarea>
      <div id="roster-live-status" style="font-size:12.5px;font-weight:700;color:var(--green);"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button type="button" id="roster-clear" class="btn btn-outline btn-sm">Xóa danh sách SV</button>
        <button type="button" id="roster-save" class="btn btn-primary btn-sm">${icon("check")} <span>Cập nhật sĩ số</span></button>
      </div>
    </div>`;
}

function bindInlineRosterDrawer() {
  const course = state.courses[state.selectedCourseIdx];
  if (!course) return;
  const ta = document.getElementById("roster-textarea");
  const info = document.getElementById("roster-live-status");
  const saveBtn = document.getElementById("roster-save");

  function checkLive() {
    const codes = splitCodes(ta.value);
    const invalid = codes.find((c) => !CODE_RE.test(c));
    const seen = new Set();
    let dup = null;
    for (const c of codes) {
      if (seen.has(c)) { dup = c; break; }
      seen.add(c);
    }
    if (invalid) {
      info.style.color = "var(--rust)";
      info.textContent = `Mã không hợp lệ: "${invalid}" (chỉ dùng chữ không dấu và số)`;
      saveBtn.disabled = true;
    } else if (dup) {
      info.style.color = "var(--rust)";
      info.textContent = `Mã sinh viên bị trùng lặp: "${dup}"`;
      saveBtn.disabled = true;
    } else {
      info.style.color = "var(--green)";
      info.textContent = codes.length === 0 ? "Danh sách trống — giữ nguyên sĩ số nhập tay." : `Hợp lệ: Tự động tính sĩ số = ${codes.length} sinh viên`;
      saveBtn.disabled = false;
    }
  }

  ta.addEventListener("input", checkLive);
  checkLive();

  document.getElementById("roster-close").addEventListener("click", () => {
    state.rosterDrawerOpen = false;
    renderApp();
  });
  document.getElementById("roster-clear").addEventListener("click", () => {
    ta.value = "";
    checkLive();
  });
  saveBtn.addEventListener("click", () => {
    const codes = splitCodes(ta.value);
    course.studentIds = codes.join(", ");
    if (codes.length > 0) course.enrolled = String(codes.length);
    markEdited();
    toast(codes.length > 0 ? `Đã cập nhật ${codes.length} sinh viên cho môn ${course.courseId || "#" + (state.selectedCourseIdx + 1)}.` : "Đã xóa danh sách mã sinh viên.");
    renderApp();
  });
}

// Inline Multi-Day Slot Generator (replaces old SlotPlanner modal Form!)

export { bindInlineRosterDrawer, renderInlineRosterDrawerHtml };
