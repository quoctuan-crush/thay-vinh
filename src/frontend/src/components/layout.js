import { icon } from "./icons.js";
import { esc } from "../entities/format.js";
import { state, hasOutcome } from "../entities/state.js";
import { downloadCsv } from "../hooks/export.js";
import { navigate, resetAllDraft } from "../hooks/navigation.js";
import { proceedToReview } from "../hooks/review.js";
import { runSolverStream, retryPendingSave } from "../hooks/solver.js";

function renderSidebar() {
  const topItems = [
    { id: "home", label: "Tổng quan", icon: "grid" },
    { id: "sources", label: "Nhập từ tệp", icon: "upload" },
    { id: "courses", label: "1. Môn thi", icon: "book", count: state.courses.length },
    { id: "slots", label: "2. Ca thi", icon: "clock", count: state.slots.length },
    { id: "rooms", label: "3. Phòng thi", icon: "building", count: state.rooms.length },
    { id: "review", label: "Xếp lịch thi", icon: "play" }
  ];
  if (hasOutcome()) {
    topItems.push(
      { id: "results", label: "Kết quả lịch", icon: "calendar-check" },
      { id: "compare", label: "So sánh phương án", icon: "chart" }
    );
  }

  const bottomItems = [
    { id: "history", label: "Lịch sử đã lưu", icon: "history" },
    { id: "help", label: "Hướng dẫn nhanh", icon: "help" }
  ];

  const renderGroup = (items) =>
    items
      .map((it) => {
        const active = state.view === it.id;
        const badge = typeof it.count === "number" ? `<span class="nav-count">${it.count}</span>` : "";
        return `
          <button type="button" class="nav-btn ${active ? "active" : ""}" data-nav="${it.id}" title="${esc(it.label)}">
            <span class="nav-icon">${icon(it.icon)}</span>
            <span class="nav-label">${esc(it.label)}</span>
            ${badge}
          </button>`;
      })
      .join("");

  document.getElementById("nav-top").innerHTML = renderGroup(topItems);
  document.getElementById("nav-bottom").innerHTML = renderGroup(bottomItems);

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => navigate(btn.getAttribute("data-nav")));
  });
}

function renderStepTrail(activeStep) {
  const steps = [
    { idx: 0, label: "Nhập dữ liệu", target: "courses" },
    { idx: 1, label: "Kiểm tra & Xếp lịch", target: "review" },
    { idx: 2, label: "Xem & Xuất lịch", target: "results" }
  ];
  return `<div class="step-trail">${steps
    .map((s, i) => {
      const cls = i < activeStep ? "done" : i === activeStep ? "current" : "";
      const canClick = i === 0 || (i === 1 && state.courses.length > 0 && state.rooms.length > 0) || (i === 2 && hasOutcome());
      const badge = i < activeStep ? icon("check") : i + 1;
      return `${i > 0 ? '<span class="step-sep">›</span>' : ""}
        <button type="button" class="step-node ${cls} ${canClick ? "clickable" : ""}" ${canClick ? `data-step-go="${s.target}"` : "disabled"}>
          <span class="step-badge">${badge}</span>
          <span>${esc(s.label)}</span>
        </button>`;
    })
    .join("")}</div>`;
}

