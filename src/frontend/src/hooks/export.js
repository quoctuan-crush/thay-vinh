import { toast } from "../components/notifications.js";
import { state, currentRun, hasOutcome } from "../entities/state.js";
import { api } from "../services/api.js";

async function downloadCsv(byRoom) {
  if (!hasOutcome()) return;
  const resp = await api.exportCsv({ catalog: state.outcomeCatalog, run: currentRun(), byRoom });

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

export { downloadCsv };
