import type { View } from "../../../shared/contracts";
export type EditorView = "courses" | "slots" | "rooms";
export type CourseRow = {
  courseId: string;
  name: string;
  enrolled: string;
  lecturer: string;
  durationMinutes: string;
  requireLab: boolean;
  allowedSlotIds: string;
  conflictIds: string;
  studentIds: string;
};
export type SlotRow = {
  slotId: string;
  date: string;
  time: string;
  invigilators: string;
  maxRooms: string;
};
export type RoomRow = {
  roomId: string;
  building: string;
  capacity: string;
  lab: boolean;
  availableSlotIds: string;
};
export interface Draft {
  courses: CourseRow[];
  slots: SlotRow[];
  rooms: RoomRow[];
  invigilatorsPerRoom: number;
}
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
  review: "Xếp lịch thi",
  results: "Kết quả lịch thi",
  compare: "So sánh phương án",
  history: "Lịch sử đã lưu",
  help: "Hướng dẫn nhanh",
};
export const editors: EditorView[] = ["courses", "slots", "rooms"];
export const algorithms = [
  ["DSATUR", "Ưu tiên môn ít ca trống"],
  ["WP", "Welsh–Powell · nhiều xung đột"],
  ["FF", "First Fit · ca đầu tiên"],
  ["BF", "Best Fit · ca vừa đủ chỗ"],
  ["TABU", "Tìm kiếm Tabu"],
  ["SA", "Tôi luyện mô phỏng"],
  ["GA", "Thuật toán di truyền"],
  ["ACO", "Tối ưu đàn kiến"],
  ["EXACT", "Tìm kiếm chính xác · tối đa 16 môn"],
];
export const templates = [
  [
    "Môn thi",
    "ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh",
  ],
  ["Đăng ký", "ma_sv,ma_mon,ten_mon"],
  ["Ca thi", "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da"],
  ["Phòng thi", "ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong"],
];
