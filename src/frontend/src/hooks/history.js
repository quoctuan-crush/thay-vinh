import { setStatus, toast } from "../components/notifications.js";
import { state } from "../entities/state.js";
import { renderApp, navigate } from "./navigation.js";
import { api } from "../services/api.js";

async function loadHistoryList() {
  state.historyLoading = true;
  renderApp();
  try {
    const resp = await api.history();
    const data = await resp.json();
    if (resp.ok && Array.isArray(data.items)) {
      state.historyItems = data.items;
    } else {
      toast(data.message || "Chưa kết nối được cơ sở dữ liệu Lịch sử.", true);
    }
  } catch (err) {
    toast("Không đọc được Lịch sử: " + err.message, true);
  } finally {
    state.historyLoading = false;
    if (state.view === "history") renderApp();
  }
}

async function openHistoryRecord(id) {
  setStatus("Đang tải lại lịch thi đã lưu...");
  const resp = await api.load(id);
  const data = await resp.json();
  if (!resp.ok || data.type === "error") {
    toast(data.message || "Không mở được đợt thi này.", true);
    return;
  }
  const valid = (data.runs || []).filter((r) => r.status === "SUCCEEDED" && r.schedule && r.schedule.length > 0);
  if (valid.length === 0) {
    toast("Đợt chạy này không có phương án lịch hợp lệ để hiển thị.", true);
    return;
  }
  state.outcomeCatalog = data.catalog;
  state.runs = data.runs;
  state.activeRunIndex = 0;
  state.fromHistory = true;
  state.filters = { query: "", slotId: "", courseId: "", roomId: "" };
  toast("Đã mở lịch đã lưu! Dữ liệu bạn đang soạn ở Bước 1 vẫn được giữ nguyên.");
  setStatus("Đang xem lịch từ Lịch sử.");
  navigate("results");
}

async function deleteHistoryRecord(id) {
  const resp = await api.remove(id);
  const data = await resp.json();
  if (resp.ok) {
    state.historyItems = state.historyItems.filter((x) => x.id !== id);
    state.deleteHistoryArmId = null;
    toast("Đã xóa đợt xếp lịch khỏi Lịch sử.");
    renderApp();
  } else {
    toast(data.message || "Không xóa được bản ghi này.", true);
  }
}

export { deleteHistoryRecord, loadHistoryList, openHistoryRecord };
