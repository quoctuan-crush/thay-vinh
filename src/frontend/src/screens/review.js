import { icon } from "../components/icons.js";
import { renderMetricsBar } from "../components/metrics.js";
import { toast } from "../components/notifications.js";
import { esc, isoToDmy, parseSeeds } from "../entities/format.js";
import { state } from "../entities/state.js";
import { renderApp, navigate } from "../hooks/navigation.js";
import { proceedToReview } from "../hooks/review.js";
import { api } from "../services/api.js";
import { ALGO_INFO } from "../types/catalog.js";

function renderReviewView(container) {
  if (!state.preparedCatalog) {
    proceedToReview();
    return;
  }
  const cat = state.preparedCatalog;
  const seeds = parseSeeds(state.config.seedsText) || [17, 31];
  const eligible = state.config.algorithms.filter((a) => a !== "EXACT" || cat.courses.length <= 16);
  const totalRuns = eligible.length * seeds.length;
  const labRooms = cat.rooms.filter((r) => r.lab).length;
  const labCourses = cat.courses.filter((c) => c.requireLab).length;
  const pct = state.solveProgress.total > 0
    ? Math.round((state.solveProgress.finished / state.solveProgress.total) * 100)
    : 0;

  container.innerHTML = `
    <div class="view-animate">
      ${renderMetricsBar(false)}

      <div class="split-grid">
        <div class="paper-card card-col">
          <div class="card-header">
            <h2>Khả năng đáp ứng của từng ca thi</h2>
            <button type="button" id="rev-edit-slots" class="btn btn-ghost btn-sm" ${state.solving ? "disabled" : ""}>Sửa ca thi ${icon("arrow-up-right")}</button>
          </div>
          <div class="table-scroll">
            <table class="data-grid readonly">
              <thead>
                <tr>
                  <th>Ngày và ca thi</th>
                  <th>Phòng mở cửa</th>
                  <th>Mở tối đa</th>
                  <th>Giám thị</th>
                  <th>Sức chứa</th>
                </tr>
              </thead>
              <tbody>
                ${cat.slots
                  .map((s) => {
                    const open = cat.rooms.filter((r) => r.availableSlotIds.includes(s.slotId));
                    const maxOpen = Math.min(open.length, s.maxRooms, Math.floor(s.invigilators / cat.invigilatorsPerRoom));
                    const seats = open
                      .map((r) => r.capacity)
                      .sort((a, b) => b - a)
                      .slice(0, maxOpen)
                      .reduce((a, b) => a + b, 0);
                    const roomNames = open.length === cat.rooms.length ? `Tất cả ${open.length} phòng` : open.map((r) => r.roomId).join(", ") || "Chưa có phòng";
                    return `<tr>
                      <td><strong style="color:var(--forest);">${esc(isoToDmy(s.date))} · ${esc(s.time)} · ${esc(s.slotId)}</strong></td>
                      <td>${esc(roomNames)}</td>
                      <td>${maxOpen} phòng</td>
                      <td>${s.invigilators} người</td>
                      <td><b>${seats.toLocaleString("vi-VN")} chỗ</b></td>
                    </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="paper-card card-col">
          <div class="card-header">
            <h2>Cấu hình bộ giải tự động</h2>
            <button type="button" id="rev-toggle-adv" class="btn ${state.advancedOpen ? "btn-forest" : "btn-outline"} btn-sm" ${state.solving ? "disabled" : ""}>
              ${icon("sliders")} <span>${state.advancedOpen ? "Thu gọn tùy chọn" : "Tùy chọn thuật toán"}</span>
            </button>
          </div>

          <div style="background:var(--pale);border-radius:18px;padding:13px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div>
              <strong style="font-size:16px;color:var(--forest);display:block;">So sánh ${totalRuns} lượt xếp lịch</strong>
              <small style="color:var(--green);">${eligible.length} thuật toán × ${seeds.length} kịch bản · ${state.config.enableRl ? "Có tinh chỉnh bằng RL" : "Chỉ chạy bộ giải gốc"}</small>
            </div>
            <span class="badge badge-ok">${cat.invigilatorsPerRoom} GT/phòng · ${labRooms} phòng máy (${labCourses} môn cần)</span>
          </div>

          ${state.advancedOpen ? `
            <div class="inline-drawer">
              <strong style="font-size:13px;color:var(--forest);">Chọn thuật toán xếp lịch (chọn một hoặc nhiều):</strong>
              <div class="algo-grid">
                ${ALGO_INFO.map((a) => {
                  const tooBig = a.id === "EXACT" && cat.courses.length > 16;
                  const on = !tooBig && state.config.algorithms.includes(a.id);
                  return `
                    <button type="button" class="algo-chip ${on ? "on" : ""}" data-algo-toggle="${a.id}" ${tooBig ? "disabled" : ""}>
                      <span class="algo-chip-head"><span>${esc(a.id)}</span> ${on ? icon("check") : ""}</span>
                      <small>${esc(tooBig ? "Chỉ dùng cho ≤ 16 môn" : a.desc)}</small>
                    </button>`;
                }).join("")}
              </div>
              <div class="form-grid">
                <label class="field-label">Các số kịch bản (cách dấu phẩy)
                  <input id="adv-seeds" class="field-input" value="${esc(state.config.seedsText)}" placeholder="17, 31" />
                </label>
                <label class="field-label">Giới hạn mỗi lượt (giây)
                  <input type="number" id="adv-limit" class="field-input" min="1" max="60" value="${state.config.limitSec}" />
                </label>
              </div>
              <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer;">
                <input type="checkbox" id="adv-rl" class="cell-check" ${state.config.enableRl ? "checked" : ""} ${!state.rlReady ? "disabled" : ""} />
                <span>Áp dụng thêm Học tăng cường AI (RL Double DQN) để tinh chỉnh giảm thi liền ca ${!state.rlReady ? "(Mô hình chưa nạp)" : ""}</span>
              </label>
              <div class="form-grid">
                <label class="field-label" title="Điểm ưu tiên tránh xếp sinh viên thi 2 ca sát nhau">Tránh SV thi liền ca
                  <input type="number" class="field-input adv-w" data-w="0" min="0" value="${state.config.weights[0]}" />
                </label>
                <label class="field-label" title="Điểm ưu tiên tránh xếp sinh viên thi 2 môn trong cùng 1 ngày">Tránh thi cùng ngày
                  <input type="number" class="field-input adv-w" data-w="1" min="0" value="${state.config.weights[1]}" />
                </label>
                <label class="field-label" title="Điểm ưu tiên giữ 1 môn ngồi chung 1 phòng thay vì chia lẻ">Hạn chế tách phòng
                  <input type="number" class="field-input adv-w" data-w="2" min="0" value="${state.config.weights[2]}" />
                </label>
                <label class="field-label" title="Nếu môn lớn phải chia 2 phòng, ưu tiên 2 phòng cùng tòa nhà">Ưu tiên cùng tòa
                  <input type="number" class="field-input adv-w" data-w="3" min="0" value="${state.config.weights[3]}" />
                </label>
              </div>
            </div>
          ` : `
            <p class="card-desc">Trong các lịch hợp lệ, ưu tiên <b>ít ca thi</b>, rồi đến <b>điểm phạt thấp</b>. Hãy nhập mã sinh viên hoặc các cặp môn cần tách ca để kiểm tra trùng lịch.</p>
          `}

          ${state.solveError ? `
            <div class="guide-banner warn">
              <div class="guide-banner-text">${icon("alert")} <span>${esc(state.solveError)}</span></div>
            </div>
          ` : ""}

          ${state.solving ? `
            <div style="margin-top:auto;display:flex;flex-direction:column;gap:9px;background:#f5f8f6;padding:14px 16px;border-radius:16px;border:1px solid var(--line);">
              <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13.5px;color:var(--forest);">
                <span id="progress-message" aria-live="polite">${esc(state.solveProgress.message || "Đang xếp lịch thi...")}</span>
                <span id="progress-count">${state.solveProgress.finished}/${state.solveProgress.total}</span>
              </div>
              <div class="progress-track"><div id="solve-progress" class="progress-fill" style="width:${pct}%"></div></div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <small style="color:var(--dim);">Nhấn phím Esc bất kỳ lúc nào để dừng.</small>
                <button type="button" id="btn-cancel-solve" class="btn btn-danger btn-sm">${icon("x")} <span>Dừng xếp lịch</span></button>
              </div>
            </div>
          ` : ""}
        </div>
      </div>
    </div>`;

  container.querySelectorAll("[data-metric-idx]").forEach((b) => {
    const targets = ["courses", "slots", "rooms"];
    b.addEventListener("click", () => {
      if (!state.solving) navigate(targets[Number(b.getAttribute("data-metric-idx"))]);
    });
  });

  document.getElementById("rev-edit-slots").addEventListener("click", () => navigate("slots"));
  document.getElementById("rev-toggle-adv").addEventListener("click", () => {
    state.advancedOpen = !state.advancedOpen;
    renderApp();
  });

  const cancelBtn = document.getElementById("btn-cancel-solve");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => api.cancel());
  }

  if (state.solving) {
    container.querySelectorAll(".inline-drawer input, .inline-drawer button").forEach((el) => { el.disabled = true; });
    return;
  }
  if (state.advancedOpen) {
    container.querySelectorAll("[data-algo-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-algo-toggle");
        const cur = state.config.algorithms;
        if (cur.includes(id)) {
          if (cur.length === 1) {
            toast("Cần chọn ít nhất 1 thuật toán xếp lịch.", true);
            return;
          }
          state.config.algorithms = cur.filter((x) => x !== id);
        } else {
          state.config.algorithms = [...cur, id];
        }
        renderApp();
      });
    });
    document.getElementById("adv-seeds").addEventListener("input", (e) => {
      state.config.seedsText = e.target.value;
    });
    document.getElementById("adv-limit").addEventListener("change", (e) => {
      state.config.limitSec = Math.max(1, Math.min(60, Number(e.target.value) || 20));
    });
    document.getElementById("adv-rl").addEventListener("change", (e) => {
      state.config.enableRl = e.target.checked;
      renderApp();
    });
    container.querySelectorAll(".adv-w").forEach((inp) => {
      inp.addEventListener("change", () => {
        state.config.weights[Number(inp.getAttribute("data-w"))] = Math.max(0, Number(inp.value) || 0);
      });
    });
  }
}

export { renderReviewView };
