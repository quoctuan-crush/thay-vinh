import { icon } from "../components/icons.js";
import { plainText, esc, isoToDmy } from "../entities/format.js";
import { state, validRuns, currentRun, hasOutcome } from "../entities/state.js";
import { renderApp, navigate } from "../hooks/navigation.js";

function formatRunOption(run, idx) {
  const slotsCount = new Set(run.schedule.map((e) => e.slotId)).size;
  const pen = run.finalPenalty != null ? Number(run.finalPenalty).toFixed(0) : "0";
  const prefix = idx === 0 ? "★ Xếp hạng 1 · " : `Phương án #${idx + 1} · `;
  return `${prefix}${slotsCount} ca thi · Điểm phạt ${pen} (${run.algorithm} #${run.seed})`;
}

function renderResultsView(container) {
  if (!hasOutcome()) {
    navigate("home");
    return;
  }
  const cat = state.outcomeCatalog;
  const valids = validRuns();
  const run = currentRun();
  const coursesMap = new Map(cat.courses.map((c) => [c.courseId, c]));
  const slotsOrdered = [...cat.slots].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  // Student lookup map
  const studentCourses = new Map();
  for (const reg of cat.enrollments || []) {
    if (!studentCourses.has(reg.studentId)) studentCourses.set(reg.studentId, new Set());
    studentCourses.get(reg.studentId).add(reg.courseId);
  }

  const qTrim = state.filters.query.trim();
  const qPlain = plainText(qTrim);
  const exactStudentSet = studentCourses.get(qTrim) || null;

  const usedSlots = [...new Set(run.schedule.map((e) => e.slotId))];
  const usedRooms = [...new Set(run.schedule.flatMap((e) => e.rooms.map((r) => r.roomId)))].sort();
  const bySlotLookup = new Map();
  for (const ex of run.schedule) {
    if (!bySlotLookup.has(ex.slotId)) bySlotLookup.set(ex.slotId, []);
    bySlotLookup.get(ex.slotId).push(ex);
  }

  let shownCourses = 0;
  let shownPeriods = 0;
  let shownAllocs = [];
  let rowsHtml = "";

  for (const sl of slotsOrdered) {
    if (state.filters.slotId && sl.slotId !== state.filters.slotId) continue;
    const exams = (bySlotLookup.get(sl.slotId) || []).slice().sort((a, b) => a.courseId.localeCompare(b.courseId));
    let firstInSlot = true;

    for (const ex of exams) {
      const c = coursesMap.get(ex.courseId) || { courseId: ex.courseId, name: ex.courseId };
      if (state.filters.courseId && ex.courseId !== state.filters.courseId) continue;
      if (state.filters.roomId && !ex.rooms.some((r) => r.roomId === state.filters.roomId)) continue;

      const roomDesc = ex.rooms.map((r) => `${r.roomId} (${r.allocated}/${r.capacity} chỗ)`).join(", ");
      const slotLabel = `${isoToDmy(sl.date)}  ·  ${sl.time}  ·  ${sl.slotId}`;

      if (exactStudentSet) {
        if (!exactStudentSet.has(ex.courseId)) continue;
      } else if (qPlain) {
        const hay = plainText(`${c.courseId} ${c.name} ${c.lecturer || ""} ${slotLabel} ${roomDesc}`);
        if (!hay.includes(qPlain)) continue;
      }

      if (firstInSlot) shownPeriods++;
      shownCourses++;
      for (const r of ex.rooms) {
        if (!state.filters.roomId || r.roomId === state.filters.roomId) shownAllocs.push(r);
      }

      const bandCls = shownPeriods % 2 === 0 ? "slot-band-even" : "";
      rowsHtml += `<tr class="${bandCls}">
        <td style="font-weight:700;color:var(--green);white-space:nowrap;">${firstInSlot ? esc(slotLabel) : ""}</td>
        <td><strong>${esc(c.courseId)}</strong> · ${esc(c.name)} ${c.requireLab ? '<span class="badge badge-neutral">Phòng máy</span>' : ""}</td>
        <td>${esc(roomDesc)}</td>
        <td><b>${ex.enrolled}</b></td>
        <td>${esc(c.lecturer || "Chưa phân công")}</td>
        <td>${c.durationMinutes ? `${c.durationMinutes} phút` : "Theo ca"}</td>
      </tr>`;
      firstInSlot = false;
    }
  }

  const totalSeatsUsed = shownAllocs.reduce((s, r) => s + r.allocated, 0);
  const totalSpare = shownAllocs.reduce((s, r) => s + (r.capacity - r.allocated), 0);
  const distinctRoomsShown = new Set(shownAllocs.map((r) => r.roomId)).size;
  const hasFilter = Boolean(state.filters.query || state.filters.slotId || state.filters.courseId || state.filters.roomId);

  container.innerHTML = `
    <div class="view-animate">
      <div class="paper-card editor-card">
        <div class="toolbar-row">
          <div style="display:flex;align-items:center;gap:10px;">
            <h2 style="margin:0;font-size:18px;">Bảng lịch thi theo ca</h2>
            <button type="button" id="res-go-compare" class="btn btn-soft btn-sm">${icon("chart")} <span>So sánh ${valids.length} phương án</span></button>
          </div>
          <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;">
            <span>Phương án đang dùng:</span>
            <select id="res-variant-select" class="field-select" style="min-width:340px;">
              ${valids.map((v, i) => `<option value="${i}" ${i === state.activeRunIndex ? "selected" : ""}>${esc(formatRunOption(v, i))}</option>`).join("")}
            </select>
          </label>
        </div>

        <div class="filters-bar">
          <div class="search-input-wrap">
            ${icon("search")}
            <input type="search" id="res-search" class="search-input" placeholder="Tìm tên môn, giảng viên, phòng hoặc nhập mã SV (VD: SV001)..." value="${esc(state.filters.query)}" />
          </div>
          <select id="res-slot" class="field-select">
            <option value="">Tất cả ca thi (${usedSlots.length})</option>
            ${slotsOrdered.filter((s) => usedSlots.includes(s.slotId)).map((s) => `<option value="${esc(s.slotId)}" ${s.slotId === state.filters.slotId ? "selected" : ""}>${esc(s.slotId)} · ${esc(isoToDmy(s.date))} ${esc(s.time)}</option>`).join("")}
          </select>
          <select id="res-course" class="field-select">
            <option value="">Tất cả môn thi (${cat.courses.length})</option>
            ${[...cat.courses].sort((a, b) => a.courseId.localeCompare(b.courseId)).map((c) => `<option value="${esc(c.courseId)}" ${c.courseId === state.filters.courseId ? "selected" : ""}>${esc(c.courseId)} · ${esc(c.name)}</option>`).join("")}
          </select>
          <select id="res-room" class="field-select">
            <option value="">Tất cả phòng (${usedRooms.length})</option>
            ${usedRooms.map((rid) => `<option value="${esc(rid)}" ${rid === state.filters.roomId ? "selected" : ""}>Phòng ${esc(rid)}</option>`).join("")}
          </select>
          <button type="button" id="res-clear-filter" class="btn btn-ghost btn-sm" ${!hasFilter ? "disabled" : ""}>${icon("x")} <span>Bỏ lọc</span></button>
        </div>

        <div class="table-scroll">
          ${shownCourses === 0 ? `
            <div class="empty-state">
              <strong>Không tìm thấy môn thi nào khớp bộ lọc</strong>
              <button type="button" id="res-empty-reset" class="btn btn-soft btn-sm">Xem lại toàn bộ lịch</button>
            </div>
          ` : `
            <table class="data-grid readonly">
              <thead>
                <tr>
                  <th>Ngày và ca thi</th>
                  <th>Môn thi</th>
                  <th>Phòng thi (đã xếp / sức chứa)</th>
                  <th>Sĩ số</th>
                  <th>Giảng viên</th>
                  <th>Thời lượng</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          `}
        </div>

        <div class="facts-strip">
          <div class="fact-pill">${icon("book")} <span>Hiển thị ${shownCourses} / ${run.schedule.length} môn  ·  ${shownPeriods} ca thi</span></div>
          <div class="fact-pill">${icon("users")} <span>${totalSeatsUsed.toLocaleString("vi-VN")} chỗ đã bố trí ${exactStudentSet ? `(Lịch riêng của mã SV: ${qTrim})` : ""}</span></div>
          <div class="fact-pill">${icon("building")} <span>${distinctRoomsShown} phòng tham gia  ·  Còn dư ${totalSpare.toLocaleString("vi-VN")} ghế trống</span></div>
        </div>
      </div>
    </div>`;

  document.getElementById("res-go-compare").addEventListener("click", () => navigate("compare"));
  document.getElementById("res-variant-select").addEventListener("change", (e) => {
    state.activeRunIndex = Number(e.target.value) || 0;
    renderApp();
  });

  const sInput = document.getElementById("res-search");
  sInput.addEventListener("input", () => {
    state.filters.query = sInput.value;
    const pos = sInput.selectionStart;
    renderApp();
    const nf = document.getElementById("res-search");
    if (nf) { nf.focus(); nf.setSelectionRange(pos, pos); }
  });
  document.getElementById("res-slot").addEventListener("change", (e) => { state.filters.slotId = e.target.value; renderApp(); });
  document.getElementById("res-course").addEventListener("change", (e) => { state.filters.courseId = e.target.value; renderApp(); });
  document.getElementById("res-room").addEventListener("change", (e) => { state.filters.roomId = e.target.value; renderApp(); });

  const clearFn = () => {
    state.filters = { query: "", slotId: "", courseId: "", roomId: "" };
    renderApp();
  };
  document.getElementById("res-clear-filter").addEventListener("click", clearFn);
  const emptyReset = document.getElementById("res-empty-reset");
  if (emptyReset) emptyReset.addEventListener("click", clearFn);
}

export { renderResultsView };
