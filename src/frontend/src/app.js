import { icon, buildBrandSvg } from "./components/icons.js";
import { renderSidebar, renderHeaderAndFooter } from "./components/layout.js";
import { setStatus } from "./components/notifications.js";
import { startSplashAnimation, finishSplash } from "./components/splash.js";
import { state } from "./entities/state.js";
import { setupGlobalEvents } from "./hooks/events.js";
import { loadHistoryList } from "./hooks/history.js";
import { connectNavigation } from "./hooks/navigation.js";
import { renderCompareView } from "./screens/compare.js";
import { renderEditorView } from "./screens/editor.js";
import { renderHelpView } from "./screens/help.js";
import { renderHistoryView } from "./screens/history.js";
import { renderHomeView } from "./screens/home.js";
import { renderResultsView } from "./screens/results.js";
import { renderReviewView } from "./screens/review.js";
import { renderSourcesView } from "./screens/sources.js";
import { api } from "./services/api.js";

function renderScreen() {
  document.getElementById("app-shell").classList.toggle("collapsed", state.collapsed);
  renderSidebar();
  renderHeaderAndFooter();

  const stage = document.getElementById("stage");
  if (state.view === "home") renderHomeView(stage);
  else if (state.view === "sources") renderSourcesView(stage);
  else if (["courses", "slots", "rooms"].includes(state.view)) renderEditorView(stage);
  else if (state.view === "review") renderReviewView(stage);
  else if (state.view === "results") renderResultsView(stage);
  else if (state.view === "compare") renderCompareView(stage);
  else if (state.view === "history") renderHistoryView(stage);
  else if (state.view === "help") renderHelpView(stage);
}

async function boot() {
  document.getElementById("brand-mark-slot").innerHTML = buildBrandSvg();
  document.querySelectorAll("[data-icon]").forEach((el) => {
    el.innerHTML = icon(el.getAttribute("data-icon"));
  });
  startSplashAnimation();
  connectNavigation(renderScreen, loadHistoryList);
  setupGlobalEvents();
  renderScreen();

  const minSplash = new Promise((r) => setTimeout(r, 1180));
  const initCall = api.init()
    .then((r) => r.json())
    .catch(() => ({ dbReady: false, dbError: "Chưa kết nối được máy chủ cục bộ." }));

  const [info] = await Promise.all([initCall, minSplash]);
  state.dbReady = Boolean(info.dbReady);
  state.rlReady = Boolean(info.rlReady);
  if (!state.dbReady && info.dbError) {
    setStatus("Lưu ý: Chưa kết nối được MongoDB để lưu Lịch sử. Bạn vẫn có thể xếp lịch và xuất CSV bình thường.");
  } else {
    setStatus("Sẵn sàng! Chọn cách nhập dữ liệu hoặc bấm 'Dùng thử ngay bằng bộ dữ liệu mẫu' để bắt đầu.");
  }

  finishSplash();

}

boot();
