import { icon } from "../components/icons.js";

/** @typedef {{courseId: string, name: string, studentIds: string[], enrolled: number}} Course */
/** @typedef {{slotId: string, date: string, time: string, invigilators: number, maxRooms: number}} Slot */
/** @typedef {{roomId: string, building: string, capacity: number, lab: boolean, availableSlotIds: string[]}} Room */
/** @typedef {{courses: Course[], slots: Slot[], rooms: Room[]}} Catalog */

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

const UPLOAD_SLOTS = [
  { title: "1. Tệp Môn thi (hoặc Đăng ký sinh viên)", sub: "CSV · Có mã môn, tên môn và sĩ số (hoặc mã sinh viên)", icon: "book", c: 0, accept: ".csv" },
  { title: "2. Tệp Ca thi", sub: "CSV · Có mã ca, ngày thi (dd/mm/yyyy), giờ bắt đầu, số giám thị", icon: "clock", c: 1, accept: ".csv" },
  { title: "3. Tệp Phòng thi", sub: "CSV · Có mã phòng, tòa nhà, số chỗ ngồi và cột phòng máy", icon: "building", c: 2, accept: ".csv" },
  { title: "4. Ràng buộc môn khác ca (Tùy chọn nâng cao)", sub: "Tệp .col / DIMACS · Bỏ qua ô này nếu chỉ dùng tệp CSV thông thường", icon: "sliders", c: 0, accept: ".col,.dimacs,.dim,.edge,.txt" }
];

export { ALGO_INFO, CSV_HEADERS, UPLOAD_SLOTS };
