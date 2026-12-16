import { setStatus, toast } from "../components/notifications.js";
import { defaultSlots, state } from "../entities/state.js";

// Register the renderer once at startup to keep screen dependencies one-way.
let renderApp;
let onHistory;

function connectNavigation(render, historyLoader) {
  renderApp = render;
  onHistory = historyLoader;
}

function navigate(target) {
  if (state.solving && target !== "review") {
    toast("Đang xếp lịch, bấm Dừng xếp lịch nếu bạn muốn chuyển màn hình.", true);
    return;
  }
  state.confirmResetArm = false;
  state.deleteHistoryArmId = null;
  if (target !== state.view) {
    if (!["history", "compare", "help"].includes(state.view)) {
      state.prevView = state.view;
    }
    state.view = target;
  }
  if (target === "history") {
    onHistory();
  }
  renderApp();
}

function resetAllDraft() {
  state.courses = [];
  state.slots = defaultSlots();
  state.rooms = [];
  state.invigilatorsPerRoom = 2;
  state.dirty = false;
  state.stagedFiles = [null, null, null, null];
  state.csvFixer = null;
  state.outcomeCatalog = null;
  state.runs = [];
  state.fromHistory = false;
  state.confirmResetArm = false;
  setStatus("Đã tạo trang làm việc mới. Lịch sử các đợt cũ vẫn được giữ nguyên.");
  navigate("sources");
}

export { connectNavigation, navigate, renderApp, resetAllDraft };
