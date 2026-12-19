import { BadRequestException, Injectable } from "@nestjs/common";
import { ExportDto } from "./export.dto";
import { EngineClient } from "../../infrastructure/engine/engine-client.service";

export function cell(value: unknown) {
  let s = String(value ?? "");
  if (/^[\s\uFEFF]*[=+@-]|^[\r\t\n]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}
@Injectable()
export class ExportService {
  constructor(private readonly engine: EngineClient) {}
  async csv({ catalog, run, byRoom, config }: ExportDto) {
    if (
      run.status !== "SUCCEEDED" ||
      !Array.isArray(run.schedule) ||
      !run.schedule.length
    )
      throw new BadRequestException("Chưa có lịch hợp lệ.");
    await this.engine.verify({ catalog, runs: [run], config });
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
