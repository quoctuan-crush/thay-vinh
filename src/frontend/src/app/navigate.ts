import { api } from "../services/api";
import { prepare } from "../features/catalog/catalog.service";
import { current, edit, update, go } from "../store/exam.store";
import { type View } from "./navigation";
import { action } from "../store/actions";

export function sample() {
  return action(async () => {
    const draft = await api.sample();
    edit(draft);
    update({
      view: "courses",
      uploads: Array(4).fill(null),
      row: 0,
      message: "Đã nạp 6 môn, 4 ca và 3 phòng mẫu.",
    });
  });
}
export function review() {
  return action(async () => {
    const prepared = await prepare(current().draft);
    update({
      prepared,
      view: "review",
      message: "Dữ liệu đã qua kiểm tra. Chọn thuật toán để bắt đầu.",
    });
  });
}
export function navigate(view: View) {
  if (view === "review" && !current().prepared) void review();
  else go(view);
}
