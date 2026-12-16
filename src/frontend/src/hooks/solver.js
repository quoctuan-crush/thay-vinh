import { setStatus, toast } from "../components/notifications.js";
import { parseSeeds } from "../entities/format.js";
import { state } from "../entities/state.js";
import { loadHistoryList } from "./history.js";
import { renderApp, navigate } from "./navigation.js";
import { api } from "../services/api.js";
import { readEvents } from "../services/stream.js";

async function runSolverStream() {
  if (state.solving || !state.preparedCatalog) return;
  const seeds = parseSeeds(state.config.seedsText);
  if (!seeds) {
    toast("Các số kịch bản (seed) phải là số nguyên không trùng nhau, cách nhau dấu phẩy (VD: 17, 31).", true);
    return;
  }
  const algos = state.config.algorithms.filter((a) => !(a === "EXACT" && state.preparedCatalog.courses.length > 16));
  if (algos.length === 0) {
    toast("Hãy chọn ít nhất 1 thuật toán phù hợp.", true);
    return;
  }
  if (algos.length * seeds.length > 240) {
    toast("Mỗi đợt chạy tối đa 240 phương án. Hãy giảm bớt số kịch bản.", true);
    return;
  }

  state.solving = true;
  state.solveError = "";
  state.solveProgress = { finished: 0, total: algos.length * seeds.length, message: "Đang khởi tạo bộ giải Python..." };
  setStatus("Đang chạy thuật toán xếp lịch và gán phòng...");
  renderApp();

  try {
    const resp = await api.solve({
      catalog: state.preparedCatalog,
      config: {
        algorithms: algos,
        seeds,
        limitMs: Math.round(state.config.limitSec * 1000),
        enableRl: Boolean(state.config.enableRl && state.rlReady),
        maxRlSteps: state.config.maxRlSteps,
        weights: state.config.weights,
        roomIds: state.preparedCatalog.rooms.map((r) => r.roomId)
      }
    });

    if (!resp.ok || !resp.body) {
      const error = await resp.json().catch(() => ({}));
      throw new Error(error.message || "Không mở được luồng xếp lịch.");
    }
    for await (const evt of readEvents(resp.body)) {
      if (evt.type === "progress") {
        state.solveProgress = evt;
        const message = document.getElementById("progress-message");
        if (message) {
          message.textContent = evt.message;
          document.getElementById("progress-count").textContent = [evt.finished, evt.total].join("/");
          document.getElementById("solve-progress").style.width = Math.round(100 * evt.finished / evt.total) + "%";
        }
      } else if (evt.type === "error") {
        throw new Error(evt.message);
      } else if (evt.type === "result") {
        state.solving = false;
        if (evt.pendingSave) state.pendingSaves.push(evt.pendingSave);
        state.dbReady = Boolean(evt.saved);
        if (evt.status === "CANCELLED") {
          state.solveError = evt.message;
          setStatus(evt.message);
          renderApp();
          return;
        }
        const valid = (evt.runs || []).filter((r) => r.status === "SUCCEEDED" && r.schedule && r.schedule.length > 0);
        if (valid.length > 0) {
          state.outcomeCatalog = state.preparedCatalog;
          state.runs = evt.runs;
          state.activeRunIndex = 0;
          state.fromHistory = false;
          state.dirty = false;
          state.filters = { query: "", slotId: "", courseId: "", roomId: "" };
          toast(`Xếp lịch hoàn tất (${valid.length}/${evt.runs.length} phương án hợp lệ)!`);
          setStatus(evt.saved ? `${evt.message} Đã tự động lưu vào Lịch sử.` : `${evt.message} (Chưa lưu được Lịch sử: ${evt.saveError})`);
          navigate("results");
          return;
        } else {
          state.solveError = evt.message || "Chưa tìm được lịch thỏa mãn mọi ràng buộc. Hãy thử thêm ca thi hoặc thêm phòng.";
          setStatus(state.solveError, true);
          return;
        }
      }
    }
    throw new Error("Luồng xếp lịch bị ngắt trước khi nhận kết quả. Hãy kiểm tra Lịch sử.");

  } catch (err) {
    state.solveError = err.message || String(err);
    setStatus(state.solveError, true);
    toast(state.solveError, true);
  } finally {
    state.solving = false;
    renderApp();
  }
}

async function retryPendingSave(refreshHeader) {
  if (state.saving || !state.pendingSaves.length) return;
  state.saving = true;
  refreshHeader();
  try {
    while (state.pendingSaves.length) {
      const resp = await api.retrySave(state.pendingSaves[0]);

      const result = await resp.json();
      if (!resp.ok || !result.saved) throw new Error(result.message || "Chưa kết nối được MongoDB.");
      state.pendingSaves.shift();
    }
    state.dbReady = true;
    toast("Đã lưu các đợt vào Lịch sử.");
    setStatus("Đã lưu vào Lịch sử.");
    if (state.view === "history") await loadHistoryList();
  } catch (error) {
    toast(error.message || "Lưu chưa thành công. Hãy thử lại trước khi đóng cửa sổ.", true);
  } finally {
    state.saving = false;
    refreshHeader();
  }
}

export { retryPendingSave, runSolverStream };
