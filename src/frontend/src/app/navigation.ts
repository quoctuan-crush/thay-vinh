import { ALGORITHM_IDS } from "../../../shared/contracts";
import type {
  Draft,
  CourseRow,
  SlotRow,
  RoomRow,
} from "../../../shared/contracts";

export type { Draft, CourseRow, SlotRow, RoomRow };
export type View =
  | "home"
  | "sources"
  | "courses"
  | "slots"
  | "rooms"
  | "audit"
  | "review"
  | "results"
  | "compare"
  | "history"
  | "help";
export type EditorView = "courses" | "slots" | "rooms";
export interface Upload {
  name: string;
  text: string;
}
export const labels: Record<View, string> = {
  home: "Tổng quan",
  sources: "Nhập từ tệp",
  courses: "Môn thi",
  slots: "Ca thi",
  rooms: "Phòng thi",
  audit: "Kiểm tra dữ liệu",
  review: "Xếp lịch thi",
  results: "Kết quả lịch thi",
  compare: "So sánh phương án",
  history: "Lịch sử đã lưu",
  help: "Hướng dẫn nhanh",
};
export const editors: EditorView[] = ["courses", "slots", "rooms"];
const algorithmLabels: Record<(typeof ALGORITHM_IDS)[number], string> = {
  DSATUR: "Ưu tiên môn ít ca trống",
  WP: "Welsh–Powell · nhiều xung đột",
  FF: "First Fit · ca đầu tiên",
  BF: "Best Fit · ca vừa đủ chỗ",
  TABU: "Tìm kiếm Tabu",
  SA: "Tôi luyện mô phỏng",
  GA: "Thuật toán di truyền",
  ACO: "Tối ưu đàn kiến",
  EXACT: "Tìm kiếm chính xác · tối đa 16 môn",
};
export const algorithms = ALGORITHM_IDS.map(
  (id) => [id, algorithmLabels[id]] as const,
);
export const templates = [
  [
    "Môn thi",
    "ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh",
  ],
  ["Đăng ký", "ma_sv,ma_mon,ten_mon"],
  ["Ca thi", "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da"],
  ["Phòng thi", "ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong"],
];
