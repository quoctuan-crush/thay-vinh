import type { Draft } from "../../../shared/contracts";
import { BadRequestException, Injectable } from "@nestjs/common";
import { ExportDto } from "../dto/requests";
import { requestVerification } from "../infra/worker";
export function cell(value: unknown) {
  let s = String(value ?? "");
  if (/^[\s\uFEFF]*[=+@-]|^[\r\t\n]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}
@Injectable()
export class CatalogService {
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
  async csv({ catalog, run, byRoom, config }: ExportDto) {
    if (
      run.status !== "SUCCEEDED" ||
      !Array.isArray(run.schedule) ||
      !run.schedule.length
    )
      throw new BadRequestException("Chưa có lịch hợp lệ.");
    await requestVerification({ catalog, runs: [run], config });
    try {
      const courses = new Map(catalog.courses.map((c) => [c.courseId, c]));
      const times = new Map(catalog.slots.map((s) => [s.slotId, s.time]));
      const rows: unknown[][] = [
        (byRoom
          ? "ngay_thi,ma_ca,gio_thi,ma_phong,toa_nha,ma_mon,ten_mon,so_sv_xep,suc_chua_phong"
          : "ma_mon,ten_mon,ngay_thi,ma_ca,gio_thi,si_so,phong_thi,tong_cho,giang_vien,thoi_luong_phut"
        ).split(","),
      ];
      const sortKey = (e: { date: string; slotId: string; courseId: string }) =>
        e.date + times.get(e.slotId) + e.courseId;
      for (const e of [...run.schedule].sort((a, b) =>
        sortKey(a).localeCompare(sortKey(b)),
      )) {
        const c = courses.get(e.courseId),
          time = times.get(e.slotId);
        if (!c || !time || !e.rooms?.length || !e.date) throw Error();
        if (byRoom) {
          for (const r of e.rooms)
            rows.push([
              e.date,
              e.slotId,
              time,
              r.roomId,
              r.building,
              e.courseId,
              c.name,
              r.allocated,
              r.capacity,
            ]);
        } else
          rows.push([
            e.courseId,
            c.name,
            e.date,
            e.slotId,
            time,
            e.enrolled,
            e.rooms.map((r) => r.roomId + " (" + r.allocated + ")").join(" | "),
            e.rooms.reduce((s, r) => s + r.capacity, 0),
            c.lecturer,
            c.durationMinutes,
          ]);
      }
      return (
        "\uFEFF" +
        rows.map((row) => row.map(cell).join(",")).join("\r\n") +
        "\r\n"
      );
    } catch {
      throw new BadRequestException("Dữ liệu lịch thi không đầy đủ.");
    }
  }
}
