import { api } from "../../services/api";
import { current, valid } from "../../store/exam.store";
import { action } from "../../store/actions";

export function exportCsv(byRoom: boolean) {
  return action(async () => {
    const { batch, selected } = current();
    const run = batch?.runs.filter(valid)[selected];
    if (!batch || !run) throw Error("Chưa có lịch hợp lệ để xuất.");
    await api.export(batch, run, byRoom);
  });
}
