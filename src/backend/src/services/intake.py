"""Read ExamDesk's CSV and DIMACS formats and validate course, slot, and room rows."""

from __future__ import annotations

import csv
from datetime import datetime
import io
import json
import re
import sys
from unicodedata import combining, normalize

COURSE_LIMIT = 10_000
CODE = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,63}")
HEADERS = {
    "courseId": ("ma_mon",),
    "name": ("ten_mon",),
    "studentId": ("ma_sv",),
    "enrolled": ("so_sv", "si_so", "so_sinh_vien"),
    "lecturer": ("giang_vien",),
    "durationMinutes": ("thoi_luong", "so_phut", "thoi_luong_phut"),
    "allowedSlotIds": ("ca_cho_phep",),
    "requireLab": ("phong_may",),
    "vertex": ("dinh", "vertexid"),
    "conflictIds": ("mon_xung_dot",),
}
ALIASES = {
    alias: name
    for name, labels in HEADERS.items()
    for alias in (name.lower(), *labels)
}


class DataError(ValueError):
    def __init__(self, source, line, field, message, code):
        super().__init__(message)
        self.details = dict(type="error", source=source, line=line, field=field,
                            message=message, code=code)


class Location:
    def __init__(self, source, line):
        self.source = source
        self.line = line

    def fail(self, field, message, code="INVALID_VALUE"):
        raise DataError(self.source, self.line, field, message, code)

    def codes(self, raw, field):
        """CSV uses | inside a field. The grid additionally permits commas and spaces."""
        if isinstance(raw, list):
            values = [text(value) for value in raw]
        elif not text(raw):
            return []
        elif self.source == "grid":
            values = re.split(r"[\s,|;]+", text(raw))
        else:
            values = [value.strip() for value in text(raw).split("|")]
        label = {"allowedSlotIds": "Mã ca", "availableSlotIds": "Mã ca mở phòng", "conflictIds": "Mã môn xung đột",
                 "studentIds": "Mã sinh viên"}[field]
        seen = set()
        for value in values:
            if not CODE.fullmatch(value):
                self.fail(field, f"{label} không hợp lệ. Phân cách các mã bằng dấu |.", "INVALID_ID")
            if value in seen:
                self.fail(field, f"{label} {value} bị trùng.", "DUPLICATE_ID")
            seen.add(value)
        return values


def text(value):
    return "" if value is None else str(value).strip()


def number(value, minimum, maximum):
    if not (value.isascii() and value.isdecimal()):
        return None
    digits = value.lstrip("0") or "0"
    if len(digits) > len(str(maximum)):
        return None
    n = int(digits)
    return n if minimum <= n <= maximum else None


def read_course(row, loc, slots, *, roster_only=False):
    cid = text(row.get("courseId"))
    if not CODE.fullmatch(cid):
        loc.fail("courseId", "Mã môn phải bắt đầu bằng chữ không dấu hoặc số, tối đa 64 ký tự. "
                 "Có thể dùng thêm dấu chấm, gạch ngang và gạch dưới.", "INVALID_ID")
    name = text(row.get("name"))
    if not name or len(name) > 160:
        loc.fail("name", "Tên môn phải có từ 1 đến 160 ký tự.")
    lecturer = " ".join(normalize("NFC", text(row.get("lecturer"))).split())
    if len(lecturer) > 160:
        loc.fail("lecturer", "Tên giảng viên dài quá 160 ký tự.")
    size = 0 if roster_only else number(text(row.get("enrolled")), 1, 1_000_000)
    if size is None:
        loc.fail("enrolled", f"Nhập sĩ số từ 1 đến 1.000.000 cho môn {cid}.", "INVALID_ENROLLED")
    lab = text(row.get("requireLab")).lower()
    if lab not in ("", "0", "1", "true", "false"):
        loc.fail("requireLab", "Cột phòng máy chỉ nhận 0 hoặc 1.")
    allowed = loc.codes(row.get("allowedSlotIds"), "allowedSlotIds")
    for slot in allowed:
        if slot not in slots:
            loc.fail("allowedSlotIds", f"Ca {slot} không có trong danh sách ca thi.", "UNKNOWN_SLOT")
    conflicts = loc.codes(row.get("conflictIds"), "conflictIds")
    if cid in conflicts:
        loc.fail("conflictIds", "Môn không thể xung đột với chính nó.", "SELF_CONFLICT")
    # The solver accepts a missing lecturer as null, but rejects an empty name.
    course = dict(courseId=cid, name=name, lecturer=lecturer or None, enrolled=size,
                  allowedSlotIds=sorted(allowed) if allowed else slots,
                  requireLab=lab in ("1", "true"), conflictIds=sorted(conflicts))
    minutes = text(row.get("durationMinutes"))
    if minutes:
        duration = number(minutes, 1, 600)
        if duration is None:
            loc.fail("durationMinutes", "Thời lượng phải từ 1 đến 600 phút.", "INVALID_DURATION")
        course["durationMinutes"] = duration
    return course


