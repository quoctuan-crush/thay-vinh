/* ExamDesk · Giao diện một cửa sổ */
(() => {
  "use strict";

  // ==================== SVG ICONS & 12-PETAL LAYERED BRAND LOGO ====================
  const ICONS = {
    "grid": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>',
    "upload": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    "book": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    "clock": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    "building": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>',
    "play": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m10 14 4 2.5-4 2.5v-5Z"/></svg>',
    "calendar-check": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>',
    "chart": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    "history": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>',
    "help": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    "panel-left": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
    "plus": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    "trash": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    "download": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    "arrow-right": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    "arrow-left": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    "arrow-up-right": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>',
    "chevron-right": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    "search": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    "check": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    "x": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    "users": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    "sliders": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>',
    "sparkles": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
    "pen": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    "alert": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
  };

  function icon(name) {
    return ICONS[name] || "";
  }

  function makePetalPath(innerY, outerY, halfW) {
    const oY = Math.max(innerY + 0.25, outerY);
    const midY = (innerY + oY) * 0.52;
    const c1x = (-halfW * 1.12).toFixed(2);
    const c1y = (-innerY - (midY - innerY) * 0.55).toFixed(2);
    const c2x = (-halfW * 1.05).toFixed(2);
    const c2y = (-oY + (oY - midY) * 0.45).toFixed(2);
    const r1x = (halfW * 1.12).toFixed(2);
    const r2x = (halfW * 1.05).toFixed(2);
    return `M 0 ${(-innerY).toFixed(2)} C ${c1x} ${c1y}, ${c2x} ${c2y}, 0 ${(-oY).toFixed(2)} C ${r2x} ${c2y}, ${r1x} ${c1y}, 0 ${(-innerY).toFixed(2)} Z`;
  }

  function buildBrandSvg() {
    const mainD = makePetalPath(6.0, 26.0, 5.6);
    const subD = makePetalPath(6.46, 23.54, 4.62);
    let maskCuts = "";
    let subs = "";
    let mains = "";
    for (let i = 0; i < 6; i++) {
      maskCuts += `<path transform="rotate(${i * 60})" d="${mainD}" />`;
      subs += `<path transform="rotate(${30 + i * 60})" d="${subD}" />`;
      mains += `<path transform="rotate(${i * 60})" d="${mainD}" fill="url(#brand-petal-grad)" />`;
    }
    return `
      <svg viewBox="-28 -28 56 56" aria-hidden="true">
        <defs>
          <linearGradient id="brand-petal-grad" x1="0" y1="-26" x2="0" y2="-6" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#3a7a5f" />
            <stop offset="100%" stop-color="#14382b" />
          </linearGradient>
          <mask id="brand-sub-mask">
            <rect x="-28" y="-28" width="56" height="56" fill="#fff" />
            <g fill="#000" stroke="#000" stroke-width="2.1" stroke-linejoin="round">${maskCuts}</g>
            <circle cx="0" cy="0" r="7.23" fill="#000" />
          </mask>
          <mask id="brand-main-mask">
            <rect x="-28" y="-28" width="56" height="56" fill="#fff" />
            <circle cx="0" cy="0" r="7.23" fill="#000" />
          </mask>
        </defs>
        <g mask="url(#brand-sub-mask)" fill="#74b095">${subs}</g>
        <g mask="url(#brand-main-mask)">${mains}</g>
        <circle cx="0" cy="0" r="4.06" fill="#14382b" />
      </svg>`;
  }

  // ==================== 60 FPS CENTER-TO-PETAL LOADING ANIMATION ====================
  let splashActive = true;
  function startSplashAnimation() {
    const maskGroup = document.getElementById("sp-mask-cutouts");
    const subLayer = document.getElementById("sp-sub-layer");
    const mainLayer = document.getElementById("sp-main-layer");
    const raysLayer = document.getElementById("sp-rays-layer");
    const statusEl = document.getElementById("splash-status");
    const t0 = performance.now();

    function mixHex(c1, c2, t) {
      const k = Math.max(0, Math.min(1, t));
      const r = Math.round(c1[0] + (c2[0] - c1[0]) * k);
      const g = Math.round(c1[1] + (c2[1] - c1[1]) * k);
      const b = Math.round(c1[2] + (c2[2] - c1[2]) * k);
      return `rgb(${r},${g},${b})`;
    }

    const mutedMain = [196, 214, 205];
    const mutedSub = [212, 224, 217];
    const brightSage = [116, 176, 149];
    const deepForest = [20, 56, 43];
    const emerald = [58, 122, 95];
    const mist = [236, 235, 231];

    function frame(now) {
      if (!splashActive) return;
      const sec = (now - t0) / 1000;
      const cyclePos = (sec * 10.2) % 12;

      let maskHtml = "";
      let subHtml = "";
      let mainHtml = "";
      let raysHtml = "";

      for (let k = 0; k < 6; k++) {
        // Secondary petal (slot = 2k + 1)
        const sSlot = k * 2 + 1;
        const sT = Math.max(0, Math.min(1, (sec - sSlot * 0.018) / 0.36));
        const sBloom = sT <= 0 ? 0.16 : 1 - Math.pow(1 - sT, 3);
        const sBehind = (cyclePos - sSlot + 12) % 12;
        const sPulse = sBehind < 4.5 ? Math.pow(1 - sBehind / 4.5, 1.45) : 0;

        const subIn = 6.46 * sBloom;
        const subOut = (6.46 + (23.54 - 6.46) * sBloom) * (1 + 0.065 * sPulse);
        const subHalf = 4.62 * (0.35 + 0.65 * sBloom);
        const subCol = mixHex(mutedSub, brightSage, Math.min(1, sPulse * 1.25));
        subHtml += `<path transform="rotate(${30 + k * 60})" d="${makePetalPath(subIn, subOut, subHalf)}" fill="${subCol}" />`;

        // Primary petal (slot = 2k)
        const mSlot = k * 2;
        const mT = Math.max(0, Math.min(1, (sec - mSlot * 0.018) / 0.36));
        const mBloom = mT <= 0 ? 0.16 : 1 - Math.pow(1 - mT, 3);
        const mBehind = (cyclePos - mSlot + 12) % 12;
        const mPulse = mBehind < 4.5 ? Math.pow(1 - mBehind / 4.5, 1.45) : 0;

        const mainIn = 6.0 * mBloom;
        const mainOut = (6.0 + (26.0 - 6.0) * mBloom) * (1 + 0.065 * mPulse);
        const mainHalf = 5.6 * (0.35 + 0.65 * mBloom);
        const mPath = makePetalPath(mainIn, mainOut, mainHalf);
        maskHtml += `<path transform="rotate(${k * 60})" d="${mPath}" />`;

        const mCol = mixHex(mutedMain, mPulse > 0.55 ? deepForest : emerald, Math.min(1, mPulse * 1.28));
        mainHtml += `<path transform="rotate(${k * 60})" d="${mPath}" fill="${mCol}" />`;
      }

      // Radial rays pointing outward from the center core to each active petal ("chĩa từ tâm đến các cánh")
      for (let slot = 0; slot < 12; slot++) {
        const behind = (cyclePos - slot + 12) % 12;
        const pulse = behind < 4.5 ? Math.pow(1 - behind / 4.5, 1.45) : 0;
        if (pulse <= 0.08) continue;
        const rayEnd = (4.06 + (7.25 - 4.06 + 1.45) * Math.min(1, pulse * 1.18)).toFixed(2);
        const halfW = (0.55 + 0.88 * pulse).toFixed(2);
        const target = slot % 2 === 0 ? deepForest : brightSage;
        const col = mixHex(mist, target, Math.min(1, pulse * 1.15));
        raysHtml += `<polygon transform="rotate(${slot * 30})" points="-${halfW},-2.2 0,-${rayEnd} ${halfW},-2.2" fill="${col}" />`;
      }

      maskGroup.innerHTML = maskHtml;
      subLayer.innerHTML = subHtml;
      mainLayer.innerHTML = mainHtml;
      raysLayer.innerHTML = raysHtml;
      statusEl.textContent = "Đang tải" + ".".repeat(1 + (Math.floor(sec * 3.5) % 3));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ==================== APP STATE ====================
  const CSV_HEADERS = [
    "ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh",
    "ma_sv,ma_mon,ten_mon",
    "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da",
    "ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong"
  ];

  const ALGO_INFO = [
    { id: "DSATUR", name: "DSATUR (Khuyên dùng)", desc: "Ưu tiên xếp trước các môn khó, ít ca trống nhất" },
    { id: "WP", name: "Welsh-Powell (Nhanh)", desc: "Xếp từ môn có nhiều xung đột sinh viên nhất" },
    { id: "FF", name: "First-Fit", desc: "Đưa môn vào ca hợp lệ đầu tiên tìm thấy" },
    { id: "BF", name: "Best-Fit", desc: "Tận dụng tối đa các ca còn vừa khít chỗ trống" },
    { id: "TABU", name: "Tabu Search", desc: "Tìm kiếm lân cận giúp rải đều lịch thi sinh viên" },
    { id: "SA", name: "Simulated Annealing", desc: "Tôi luyện mô phỏng để giảm thi liền ca" },
    { id: "GA", name: "Di truyền (GA)", desc: "Lai ghép nhiều phương án để tìm lịch tối ưu" },
    { id: "ACO", name: "Đàn kiến (ACO)", desc: "Tối ưu bầy đàn cho bộ dữ liệu nhiều ràng buộc" },
    { id: "EXACT", name: "Duyệt chính xác (≤16 môn)", desc: "Quay lui để tìm lịch hợp lệ cho tối đa 16 môn" }
  ];

  function defaultSlots() {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    const label = `${dd}/${mm}/${yyyy}`;
    return [
      { slotId: "C1", date: label, time: "07:30", invigilators: "6", maxRooms: "3" },
      { slotId: "C2", date: label, time: "13:30", invigilators: "6", maxRooms: "3" }
    ];
  }

  const state = {
    view: "home",          // home | sources | courses | slots | rooms | review | results | compare | history | help
    prevView: "home",
    collapsed: false,
    dbReady: false,
    rlReady: false,
    invigilatorsPerRoom: 2,
    courses: [],
    slots: defaultSlots(),
    rooms: [],
    dirty: false,

    // Staged files on 'sources' view
    stagedFiles: [null, null, null, null], // { name, text }
    csvFixer: null, // { which, source, line, message, text }

    // Editor tools (all inline, 0 popups!)
    selectedCourseIdx: 0,
    rosterDrawerOpen: false,
    slotPlannerOpen: false,
    advancedOpen: false,
    confirmResetArm: false,
    deleteHistoryArmId: null,
    findQuery: "",

    // Solver & Outcome
    config: {
      algorithms: ["DSATUR", "WP"],
      seedsText: "17, 31",
      limitSec: 20,
      enableRl: false,
      maxRlSteps: 40,
      weights: [3, 1, 5, 2]
    },
    preparedCatalog: null,
    solving: false,
    solveProgress: { finished: 0, total: 4, message: "" },
    solveError: "",
    pendingSaves: [],
    saving: false,

    // Result viewer
    outcomeCatalog: null,
    runs: [],
    activeRunIndex: 0,
    fromHistory: false,
    filters: { query: "", slotId: "", courseId: "", roomId: "" },

    // History cache
    historyItems: [],
    historyLoading: false
  };

  // ==================== HELPERS & VALIDATION ====================
  const CODE_RE = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/;

  function plainText(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/đ/g, "d");
  }

  function splitCodes(raw) {
    return String(raw || "")
      .split(/[\s,|;]+/)
      .map((x) => x.trim())
      .filter(Boolean);
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseDmyToIso(dmy) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dmy || "").trim());
    if (!m) return null;
    const dd = Number(m[1]), mm = Number(m[2]), yyyy = Number(m[3]);
    const dt = new Date(yyyy, mm - 1, dd);
    if (dt.getFullYear() !== yyyy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return null;
    return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
  }

  function isoToDmy(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
    return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
  }

  function validRuns() {
    return state.runs.filter((r) => r && r.status === "SUCCEEDED" && Array.isArray(r.schedule) && r.schedule.length > 0);
  }

  function currentRun() {
    const list = validRuns();
    return list[state.activeRunIndex] || list[0] || null;
  }

  function hasOutcome() {
    return Boolean(state.outcomeCatalog && currentRun());
  }

  function setStatus(text, isError = false) {
    const el = document.getElementById("status-note");
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("error", Boolean(isError));
  }

  function toast(text, isError = false) {
    const box = document.getElementById("toast-box");
    const item = document.createElement("div");
    item.className = "toast-item" + (isError ? " err" : "");
    item.innerHTML = `${icon(isError ? "alert" : "check")} <span>${esc(text)}</span>`;
    box.appendChild(item);
    setTimeout(() => {
      item.style.opacity = "0";
      item.style.transform = "translateY(8px)";
      item.style.transition = "all 0.22s ease";
      setTimeout(() => item.remove(), 230);
    }, 3100);
  }

  function markEdited() {
    state.dirty = true;
    if (state.outcomeCatalog && !state.fromHistory) {
      state.outcomeCatalog = null;
      state.runs = [];
      state.activeRunIndex = 0;
    }
  }

  function validateCourseCell(row, idx, field) {
    const val = String(row[field] ?? "").trim();
    if (field === "courseId") {
      if (!val) return "Cần nhập mã môn (VD: MATH101)";
      if (!CODE_RE.test(val)) return "Mã môn dùng chữ không dấu, số, gạch ngang hoặc gạch dưới";
      if (state.courses.some((r, i) => i !== idx && r.courseId.trim() === val)) return `Mã môn ${val} bị trùng`;
    } else if (field === "name") {
      if (!val) return "Cần nhập tên môn thi";
    } else if (field === "enrolled") {
      const n = Number(val);
      if (!/^\d+$/.test(val) || n < 1 || n > 1000000) return "Sĩ số từ 1 đến 1.000.000";
      const sids = splitCodes(row.studentIds);
      if (sids.length > 0 && sids.length !== n) return `Sĩ số (${n}) chưa khớp số mã SV (${sids.length})`;
    } else if (field === "durationMinutes") {
      if (val && (!/^\d+$/.test(val) || Number(val) < 1 || Number(val) > 600)) return "Số phút từ 1 đến 600";
    } else if (field === "allowedSlotIds") {
      const codes = splitCodes(val);
      const slotSet = new Set(state.slots.map((s) => s.slotId.trim()));
      const bad = codes.find((c) => !slotSet.has(c));
      if (bad) return `Chưa có mã ca ${bad} ở bảng Ca thi`;
    }
    return "";
  }

  function validateSlotCell(row, idx, field) {
    const val = String(row[field] ?? "").trim();
    if (field === "slotId") {
      if (!CODE_RE.test(val)) return "Mã ca dùng chữ không dấu hoặc số (VD: C1)";
      if (state.slots.some((r, i) => i !== idx && r.slotId.trim() === val)) return `Mã ca ${val} bị trùng`;
    } else if (field === "date") {
      if (!parseDmyToIso(val)) return "Nhập đúng ngày/tháng/năm (VD: 21/12/2026)";
    } else if (field === "time") {
      if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(val)) return "Nhập giờ 24h (VD: 07:30)";
    } else if (field === "invigilators") {
      if (!/^\d+$/.test(val)) return "Nhập số giám thị ≥ 0";
    } else if (field === "maxRooms") {
      if (!/^\d+$/.test(val) || Number(val) < 1) return "Số phòng tối đa ≥ 1";
    }
    return "";
  }

  function validateRoomCell(row, idx, field) {
    const val = String(row[field] ?? "").trim();
    if (field === "roomId") {
      if (!val) return "Cần nhập mã phòng (VD: A101)";
      if (!CODE_RE.test(val)) return "Mã phòng dùng chữ không dấu hoặc số";
      if (state.rooms.some((r, i) => i !== idx && r.roomId.trim() === val)) return `Mã phòng ${val} bị trùng`;
    } else if (field === "building") {
      if (!val) return "Cần nhập tên tòa nhà (VD: Tòa A)";
    } else if (field === "capacity") {
      if (!/^\d+$/.test(val) || Number(val) < 1) return "Số chỗ ngồi ≥ 1";
    } else if (field === "availableSlotIds") {
      const codes = splitCodes(val);
      const slotSet = new Set(state.slots.map((s) => s.slotId.trim()));
      const bad = codes.find((c) => !slotSet.has(c));
      if (bad) return `Chưa có mã ca ${bad} ở bảng Ca thi`;
    }
    return "";
  }

  // ==================== NAVIGATION & CHROME RENDERING ====================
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
      loadHistoryList();
    }
    renderApp();
  }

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
      document.getElementById("btn-retry-save").addEventListener("click", retryPendingSave);
    } else {
      botRight.innerHTML = "";
    }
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

  // ==================== VIEW 1: HOME (TỔNG QUAN) ====================
  function renderMetricsBar(forOutcome) {
    if (forOutcome && hasOutcome()) {
      const run = currentRun();
      const cat = state.outcomeCatalog;
      const usedSlots = new Set(run.schedule.map((e) => e.slotId));
      const usedRooms = new Set(run.schedule.flatMap((e) => e.rooms.map((r) => r.roomId)));
      const totalTurns = run.schedule.reduce((s, e) => s + Number(e.enrolled || 0), 0);
      const usedDays = new Set(cat.slots.filter((s) => usedSlots.has(s.slotId)).map((s) => s.date)).size;
      const labCount = cat.rooms.filter((r) => usedRooms.has(r.roomId) && r.lab).length;

      const cards = [
        { t: 0, icon: "book", label: "Môn thi đã xếp", val: run.schedule.length, tag: `${totalTurns.toLocaleString("vi-VN")} lượt dự thi`, go: () => navigate("results") },
        { t: 1, icon: "clock", label: "Ca thi sử dụng", val: usedSlots.size, tag: `Trong ${usedDays} ngày thi`, go: () => navigate("results") },
        { t: 2, icon: "building", label: "Phòng thi sử dụng", val: usedRooms.size, tag: labCount ? `${labCount} phòng máy` : "Đủ chỗ ngồi", go: () => navigate("results") }
      ];
      return buildMetricsHtml(cards);
    }

    const totalStudents = state.courses.reduce((s, c) => s + (Number(c.enrolled) > 0 ? Number(c.enrolled) : 0), 0);
    const totalSeats = state.rooms.reduce((s, r) => s + (Number(r.capacity) > 0 ? Number(r.capacity) : 0), 0);
    const slotDays = new Set(state.slots.map((s) => s.date.trim()).filter(Boolean)).size;

    const cards = [
      {
        t: 0,
        icon: "book",
        label: "1. Môn thi",
        val: state.courses.length,
        tag: state.courses.length === 0 ? "Bấm để nhập môn" : `${totalStudents.toLocaleString("vi-VN")} lượt thi`,
        warn: state.courses.length === 0,
        go: () => navigate("courses")
      },
      {
        t: 1,
        icon: "clock",
        label: "2. Ca thi",
        val: state.slots.length,
        tag: state.slots.length === 0 ? "Bấm thiết lập ca" : `${slotDays} ngày thi sẵn sàng`,
        warn: state.slots.length < 2,
        go: () => navigate("slots")
      },
      {
        t: 2,
        icon: "building",
        label: "3. Phòng thi",
        val: state.rooms.length,
        tag: state.rooms.length === 0 ? "Bấm thêm phòng" : `Tổng ${totalSeats.toLocaleString("vi-VN")} chỗ`,
        warn: state.rooms.length === 0,
        go: () => navigate("rooms")
      }
    ];
    return buildMetricsHtml(cards);
  }

  function buildMetricsHtml(cards) {
    return `<div class="metrics-grid">${cards
      .map(
        (c, i) => `
      <button type="button" class="metric-card" data-metric-idx="${i}">
        <div class="metric-top">
          <span class="metric-icon t${c.t}">${icon(c.icon)}</span>
          <span class="metric-label">${esc(c.label)}</span>
          <span class="metric-arrow">${icon("arrow-up-right")}</span>
        </div>
        <div class="metric-bottom">
          <span class="metric-num">${c.val}</span>
          <span class="metric-tag ${c.warn ? "warn" : ""}">${esc(c.tag)}</span>
        </div>
      </button>`
      )
      .join("")}</div>`;
  }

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

  // ==================== VIEW 2: SOURCES (NHẬP TỪ TỆP CSV / DIMACS) ====================
  const UPLOAD_SLOTS = [
    { title: "1. Tệp Môn thi (hoặc Đăng ký sinh viên)", sub: "CSV · Có mã môn, tên môn và sĩ số (hoặc mã sinh viên)", icon: "book", c: 0, accept: ".csv" },
    { title: "2. Tệp Ca thi", sub: "CSV · Có mã ca, ngày thi (dd/mm/yyyy), giờ bắt đầu, số giám thị", icon: "clock", c: 1, accept: ".csv" },
    { title: "3. Tệp Phòng thi", sub: "CSV · Có mã phòng, tòa nhà, số chỗ ngồi và cột phòng máy", icon: "building", c: 2, accept: ".csv" },
    { title: "4. Ràng buộc môn khác ca (Tùy chọn nâng cao)", sub: "Tệp .col / DIMACS · Bỏ qua ô này nếu chỉ dùng tệp CSV thông thường", icon: "sliders", c: 0, accept: ".col,.dimacs,.dim,.edge,.txt" }
  ];

  function classifyFileContent(filename, content) {
    const ext = (filename.split(".").pop() || "").toLowerCase();
    if (["col", "dimacs", "dim", "edge", "txt"].includes(ext)) return 3;
    if (ext !== "csv") throw new Error(`Tệp "${filename}" không phải định dạng .csv hoặc .col/DIMACS.`);
    const firstLine = content.replace(/^\uFEFF/, "").split(/\r?\n/).find((l) => l.trim().length > 0) || "";
    const cols = firstLine.split(/[,;]/).map((c) => plainText(c.trim().replace(/^"|"$/g, "")).replace(/\s+/g, "_"));
    if (cols.includes("ma_ca")) return 1;
    if (cols.includes("ma_phong")) return 2;
    if (cols.includes("ma_mon") || cols.includes("courseid") || cols.includes("ten_mon")) return 0;
    throw new Error(`Tệp "${filename}" thiếu dòng tiêu đề chuẩn (cần có ma_mon, ma_ca hoặc ma_phong). Bạn có thể tải tệp mẫu bên phải.`);
  }

  async function stageBrowserFiles(fileList, forcedSlot = -1) {
    if (!fileList || fileList.length === 0) return;
    try {
      for (const file of Array.from(fileList)) {
        if (file.size > 15 * 1024 * 1024) throw new Error(`Tệp "${file.name}" vượt quá giới hạn 15 MB.`);
        const text = await file.text();
        const kind = classifyFileContent(file.name, text);
        if (fileList.length === 1 && forcedSlot >= 0 && kind !== forcedSlot) {
          toast(`Đã tự động đặt "${file.name}" vào đúng ô "${UPLOAD_SLOTS[kind].title}".`);
        }
        state.stagedFiles[kind] = { name: file.name, text };
      }
      state.csvFixer = null;
      setStatus("Đã nhận tệp. Bấm nút 'Đưa dữ liệu vào bảng' để kiểm tra và nạp dữ liệu.");
      renderApp();
    } catch (err) {
      toast(err.message || String(err), true);
      setStatus(err.message || String(err), true);
    }
  }

  async function applyStagedFiles() {
    const count = state.stagedFiles.filter(Boolean).length;
    if (count === 0) return;
    setStatus("Đang đọc và kiểm tra dữ liệu tệp...");
    const currentSlotsIso = state.slots
      .map((s) => ({
        slotId: s.slotId.trim(),
        date: parseDmyToIso(s.date) || "2027-01-04",
        time: s.time.trim() || "07:30",
        invigilators: Number(s.invigilators) || 4,
        maxRooms: Number(s.maxRooms) || 2
      }))
      .filter((s) => CODE_RE.test(s.slotId));

    const payload = {
      csv: state.stagedFiles[0]?.text ?? null,
      slotCsv: state.stagedFiles[1]?.text ?? null,
      roomCsv: state.stagedFiles[2]?.text ?? null,
      dimacs: state.stagedFiles[3]?.text ?? null,
      slots: currentSlotsIso.length ? currentSlotsIso : [{ slotId: "C1" }, { slotId: "C2" }]
    };

    const resp = await fetch("/api/intake/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await resp.json();

    if (!resp.ok || data.type === "error") {
      const srcMap = { "CSV": 0, "Ca thi": 1, "Phòng thi": 2, "DIMACS": 3 };
      const which = srcMap[data.source];
      if (which !== undefined && state.stagedFiles[which]) {
        state.csvFixer = {
          which,
          source: data.source,
          line: data.line || 1,
          message: data.message,
          text: state.stagedFiles[which].text
        };
        setStatus(`Phát hiện lỗi ở dòng ${data.line || 1} (${data.source}). Bạn có thể sửa ngay trong khung bên dưới!`, true);
        renderApp();
        return;
      }
      toast(data.message || "Không đọc được tệp dữ liệu.", true);
      setStatus(data.message || "Không đọc được tệp dữ liệu.", true);
      return;
    }

    // Populate tables cleanly
    if (Array.isArray(data.slots) && data.slots.length > 0) {
      state.slots = data.slots.map((s) => ({
        slotId: s.slotId,
        date: isoToDmy(s.date),
        time: s.time,
        invigilators: String(s.invigilators),
        maxRooms: String(s.maxRooms)
      }));
    }
    const allSlotIds = state.slots.map((s) => s.slotId);
    const compactAllowed = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return "";
      if (arr.length === allSlotIds.length && allSlotIds.every((id) => arr.includes(id))) return "";
      return arr.join(", ");
    };

    if (Array.isArray(data.rooms) && data.rooms.length > 0) {
      state.rooms = data.rooms.map((r) => ({
        roomId: r.roomId,
        building: r.building,
        capacity: String(r.capacity),
        lab: Boolean(r.lab),
        availableSlotIds: compactAllowed(r.availableSlotIds)
      }));
    }
    if (payload.csv !== null || payload.dimacs !== null) {
      state.courses = (data.rows || []).map((c) => ({
        courseId: c.courseId,
        name: c.name,
        enrolled: c.enrolled > 0 ? String(c.enrolled) : "",
        lecturer: c.lecturer || "",
        durationMinutes: c.durationMinutes ? String(c.durationMinutes) : "90",
        requireLab: Boolean(c.requireLab),
        allowedSlotIds: compactAllowed(c.allowedSlotIds),
        conflictIds: Array.isArray(c.conflictIds) ? c.conflictIds.join(", ") : "",
        studentIds: Array.isArray(c.studentIds) ? c.studentIds.join(", ") : ""
      }));
    }

    state.stagedFiles = [null, null, null, null];
    state.csvFixer = null;
    markEdited();
    toast(`Đã nạp thành công: ${state.courses.length} môn · ${state.slots.length} ca · ${state.rooms.length} phòng!`);
    setStatus(`Đã nạp ${state.courses.length} môn · ${state.slots.length} ca · ${state.rooms.length} phòng. Kiểm tra bảng rồi bấm Tiếp tục xếp lịch.`);
    navigate(payload.csv !== null || payload.dimacs !== null ? "courses" : payload.slotCsv !== null ? "slots" : "rooms");
  }

  function downloadTemplateCsv(index) {
    const names = ["Mau-danh-sach-mon.csv", "Mau-dang-ky-sinh-vien.csv", "Mau-ca-thi.csv", "Mau-phong-thi.csv"];
    const examples = [
      CSV_HEADERS[0] + "\r\nMATH101,Toán cao cấp,45,Trần Minh,90,,0,\r\nWEB201,Lập trình Web,30,Lê Thu,60,,1,\r\n",
      CSV_HEADERS[1] + "\r\nSV001,MATH101,Toán cao cấp\r\nSV002,MATH101,Toán cao cấp\r\nSV002,WEB201,Lập trình Web\r\n",
      CSV_HEADERS[2] + "\r\nC1,21/12/2026,07:30,6,3\r\nC2,21/12/2026,13:30,6,3\r\n",
      CSV_HEADERS[3] + "\r\nA101,Tòa A,45,0,\r\nLAB01,Tòa Công nghệ,32,1,\r\n"
    ];
    const blob = new Blob(["\uFEFF" + examples[index]], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = names[index];
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Đã tải tệp mẫu "${names[index]}" (có sẵn ví dụ minh họa mở bằng Excel).`);
  }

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

  // ==================== VIEW 3: EDITABLE TABLES (MÔN THI, CA THI, PHÒNG THI) ====================
  function addEmptyCourse() {
    state.courses.push({
      courseId: "",
      name: "",
      enrolled: "",
      lecturer: "",
      durationMinutes: "90",
      requireLab: false,
      allowedSlotIds: "",
      conflictIds: "",
      studentIds: ""
    });
    state.selectedCourseIdx = state.courses.length - 1;
  }

  function addEmptySlot() {
    const used = new Set(state.slots.map((s) => s.slotId.trim()));
    let n = state.slots.length + 1;
    while (used.has("C" + n)) n++;
    const last = state.slots[state.slots.length - 1];
    let day = last ? last.date : defaultSlots()[0].date;
    const sameDayCount = state.slots.filter((s) => s.date === day).length;
    if (sameDayCount >= 2) {
      const iso = parseDmyToIso(day);
      if (iso) {
        const dt = new Date(iso + "T00:00:00");
        dt.setDate(dt.getDate() + 1);
        day = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
      }
    }
    const nextTime = sameDayCount === 1 ? "13:30" : "07:30";
    state.slots.push({ slotId: "C" + n, date: day, time: nextTime, invigilators: "6", maxRooms: "3" });
  }

  function addEmptyRoom() {
    state.rooms.push({ roomId: "", building: "Tòa A", capacity: "45", lab: false, availableSlotIds: "" });
  }

  function renderEditorView(container) {
    const tab = state.view; // courses | slots | rooms
    const missingEnrolled = tab === "courses" ? state.courses.filter((c) => !c.enrolled || Number(c.enrolled) <= 0).length : 0;

    // Beginner contextual guide banner
    const tips = {
      courses: "Các cột có dấu (*) là bắt buộc. Cột 'Ca cho phép' và 'Môn khác ca' để trống nghĩa là môn được xếp linh hoạt vào mọi ca.",
      slots: "Mỗi ngày thi cần có từ 2 đến 6 ca thi. Bấm 'Tạo nhanh ca nhiều ngày' để sinh lịch tự động không cần gõ từng dòng.",
      rooms: "Đánh dấu 'Phòng máy' cho phòng thực hành máy tính. Để trống 'Ca mở phòng' nếu phòng mở cửa phục vụ mọi ca thi."
    };

    const selectedCourse = state.courses[state.selectedCourseIdx] || null;
    const showRosterSide = tab === "courses" && state.rosterDrawerOpen && selectedCourse;

    container.innerHTML = `
      <div class="view-animate">
        <div class="guide-banner">
          <div class="guide-banner-text">${icon("sparkles")} <span>${esc(tips[tab])}</span></div>
          ${missingEnrolled > 0 ? `
            <div style="display:inline-flex;align-items:center;gap:6px;flex-shrink:0;">
              <span style="font-size:12.5px;color:var(--amber-ink);font-weight:700;">${missingEnrolled} môn thiếu sĩ số:</span>
              <input type="number" id="bulk-size-val" class="field-input" value="35" min="1" style="width:74px;height:31px;" />
              <button type="button" id="btn-fill-sizes" class="btn btn-soft btn-sm">Điền đồng loạt</button>
            </div>
          ` : ""}
        </div>

        <div class="paper-card editor-card">
          <div class="toolbar-row">
            <div class="tab-pills" role="tablist">
              <button type="button" class="tab-pill ${tab === "courses" ? "active" : ""}" data-tab-switch="courses">1. Môn thi (${state.courses.length})</button>
              <button type="button" class="tab-pill ${tab === "slots" ? "active" : ""}" data-tab-switch="slots">2. Ca thi (${state.slots.length})</button>
              <button type="button" class="tab-pill ${tab === "rooms" ? "active" : ""}" data-tab-switch="rooms">3. Phòng thi (${state.rooms.length})</button>
            </div>

            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${tab === "courses" && state.courses.length > 0 ? `
                <button type="button" id="btn-toggle-roster" class="btn ${state.rosterDrawerOpen ? "btn-forest" : "btn-outline"} btn-sm">
                  ${icon("users")} <span>${state.rosterDrawerOpen ? "Đóng khung SV" : "Nhập mã SV (F4)"}</span>
                </button>` : ""}
              ${tab === "slots" ? `
                <button type="button" id="btn-toggle-planner" class="btn ${state.slotPlannerOpen ? "btn-forest" : "btn-outline"} btn-sm">
                  ${icon("play")} <span>${state.slotPlannerOpen ? "Ẩn tạo nhanh ca" : "Tạo nhanh ca nhiều ngày"}</span>
                </button>` : ""}

              <div class="search-input-wrap">
                ${icon("search")}
                <input type="search" id="table-find-input" class="search-input" placeholder="Lọc nhanh trong bảng..." value="${esc(state.findQuery)}" />
              </div>

              <button type="button" id="btn-import-more" class="btn btn-ghost btn-sm">${icon("upload")} <span>Nhập tệp</span></button>
              <button type="button" id="btn-add-row" class="btn btn-soft btn-sm">${icon("plus")} <span>Thêm dòng</span></button>
            </div>
          </div>

          ${tab === "slots" ? `
            <div style="display:flex;align-items:center;gap:12px;font-size:13px;color:var(--dim);flex-shrink:0;">
              <label style="display:inline-flex;align-items:center;gap:8px;font-weight:600;color:var(--ink);">
                Số giám thị cần cho mỗi phòng thi:
                <input type="number" id="staff-per-room" class="field-input" min="1" max="50" value="${state.invigilatorsPerRoom}" style="width:76px;height:32px;" />
              </label>
              <span>(Hệ thống tự tính số phòng tối đa có thể mở dựa trên tổng giám thị trực mỗi ca)</span>
            </div>
          ` : ""}

          ${tab === "slots" && state.slotPlannerOpen ? renderInlineSlotPlannerHtml() : ""}

          <div class="editor-body-split ${showRosterSide ? "with-side" : ""}">
            <div class="table-scroll">
              ${tab === "courses" ? renderCoursesTableHtml() : tab === "slots" ? renderSlotsTableHtml() : renderRoomsTableHtml()}
            </div>

            ${showRosterSide ? renderInlineRosterDrawerHtml(selectedCourse) : ""}
          </div>
        </div>
      </div>`;

    // Bind tab switching
    container.querySelectorAll("[data-tab-switch]").forEach((b) => {
      b.addEventListener("click", () => {
        state.findQuery = "";
        navigate(b.getAttribute("data-tab-switch"));
      });
    });

    document.getElementById("btn-import-more").addEventListener("click", () => navigate("sources"));
    document.getElementById("btn-add-row").addEventListener("click", () => {
      markEdited();
      if (tab === "courses") addEmptyCourse();
      else if (tab === "slots") addEmptySlot();
      else addEmptyRoom();
      renderApp();
      focusLastRowFirstInput();
    });

    const findInput = document.getElementById("table-find-input");
    findInput.addEventListener("input", () => {
      state.findQuery = findInput.value;
      const pos = findInput.selectionStart;
      renderApp();
      const nf = document.getElementById("table-find-input");
      if (nf) {
        nf.focus();
        nf.setSelectionRange(pos, pos);
      }
    });

    const fillBtn = document.getElementById("btn-fill-sizes");
    if (fillBtn) {
      fillBtn.addEventListener("click", () => {
        const v = Number(document.getElementById("bulk-size-val").value);
        if (!v || v < 1) {
          toast("Nhập sĩ số hợp lệ từ 1 trở lên.", true);
          return;
        }
        let filled = 0;
        state.courses.forEach((c) => {
          if (!c.enrolled || Number(c.enrolled) <= 0) {
            c.enrolled = String(v);
            filled++;
          }
        });
        markEdited();
        toast(`Đã điền sĩ số ${v} cho ${filled} môn thi.`);
        renderApp();
      });
    }

    const staffInput = document.getElementById("staff-per-room");
    if (staffInput) {
      staffInput.addEventListener("change", () => {
        state.invigilatorsPerRoom = Math.max(1, Number(staffInput.value) || 2);
        markEdited();
      });
    }

    const rosterBtn = document.getElementById("btn-toggle-roster");
    if (rosterBtn) {
      rosterBtn.addEventListener("click", () => {
        state.rosterDrawerOpen = !state.rosterDrawerOpen;
        renderApp();
      });
    }

    const plannerBtn = document.getElementById("btn-toggle-planner");
    if (plannerBtn) {
      plannerBtn.addEventListener("click", () => {
        state.slotPlannerOpen = !state.slotPlannerOpen;
        renderApp();
      });
    }

    bindTableInputs(container, tab);
    if (tab === "slots" && state.slotPlannerOpen) bindInlineSlotPlanner();
    if (showRosterSide) bindInlineRosterDrawer();
  }

  function focusLastRowFirstInput() {
    const inputs = document.querySelectorAll("table.data-grid tbody tr:last-child .cell-input");
    if (inputs[0]) inputs[0].focus();
  }

  function renderCoursesTableHtml() {
    if (state.courses.length === 0) {
      return `<div class="empty-state">
        <strong>Chưa có môn thi nào trong danh sách</strong>
        <span>Bấm <b>Thêm dòng</b> để gõ môn đầu tiên, <b>Nhập tệp</b> để tải CSV, hoặc nạp bộ dữ liệu mẫu để xem thử.</span>
        <div style="display:flex;gap:10px;margin-top:4px;">
          <button type="button" class="btn btn-soft btn-sm" id="empty-add-course">${icon("plus")} <span>Thêm môn đầu tiên</span></button>
          <button type="button" class="btn btn-outline btn-sm" id="empty-sample-course">${icon("sparkles")} <span>Nạp dữ liệu mẫu</span></button>
        </div>
      </div>`;
    }
    const q = plainText(state.findQuery.trim());
    const rowsHtml = state.courses
      .map((r, i) => {
        if (q && !plainText(`${r.courseId} ${r.name} ${r.lecturer} ${r.studentIds}`).includes(q)) return "";
        const sel = i === state.selectedCourseIdx ? "selected-row" : "";
        const eId = validateCourseCell(r, i, "courseId");
        const eName = validateCourseCell(r, i, "name");
        const eEnr = validateCourseCell(r, i, "enrolled");
        const eDur = validateCourseCell(r, i, "durationMinutes");
        const eSlot = validateCourseCell(r, i, "allowedSlotIds");
        const svCount = splitCodes(r.studentIds).length;

        return `<tr class="${sel}" data-row-idx="${i}">
          <td class="row-num">${i + 1}</td>
          <td><input class="cell-input ${eId ? "invalid" : ""}" title="${esc(eId)}" data-idx="${i}" data-field="courseId" value="${esc(r.courseId)}" placeholder="VD: MATH101" /></td>
          <td><input class="cell-input ${eName ? "invalid" : ""}" title="${esc(eName)}" data-idx="${i}" data-field="name" value="${esc(r.name)}" placeholder="Tên môn thi" /></td>
          <td style="width:88px;"><input class="cell-input ${eEnr ? "invalid" : ""}" title="${esc(eEnr)}" data-idx="${i}" data-field="enrolled" value="${esc(r.enrolled)}" placeholder="VD: 45" /></td>
          <td><input class="cell-input" data-idx="${i}" data-field="lecturer" value="${esc(r.lecturer)}" placeholder="Tùy chọn" /></td>
          <td style="width:86px;"><input class="cell-input ${eDur ? "invalid" : ""}" title="${esc(eDur)}" data-idx="${i}" data-field="durationMinutes" value="${esc(r.durationMinutes)}" placeholder="90" /></td>
          <td style="text-align:center;width:88px;"><input type="checkbox" class="cell-check" data-idx="${i}" data-field="requireLab" ${r.requireLab ? "checked" : ""} title="Đánh dấu nếu môn thi cần phòng máy tính" /></td>
          <td><input class="cell-input ${eSlot ? "invalid" : ""}" title="${esc(eSlot)}" data-idx="${i}" data-field="allowedSlotIds" value="${esc(r.allowedSlotIds)}" placeholder="Trống = mọi ca" /></td>
          <td><input class="cell-input" data-idx="${i}" data-field="conflictIds" value="${esc(r.conflictIds)}" placeholder="Mã môn khác ca" /></td>
          <td style="width:132px;">
            <button type="button" class="btn btn-soft btn-sm" style="width:100%;" data-open-roster="${i}" title="Bấm để dán danh sách mã sinh viên và tự đếm sĩ số">
              ${icon("users")} <span>${svCount > 0 ? `${svCount} mã SV` : "Nhập SV"}</span>
            </button>
          </td>
          <td style="width:42px;text-align:center;">
            <button type="button" class="btn btn-ghost btn-sm" data-del-row="${i}" title="Xóa dòng này">${icon("trash")}</button>
          </td>
        </tr>`;
      })
      .join("");

    return `<table class="data-grid">
      <thead>
        <tr>
          <th class="row-num">#</th>
          <th>Mã môn<span class="req">*</span></th>
          <th>Tên môn thi<span class="req">*</span></th>
          <th>Sĩ số<span class="req">*</span></th>
          <th>Giảng viên</th>
          <th>Số phút</th>
          <th style="text-align:center;">Phòng máy</th>
          <th>Ca cho phép</th>
          <th>Môn khác ca</th>
          <th>Danh sách SV</th>
          <th></th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;
  }

  function renderSlotsTableHtml() {
    const q = plainText(state.findQuery.trim());
    const rowsHtml = state.slots
      .map((r, i) => {
        if (q && !plainText(`${r.slotId} ${r.date} ${r.time}`).includes(q)) return "";
        const eId = validateSlotCell(r, i, "slotId");
        const eDate = validateSlotCell(r, i, "date");
        const eTime = validateSlotCell(r, i, "time");
        const eInv = validateSlotCell(r, i, "invigilators");
        const eMax = validateSlotCell(r, i, "maxRooms");
        return `<tr data-row-idx="${i}">
          <td class="row-num">${i + 1}</td>
          <td><input class="cell-input ${eId ? "invalid" : ""}" title="${esc(eId)}" data-idx="${i}" data-field="slotId" value="${esc(r.slotId)}" placeholder="C1" /></td>
          <td><input class="cell-input ${eDate ? "invalid" : ""}" title="${esc(eDate)}" data-idx="${i}" data-field="date" value="${esc(r.date)}" placeholder="21/12/2026" /></td>
          <td><input class="cell-input ${eTime ? "invalid" : ""}" title="${esc(eTime)}" data-idx="${i}" data-field="time" value="${esc(r.time)}" placeholder="07:30" /></td>
          <td><input class="cell-input ${eInv ? "invalid" : ""}" title="${esc(eInv)}" data-idx="${i}" data-field="invigilators" value="${esc(r.invigilators)}" placeholder="6" /></td>
          <td><input class="cell-input ${eMax ? "invalid" : ""}" title="${esc(eMax)}" data-idx="${i}" data-field="maxRooms" value="${esc(r.maxRooms)}" placeholder="3" /></td>
          <td style="width:42px;text-align:center;">
            <button type="button" class="btn btn-ghost btn-sm" data-del-row="${i}" title="Xóa ca này">${icon("trash")}</button>
          </td>
        </tr>`;
      })
      .join("");

    return `<table class="data-grid">
      <thead>
        <tr>
          <th class="row-num">#</th>
          <th>Mã ca<span class="req">*</span></th>
          <th>Ngày thi (ngày/tháng/năm)<span class="req">*</span></th>
          <th>Giờ bắt đầu (24h)<span class="req">*</span></th>
          <th>Tổng giám thị trực<span class="req">*</span></th>
          <th>Số phòng tối đa<span class="req">*</span></th>
          <th></th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;
  }

  function renderRoomsTableHtml() {
    if (state.rooms.length === 0) {
      return `<div class="empty-state">
        <strong>Chưa có phòng thi nào</strong>
        <span>Hãy thêm ít nhất 1 phòng thi (mã phòng, tòa nhà và số chỗ ngồi) để hệ thống xếp chỗ cho sinh viên.</span>
        <button type="button" class="btn btn-soft btn-sm" id="empty-add-room">${icon("plus")} <span>Thêm phòng thi đầu tiên</span></button>
      </div>`;
    }
    const q = plainText(state.findQuery.trim());
    const rowsHtml = state.rooms
      .map((r, i) => {
        if (q && !plainText(`${r.roomId} ${r.building} ${r.availableSlotIds}`).includes(q)) return "";
        const eId = validateRoomCell(r, i, "roomId");
        const eBld = validateRoomCell(r, i, "building");
        const eCap = validateRoomCell(r, i, "capacity");
        const eSlot = validateRoomCell(r, i, "availableSlotIds");
        return `<tr data-row-idx="${i}">
          <td class="row-num">${i + 1}</td>
          <td><input class="cell-input ${eId ? "invalid" : ""}" title="${esc(eId)}" data-idx="${i}" data-field="roomId" value="${esc(r.roomId)}" placeholder="VD: A101" /></td>
          <td><input class="cell-input ${eBld ? "invalid" : ""}" title="${esc(eBld)}" data-idx="${i}" data-field="building" value="${esc(r.building)}" placeholder="VD: Tòa A" /></td>
          <td style="width:120px;"><input class="cell-input ${eCap ? "invalid" : ""}" title="${esc(eCap)}" data-idx="${i}" data-field="capacity" value="${esc(r.capacity)}" placeholder="45" /></td>
          <td style="text-align:center;width:110px;"><input type="checkbox" class="cell-check" data-idx="${i}" data-field="lab" ${r.lab ? "checked" : ""} /></td>
          <td><input class="cell-input ${eSlot ? "invalid" : ""}" title="${esc(eSlot)}" data-idx="${i}" data-field="availableSlotIds" value="${esc(r.availableSlotIds)}" placeholder="Để trống = mở mọi ca" /></td>
          <td style="width:42px;text-align:center;">
            <button type="button" class="btn btn-ghost btn-sm" data-del-row="${i}" title="Xóa phòng này">${icon("trash")}</button>
          </td>
        </tr>`;
      })
      .join("");

    return `<table class="data-grid">
      <thead>
        <tr>
          <th class="row-num">#</th>
          <th>Mã phòng<span class="req">*</span></th>
          <th>Tòa nhà<span class="req">*</span></th>
          <th>Số chỗ ngồi<span class="req">*</span></th>
          <th style="text-align:center;">Phòng máy tính</th>
          <th>Ca mở phòng (tùy chọn)</th>
          <th></th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;
  }

  function bindTableInputs(container, tab) {
    const list = tab === "courses" ? state.courses : tab === "slots" ? state.slots : state.rooms;
    const validator = tab === "courses" ? validateCourseCell : tab === "slots" ? validateSlotCell : validateRoomCell;

    const emptyAddCourse = document.getElementById("empty-add-course");
    if (emptyAddCourse) emptyAddCourse.addEventListener("click", () => { markEdited(); addEmptyCourse(); renderApp(); focusLastRowFirstInput(); });
    const emptySample = document.getElementById("empty-sample-course");
    if (emptySample) emptySample.addEventListener("click", loadSampleDataset);
    const emptyAddRoom = document.getElementById("empty-add-room");
    if (emptyAddRoom) emptyAddRoom.addEventListener("click", () => { markEdited(); addEmptyRoom(); renderApp(); focusLastRowFirstInput(); });

    container.querySelectorAll(".cell-input[data-idx]").forEach((inp) => {
      inp.addEventListener("focus", () => {
        const idx = Number(inp.getAttribute("data-idx"));
        if (tab === "courses") state.selectedCourseIdx = idx;
      });
      inp.addEventListener("input", () => {
        const idx = Number(inp.getAttribute("data-idx"));
        const field = inp.getAttribute("data-field");
        list[idx][field] = inp.value;
        markEdited();
        const err = validator(list[idx], idx, field);
        inp.classList.toggle("invalid", Boolean(err));
        inp.title = err;
        if (err) setStatus(`Dòng ${idx + 1}: ${err}`, true);
        else setStatus("");
      });
    });

    container.querySelectorAll(".cell-check[data-idx]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const idx = Number(chk.getAttribute("data-idx"));
        const field = chk.getAttribute("data-field");
        list[idx][field] = chk.checked;
        markEdited();
      });
    });

    container.querySelectorAll("[data-open-roster]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCourseIdx = Number(btn.getAttribute("data-open-roster"));
        state.rosterDrawerOpen = true;
        renderApp();
      });
    });

    container.querySelectorAll("[data-del-row]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-del-row"));
        list.splice(idx, 1);
        if (state.selectedCourseIdx >= state.courses.length) {
          state.selectedCourseIdx = Math.max(0, state.courses.length - 1);
        }
        markEdited();
        renderApp();
      });
    });
  }

  // Inline Roster Side Panel (replaces old F4 modal window!)
  function renderInlineRosterDrawerHtml(course) {
    const title = course.courseId ? `${course.courseId} · ${course.name || "Môn đang chọn"}` : `Môn dòng #${state.selectedCourseIdx + 1}`;
    return `
      <div class="inline-drawer" style="height:100%;display:flex;flex-direction:column;">
        <div class="card-header">
          <strong style="font-size:14px;color:var(--forest);">Mã sinh viên · ${esc(title)}</strong>
          <button type="button" id="roster-close" class="btn btn-ghost btn-sm">${icon("x")}</button>
        </div>
        <small style="color:var(--dim);">Dán cột mã sinh viên từ Excel hoặc gõ cách nhau bằng dấu phẩy / xuống dòng. Sĩ số môn sẽ tự động cập nhật!</small>
        <textarea id="roster-textarea" class="field-textarea" style="flex:1;" placeholder="VD:\nSV001\nSV002\nSV003">${esc(splitCodes(course.studentIds).join("\n"))}</textarea>
        <div id="roster-live-status" style="font-size:12.5px;font-weight:700;color:var(--green);"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" id="roster-clear" class="btn btn-outline btn-sm">Xóa danh sách SV</button>
          <button type="button" id="roster-save" class="btn btn-primary btn-sm">${icon("check")} <span>Cập nhật sĩ số</span></button>
        </div>
      </div>`;
  }

  function bindInlineRosterDrawer() {
    const course = state.courses[state.selectedCourseIdx];
    if (!course) return;
    const ta = document.getElementById("roster-textarea");
    const info = document.getElementById("roster-live-status");
    const saveBtn = document.getElementById("roster-save");

    function checkLive() {
      const codes = splitCodes(ta.value);
      const invalid = codes.find((c) => !CODE_RE.test(c));
      const seen = new Set();
      let dup = null;
      for (const c of codes) {
        if (seen.has(c)) { dup = c; break; }
        seen.add(c);
      }
      if (invalid) {
        info.style.color = "var(--rust)";
        info.textContent = `Mã không hợp lệ: "${invalid}" (chỉ dùng chữ không dấu và số)`;
        saveBtn.disabled = true;
      } else if (dup) {
        info.style.color = "var(--rust)";
        info.textContent = `Mã sinh viên bị trùng lặp: "${dup}"`;
        saveBtn.disabled = true;
      } else {
        info.style.color = "var(--green)";
        info.textContent = codes.length === 0 ? "Danh sách trống — giữ nguyên sĩ số nhập tay." : `Hợp lệ: Tự động tính sĩ số = ${codes.length} sinh viên`;
        saveBtn.disabled = false;
      }
    }

    ta.addEventListener("input", checkLive);
    checkLive();

    document.getElementById("roster-close").addEventListener("click", () => {
      state.rosterDrawerOpen = false;
      renderApp();
    });
    document.getElementById("roster-clear").addEventListener("click", () => {
      ta.value = "";
      checkLive();
    });
    saveBtn.addEventListener("click", () => {
      const codes = splitCodes(ta.value);
      course.studentIds = codes.join(", ");
      if (codes.length > 0) course.enrolled = String(codes.length);
      markEdited();
      toast(codes.length > 0 ? `Đã cập nhật ${codes.length} sinh viên cho môn ${course.courseId || "#" + (state.selectedCourseIdx + 1)}.` : "Đã xóa danh sách mã sinh viên.");
      renderApp();
    });
  }

  // Inline Multi-Day Slot Generator (replaces old SlotPlanner modal Form!)
  function renderInlineSlotPlannerHtml() {
    const firstIso = (state.slots[0] && parseDmyToIso(state.slots[0].date)) || (() => {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      return d.toISOString().slice(0, 10);
    })();
    const suggestedRooms = Math.max(1, state.rooms.length || 3);
    const suggestedStaff = suggestedRooms * state.invigilatorsPerRoom;

    return `
      <div class="inline-drawer">
        <div class="card-header">
          <strong style="color:var(--forest);font-size:14.5px;">Tạo nhanh lịch ca thi cho nhiều ngày liên tiếp</strong>
          <button type="button" id="sp-close" class="btn btn-ghost btn-sm">Thu gọn</button>
        </div>
        <div class="form-grid">
          <label class="field-label">Ngày bắt đầu thi
            <input type="date" id="sp-start" class="field-input" value="${firstIso}" />
          </label>
          <label class="field-label">Số ngày tổ chức
            <input type="number" id="sp-days" class="field-input" min="1" max="90" value="2" />
          </label>
          <label class="field-label">Số ca mỗi ngày (2–6)
            <input type="number" id="sp-perday" class="field-input" min="2" max="6" value="2" />
          </label>
          <label class="field-label">Phòng tối đa / ca
            <input type="number" id="sp-maxrooms" class="field-input" min="1" value="${suggestedRooms}" />
          </label>
          <label class="field-label">Giám thị trực / ca
            <input type="number" id="sp-staff" class="field-input" min="1" value="${suggestedStaff}" />
          </label>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:12.5px;font-weight:600;color:var(--dim);">Giờ bắt đầu các ca:</span>
            <input type="time" class="field-input sp-time" value="07:30" style="width:104px;height:32px;" />
            <input type="time" class="field-input sp-time" value="13:30" style="width:104px;height:32px;" />
            <input type="time" class="field-input sp-time" value="09:45" style="width:104px;height:32px;" />
            <input type="time" class="field-input sp-time" value="15:30" style="width:104px;height:32px;" />
            <input type="time" class="field-input sp-time" value="17:45" style="width:104px;height:32px;" />
            <input type="time" class="field-input sp-time" value="19:30" style="width:104px;height:32px;" />
          </div>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="sp-weekdays" class="cell-check" checked /> Bỏ qua Thứ Bảy & Chủ Nhật
          </label>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <span id="sp-preview" style="font-size:13px;font-weight:700;color:var(--green);"></span>
          <button type="button" id="sp-apply" class="btn btn-primary btn-sm">${icon("check")} <span>Tạo & Thay vào bảng Ca thi</span></button>
        </div>
      </div>`;
  }

  function bindInlineSlotPlanner() {
    const startEl = document.getElementById("sp-start");
    const daysEl = document.getElementById("sp-days");
    const perDayEl = document.getElementById("sp-perday");
    const maxRoomsEl = document.getElementById("sp-maxrooms");
    const staffEl = document.getElementById("sp-staff");
    const wkEl = document.getElementById("sp-weekdays");
    const timeInputs = Array.from(document.querySelectorAll(".sp-time"));
    const previewEl = document.getElementById("sp-preview");
    const applyBtn = document.getElementById("sp-apply");

    let generated = null;

    function recompute() {
      const nDays = Number(daysEl.value) || 1;
      const perDay = Math.max(2, Math.min(6, Number(perDayEl.value) || 2));
      timeInputs.forEach((inp, idx) => {
        inp.style.display = idx < perDay ? "inline-block" : "none";
      });
      const times = timeInputs.slice(0, perDay).map((i) => i.value).filter(Boolean).sort();
      if (new Set(times).size !== perDay) {
        previewEl.style.color = "var(--rust)";
        previewEl.textContent = "Các khung giờ bắt đầu trong cùng một ngày phải khác nhau.";
        applyBtn.disabled = true;
        generated = null;
        return;
      }
      const maxR = Math.max(1, Number(maxRoomsEl.value) || 1);
      const sup = Math.max(0, Number(staffEl.value) || 0);
      const usable = Math.min(maxR, Math.floor(sup / Math.max(1, state.invigilatorsPerRoom)));
      if (usable < 1) {
        previewEl.style.color = "var(--rust)";
        previewEl.textContent = `Cần ít nhất ${state.invigilatorsPerRoom} giám thị để mở được 1 phòng thi.`;
        applyBtn.disabled = true;
        generated = null;
        return;
      }

      const list = [];
      let dt = new Date((startEl.value || "2027-01-04") + "T00:00:00");
      let countedDays = 0;
      while (countedDays < nDays) {
        const dow = dt.getDay();
        if (!wkEl.checked || (dow !== 0 && dow !== 6)) {
          const dmy = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
          for (const tm of times) {
            list.push({
              slotId: "C" + (list.length + 1),
              date: dmy,
              time: tm,
              invigilators: String(sup),
              maxRooms: String(maxR)
            });
          }
          countedDays++;
        }
        dt.setDate(dt.getDate() + 1);
      }
      generated = list;
      previewEl.style.color = "var(--green)";
      previewEl.textContent = `Sẽ tạo ${list.length} ca thi (${list[0].date} – ${list[list.length - 1].date}) · Mở tối đa ${usable} phòng/ca`;
      applyBtn.disabled = false;
    }

    [startEl, daysEl, perDayEl, maxRoomsEl, staffEl, wkEl, ...timeInputs].forEach((el) => {
      el.addEventListener("input", recompute);
      el.addEventListener("change", recompute);
    });
    recompute();

    document.getElementById("sp-close").addEventListener("click", () => {
      state.slotPlannerOpen = false;
      renderApp();
    });
    applyBtn.addEventListener("click", () => {
      if (!generated) return;
      state.slots = generated;
      state.slotPlannerOpen = false;
      markEdited();
      toast(`Đã tạo tự động ${generated.length} ca thi!`);
      renderApp();
    });
  }

  // ==================== STEP 1 -> STEP 2 VALIDATION ====================
  async function proceedToReview() {
    if (state.courses.length === 0) {
      addEmptyCourse();
      navigate("courses");
      toast("Hãy nhập ít nhất 1 môn thi trước khi tiếp tục.", true);
      return;
    }
    if (state.slots.length < 2) {
      navigate("slots");
      toast("Cần có ít nhất 2 ca thi trong một ngày để xếp lịch.", true);
      return;
    }
    if (state.rooms.length === 0) {
      addEmptyRoom();
      navigate("rooms");
      toast("Tiếp theo hãy khai báo ít nhất 1 phòng thi (mã phòng và số chỗ).", true);
      return;
    }

    // Validate slots locally
    const parsedSlots = [];
    const byDate = {};
    for (let i = 0; i < state.slots.length; i++) {
      const s = state.slots[i];
      for (const f of ["slotId", "date", "time", "invigilators", "maxRooms"]) {
        const err = validateSlotCell(s, i, f);
        if (err) {
          navigate("slots");
          toast(`Bảng Ca thi dòng ${i + 1}: ${err}`, true);
          return;
        }
      }
      const iso = parseDmyToIso(s.date);
      byDate[iso] = (byDate[iso] || 0) + 1;
      if (parsedSlots.some((p) => p.date === iso && p.time === s.time.trim())) {
        navigate("slots");
        toast(`Bảng Ca thi dòng ${i + 1}: Trùng ngày và giờ bắt đầu với ca khác.`, true);
        return;
      }
      parsedSlots.push({
        slotId: s.slotId.trim(),
        date: iso,
        time: s.time.trim(),
        invigilators: Number(s.invigilators),
        maxRooms: Number(s.maxRooms)
      });
    }
    for (const [d, cnt] of Object.entries(byDate)) {
      if (cnt < 2 || cnt > 6) {
        navigate("slots");
        toast(`Ngày ${isoToDmy(d)} đang có ${cnt} ca. Mỗi ngày thi cần từ 2 đến 6 ca.`, true);
        return;
      }
    }
    parsedSlots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const allSlotIds = parsedSlots.map((s) => s.slotId);

    // Validate rooms locally
    const parsedRooms = [];
    for (let i = 0; i < state.rooms.length; i++) {
      const r = state.rooms[i];
      for (const f of ["roomId", "building", "capacity", "availableSlotIds"]) {
        const err = validateRoomCell(r, i, f);
        if (err) {
          navigate("rooms");
          toast(`Bảng Phòng thi dòng ${i + 1}: ${err}`, true);
          return;
        }
      }
      const avail = splitCodes(r.availableSlotIds);
      parsedRooms.push({
        roomId: r.roomId.trim(),
        building: r.building.trim(),
        capacity: Number(r.capacity),
        lab: Boolean(r.lab),
        availableSlotIds: avail.length ? avail : allSlotIds
      });
    }

    // Validate courses via Python intake engine
    setStatus("Đang kiểm tra tính hợp lệ của dữ liệu...");
    const resp = await fetch("/api/intake/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slots: parsedSlots, rows: state.courses })
    });
    const data = await resp.json();
    if (!resp.ok || data.type === "error") {
      navigate("courses");
      if (data.line) state.selectedCourseIdx = Math.max(0, data.line - 1);
      toast(`Bảng Môn thi${data.line ? " dòng " + data.line : ""}: ${data.message}`, true);
      setStatus(data.message, true);
      renderApp();
      return;
    }

    const courses = data.rows.map((x) => ({
      courseId: x.courseId,
      name: x.name,
      lecturer: x.lecturer,
      enrolled: x.enrolled,
      durationMinutes: x.durationMinutes,
      requireLab: x.requireLab,
      allowedSlotIds: x.allowedSlotIds,
      conflictIds: x.conflictIds
    }));
    const enrollments = data.rows.flatMap((x) =>
      (x.studentIds || []).map((sid) => ({ courseId: x.courseId, studentId: sid }))
    );

    state.preparedCatalog = {
      invigilatorsPerRoom: state.invigilatorsPerRoom,
      slots: parsedSlots,
      rooms: parsedRooms,
      courses,
      enrollments
    };
    state.solveError = "";
    setStatus("Dữ liệu hợp lệ! Kiểm tra tóm tắt rồi bấm 'Bắt đầu xếp lịch tự động'.");
    navigate("review");
  }

  // ==================== VIEW 4: REVIEW & STREAMING SOLVER ====================
  function parseSeeds(raw) {
    const tokens = splitCodes(raw);
    if (!tokens.length) return null;
    const nums = tokens.map((t) => (/^\d+$/.test(t) ? Number(t) : -1));
    if (nums.some((n) => n < 0 || n > 2147483647) || new Set(nums).size !== nums.length) return null;
    return nums;
  }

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
      cancelBtn.addEventListener("click", () => fetch("/api/solve/cancel", { method: "POST" }));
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
      const resp = await fetch("/api/solve/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
        })
      });

      if (!resp.ok || !resp.body) {
        const error = await resp.json().catch(() => ({}));
        throw new Error(error.message || "Không mở được luồng xếp lịch.");
      }
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        buffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const raw of lines) {
          if (!raw.trim()) continue;
          const evt = JSON.parse(raw);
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
        if (done) throw new Error("Luồng xếp lịch bị ngắt trước khi nhận kết quả. Hãy kiểm tra Lịch sử.");
      }
    } catch (err) {
      state.solveError = err.message || String(err);
      setStatus(state.solveError, true);
      toast(state.solveError, true);
    } finally {
      state.solving = false;
      renderApp();
    }
  }

  async function retryPendingSave() {
    if (state.saving || !state.pendingSaves.length) return;
    state.saving = true;
    renderHeaderAndFooter();
    try {
      while (state.pendingSaves.length) {
        const resp = await fetch("/api/storage/retry-save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state.pendingSaves[0])
        });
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
      renderHeaderAndFooter();
    }
  }

  // ==================== VIEW 5: RESULTS (KẾT QUẢ LỊCH THI & XUẤT CSV) ====================
  function formatRunOption(run, idx) {
    const slotsCount = new Set(run.schedule.map((e) => e.slotId)).size;
    const pen = run.finalPenalty != null ? Number(run.finalPenalty).toFixed(0) : "0";
    const prefix = idx === 0 ? "★ Xếp hạng 1 · " : `Phương án #${idx + 1} · `;
    return `${prefix}${slotsCount} ca thi · Điểm phạt ${pen} (${run.algorithm} #${run.seed})`;
  }

  function renderResultsView(container) {
    if (!hasOutcome()) {
      navigate("home");
      return;
    }
    const cat = state.outcomeCatalog;
    const valids = validRuns();
    const run = currentRun();
    const coursesMap = new Map(cat.courses.map((c) => [c.courseId, c]));
    const slotsOrdered = [...cat.slots].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    // Student lookup map
    const studentCourses = new Map();
    for (const reg of cat.enrollments || []) {
      if (!studentCourses.has(reg.studentId)) studentCourses.set(reg.studentId, new Set());
      studentCourses.get(reg.studentId).add(reg.courseId);
    }

    const qTrim = state.filters.query.trim();
    const qPlain = plainText(qTrim);
    const exactStudentSet = studentCourses.get(qTrim) || null;

    const usedSlots = [...new Set(run.schedule.map((e) => e.slotId))];
    const usedRooms = [...new Set(run.schedule.flatMap((e) => e.rooms.map((r) => r.roomId)))].sort();
    const bySlotLookup = new Map();
    for (const ex of run.schedule) {
      if (!bySlotLookup.has(ex.slotId)) bySlotLookup.set(ex.slotId, []);
      bySlotLookup.get(ex.slotId).push(ex);
    }

    let shownCourses = 0;
    let shownPeriods = 0;
    let shownAllocs = [];
    let rowsHtml = "";

    for (const sl of slotsOrdered) {
      if (state.filters.slotId && sl.slotId !== state.filters.slotId) continue;
      const exams = (bySlotLookup.get(sl.slotId) || []).slice().sort((a, b) => a.courseId.localeCompare(b.courseId));
      let firstInSlot = true;

      for (const ex of exams) {
        const c = coursesMap.get(ex.courseId) || { courseId: ex.courseId, name: ex.courseId };
        if (state.filters.courseId && ex.courseId !== state.filters.courseId) continue;
        if (state.filters.roomId && !ex.rooms.some((r) => r.roomId === state.filters.roomId)) continue;

        const roomDesc = ex.rooms.map((r) => `${r.roomId} (${r.allocated}/${r.capacity} chỗ)`).join(", ");
        const slotLabel = `${isoToDmy(sl.date)}  ·  ${sl.time}  ·  ${sl.slotId}`;

        if (exactStudentSet) {
          if (!exactStudentSet.has(ex.courseId)) continue;
        } else if (qPlain) {
          const hay = plainText(`${c.courseId} ${c.name} ${c.lecturer || ""} ${slotLabel} ${roomDesc}`);
          if (!hay.includes(qPlain)) continue;
        }

        if (firstInSlot) shownPeriods++;
        shownCourses++;
        for (const r of ex.rooms) {
          if (!state.filters.roomId || r.roomId === state.filters.roomId) shownAllocs.push(r);
        }

        const bandCls = shownPeriods % 2 === 0 ? "slot-band-even" : "";
        rowsHtml += `<tr class="${bandCls}">
          <td style="font-weight:700;color:var(--green);white-space:nowrap;">${firstInSlot ? esc(slotLabel) : ""}</td>
          <td><strong>${esc(c.courseId)}</strong> · ${esc(c.name)} ${c.requireLab ? '<span class="badge badge-neutral">Phòng máy</span>' : ""}</td>
          <td>${esc(roomDesc)}</td>
          <td><b>${ex.enrolled}</b></td>
          <td>${esc(c.lecturer || "Chưa phân công")}</td>
          <td>${c.durationMinutes ? `${c.durationMinutes} phút` : "Theo ca"}</td>
        </tr>`;
        firstInSlot = false;
      }
    }

    const totalSeatsUsed = shownAllocs.reduce((s, r) => s + r.allocated, 0);
    const totalSpare = shownAllocs.reduce((s, r) => s + (r.capacity - r.allocated), 0);
    const distinctRoomsShown = new Set(shownAllocs.map((r) => r.roomId)).size;
    const hasFilter = Boolean(state.filters.query || state.filters.slotId || state.filters.courseId || state.filters.roomId);

    container.innerHTML = `
      <div class="view-animate">
        <div class="paper-card editor-card">
          <div class="toolbar-row">
            <div style="display:flex;align-items:center;gap:10px;">
              <h2 style="margin:0;font-size:18px;">Bảng lịch thi theo ca</h2>
              <button type="button" id="res-go-compare" class="btn btn-soft btn-sm">${icon("chart")} <span>So sánh ${valids.length} phương án</span></button>
            </div>
            <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;">
              <span>Phương án đang dùng:</span>
              <select id="res-variant-select" class="field-select" style="min-width:340px;">
                ${valids.map((v, i) => `<option value="${i}" ${i === state.activeRunIndex ? "selected" : ""}>${esc(formatRunOption(v, i))}</option>`).join("")}
              </select>
            </label>
          </div>

          <div class="filters-bar">
            <div class="search-input-wrap">
              ${icon("search")}
              <input type="search" id="res-search" class="search-input" placeholder="Tìm tên môn, giảng viên, phòng hoặc nhập mã SV (VD: SV001)..." value="${esc(state.filters.query)}" />
            </div>
            <select id="res-slot" class="field-select">
              <option value="">Tất cả ca thi (${usedSlots.length})</option>
              ${slotsOrdered.filter((s) => usedSlots.includes(s.slotId)).map((s) => `<option value="${esc(s.slotId)}" ${s.slotId === state.filters.slotId ? "selected" : ""}>${esc(s.slotId)} · ${esc(isoToDmy(s.date))} ${esc(s.time)}</option>`).join("")}
            </select>
            <select id="res-course" class="field-select">
              <option value="">Tất cả môn thi (${cat.courses.length})</option>
              ${[...cat.courses].sort((a, b) => a.courseId.localeCompare(b.courseId)).map((c) => `<option value="${esc(c.courseId)}" ${c.courseId === state.filters.courseId ? "selected" : ""}>${esc(c.courseId)} · ${esc(c.name)}</option>`).join("")}
            </select>
            <select id="res-room" class="field-select">
              <option value="">Tất cả phòng (${usedRooms.length})</option>
              ${usedRooms.map((rid) => `<option value="${esc(rid)}" ${rid === state.filters.roomId ? "selected" : ""}>Phòng ${esc(rid)}</option>`).join("")}
            </select>
            <button type="button" id="res-clear-filter" class="btn btn-ghost btn-sm" ${!hasFilter ? "disabled" : ""}>${icon("x")} <span>Bỏ lọc</span></button>
          </div>

          <div class="table-scroll">
            ${shownCourses === 0 ? `
              <div class="empty-state">
                <strong>Không tìm thấy môn thi nào khớp bộ lọc</strong>
                <button type="button" id="res-empty-reset" class="btn btn-soft btn-sm">Xem lại toàn bộ lịch</button>
              </div>
            ` : `
              <table class="data-grid readonly">
                <thead>
                  <tr>
                    <th>Ngày và ca thi</th>
                    <th>Môn thi</th>
                    <th>Phòng thi (đã xếp / sức chứa)</th>
                    <th>Sĩ số</th>
                    <th>Giảng viên</th>
                    <th>Thời lượng</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            `}
          </div>

          <div class="facts-strip">
            <div class="fact-pill">${icon("book")} <span>Hiển thị ${shownCourses} / ${run.schedule.length} môn  ·  ${shownPeriods} ca thi</span></div>
            <div class="fact-pill">${icon("users")} <span>${totalSeatsUsed.toLocaleString("vi-VN")} chỗ đã bố trí ${exactStudentSet ? `(Lịch riêng của mã SV: ${qTrim})` : ""}</span></div>
            <div class="fact-pill">${icon("building")} <span>${distinctRoomsShown} phòng tham gia  ·  Còn dư ${totalSpare.toLocaleString("vi-VN")} ghế trống</span></div>
          </div>
        </div>
      </div>`;

    document.getElementById("res-go-compare").addEventListener("click", () => navigate("compare"));
    document.getElementById("res-variant-select").addEventListener("change", (e) => {
      state.activeRunIndex = Number(e.target.value) || 0;
      renderApp();
    });

    const sInput = document.getElementById("res-search");
    sInput.addEventListener("input", () => {
      state.filters.query = sInput.value;
      const pos = sInput.selectionStart;
      renderApp();
      const nf = document.getElementById("res-search");
      if (nf) { nf.focus(); nf.setSelectionRange(pos, pos); }
    });
    document.getElementById("res-slot").addEventListener("change", (e) => { state.filters.slotId = e.target.value; renderApp(); });
    document.getElementById("res-course").addEventListener("change", (e) => { state.filters.courseId = e.target.value; renderApp(); });
    document.getElementById("res-room").addEventListener("change", (e) => { state.filters.roomId = e.target.value; renderApp(); });

    const clearFn = () => {
      state.filters = { query: "", slotId: "", courseId: "", roomId: "" };
      renderApp();
    };
    document.getElementById("res-clear-filter").addEventListener("click", clearFn);
    const emptyReset = document.getElementById("res-empty-reset");
    if (emptyReset) emptyReset.addEventListener("click", clearFn);
  }

  async function downloadCsv(byRoom) {
    if (!hasOutcome()) return;
    const resp = await fetch("/api/export/csv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ catalog: state.outcomeCatalog, run: currentRun(), byRoom })
    });
    if (!resp.ok) {
      toast("Không xuất được tệp CSV.", true);
      return;
    }
    const blob = await resp.blob();
    const disp = resp.headers.get("Content-Disposition") || "";
    const m = /filename="([^"]+)"/.exec(disp);
    const filename = m ? m[1] : byRoom ? "Lich-thi-theo-phong.csv" : "Lich-thi-theo-mon.csv";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Đã xuất tệp "${filename}" (mở trực tiếp bằng Excel không lỗi tiếng Việt)!`);
  }

  // ==================== VIEW 6: COMPARE RUNS (SO SÁNH PHƯƠNG ÁN - INLINE!) ====================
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

  // ==================== VIEW 7: HISTORY (LỊCH SỬ ĐÃ LƯU - INLINE TRÊN 1 MÀN HÌNH!) ====================
  async function loadHistoryList() {
    state.historyLoading = true;
    renderApp();
    try {
      const resp = await fetch("/api/history");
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
    const resp = await fetch(`/api/history/${encodeURIComponent(id)}`);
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
    const resp = await fetch(`/api/history/${encodeURIComponent(id)}`, { method: "DELETE" });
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

  // ==================== VIEW 8: HELP & QUICK ONBOARDING (INLINE!) ====================
  function renderHelpView(container) {
    container.innerHTML = `
      <div class="view-animate">
        <div class="split-grid">
          <div class="paper-card card-col">
            <div class="card-header">
              <h2>Dành cho người mới dùng lần đầu</h2>
              <button type="button" id="help-try-sample" class="btn btn-primary btn-sm">${icon("sparkles")} <span>Chạy thử với dữ liệu mẫu</span></button>
            </div>
            <p class="card-desc">ExamDesk giải quyết bài toán xếp lịch thi học kỳ chỉ với 3 bước trực quan trên cùng một màn hình:</p>
            <div class="choice-list">
              <div class="choice-tile" style="cursor:default;">
                <span class="choice-circle c0"><b>01</b></span>
                <span class="choice-body">
                  <span class="choice-title">Nhập Môn thi, Ca thi và Phòng thi</span>
                  <span class="choice-sub" style="white-space:normal;">Tải lên 3 tệp CSV từ Excel hoặc gõ trực tiếp vào bảng. Nếu có danh sách mã sinh viên, hệ thống tự phát hiện môn trùng sinh viên để tách khác ca.</span>
                </span>
              </div>
              <div class="choice-tile" style="cursor:default;">
                <span class="choice-circle c1"><b>02</b></span>
                <span class="choice-body">
                  <span class="choice-title">Tự động xếp lịch không xung đột</span>
                  <span class="choice-sub" style="white-space:normal;">Ứng dụng chạy song song các thuật toán tô màu đồ thị (DSATUR, Welsh-Powell...) & AI để tìm phương án tốn ít ca nhất và đủ phòng/giám thị.</span>
                </span>
              </div>
              <div class="choice-tile" style="cursor:default;">
                <span class="choice-circle c2"><b>03</b></span>
                <span class="choice-body">
                  <span class="choice-title">Tra cứu nhanh & Xuất ra Excel (CSV)</span>
                  <span class="choice-sub" style="white-space:normal;">Gõ mã sinh viên bất kỳ vào ô tìm kiếm để xem lịch thi riêng của sinh viên đó, rồi xuất tệp CSV theo môn hoặc theo phòng.</span>
                </span>
              </div>
            </div>
          </div>

          <div class="paper-card card-col">
            <div class="card-header">
              <h2>Giải thích nhanh thuật ngữ & Phím tắt</h2>
            </div>
            <div class="table-scroll">
              <table class="data-grid readonly">
                <thead>
                  <tr><th>Mục / Phím tắt</th><th>Ý nghĩa dễ hiểu</th></tr>
                </thead>
                <tbody>
                  <tr><td><b>Ca cho phép (để trống)</b></td><td>Để trống nghĩa là môn được phép xếp vào bất kỳ ca thi nào.</td></tr>
                  <tr><td><b>Ca mở phòng (để trống)</b></td><td>Để trống nghĩa là phòng mở cửa dùng được cho mọi ca thi.</td></tr>
                  <tr><td><b>Môn khác ca</b></td><td>Điền mã môn bắt buộc phải thi khác giờ với môn này (nếu không nhập mã SV).</td></tr>
                  <tr><td><b>Điểm phạt</b></td><td>Điểm càng nhỏ càng tốt (sinh viên ít bị thi 2 ca sát nhau hoặc tách lẻ phòng).</td></tr>
                  <tr><td><b>Ctrl + Enter</b></td><td>Bấm nhanh nút hành động chính ở góc phải trên màn hình.</td></tr>
                  <tr><td><b>Phím F4</b></td><td>Mở/đóng khung dán danh sách mã sinh viên ở bảng Môn thi.</td></tr>
                  <tr><td><b>Phím Insert</b></td><td>Thêm nhanh 1 dòng mới vào bảng đang mở.</td></tr>
                  <tr><td><b>Phím Esc</b></td><td>Dừng lượt xếp lịch đang chạy hoặc đóng khung công cụ phụ.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>`;

    document.getElementById("help-try-sample").addEventListener("click", loadSampleDataset);
  }

  // ==================== SAMPLE DATASET LOADER ====================
  async function loadSampleDataset() {
    const resp = await fetch("/api/sample");
    const data = await resp.json();
    state.invigilatorsPerRoom = data.invigilatorsPerRoom || 2;
    state.courses = data.courses;
    state.slots = data.slots;
    state.rooms = data.rooms;
    state.selectedCourseIdx = 0;
    markEdited();
    toast("Đã nạp bộ dữ liệu mẫu (6 môn · 202 lượt đăng ký SV · 4 ca · 3 phòng)! Bấm 'Tiếp tục xếp lịch' để trải nghiệm.");
    setStatus("Dữ liệu mẫu đã sẵn sàng. Bạn có thể xem qua 3 bảng hoặc bấm 'Tiếp tục xếp lịch' ở góc phải trên.");
    navigate("courses");
  }

  // ==================== MASTER RENDER ====================
  function renderApp() {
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

  // ==================== KEYBOARD SHORTCUTS & LIFECYCLE ====================
  function setupGlobalEvents() {
    document.getElementById("brand-btn").addEventListener("click", () => navigate("home"));
    document.getElementById("collapse-btn").addEventListener("click", () => {
      state.collapsed = !state.collapsed;
      document.querySelector(".collapse-label").textContent = state.collapsed ? "Mở rộng" : "Thu gọn";
      renderApp();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (state.solving) {
          fetch("/api/solve/cancel", { method: "POST" });
        } else if (state.rosterDrawerOpen) {
          state.rosterDrawerOpen = false;
          renderApp();
        } else if (state.slotPlannerOpen) {
          state.slotPlannerOpen = false;
          renderApp();
        }
      } else if (e.key === "F1") {
        e.preventDefault();
        navigate("help");
      } else if (e.key === "F4" && state.view === "courses" && state.courses.length > 0) {
        e.preventDefault();
        state.rosterDrawerOpen = !state.rosterDrawerOpen;
        renderApp();
      } else if (e.key === "Insert" && ["courses", "slots", "rooms"].includes(state.view)) {
        if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
        e.preventDefault();
        document.getElementById("btn-add-row")?.click();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        const primary = document.querySelector("#topbar-actions .btn-primary:not(:disabled)");
        if (primary) primary.click();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "h") {
        e.preventDefault();
        navigate("history");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        navigate("sources");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        const searchEl = document.getElementById("res-search") || document.getElementById("table-find-input");
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select();
        }
      }
    });

    // Keep Python server alive while window is open; notify when window closes
    setInterval(() => {
      fetch("/api/heartbeat", { method: "POST" }).catch(() => {});
    }, 5000);

    window.addEventListener("beforeunload", (event) => {
      if (state.solving || state.pendingSaves.length) {
        event.preventDefault();
        event.returnValue = true;
      }
    });

    window.addEventListener("pagehide", () => {
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/window-closed", "{}");
      }
    });
  }

  // ==================== BOOTSTRAP ====================
  async function boot() {
    document.getElementById("brand-mark-slot").innerHTML = buildBrandSvg();
    document.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = icon(el.getAttribute("data-icon"));
    });
    startSplashAnimation();
    setupGlobalEvents();
    renderApp();

    const minSplash = new Promise((r) => setTimeout(r, 1180));
    const initCall = fetch("/api/init", { method: "POST" })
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

    splashActive = false;
    document.getElementById("splash").classList.add("done");
  }

  boot();
})();
