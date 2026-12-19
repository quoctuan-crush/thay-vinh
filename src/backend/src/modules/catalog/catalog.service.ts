import type { Draft } from "../../../../shared/contracts";
import { Injectable } from "@nestjs/common";
import { ParseDto, ValidateDto } from "./catalog.dto";
import { EngineClient } from "../../infrastructure/engine/engine-client.service";

@Injectable()
export class CatalogService {
  constructor(private readonly engine: EngineClient) {}
  intake(action: "parse" | "validate", data: ParseDto | ValidateDto) {
    return this.engine.intake({ ...data, action });
  }
  sample(): Draft {
    const specs: [string, string, string, number, boolean, number, number][] = [
      ["MATH101", "Toán cao cấp", "Trần Minh", 90, false, 1, 46],
      ["WEB201", "Lập trình Web", "Lê Thu", 60, true, 28, 30],
      ["DB202", "Cơ sở dữ liệu", "Vũ Hoàng", 90, false, 50, 38],
      ["ENG105", "Tiếng Anh học thuật", "Phan Thảo", 60, false, 88, 35],
      ["AI301", "Trí tuệ nhân tạo", "Lê Thu", 90, true, 118, 28],
      ["NET204", "Mạng máy tính", "Đặng Khoa", 90, false, 140, 25],
    ];
    const courses = specs.map(
      ([courseId, name, lecturer, duration, requireLab, start, count]) => ({
        courseId,
        name,
        lecturer,
        durationMinutes: String(duration),
        requireLab,
        enrolled: String(count),
        allowedSlotIds: "",
        conflictIds: "",
        studentIds: Array.from(
          { length: count },
          (_, i) => "SV" + String(i + start).padStart(3, "0"),
        ).join(", "),
      }),
    );
    const slots = Array.from({ length: 4 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + 7 + Math.floor(i / 2));
      return {
        slotId: "C" + (i + 1),
        date: d.toLocaleDateString("en-GB"),
        time: i % 2 ? "13:30" : "07:30",
        invigilators: "6",
        maxRooms: "3",
      };
    });
    const rooms = ["A101", "A102", "LAB01"].map((roomId, i) => ({
      roomId,
      building: i === 2 ? "Tòa Công nghệ" : "Tòa A",
      capacity: ["40", "35", "32"][i],
      lab: i === 2,
      availableSlotIds: "",
    }));
    return { courses, slots, rooms, invigilatorsPerRoom: 2 };
  }
}