def csv_rows(raw, source="CSV"):
    stream = io.StringIO(raw.removeprefix("\ufeff"), newline=None)
    header = next((line for line in stream if line.strip()), "")
    stream.seek(0)
    reader = csv.reader(stream, delimiter=";" if ";" in header else ",",
                        skipinitialspace=True, strict=True)
    while True:
        # csv.reader.line_num is the ending physical line of the previous record.
        loc = Location(source, reader.line_num + 1)
        try:
            cells = next(reader)
        except StopIteration:
            return
        except csv.Error:
            loc.fail("", "Kiểm tra dấu ngoặc kép và độ dài các ô trong dòng này.", "BAD_CSV")
        if cells and (len(cells) > 1 or cells[0].strip()):
            yield loc, [cell.strip() for cell in cells]


def column_key(label):
    plain = "".join(c for c in normalize("NFD", label.lower()) if not combining(c))
    return "_".join(plain.replace("đ", "d").split())


def csv_columns(loc, cells):
    keys = []
    for i, label in enumerate(cells, 1):
        field = ALIASES.get(column_key(label))
        if not field:
            loc.fail("", f"Không nhận ra cột {label or i}. Kiểm tra tiêu đề CSV.", "UNKNOWN_HEADER")
        if field in keys:
            loc.fail(field, f"Trùng cột {label}.", "DUPLICATE_HEADER")
        keys.append(field)
    if not {"courseId", "name"}.issubset(keys) or not {"enrolled", "studentId"}.intersection(keys):
        loc.fail("", "Cần ma_mon, ten_mon và một trong hai cột ma_sv hoặc so_sv.", "MISSING_HEADER")
    return keys


def resource_rows(raw, source, required, optional=()):
    records = csv_rows(raw, source)
    loc, header = next(records, (Location(source, 1), []))
    keys = [column_key(label) for label in header]
    for field in required:
        if field not in keys:
            loc.fail(field, f"Tệp {source} thiếu cột {field}. Kiểm tra lại ô đã chọn.", "MISSING_HEADER")
    for key in keys:
        if key not in required and key not in optional:
            loc.fail(key, f"Không nhận ra cột {key}.", "UNKNOWN_HEADER")
        if keys.count(key) != 1:
            loc.fail(key, f"Trùng cột {key}.", "DUPLICATE_HEADER")
    seen = set()
    for line, cells in records:
        if len(cells) != len(keys):
            line.fail("", f"Cần đủ {len(keys)} cột như dòng tiêu đề.", "COLUMN_COUNT")
        row = dict(zip(keys, cells))
        field = required[0]
        code = row[field]
        if not CODE.fullmatch(code):
            line.fail(field, f"Kiểm tra {field}. Dùng từ 1 đến 64 ký tự không dấu.", "INVALID_ID")
        if code in seen:
            line.fail(field, f"Mã {code} đã xuất hiện ở dòng trước.", "DUPLICATE_ID")
        if len(seen) >= COURSE_LIMIT:
            line.fail(field, "Mỗi bảng tối đa 10.000 dòng dữ liệu.", "TOO_MANY_ROWS")
        seen.add(code)
        yield line, row
    if not seen:
        loc.fail("", f"Tệp {source} chưa có dòng dữ liệu.", "EMPTY_CSV")


def quantity(loc, row, key, minimum=1):
    value = number(row[key], minimum, 1_000_000)
    if value is None:
        loc.fail(key, f"Nhập {key} là số nguyên từ {minimum} đến 1.000.000.")
    return value


