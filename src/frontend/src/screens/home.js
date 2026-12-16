import { icon } from "../components/icons.js";
import { renderMetricsBar } from "../components/metrics.js";
import { esc, isoToDmy } from "../entities/format.js";
import { state, validRuns, currentRun, hasOutcome } from "../entities/state.js";
import { addEmptyCourse } from "../hooks/editor.js";
import { navigate } from "../hooks/navigation.js";
import { loadSampleDataset } from "../hooks/sample.js";

function renderHomeView(container) {
  const valid = hasOutcome();
  const fresh = !valid && state.courses.length === 0 && state.rooms.length === 0;

  let leftTitle = "Xếp lịch thi tự động";
  let leftDesc = "Hệ thống tự động chọn ca, chia phòng đủ sĩ số và kiểm tra trùng ca theo mã sinh viên, giảng viên và các cặp môn đã khai báo.";
  let leftChoices = [];

  if (valid) {
    const run = currentRun();
    const slotsMap = new Map(state.outcomeCatalog.slots.map((s) => [s.slotId, s]));
    const grouped = new Map();
    for (const ex of run.schedule) {
      if (!grouped.has(ex.slotId)) grouped.set(ex.slotId, []);
      grouped.get(ex.slotId).push(ex);
    }
    const orderedSlots = [...grouped.keys()]
      .map((id) => slotsMap.get(id))
      .filter(Boolean)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    leftTitle = state.fromHistory ? "Tóm tắt lịch đã lưu" : "Các ca thi đã xếp xong";
    leftDesc = `Phương án đang chọn: ${run.algorithm} (kịch bản #${run.seed}) · Bấm vào từng ca để lọc xem chi tiết.`;
    orderedSlots.slice(0, 3).forEach((sl, idx) => {
      const list = grouped.get(sl.slotId) || [];
      const turns = list.reduce((s, e) => s + e.enrolled, 0);
      leftChoices.push({
        c: idx % 3,
        icon: "clock",
        title: `${isoToDmy(sl.date)}  ·  ${sl.time}  ·  Ca ${sl.slotId}`,
        sub: `${list.length} môn thi  ·  ${turns.toLocaleString("vi-VN")} lượt sinh viên`,
        action: () => {
          state.filters = { query: "", slotId: sl.slotId, courseId: "", roomId: "" };
          navigate("results");
        }
      });
    });
    if (leftChoices.length < 3) {
      leftChoices.push({
        c: 1,
        icon: "chart",
        title: "So sánh với các phương án khác",
        sub: `Đối chiếu ${validRuns().length} phương án hợp lệ về số ca và độ rải lịch`,
        action: () => navigate("compare")
      });
    }
  } else if (fresh) {
    leftChoices = [
      {
        c: 0,
        icon: "upload",
        title: "Cách 1 · Tải lên từ tệp CSV (Excel)",
        sub: "Chọn hoặc kéo thả 3 tệp CSV môn thi, ca thi và phòng thi vào ứng dụng.",
        action: () => navigate("sources")
      },
      {
        c: 1,
        icon: "pen",
        title: "Cách 2 · Nhập trực tiếp trên bảng",
        sub: "Gõ trực tiếp danh sách môn, tạo nhanh ca thi và khai báo phòng.",
        action: () => {
          if (state.courses.length === 0) addEmptyCourse();
          navigate("courses");
        }
      },
      {
        c: 2,
        icon: "sparkles",
        title: "Dùng thử ngay bằng bộ dữ liệu mẫu",
        sub: "Lần đầu sử dụng? Bấm để nạp sẵn 6 môn · 4 ca · 3 phòng và chạy thử ngay!",
        action: () => loadSampleDataset()
      }
    ];
  } else {
    leftTitle = "Tiếp tục hoàn thiện dữ liệu";
    leftDesc = state.rooms.length === 0
      ? "Bạn đã có môn thi. Hãy thêm ít nhất 1 phòng thi ở mục số 3 rồi bấm Tiếp tục xếp lịch."
      : state.courses.length === 0
        ? "Hãy nhập ít nhất 1 môn thi ở mục số 1 để có thể bắt đầu xếp lịch."
        : "Dữ liệu đã đủ 3 phần! Bạn có thể kiểm tra lại hoặc bấm Kiểm tra & Xếp lịch ở góc phải trên.";
    leftChoices = [
      {
        c: state.courses.length === 0 ? 3 : 0,
        icon: "book",
        title: `1. Bảng Môn thi (${state.courses.length} môn)`,
        sub: state.courses.length === 0 ? "Chưa có môn nào — bấm để thêm môn đầu tiên" : "Xem/sửa sĩ số, giảng viên và danh sách mã sinh viên",
        action: () => navigate("courses")
      },
      {
        c: 1,
        icon: "clock",
        title: `2. Bảng Ca thi (${state.slots.length} ca)`,
        sub: "Xem ngày giờ thi, số giám thị hoặc tạo nhanh ca cho nhiều ngày",
        action: () => navigate("slots")
      },
      {
        c: state.rooms.length === 0 ? 3 : 2,
        icon: "building",
        title: `3. Bảng Phòng thi (${state.rooms.length} phòng)`,
        sub: state.rooms.length === 0 ? "Cần thêm ít nhất 1 phòng thi để xếp chỗ" : "Xem sức chứa từng phòng và đánh dấu phòng máy tính",
        action: () => navigate("rooms")
      }
    ];
  }

  container.innerHTML = `
    <div class="view-animate">
      ${renderMetricsBar(valid)}
      <div class="split-grid">
        <div class="paper-card card-col">
          <div class="card-header">
            <h2>${esc(leftTitle)}</h2>
            ${!fresh && !valid ? `<button type="button" id="home-load-sample" class="btn btn-ghost btn-sm">${icon("sparkles")} <span>Nạp dữ liệu mẫu</span></button>` : ""}
          </div>
          <p class="card-desc">${esc(leftDesc)}</p>
          <div class="choice-list">
            ${leftChoices
              .map(
                (ch, i) => `
              <button type="button" class="choice-tile" data-home-choice="${i}">
                <span class="choice-circle c${ch.c}">${icon(ch.icon)}</span>
                <span class="choice-body">
                  <span class="choice-title">${esc(ch.title)}</span>
                  <span class="choice-sub">${esc(ch.sub)}</span>
                </span>
                <span class="choice-chevron">${icon("chevron-right")}</span>
              </button>`
              )
              .join("")}
          </div>
        </div>

        <div class="paper-card card-col">
          <div class="card-header">
            <h2>${valid ? " Tiện ích nhanh" : "Quy trình 3 bước đơn giản"}</h2>
            <button type="button" id="home-right-link" class="btn btn-ghost btn-sm">
              <span>${valid ? "Mở Lịch sử" : "Tải mẫu CSV"}</span> ${icon("arrow-up-right")}
            </button>
          </div>
          <div class="campus-illust campus-v0" aria-hidden="true"></div>
          <div class="guide-steps">
            <div class="guide-step-row"><span class="guide-num">01</span> <span>Chuẩn bị danh sách <b>Môn thi</b>, <b>Ca thi</b> và <b>Phòng thi</b>.</span></div>
            <div class="guide-step-row"><span class="guide-num">02</span> <span>Bấm <b>Xếp lịch</b> để máy tự phân ca & phòng không trùng lặp.</span></div>
            <div class="guide-step-row"><span class="guide-num">03</span> <span>Tra cứu theo mã sinh viên / phòng và <b>Xuất tệp Excel (CSV)</b>.</span></div>
          </div>
        </div>
      </div>
    </div>`;

  const metricTargets = valid
    ? [() => navigate("results"), () => navigate("results"), () => navigate("results")]
    : [() => navigate("courses"), () => navigate("slots"), () => navigate("rooms")];
  container.querySelectorAll("[data-metric-idx]").forEach((b) => {
    b.addEventListener("click", () => metricTargets[Number(b.getAttribute("data-metric-idx"))]());
  });
  container.querySelectorAll("[data-home-choice]").forEach((b) => {
    b.addEventListener("click", () => leftChoices[Number(b.getAttribute("data-home-choice"))].action());
  });
  const sampleBtn = document.getElementById("home-load-sample");
  if (sampleBtn) sampleBtn.addEventListener("click", loadSampleDataset);
  document.getElementById("home-right-link").addEventListener("click", () => {
    navigate(valid ? "history" : "sources");
  });
}

export { renderHomeView };
