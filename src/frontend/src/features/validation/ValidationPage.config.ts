import type { FileSlotIndex } from "./validation.types";
export const slotNames = [
  "Môn thi / Đăng ký",
  "Ca thi",
  "Phòng thi",
  "Đồ thị xung đột",
] as const satisfies Record<FileSlotIndex, string>;