def read_slots(raw):
    fields = ("ma_ca", "ngay_thi", "gio_bat_dau", "so_giam_thi", "so_phong_toi_da")
    slots, by_date = [], {}
    for loc, row in resource_rows(raw, "Ca thi", fields):
        try:
            day = datetime.strptime(row["ngay_thi"], "%d/%m/%Y").date().isoformat()
        except ValueError:
            loc.fail("ngay_thi", "Nhập ngày thi theo dạng 04/01/2027.")
        time = row["gio_bat_dau"]
        if not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", time):
            loc.fail("gio_bat_dau", "Nhập giờ bắt đầu theo dạng 07:30.")
        periods = by_date.setdefault(day, {})
        if time in periods:
            loc.fail("gio_bat_dau", "Đã có ca vào ngày và giờ này.", "DUPLICATE_TIME")
        if len(periods) >= 6:
            loc.fail("ngay_thi", "Mỗi ngày tối đa 6 ca.")
        periods[time] = loc
        slots.append(dict(slotId=row["ma_ca"], date=day, time=time,
                          invigilators=quantity(loc, row, "so_giam_thi", 0),
                          maxRooms=quantity(loc, row, "so_phong_toi_da")))
    for periods in by_date.values():
        if len(periods) < 2:
            next(iter(periods.values())).fail("ngay_thi", "Mỗi ngày cần ít nhất 2 ca.")
    return sorted(slots, key=lambda s: (s["date"], s["time"]))


def read_rooms(raw, slots):
    rooms = []
    for loc, row in resource_rows(raw, "Phòng thi", ("ma_phong", "toa_nha", "so_cho"),
                                  ("phong_may", "ca_mo_phong")):
        if not 1 <= len(row["toa_nha"]) <= 160:
            loc.fail("toa_nha", "Tên tòa nhà cần có từ 1 đến 160 ký tự.")
        lab = row.get("phong_may", "").lower()
        if lab not in ("", "0", "1", "false", "true"):
            loc.fail("phong_may", "Nhập 1 cho phòng máy hoặc 0 cho phòng thường.")
        available = loc.codes(row.get("ca_mo_phong"), "availableSlotIds")
        for slot in available:
            if slot not in slots:
                loc.fail("ca_mo_phong", f"Ca {slot} chưa có trong bảng Ca thi.", "UNKNOWN_SLOT")
        rooms.append(dict(roomId=row["ma_phong"], building=row["toa_nha"],
                          capacity=quantity(loc, row, "so_cho"), lab=lab in ("1", "true"),
                          availableSlotIds=available or slots))
    return rooms


def read_csv(raw, slots):
    records = csv_rows(raw)
    header = next(records, None)
    if header is None:
        Location("CSV", 1).fail("", "CSV trống. Hãy chọn tệp có tiêu đề và dữ liệu.", "EMPTY_CSV")
    keys = csv_columns(*header)
    courses, origins, vertices, rosters = {}, {}, {}, {}
    owner = {}
    for loc, cells in records:
        if len(cells) != len(keys):
            loc.fail("", f"Có {len(cells)} cột, tiêu đề có {len(keys)} cột.", "COLUMN_COUNT")
        row = dict(zip(keys, cells))
        course = read_course(row, loc, slots, roster_only="enrolled" not in keys)
        cid = course["courseId"]
        student = row.get("studentId")
        if student is not None and not CODE.fullmatch(student):
            loc.fail("studentIds", "Mã sinh viên trống hoặc không hợp lệ.", "INVALID_ID")
        vertex = None
        if row.get("vertex"):
            vertex = number(row["vertex"], 1, COURSE_LIMIT)
            if vertex is None:
                loc.fail("vertex", "Số đỉnh phải từ 1 đến 10.000.")
        if cid in courses:
            first = origins[cid].line
            if not student:
                loc.fail("courseId", f"Trùng mã môn {cid} với dòng {first}.", "DUPLICATE_ID")
            if student in rosters[cid]:
                loc.fail("studentIds", f"Trùng đăng ký của dòng {rosters[cid][student]}.",
                         "DUPLICATE_REGISTRATION")
            if vertex != vertices[cid] or course != courses[cid]:
                field = next((k for k in HEADERS
                              if course.get(k) != courses[cid].get(k)), "vertex")
                loc.fail(field, f"Thông tin môn {cid} không thống nhất với dòng {first}.",
                         "INCONSISTENT_COURSE")
        else:
            if len(courses) >= COURSE_LIMIT:
                loc.fail("courseId", "Chỉ nhận tối đa 10.000 môn.", "TOO_MANY_COURSES")
            if vertex:
                if vertex in owner:
                    loc.fail("vertex", f"Đỉnh {vertex} đã gắn với môn {owner[vertex]}.", "DUPLICATE_VERTEX")
                owner[vertex] = cid
            courses[cid], origins[cid], vertices[cid], rosters[cid] = course, loc, vertex, {}
        if student:
            rosters[cid][student] = loc.line
    if not courses:
        header[0].fail("", "CSV chỉ có tiêu đề. Hãy thêm ít nhất một môn.", "EMPTY_CSV")
    for cid, course in courses.items():
        loc = origins[cid]
        if owner and (not vertices[cid] or vertices[cid] > len(courses)):
            loc.fail("vertex", f"Cột dinh phải đánh số đủ từ 1 đến {len(courses)} hoặc để trống toàn bộ.",
                     "MISSING_VERTEX")
        students = list(rosters[cid])
        if students:
            if course["enrolled"] and course["enrolled"] != len(students):
                loc.fail("enrolled", f"Sĩ số môn {cid} không khớp với {len(students)} đăng ký.",
                         "ENROLLMENT_MISMATCH")
            course["enrolled"] = len(students)
        course["studentIds"] = students
        course["allowedSlotIds"] = list(course["allowedSlotIds"])
        check_conflicts(course, courses, loc)
    # Preserve CSV display order even if its vertex numbers specify a different order.
    by_vertex = [courses[owner[i]] for i in range(1, len(owner) + 1)] if owner else list(courses.values())
    return list(courses.values()), by_vertex


