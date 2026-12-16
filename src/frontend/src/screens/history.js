import { icon } from "../components/icons.js";
import { esc } from "../entities/format.js";
import { state } from "../entities/state.js";
import { loadHistoryList, openHistoryRecord, deleteHistoryRecord } from "../hooks/history.js";
import { renderApp } from "../hooks/navigation.js";

function renderHistoryView(container) {
  const statusText = {
    COMPLETED: ["Hoàn tất", "badge-ok"],
    CANCELLED: ["Đã dừng", "badge-neutral"],
    FAILED: ["Chưa có lịch", "badge-warn"]
  };

  container.innerHTML = `
    <div class="view-animate">
      <div class="paper-card editor-card">
        <div class="card-header">
          <h2>Các đợt xếp lịch đã lưu trong máy (${state.historyItems.length})</h2>
          <button type="button" id="hist-refresh" class="btn btn-outline btn-sm" ${state.historyLoading ? "disabled" : ""}>Làm mới danh sách</button>
        </div>
        <p class="card-desc">Bấm <b>Mở xem lịch</b> ở bất kỳ dòng nào để tra cứu lại hoặc xuất tệp CSV. Dữ liệu bạn đang nhập dở ở Bước 1 vẫn được bảo toàn nguyên vẹn.</p>

        <div class="table-scroll">
          ${state.historyLoading ? `
            <div class="empty-state"><strong>Đang đọc dữ liệu lịch sử...</strong></div>
          ` : state.historyItems.length === 0 ? `
            <div class="empty-state">
              <strong>Chưa có đợt xếp lịch nào được lưu</strong>
              <span>Sau khi bạn chạy xếp lịch lần đầu tiên, kết quả sẽ tự động lưu vào đây để tra cứu lại bất cứ lúc nào.</span>
            </div>
          ` : `
            <table class="data-grid readonly">
              <thead>
                <tr>
                  <th>Thời điểm thực hiện</th>
                  <th>Quy mô dữ liệu</th>
                  <th>Phương án hợp lệ</th>
                  <th>Trạng thái</th>
                  <th style="text-align:right;">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                ${state.historyItems
                  .map((item) => {
                    const dt = new Date(item.createdAt).toLocaleString("vi-VN");
                    const [stLabel, stCls] = statusText[item.status] || [item.status, "badge-neutral"];
                    const canOpen = item.status === "COMPLETED" && item.succeeded > 0;
                    const isLegacy = String(item.id).startsWith("legacy:");
                    const armed = state.deleteHistoryArmId === item.id;
                    const scale = item.courseCount != null ? `${item.courseCount} môn · ${item.slotCount ?? "—"} ca` : (item.semesterId || "Đợt lưu trước");

                    return `<tr>
                      <td><strong>${esc(dt)}</strong></td>
                      <td>${esc(scale)}</td>
                      <td><b>${item.succeeded}</b> / ${item.runsTotal} phương án</td>
                      <td><span class="badge ${stCls}">${esc(stLabel)}</span></td>
                      <td style="text-align:right;white-space:nowrap;">
                        ${canOpen ? `<button type="button" class="btn btn-primary btn-sm" data-hist-open="${esc(item.id)}">Mở xem lịch ${icon("arrow-right")}</button>` : ""}
                        ${!isLegacy ? (
                          armed
                            ? `<button type="button" class="btn btn-danger btn-sm" data-hist-del-yes="${esc(item.id)}">Xác nhận xóa?</button>
                               <button type="button" class="btn btn-outline btn-sm" data-hist-del-no="1">Hủy</button>`
                            : `<button type="button" class="btn btn-ghost btn-sm" data-hist-del-arm="${esc(item.id)}" title="Xóa đợt này">${icon("trash")}</button>`
                        ) : ""}
                      </td>
                    </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          `}
        </div>
      </div>
    </div>`;

  document.getElementById("hist-refresh").addEventListener("click", loadHistoryList);
  container.querySelectorAll("[data-hist-open]").forEach((b) => {
    b.addEventListener("click", () => openHistoryRecord(b.getAttribute("data-hist-open")));
  });
  container.querySelectorAll("[data-hist-del-arm]").forEach((b) => {
    b.addEventListener("click", () => {
      state.deleteHistoryArmId = b.getAttribute("data-hist-del-arm");
      renderApp();
    });
  });
  container.querySelectorAll("[data-hist-del-no]").forEach((b) => {
    b.addEventListener("click", () => {
      state.deleteHistoryArmId = null;
      renderApp();
    });
  });
  container.querySelectorAll("[data-hist-del-yes]").forEach((b) => {
    b.addEventListener("click", () => deleteHistoryRecord(b.getAttribute("data-hist-del-yes")));
  });
}

export { renderHistoryView };
