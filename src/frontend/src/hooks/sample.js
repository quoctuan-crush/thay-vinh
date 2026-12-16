import { setStatus, toast } from "../components/notifications.js";
import { state, markEdited } from "../entities/state.js";
import { navigate } from "./navigation.js";
import { api } from "../services/api.js";

async function loadSampleDataset() {
  const resp = await api.sample();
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

export { loadSampleDataset };