def check_conflicts(course, courses, loc):
    for other in course["conflictIds"]:
        if other not in courses:
            loc.fail("conflictIds", f"Môn xung đột {other} không có trong danh sách.", "UNKNOWN_CONFLICT")


def apply_graph(raw, vertices, slots):
    header = None
    seen = set()
    n, declared = 0, 0
    known = [set(c["conflictIds"]) for c in vertices]
    for line, row in enumerate(io.StringIO(raw.removeprefix("\ufeff"), newline=None), 1):
        fields = row.split()
        if not fields or fields[0] == "c":
            continue
        loc = Location("DIMACS", line)
        if fields[0] == "p":
            if header:
                loc.fail("", "Chỉ được có một dòng khai báo p.", "DUPLICATE_HEADER")
            header = loc
            if len(fields) != 4 or fields[1] not in ("edge", "col"):
                loc.fail("", "Cần p edge n m hoặc p col n m.", "BAD_HEADER")
            n = number(fields[2], 1, COURSE_LIMIT)
            if n is None:
                loc.fail("vertex", "Cần từ 1 đến 10.000 đỉnh.", "BAD_HEADER")
            declared = number(fields[3], 0, n * (n - 1) // 2)
            if declared is None:
                loc.fail("conflictIds", f"Số cạnh không hợp lệ với {n} đỉnh.", "BAD_HEADER")
            if vertices and len(vertices) != n:
                loc.fail("vertex", f"Có {n} đỉnh nhưng CSV có {len(vertices)} môn. Cần một môn cho mỗi đỉnh.",
                         "VERTEX_COUNT")
            if not vertices:
                vertices = [
                    dict(courseId=f"M{i}", name=f"Môn {i}", enrolled=0, lecturer=None,
                         allowedSlotIds=list(slots), requireLab=False, conflictIds=[], studentIds=[])
                    for i in range(1, n + 1)
                ]
            continue
        if not header:
            loc.fail("", "Đặt dòng p edge n m hoặc p col n m trước các cạnh.", "MISSING_HEADER")
        if len(fields) != 3 or fields[0] != "e":
            loc.fail("conflictIds", "Mỗi cạnh có dạng e u v.", "INVALID_EDGE")
        u, v = number(fields[1], 1, n), number(fields[2], 1, n)
        if u is None or v is None:
            loc.fail("conflictIds", f"Hai đỉnh phải là số nguyên từ 1 đến {n}.", "INVALID_EDGE")
        if u == v:
            loc.fail("conflictIds", "Một môn không thể xung đột với chính nó.", "SELF_CONFLICT")
        a, b = min(u, v) - 1, max(u, v) - 1
        edge = a * n + b
        if edge in seen:
            loc.fail("conflictIds", f"Trùng cạnh giữa đỉnh {a + 1} và {b + 1}.", "DUPLICATE_EDGE")
        if len(seen) >= declared:
            loc.fail("conflictIds", f"Số cạnh vượt khai báo tại dòng {header.line}.", "EDGE_COUNT")
        seen.add(edge)
        left, right = vertices[a], vertices[b]
        if not known or (right["courseId"] not in known[a] and left["courseId"] not in known[b]):
            left["conflictIds"].append(right["courseId"])
    if not header:
        Location("DIMACS", 1).fail("", "Thiếu dòng p edge n m hoặc p col n m.", "MISSING_HEADER")
    if len(seen) != declared:
        header.fail("conflictIds", f"Khai báo {declared} cạnh nhưng đọc được {len(seen)}.", "EDGE_COUNT")
    return vertices


def read_grid(rows, slots):
    if not isinstance(rows, list) or not rows:
        Location("grid", 1).fail("courseId", "Hãy thêm ít nhất một môn.", "EMPTY_GRID")
    if len(rows) > COURSE_LIMIT:
        Location("grid", COURSE_LIMIT + 1).fail("courseId", "Chỉ nhận tối đa 10.000 môn.",
                                               "TOO_MANY_COURSES")
    courses, origins = {}, {}
    for i, row in enumerate(rows, 1):
        loc = Location("grid", i)
        if not isinstance(row, dict):
            loc.fail("courseId", "Hãy nhập thông tin môn thi.")
        course = read_course(row, loc, slots)
        cid = course["courseId"]
        if cid in courses:
            loc.fail("courseId", f"Trùng mã môn {cid} với dòng {origins[cid].line}.", "DUPLICATE_ID")
        students = loc.codes(row.get("studentIds"), "studentIds")
        if students and len(students) != course["enrolled"]:
            loc.fail("studentIds", f"Có {len(students)} mã sinh viên. Nhập đủ {course['enrolled']} mã "
                     "hoặc để trống danh sách.", "ENROLLMENT_MISMATCH")
        course["studentIds"] = students
        course["allowedSlotIds"] = list(course["allowedSlotIds"])
        courses[cid], origins[cid] = course, loc
    for cid, course in courses.items():
        check_conflicts(course, courses, origins[cid])
    return list(courses.values())


def handle(request):
    if not isinstance(request, dict):
        raise ValueError
    resources = {}
    if request.get("action") == "parse":
        for key in ("csv", "slotCsv", "roomCsv", "dimacs"):
            if request.get(key) is not None and not isinstance(request[key], str):
                raise ValueError
        if request.get("slotCsv") is not None:
            resources["slots"] = read_slots(request["slotCsv"])
    raw_slots = resources.get("slots", request.get("slots")) or []
    if not isinstance(raw_slots, list) or any(not isinstance(s, dict) for s in raw_slots):
        raise ValueError
    slots = sorted(text(s.get("slotId")) for s in raw_slots)
    if not slots or len(set(slots)) != len(slots) or not all(map(CODE.fullmatch, slots)):
        Location("grid", 1).fail("allowedSlotIds", "Kiểm tra lại mã ca thi.", "INVALID_SLOTS")
    if request.get("action") == "validate":
        rows = read_grid(request.get("rows"), slots)
    elif request.get("action") == "parse":
        csv_data = request.get("csv")
        graph = request.get("dimacs")
        if request.get("roomCsv") is not None:
            resources["rooms"] = read_rooms(request["roomCsv"], slots)
        if csv_data is None and graph is None and not resources:
            Location("grid", 1).fail("", "Hãy chọn tệp CSV, DIMACS hoặc cả hai.", "NO_FILE")
        rows, vertices = read_csv(csv_data, slots) if csv_data is not None else ([], [])
        if graph is not None:
            mapped = apply_graph(graph, vertices, slots)
            if not rows:
                rows = mapped
    else:
        raise ValueError
    return {"type": "result", "rows": rows, **resources}


def main():
    try:
        result = handle(json.loads(sys.stdin.buffer.read().decode("utf-8-sig")))
    except DataError as exc:
        result = exc.details
    except (TypeError, ValueError):
        result = dict(type="error", code="INVALID_REQUEST", source="grid", line=1, field="",
                      message="Không đọc được yêu cầu nhập dữ liệu. Hãy kiểm tra định dạng.")
    print(json.dumps(result, ensure_ascii=False, separators=(",", ":")), flush=True)


if __name__ == "__main__":
    main()
