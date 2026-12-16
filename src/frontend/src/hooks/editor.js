import { parseDmyToIso } from "../entities/format.js";
import { defaultSlots, state } from "../entities/state.js";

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

function focusLastRowFirstInput() {
  const inputs = document.querySelectorAll("table.data-grid tbody tr:last-child .cell-input");
  if (inputs[0]) inputs[0].focus();
}

export { addEmptyCourse, addEmptyRoom, addEmptySlot, focusLastRowFirstInput };
