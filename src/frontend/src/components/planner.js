import { icon } from "./icons.js";
import { toast } from "./notifications.js";
import { parseDmyToIso } from "../entities/format.js";
import { state, markEdited } from "../entities/state.js";
import { renderApp } from "../hooks/navigation.js";

function renderInlineSlotPlannerHtml() {
  const firstIso = (state.slots[0] && parseDmyToIso(state.slots[0].date)) || (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  })();
  const suggestedRooms = Math.max(1, state.rooms.length || 3);
  const suggestedStaff = suggestedRooms * state.invigilatorsPerRoom;

  return `
    <div class="inline-drawer">
      <div class="card-header">
        <strong style="color:var(--forest);font-size:14.5px;">Tạo nhanh lịch ca thi cho nhiều ngày liên tiếp</strong>
        <button type="button" id="sp-close" class="btn btn-ghost btn-sm">Thu gọn</button>
      </div>
      <div class="form-grid">
        <label class="field-label">Ngày bắt đầu thi
          <input type="date" id="sp-start" class="field-input" value="${firstIso}" />
        </label>
        <label class="field-label">Số ngày tổ chức
          <input type="number" id="sp-days" class="field-input" min="1" max="90" value="2" />
        </label>
        <label class="field-label">Số ca mỗi ngày (2–6)
          <input type="number" id="sp-perday" class="field-input" min="2" max="6" value="2" />
        </label>
        <label class="field-label">Phòng tối đa / ca
          <input type="number" id="sp-maxrooms" class="field-input" min="1" value="${suggestedRooms}" />
        </label>
        <label class="field-label">Giám thị trực / ca
          <input type="number" id="sp-staff" class="field-input" min="1" value="${suggestedStaff}" />
        </label>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12.5px;font-weight:600;color:var(--dim);">Giờ bắt đầu các ca:</span>
          <input type="time" class="field-input sp-time" value="07:30" style="width:104px;height:32px;" />
          <input type="time" class="field-input sp-time" value="13:30" style="width:104px;height:32px;" />
          <input type="time" class="field-input sp-time" value="09:45" style="width:104px;height:32px;" />
          <input type="time" class="field-input sp-time" value="15:30" style="width:104px;height:32px;" />
          <input type="time" class="field-input sp-time" value="17:45" style="width:104px;height:32px;" />
          <input type="time" class="field-input sp-time" value="19:30" style="width:104px;height:32px;" />
        </div>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;cursor:pointer;">
          <input type="checkbox" id="sp-weekdays" class="cell-check" checked /> Bỏ qua Thứ Bảy & Chủ Nhật
        </label>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <span id="sp-preview" style="font-size:13px;font-weight:700;color:var(--green);"></span>
        <button type="button" id="sp-apply" class="btn btn-primary btn-sm">${icon("check")} <span>Tạo & Thay vào bảng Ca thi</span></button>
      </div>
    </div>`;
}

function bindInlineSlotPlanner() {
  const startEl = document.getElementById("sp-start");
  const daysEl = document.getElementById("sp-days");
  const perDayEl = document.getElementById("sp-perday");
  const maxRoomsEl = document.getElementById("sp-maxrooms");
  const staffEl = document.getElementById("sp-staff");
  const wkEl = document.getElementById("sp-weekdays");
  const timeInputs = Array.from(document.querySelectorAll(".sp-time"));
  const previewEl = document.getElementById("sp-preview");
  const applyBtn = document.getElementById("sp-apply");

  let generated = null;

  function recompute() {
    const nDays = Number(daysEl.value) || 1;
    const perDay = Math.max(2, Math.min(6, Number(perDayEl.value) || 2));
    timeInputs.forEach((inp, idx) => {
      inp.style.display = idx < perDay ? "inline-block" : "none";
    });
    const times = timeInputs.slice(0, perDay).map((i) => i.value).filter(Boolean).sort();
    if (new Set(times).size !== perDay) {
      previewEl.style.color = "var(--rust)";
      previewEl.textContent = "Các khung giờ bắt đầu trong cùng một ngày phải khác nhau.";
      applyBtn.disabled = true;
      generated = null;
      return;
    }
    const maxR = Math.max(1, Number(maxRoomsEl.value) || 1);
    const sup = Math.max(0, Number(staffEl.value) || 0);
    const usable = Math.min(maxR, Math.floor(sup / Math.max(1, state.invigilatorsPerRoom)));
    if (usable < 1) {
      previewEl.style.color = "var(--rust)";
      previewEl.textContent = `Cần ít nhất ${state.invigilatorsPerRoom} giám thị để mở được 1 phòng thi.`;
      applyBtn.disabled = true;
      generated = null;
      return;
    }

    const list = [];
    let dt = new Date((startEl.value || "2027-01-04") + "T00:00:00");
    let countedDays = 0;
    while (countedDays < nDays) {
      const dow = dt.getDay();
      if (!wkEl.checked || (dow !== 0 && dow !== 6)) {
        const dmy = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
        for (const tm of times) {
          list.push({
            slotId: "C" + (list.length + 1),
            date: dmy,
            time: tm,
            invigilators: String(sup),
            maxRooms: String(maxR)
          });
        }
        countedDays++;
      }
      dt.setDate(dt.getDate() + 1);
    }
    generated = list;
    previewEl.style.color = "var(--green)";
    previewEl.textContent = `Sẽ tạo ${list.length} ca thi (${list[0].date} – ${list[list.length - 1].date}) · Mở tối đa ${usable} phòng/ca`;
    applyBtn.disabled = false;
  }

  [startEl, daysEl, perDayEl, maxRoomsEl, staffEl, wkEl, ...timeInputs].forEach((el) => {
    el.addEventListener("input", recompute);
    el.addEventListener("change", recompute);
  });
  recompute();

  document.getElementById("sp-close").addEventListener("click", () => {
    state.slotPlannerOpen = false;
    renderApp();
  });
  applyBtn.addEventListener("click", () => {
    if (!generated) return;
    state.slots = generated;
    state.slotPlannerOpen = false;
    markEdited();
    toast(`Đã tạo tự động ${generated.length} ca thi!`);
    renderApp();
  });
}

export { bindInlineSlotPlanner, renderInlineSlotPlannerHtml };
