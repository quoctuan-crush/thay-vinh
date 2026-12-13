"""Đưa bản chụp về một biểu diễn dùng chung cho mọi bộ giải."""
from __future__ import annotations

from collections import Counter
from datetime import date
from time import monotonic

from .graph.conflicts import build_conflicts
from .graph.bounds import precheck
from .rooms.capacity import available_resources


class InvalidSnapshot(ValueError):
    def __init__(self, code: str, message: str, **details):
        super().__init__(message)
        self.details = dict(code=code, message=message, **details)


def indexed(records, field):
    if not records:
        raise InvalidSnapshot("EMPTY_CATALOG", f"Thiếu dữ liệu {field}.")
    out = {}
    for row in records:
        key = row[field]
        if not key or key in out:
            raise InvalidSnapshot("DUPLICATE_ID", f"Thiếu hoặc trùng mã {field}.", field=field)
        out[key] = row
    return out


class Problem:
    def __init__(self, snapshot: dict, deadline=float("inf")):
        self.deadline = deadline
        self.snapshot = snapshot
        self.weights = snapshot.get("weights", [3, 1, 5, 2])
        if len(self.weights) != 4 or min(self.weights) < 0:
            raise InvalidSnapshot("INVALID_WEIGHTS", "Cần bốn trọng số không âm.")
        self.courses = indexed(snapshot["courses"], "courseId")
        self.rooms = indexed(snapshot["rooms"], "roomId")
        slots = sorted(snapshot["slots"], key=lambda s: (s["date"], s["time"]))
        self.slots = indexed(slots, "slotId")
        self.pos = {}
        minutes = {}
        by_date = Counter()
        previous = None
        for key, s in self.slots.items():
            try:
                date.fromisoformat(s["date"])
            except ValueError:
                raise InvalidSnapshot("INVALID_DATE", "Ngày thi không hợp lệ.", slotId=key)
            try:
                hour, minute = map(int, s["time"].split(":"))
                if not (0 <= hour < 24 and 0 <= minute < 60 and s["time"] == f"{hour:02}:{minute:02}"):
                    raise ValueError
            except ValueError:
                raise InvalidSnapshot("INVALID_TIME", "Giờ thi phải có dạng HH:mm.", slotId=key)
            start = hour * 60 + minute
            if previous and previous[0] == s["date"] and previous[1] == start:
                raise InvalidSnapshot("SLOT_OVERLAP", "Hai ca trùng thời gian.", slotId=key)
            # Ca cuối mỗi ngày kết thúc muộn nhất lúc nửa đêm.
            minutes[key] = 1440 - start
            if previous and previous[0] == s["date"]:
                minutes[previous[2]] = start - previous[1]
            previous = s["date"], start, key
            self.pos[key] = by_date[s["date"]]
            by_date[s["date"]] += 1
        if max(by_date.values()) > 6:
            raise InvalidSnapshot("TOO_MANY_SLOTS", "Mỗi ngày tối đa sáu ca.")

        sizes = Counter()
        students = {}
        for reg in snapshot["enrollments"]:
            cid = reg["courseId"]
            if cid not in self.courses:
                raise InvalidSnapshot("UNKNOWN_COURSE", "Đăng ký chứa mã môn không tồn tại.", courseIds=[cid])
            group = students.setdefault(reg["studentId"], set())
            if cid in group:
                raise InvalidSnapshot("DUPLICATE_REGISTRATION", "Trùng cặp sinh viên và môn.", courseIds=[cid])
            group.add(cid)
            sizes[cid] += 1
            if len(group) > len(slots):
                raise InvalidSnapshot("TOO_FEW_SLOTS", "Một sinh viên thi nhiều môn hơn số ca.", courseIds=sorted(group))
        for cid, course in self.courses.items():
            declared = course.get("enrolled")
            if declared is not None:
                if type(declared) is not int or declared <= 0:
                    raise InvalidSnapshot("INVALID_ENROLLED", "Sĩ số phải là số nguyên dương.", courseIds=[cid])
                if sizes[cid] and sizes[cid] != declared:
                    raise InvalidSnapshot("ENROLLMENT_MISMATCH", "Sĩ số khác số sinh viên đăng ký.",
                                          courseIds=[cid], enrolled=declared, registrations=sizes[cid])
                sizes[cid] = declared
            if not sizes[cid]:
                raise InvalidSnapshot("NO_ENROLLMENTS", "Cần nhập sĩ số hoặc danh sách đăng ký.", courseIds=[cid])
        self.sizes = sizes
        self.student_bound = max(map(len, students.values()), default=0)
        self.adj = build_conflicts(self, students.values())
        self.open, self.room_limit, self.seats = available_resources(self)
        self.domains = {}
        for cid, course in self.courses.items():
            slot_ids = course.get("allowedSlotIds", self.slots)
            allowed = set(slot_ids)
            if len(allowed) != len(slot_ids):
                raise InvalidSnapshot("DUPLICATE_SLOT", "Trùng mã ca được phép.", courseIds=[cid])
            if not allowed.issubset(self.slots):
                raise InvalidSnapshot("UNKNOWN_SLOT", "Môn tham chiếu ca không tồn tại.", courseIds=[cid])
            fixed = course.get("fixedSlotId")
            if fixed:
                if fixed not in allowed:
                    raise InvalidSnapshot("INVALID_FIXED_SLOT", "Ca cố định không thuộc miền được phép.", courseIds=[cid])
                allowed = {fixed}
            duration = course.get("durationMinutes")
            if duration is not None:
                if type(duration) is not int or not 1 <= duration <= 600:
                    raise InvalidSnapshot("INVALID_DURATION", "Thời lượng phải từ 1 đến 600 phút.", courseIds=[cid])
                allowed = {s for s in allowed if minutes[s] >= duration}
                if not allowed:
                    raise InvalidSnapshot("NO_DURATION_SLOT", "Không đủ thời gian trước ca tiếp theo hoặc nửa đêm.",
                                          courseIds=[cid], durationMinutes=duration)
            self.domains[cid] = tuple(
                slot for slot in self.slots
                if slot in allowed and self.seats[slot][bool(course.get("requireLab"))] >= sizes[cid]
            )
            if not self.domains[cid]:
                raise InvalidSnapshot("NO_CAPACITY", "Không có ca được phép đủ chỗ hoặc giám thị.", courseIds=[cid])
        self.check_time()

    def check_time(self):
        if monotonic() >= self.deadline:
            raise TimeoutError

    def pair_cost(self, a, b):
        if self.slots[a]["date"] != self.slots[b]["date"]:
            return 0
        return self.weights[1] + self.weights[0] * (abs(self.pos[a] - self.pos[b]) == 1)


def validate_snapshot(snapshot: dict):
    try:
        p = Problem(snapshot, monotonic()+10)
        return precheck(p)
    except InvalidSnapshot as error:
        return {"valid": False, "violations": [error.details]}
