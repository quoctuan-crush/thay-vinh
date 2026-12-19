import { BookOpen, Clock3, DoorOpen, Network } from "lucide-react";
import { type TileTone } from "../../components/ui";

export const names = [
  "Môn thi hoặc đăng ký",
  "Ca thi",
  "Phòng thi",
  "Đồ thị xung đột",
];
export const formatHints = [
  "CSV môn thi hoặc đăng ký SV",
  "CSV ngày, giờ, giám thị, số phòng",
  "CSV tòa nhà, sức chứa, phòng máy",
  "COL / DIMACS · tùy chọn",
];
export const formatIcons = [BookOpen, Clock3, DoorOpen, Network];
export const tones: TileTone[] = ["indigo", "sky", "emerald", "amber"];
