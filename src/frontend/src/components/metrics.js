import { icon } from "./icons.js";
import { esc } from "../entities/format.js";
import { state, currentRun, hasOutcome } from "../entities/state.js";
import { navigate } from "../hooks/navigation.js";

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

export { renderMetricsBar };
