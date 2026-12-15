"""Reconcile the two ExamDesk CSV exports against input, independently of the solver."""
import csv
import os
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "apps/desktop-app/python"))
import intake


HEADER_MAP = {
    "ma_mon": "courseId",
    "ten_mon": "courseName",
    "ngay_thi": "date",
    "ma_ca": "slotId",
    "gio_thi": "time",
    "si_so": "enrolled",
    "phong_thi": "rooms",
    "tong_cho": "capacity",
    "giang_vien": "lecturer",
    "thoi_luong_phut": "durationMinutes",
    "ma_phong": "roomId",
    "toa_nha": "building",
    "so_sv_xep": "allocated",
    "suc_chua_phong": "capacity",
}


def read(path):
    with path.open(encoding="utf-8-sig", newline="") as src:
        rows = []
        for raw in csv.DictReader(src):
            rows.append({HEADER_MAP.get(k, k): v for k, v in raw.items()})
        return rows


def field(value):
    text = str(value or "")
    return "'" + text if re.match(r"^[\s\ufeff]*[=+@-]|^[\r\t\n]", text) else text


def check(ok, message):
    if not ok:
        raise ValueError(message)


def verify(source, folder):
    courses = {field(row["courseId"]): row for row in source["rows"]}
    slots = {field(row["slotId"]): row for row in source["slots"]}
    rooms = {field(row["roomId"]): row for row in source["rooms"]}
    exams = read(folder / "external-courses.csv")
    allocations = read(folder / "external-rooms.csv")
    check(len(exams) == len(courses) and {e["courseId"] for e in exams} == courses.keys(),
          "Expected one result for every course")
    by_course = defaultdict(list)
    booked = set()
    usage = Counter()
    for a in allocations:
        cid, rid, sid = a["courseId"], a["roomId"], a["slotId"]
        check(cid in courses and rid in rooms and sid in slots, "Unexpected reference in room export")
        room = rooms[rid]
        check((rid, sid) not in booked, "Double-booked room")
        booked.add((rid, sid))
        usage[sid] += 1
        check(slots[sid]["slotId"] in room["availableSlotIds"], "Room unavailable")
        check(not courses[cid]["requireLab"] or room["lab"], "Lab requirement")
        check(0 < int(a["allocated"]) <= int(a["capacity"]) == room["capacity"], "Room capacity")
        check(a["building"] == field(room["building"]), "Building mismatch")
        by_course[cid].append(a)

    enrolled = 0
    at_slot = defaultdict(set)
    for exam in exams:
        cid, sid = exam["courseId"], exam["slotId"]
        c, slot = courses[cid], slots[sid]
        check(slot["slotId"] in c["allowedSlotIds"], "Slot not allowed")
        check(usage[sid] <= slot["maxRooms"] and 2 * usage[sid] <= slot["invigilators"],
              "Too many rooms or missing invigilators at default settings")
        check((exam["date"], exam["time"]) == (slot["date"], slot["time"]), "Slot date or time")
        check(exam["courseName"] == field(c["name"]) and exam["lecturer"] == field(c["lecturer"]),
              "Course or lecturer mismatch")
        check(exam["durationMinutes"] == field(c.get("durationMinutes")), "Duration mismatch")
        rows = by_course[cid]
        check(all(a[k] == exam[k] for a in rows for k in ("date", "time", "slotId", "courseName")),
              "Inconsistent room and course exports")
        check(sum(int(a["allocated"]) for a in rows) == int(exam["enrolled"]) == c["enrolled"],
              "Incorrect enrollment or unallocated seats")
        check(sum(int(a["capacity"]) for a in rows) == int(exam["capacity"]), "Capacity sum")
        summary = " | ".join(f'{rooms[a["roomId"]]["roomId"]} ({a["allocated"]})' for a in rows)
        check(exam["rooms"] == field(summary), "Room list mismatch")
        enrolled += c["enrolled"]
        for other in c["conflictIds"]:
            check(("course", other) not in at_slot[sid], "Course conflict")
        people = {("student", student) for student in c["studentIds"]}
        if c["lecturer"]:
            people.add(("lecturer", c["lecturer"].lower()))
        check(people.isdisjoint(at_slot[sid]), "Student or lecturer scheduled twice")
        at_slot[sid].update(people)
        at_slot[sid].add(("course", c["courseId"]))
    print(f"PASS export audit: {len(exams)} exams, {len(allocations)} allocations, "
          f"{enrolled} registrations, {len(usage)} slots.")


if __name__ == "__main__":
    paths = os.environ["EXAM_SMOKE_INPUT"].split(os.pathsep)
    check(len(paths) in (3, 4), "Expected courses, slots, rooms and optionally DIMACS, in that order")
    files = {key: Path(path).read_text(encoding="utf-8-sig")
             for key, path in zip(("csv", "slotCsv", "roomCsv", "dimacs"), paths)}
    verify(intake.handle(dict(action="parse", **files)), Path(sys.argv[1]))
