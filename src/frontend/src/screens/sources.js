import { icon } from "../components/icons.js";
import { esc } from "../entities/format.js";
import { state } from "../entities/state.js";
import { addEmptyCourse } from "../hooks/editor.js";
import { stageBrowserFiles, applyStagedFiles, downloadTemplateCsv } from "../hooks/files.js";
import { renderApp, navigate } from "../hooks/navigation.js";
import { loadSampleDataset } from "../hooks/sample.js";
import { UPLOAD_SLOTS } from "../types/catalog.js";

function renderSourcesView(container) {
  const count = state.stagedFiles.filter(Boolean).length;
  const fixer = state.csvFixer;

  container.innerHTML = `
    <div class="view-animate">
      <div class="split-grid">
        <div class="paper-card card-col">
          <div class="card-header">
            <h2>Chọn hoặc kéo thả tệp dữ liệu</h2>
            <button type="button" id="btn-pick-multi" class="btn btn-soft btn-sm">${icon("upload")} <span>Chọn nhiều tệp cùng lúc</span></button>
          </div>
          <p class="card-desc">Bạn có thể chọn 1 hoặc cả 3 tệp CSV cùng lúc — ứng dụng tự nhận diện đúng loại tệp theo dòng tiêu đề.</p>

          ${fixer ? `
            <div class="inline-drawer" style="border-color:#e6a593;background:#fff7f4;">
              <div class="card-header">
                <strong style="color:var(--rust);">Sửa nhanh dòng ${fixer.line} trong tệp ${esc(fixer.source)}: ${esc(fixer.message)}</strong>
                <button type="button" id="btn-close-fixer" class="btn btn-ghost btn-sm">Đóng</button>
              </div>
              <textarea id="csv-fixer-text" class="field-textarea" rows="6">${esc(fixer.text)}</textarea>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <small style="color:var(--dim);">Chỉ sửa trên bản nạp tạm, tệp gốc trên máy bạn vẫn giữ nguyên.</small>
                <button type="button" id="btn-apply-fixer" class="btn btn-primary btn-sm">${icon("check")} <span>Kiểm tra & Nhập lại</span></button>
              </div>
            </div>
          ` : ""}

          <div class="choice-list">
            ${UPLOAD_SLOTS.map((sl, i) => {
              const staged = state.stagedFiles[i];
              return `
                <div style="display:flex;gap:8px;align-items:center;">
                  <button type="button" class="choice-tile ${staged ? "attached" : ""}" data-upload-slot="${i}">
                    <span class="choice-circle c${staged ? 0 : sl.c}">${icon(staged ? "check" : sl.icon)}</span>
                    <span class="choice-body">
                      <span class="choice-title">${esc(sl.title)}</span>
                      <span class="choice-sub">${esc(staged ? "Đã chọn: " + staged.name : sl.sub)}</span>
                    </span>
                    <span class="choice-chevron">${icon("chevron-right")}</span>
                  </button>
                  ${staged ? `<button type="button" class="btn btn-outline btn-sm" data-remove-file="${i}" title="Bỏ tệp này">${icon("x")}</button>` : ""}
                </div>`;
            }).join("")}
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:6px;">
            <span style="font-size:13px;font-weight:600;color:var(--green);">
              ${count === 0 ? "Hỗ trợ tệp CSV chuẩn UTF-8 (tối đa 15 MB/tệp)" : `Đã sẵn sàng ${count} tệp để nạp vào bảng`}
            </span>
            <button type="button" id="btn-apply-files" class="btn btn-primary" ${count === 0 ? "disabled" : ""}>
              <span>${count === 0 ? "Đưa dữ liệu vào bảng" : `Đưa ${count} tệp vào bảng`}</span> ${icon("arrow-right")}
            </button>
          </div>
        </div>

        <div class="paper-card card-col">
          <div class="card-header">
            <h2>Chưa có sẵn tệp CSV?</h2>
            <button type="button" id="src-load-sample" class="btn btn-soft btn-sm">${icon("sparkles")} <span>Nạp dữ liệu mẫu</span></button>
          </div>
          <div class="campus-illust campus-v1" aria-hidden="true"></div>
          <button type="button" id="src-go-manual" class="btn btn-outline" style="width:100%;">
            ${icon("pen")} <span>${state.courses.length > 0 ? "Quay về bảng dữ liệu đang nhập" : "Tự gõ trực tiếp vào bảng (không cần tệp)"}</span>
          </button>
          <div>
            <strong style="font-size:14.5px;display:block;margin-bottom:3px;">Tải biểu mẫu Excel (CSV) có ví dụ sẵn</strong>
            <small style="color:var(--dim);display:block;margin-bottom:8px;">Mở bằng Excel, điền danh sách của trường bạn rồi tải lên lại:</small>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" data-dl-tpl="0">${icon("download")} <span>Mẫu Môn thi</span></button>
              <button type="button" class="btn btn-outline btn-sm" data-dl-tpl="1">${icon("download")} <span>Mẫu Đăng ký SV</span></button>
              <button type="button" class="btn btn-outline btn-sm" data-dl-tpl="2">${icon("download")} <span>Mẫu Ca thi</span></button>
              <button type="button" class="btn btn-outline btn-sm" data-dl-tpl="3">${icon("download")} <span>Mẫu Phòng thi</span></button>
            </div>
          </div>
        </div>
      </div>
      <input type="file" id="hidden-file-input" style="display:none;" />
    </div>`;

  const fileInput = document.getElementById("hidden-file-input");
  let activeTargetSlot = -1;

  document.getElementById("btn-pick-multi").addEventListener("click", () => {
    activeTargetSlot = -1;
    fileInput.multiple = true;
    fileInput.accept = ".csv,.col,.dimacs,.dim,.edge,.txt";
    fileInput.value = "";
    fileInput.click();
  });

  container.querySelectorAll("[data-upload-slot]").forEach((tile) => {
    const idx = Number(tile.getAttribute("data-upload-slot"));
    tile.addEventListener("click", () => {
      activeTargetSlot = idx;
      fileInput.multiple = false;
      fileInput.accept = UPLOAD_SLOTS[idx].accept;
      fileInput.value = "";
      fileInput.click();
    });
    tile.addEventListener("dragover", (e) => {
      e.preventDefault();
      tile.classList.add("drag-over");
    });
    tile.addEventListener("dragleave", () => tile.classList.remove("drag-over"));
    tile.addEventListener("drop", (e) => {
      e.preventDefault();
      tile.classList.remove("drag-over");
      stageBrowserFiles(e.dataTransfer.files, idx);
    });
  });

  fileInput.addEventListener("change", () => stageBrowserFiles(fileInput.files, activeTargetSlot));

  container.querySelectorAll("[data-remove-file]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.stagedFiles[Number(btn.getAttribute("data-remove-file"))] = null;
      renderApp();
    });
  });

  document.getElementById("btn-apply-files").addEventListener("click", applyStagedFiles);
  document.getElementById("src-load-sample").addEventListener("click", loadSampleDataset);
  document.getElementById("src-go-manual").addEventListener("click", () => {
    if (state.courses.length === 0) addEmptyCourse();
    navigate("courses");
  });
  container.querySelectorAll("[data-dl-tpl]").forEach((b) => {
    b.addEventListener("click", () => downloadTemplateCsv(Number(b.getAttribute("data-dl-tpl"))));
  });

  if (fixer) {
    const ta = document.getElementById("csv-fixer-text");
    // Highlight offending line automatically
    const lines = fixer.text.split("\n");
    const targetIdx = Math.max(0, Math.min(lines.length - 1, fixer.line - 1));
    let startPos = 0;
    for (let i = 0; i < targetIdx; i++) startPos += lines[i].length + 1;
    setTimeout(() => {
      ta.focus();
      ta.setSelectionRange(startPos, startPos + lines[targetIdx].length);
    }, 40);

    document.getElementById("btn-close-fixer").addEventListener("click", () => {
      state.csvFixer = null;
      renderApp();
    });
    document.getElementById("btn-apply-fixer").addEventListener("click", () => {
      state.stagedFiles[fixer.which].text = ta.value;
      state.csvFixer = null;
      applyStagedFiles();
    });
  }
}

export { renderSourcesView };
