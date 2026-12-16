"""Produce UTF-8 CSV files for spreadsheet applications."""
import csv
import io
import re


def _csv_cell(value) -> str:
    text = "" if value is None else str(value)
    if re.match(r"^[\s\uFEFF]*[=+@-]|^[\r\t\n]", text):
        text = "'" + text
    return text


def build_schedule_csv(catalog: dict, run: dict, by_room: bool) -> bytes:
    courses = {c["courseId"]: c for c in catalog.get("courses", [])}
    slots = {s["slotId"]: s for s in catalog.get("slots", [])}
    schedule = sorted(
        run.get("schedule", []),
        key=lambda e: (e["date"], slots.get(e["slotId"], {}).get("time", ""), e["courseId"]),
    )
    buf = io.StringIO(newline="")
    writer = csv.writer(buf, lineterminator="\r\n")
    if by_room:
        writer.writerow(["ngay_thi", "ma_ca", "gio_thi", "ma_phong", "toa_nha", "ma_mon", "ten_mon", "so_sv_xep", "suc_chua_phong"])
        for exam in schedule:
            course = courses.get(exam["courseId"], {})
            slot_time = slots.get(exam["slotId"], {}).get("time", "")
            for r in exam.get("rooms", []):
                writer.writerow([
                    _csv_cell(exam["date"]),
                    _csv_cell(exam["slotId"]),
                    _csv_cell(slot_time),
                    _csv_cell(r["roomId"]),
                    _csv_cell(r.get("building", "")),
                    _csv_cell(exam["courseId"]),
                    _csv_cell(course.get("name", "")),
                    _csv_cell(r["allocated"]),
                    _csv_cell(r["capacity"]),
                ])
    else:
        writer.writerow(["ma_mon", "ten_mon", "ngay_thi", "ma_ca", "gio_thi", "si_so", "phong_thi", "tong_cho", "giang_vien", "thoi_luong_phut"])
        for exam in schedule:
            course = courses.get(exam["courseId"], {})
            slot_time = slots.get(exam["slotId"], {}).get("time", "")
            rooms_str = " | ".join(f"{r['roomId']} ({r['allocated']})" for r in exam.get("rooms", []))
            cap_sum = sum(int(r.get("capacity", 0)) for r in exam.get("rooms", []))
            writer.writerow([
                _csv_cell(exam["courseId"]),
                _csv_cell(course.get("name", "")),
                _csv_cell(exam["date"]),
                _csv_cell(exam["slotId"]),
                _csv_cell(slot_time),
                _csv_cell(exam["enrolled"]),
                _csv_cell(rooms_str),
                _csv_cell(cap_sum),
                _csv_cell(course.get("lecturer") or ""),
                _csv_cell(course.get("durationMinutes") or ""),
            ])
    return ("\ufeff" + buf.getvalue()).encode("utf-8")