function renderHeaderAndFooter() {
  const titleEl = document.getElementById("page-title");
  const subEl = document.getElementById("subtitle-wrap");
  const actionsEl = document.getElementById("topbar-actions");
  const botLeft = document.getElementById("bottom-left");
  const botRight = document.getElementById("bottom-right");

  const titles = {
    home: "Tổng quan",
    sources: "Nhập dữ liệu từ tệp",
    courses: "Bước 1/3 · Danh sách môn thi",
    slots: "Bước 1/3 · Thiết lập ca thi",
    rooms: "Bước 1/3 · Danh sách phòng thi",
    review: "Bước 2/3 · Kiểm tra & Xếp lịch",
    results: "Bước 3/3 · Kết quả lịch thi",
    compare: "So sánh các phương án xếp",
    history: "Lịch sử các đợt đã xếp",
    help: "Hướng dẫn sử dụng dễ hiểu"
  };
  titleEl.textContent = titles[state.view] || "ExamDesk";

  // Subtitle / Step Trail
  if (state.view === "home") {
    if (hasOutcome()) {
      subEl.innerHTML = state.fromHistory
        ? `<span>Đang mở lịch từ <b>Lịch sử đã lưu</b> · Bảng dữ liệu đang soạn vẫn được giữ nguyên</span>`
        : `<span>Đã xếp lịch thành công · Bạn có thể lọc xem theo ca, phòng hoặc xuất ra Excel (CSV)</span>`;
    } else if (state.courses.length === 0 && state.rooms.length === 0) {
      subEl.innerHTML = `<span>Chào mừng bạn! Hãy chọn 1 trong 3 cách bên dưới để bắt đầu kỳ thi mới</span>`;
    } else {
      subEl.innerHTML = `<span>Đang chuẩn bị dữ liệu: <b>${state.courses.length}</b> môn · <b>${state.slots.length}</b> ca · <b>${state.rooms.length}</b> phòng</span>`;
    }
  } else if (["sources", "courses", "slots", "rooms"].includes(state.view)) {
    subEl.innerHTML = renderStepTrail(0);
  } else if (state.view === "review") {
    subEl.innerHTML = renderStepTrail(1);
  } else if (state.view === "results" || state.view === "compare") {
    subEl.innerHTML = state.fromHistory
      ? `<span>Lịch sử đã lưu · Dữ liệu bạn đang nhập ở Bước 1 không bị ảnh hưởng</span>`
      : renderStepTrail(2);
  } else if (state.view === "history") {
    subEl.innerHTML = `<span>Mọi đợt xếp lịch đều hiển thị ngay tại đây — bấm chọn để xem lại hoặc xuất CSV</span>`;
  } else {
    subEl.innerHTML = `<span>Quy trình 3 bước đơn giản dành cho người lần đầu sử dụng ExamDesk</span>`;
  }

  subEl.querySelectorAll("[data-step-go]").forEach((b) => {
    b.addEventListener("click", () => {
      const dest = b.getAttribute("data-step-go");
      if (dest === "review") proceedToReview();
      else navigate(dest);
    });
  });

  // Top-right primary CTA buttons
  let actHtml = "";
  const hasAnyData = state.courses.length > 0 || state.rooms.length > 0 || hasOutcome();
  if (hasAnyData && ["home", "courses", "slots", "rooms", "results"].includes(state.view)) {
    if (state.confirmResetArm) {
      actHtml += `<button type="button" id="btn-reset-confirm" class="btn btn-danger">Xác nhận làm mới?</button>
                  <button type="button" id="btn-reset-cancel" class="btn btn-outline">Giữ lại</button>`;
    } else {
      actHtml += `<button type="button" id="btn-new-run" class="btn btn-ghost">${icon("plus")} <span>Kỳ thi mới</span></button>`;
    }
  }

  if (state.view === "home") {
    if (hasOutcome()) {
      actHtml += `<button type="button" id="cta-main" class="btn btn-primary btn-lg"><span>Xem bảng lịch thi</span> ${icon("arrow-right")}</button>`;
    } else if (state.courses.length > 0 && state.rooms.length > 0) {
      actHtml += `<button type="button" id="cta-main" class="btn btn-primary btn-lg"><span>Kiểm tra & Xếp lịch</span> ${icon("arrow-right")}</button>`;
    } else {
      actHtml += `<button type="button" id="cta-main" class="btn btn-primary btn-lg"><span>Bắt đầu nhập dữ liệu</span> ${icon("arrow-right")}</button>`;
    }
  } else if (["courses", "slots", "rooms"].includes(state.view)) {
    const nextLabel = state.courses.length === 0
      ? "Nhập môn thi"
      : state.rooms.length === 0
        ? "Tiếp theo: Thêm phòng thi"
        : "Tiếp tục xếp lịch";
    actHtml += `<button type="button" id="cta-proceed" class="btn btn-primary btn-lg"><span>${esc(nextLabel)}</span> ${icon("arrow-right")}</button>`;
  } else if (state.view === "review") {
    actHtml += `<button type="button" id="cta-solve" class="btn btn-primary btn-lg" ${state.solving ? "disabled" : ""}>
      <span>${state.solving ? "Đang xếp lịch..." : "Bắt đầu xếp lịch tự động"}</span> ${icon("arrow-right")}
    </button>`;
  } else if (state.view === "results") {
    actHtml += `<button type="button" id="cta-export-course" class="btn btn-outline">${icon("download")} <span>Xuất CSV theo môn</span></button>
                <button type="button" id="cta-export-room" class="btn btn-primary btn-lg">${icon("download")} <span>Xuất CSV theo phòng</span></button>`;
  }
  actionsEl.innerHTML = actHtml;

  // Bind top actions
  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  };
  bind("btn-new-run", () => {
    if (!state.dirty) {
      resetAllDraft();
    } else {
      state.confirmResetArm = true;
      renderHeaderAndFooter();
    }
  });
  bind("btn-reset-confirm", () => resetAllDraft());
  bind("btn-reset-cancel", () => {
    state.confirmResetArm = false;
    renderHeaderAndFooter();
  });
  bind("cta-main", () => {
    if (hasOutcome()) navigate("results");
    else if (state.courses.length > 0 && state.rooms.length > 0) proceedToReview();
    else if (state.courses.length > 0) navigate("rooms");
    else navigate("sources");
  });
  bind("cta-proceed", () => proceedToReview());
  bind("cta-solve", () => runSolverStream());
  bind("cta-export-course", () => downloadCsv(false));
  bind("cta-export-room", () => downloadCsv(true));

  // Bottom bar Back & Retry Save
  if (state.view !== "home") {
    botLeft.innerHTML = `<button type="button" id="btn-back" class="btn btn-ghost btn-sm">${icon("arrow-left")} <span>Quay lại</span></button>`;
    document.getElementById("btn-back").addEventListener("click", () => {
      if (["history", "compare", "help"].includes(state.view)) navigate(state.prevView || "home");
      else if (state.view === "results") navigate(state.fromHistory ? "history" : "review");
      else if (state.view === "review") navigate("courses");
      else navigate("home");
    });
  } else {
    botLeft.innerHTML = "";
  }

  if (state.pendingSaves.length && !state.solving) {
    botRight.innerHTML = `<button type="button" id="btn-retry-save" class="btn btn-outline btn-sm" ${state.saving ? "disabled" : ""}>Lưu lại vào Lịch sử (${state.pendingSaves.length})</button>`;
    document.getElementById("btn-retry-save").addEventListener("click", () => retryPendingSave(renderHeaderAndFooter));
  } else {
    botRight.innerHTML = "";
  }
}

export { renderHeaderAndFooter, renderSidebar };
