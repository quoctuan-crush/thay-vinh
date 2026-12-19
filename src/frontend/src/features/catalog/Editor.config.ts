export const fields = {
  courses: [
    ["courseId", "Mã môn"],
    ["name", "Tên môn"],
    ["enrolled", "Sĩ số"],
    ["lecturer", "Giảng viên"],
    ["durationMinutes", "Số phút"],
    ["requireLab", "Phòng máy"],
    ["allowedSlotIds", "Ca cho phép"],
    ["conflictIds", "Môn xung đột"],
  ],
  slots: [
    ["slotId", "Mã ca"],
    ["date", "Ngày thi"],
    ["time", "Giờ bắt đầu"],
    ["invigilators", "Giám thị"],
    ["maxRooms", "Phòng tối đa"],
  ],
  rooms: [
    ["roomId", "Mã phòng"],
    ["building", "Tòa nhà"],
    ["capacity", "Số chỗ"],
    ["lab", "Phòng máy"],
    ["availableSlotIds", "Ca mở phòng"],
  ],
} as const;

export const monoKeys = new Set([
  "courseId",
  "enrolled",
  "durationMinutes",
  "allowedSlotIds",
  "conflictIds",
  "slotId",
  "date",
  "time",
  "invigilators",
  "maxRooms",
  "roomId",
  "capacity",
  "availableSlotIds",
]);
