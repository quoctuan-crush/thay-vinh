import { create } from "zustand";
import type {
  View,
  Batch,
  Config,
  Catalog,
  Save,
  Progress,
  Run,
} from "../../../shared/contracts";
import type { Draft, Upload, CourseRow, RoomRow } from "../types/catalog";
export function emptyCourse(): CourseRow {
  return {
    courseId: "",
    name: "",
    enrolled: "",
    durationMinutes: "90",
    lecturer: "",
    requireLab: false,
    studentIds: "",
    conflictIds: "",
    allowedSlotIds: "",
  };
}
export function emptyRoom(): RoomRow {
  return {
    roomId: "",
    building: "",
    capacity: "",
    lab: false,
    availableSlotIds: "",
  };
}
export function emptyDraft(): Draft {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return {
    courses: [],
    rooms: [],
    invigilatorsPerRoom: 2,
    slots: ["07:30", "13:30"].map((time, i) => ({
      slotId: "C" + (i + 1),
      time,
      date: date.toLocaleDateString("en-GB"),
      maxRooms: "3",
      invigilators: "6",
    })),
  };
}
export const defaults: Config = {
  algorithms: ["DSATUR", "WP"],
  seeds: [17, 31],
  limitMs: 20000,
  enableRl: false,
  maxRlSteps: 40,
  weights: [3, 1, 5, 2],
};
interface State {
  view: View;
  draft: Draft;
  config: Config;
  seeds: string;
  prepared?: Catalog;
  batch?: Batch;
  selected: number;
  historyId?: string;
  progress?: Progress;
  pending: Save[];
  message: string;
  error: string;
  busy: boolean;
  uploads: (Upload | null)[];
  row: number;
}
export const useDesk = create<State>(() => ({
  view: "home",
  draft: emptyDraft(),
  config: defaults,
  seeds: "17, 31",
  selected: 0,
  pending: [],
  message: "Sẵn sàng",
  error: "",
  busy: false,
  uploads: Array(4).fill(null),
  row: 0,
}));
export const update = useDesk.setState;
export const current = useDesk.getState;
export function edit(changes: Partial<Draft>) {
  update((s) => ({
    draft: { ...s.draft, ...changes },
    prepared: undefined,
    batch: undefined,
    historyId: undefined,
    selected: 0,
    error: "",
    message: "Đang chỉnh sửa dữ liệu",
  }));
}
export function valid(run: Run) {
  return run.status === "SUCCEEDED" && !!run.schedule?.length;
}
export function go(view: View) {
  if (!current().busy && !current().progress) update({ view, error: "" });
}
export function reset() {
  edit(emptyDraft());
  update({
    view: "sources",
    config: defaults,
    seeds: "17, 31",
    row: 0,
    uploads: Array(4).fill(null),
    message: "Đã tạo kỳ thi mới.",
  });
}
