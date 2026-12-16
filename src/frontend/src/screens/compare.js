import { icon } from "../components/icons.js";
import { toast } from "../components/notifications.js";
import { esc } from "../entities/format.js";
import { state, validRuns, currentRun, hasOutcome } from "../entities/state.js";
import { navigate } from "../hooks/navigation.js";

function renderCompareView(container) {
  if (!hasOutcome()) {
    navigate("home");
    return;
  }
  const valids = validRuns();
  const active = currentRun();
  const allRuns = [...valids, ...state.runs.filter((r) => !valids.includes(r))];

  container.innerHTML = `
    <div class="view-animate">
      <div class="guide-banner">
        <div class="guide-banner-text">
          ${icon("chart")}
          <span><b>Cách đọc bảng:</b> Phương án tốt hơn là phương án dùng <b>ít ca thi hơn</b>; nếu bằng số ca thì chọn phương án có <b>điểm trải lịch thấp hơn</b> (sinh viên ít phải thi 2 ca liên tiếp).</span>
        </div>
      </div>

      <div class="paper-card editor-card">
        <div class="card-header">
          <h2>Đối chiếu toàn bộ ${allRuns.length} lượt chạy (${valids.length} phương án hợp lệ)</h2>
          <button type="button" id="cmp-back-res" class="btn btn-outline btn-sm">${icon("arrow-left")} <span>Về bảng lịch thi</span></button>
        </div>
        <div class="table-scroll">
          <table class="data-grid readonly">
            <thead>
              <tr>
                <th>Thuật toán</th>
                <th>Kịch bản</th>
                <th>Số ca dùng</th>
                <th>Số phòng dùng</th>
                <th>Điểm phạt</th>
                <th>Thời gian giải</th>
                <th>Đánh giá</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${allRuns
                .map((r, idx) => {
                  const validIdx = valids.indexOf(r);
                  const isBest = validIdx === 0;
                  const isCurrent = r === active;
                  const ok = validIdx >= 0;
                  const slotCnt = ok ? new Set(r.schedule.map((e) => e.slotId)).size : "—";
                  const roomCnt = ok ? new Set(r.schedule.flatMap((e) => e.rooms.map((x) => x.roomId))).size : "—";
                  const pen = r.finalPenalty != null ? Number(r.finalPenalty).toFixed(0) : "—";
                  const timeStr = r.elapsedMs != null ? `${Number(r.elapsedMs).toFixed(0)} ms` : "—";

                  return `<tr class="${isCurrent ? "selected-row" : ""}">
                    <td><strong>${esc(r.algorithm)}</strong></td>
                    <td>#${r.seed}</td>
                    <td><b>${slotCnt}</b></td>
                    <td>${roomCnt}</td>
                    <td>${pen} ${r.optimization === "RL_APPLIED" ? '<span class="badge badge-ok">RL giảm điểm</span>' : ""}</td>
                    <td>${timeStr}</td>
                    <td>
                      ${isBest ? '<span class="badge badge-best">★ Xếp hạng 1</span>' : ok ? '<span class="badge badge-ok">Hợp lệ</span>' : '<span class="badge badge-warn">Không thỏa</span>'}
                    </td>
                    <td style="text-align:right;">
                      ${ok ? `
                        <button type="button" class="btn ${isCurrent ? "btn-forest" : "btn-outline"} btn-sm" data-pick-run="${validIdx}">
                          ${isCurrent ? "Đang sử dụng" : "Chọn lịch này"}
                        </button>` : ""}
                    </td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;

  document.getElementById("cmp-back-res").addEventListener("click", () => navigate("results"));
  container.querySelectorAll("[data-pick-run]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeRunIndex = Number(btn.getAttribute("data-pick-run")) || 0;
      toast(`Đã chuyển sang phương án ${currentRun().algorithm} (#${currentRun().seed}).`);
      navigate("results");
    });
  });
}

export { renderCompareView };
