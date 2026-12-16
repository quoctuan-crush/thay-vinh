"""Kiểm định từ bản chụp và lịch trả về, không tin số liệu do bộ giải báo."""
from ..problem import Problem
from ..scoring.penalty import breakdown, weighted


def verify(p, schedule):
    if not isinstance(schedule, list) or len(schedule) != len(p.courses):
        raise ValueError("Lịch thiếu hoặc thừa môn.")
    assigned = {}
    usage = {s: set() for s in p.slots}
    for row in schedule:
        cid, sid = row["courseId"], row["slotId"]
        if cid in assigned or cid not in p.courses or sid not in p.domains[cid]:
            raise ValueError("Môn hoặc ca không hợp lệ.")
        if row["date"] != p.slots[sid]["date"] or row["enrolled"] != p.sizes[cid]:
            raise ValueError("Sai ngày hoặc sĩ số.")
        if any(assigned.get(c) == sid for c in p.adj[cid]):
            raise ValueError("Hai môn xung đột bị xếp cùng ca.")
        assigned[cid] = sid
        count = 0
        for part in row["rooms"]:
            rid, n = part["roomId"], part["allocated"]
            if rid not in p.open[sid] or rid in usage[sid]:
                raise ValueError("Phòng đóng hoặc trùng lịch.")
            room = p.rooms[rid]
            if p.courses[cid].get("requireLab") and not room.get("lab"):
                raise ValueError("Môn thi cần phòng máy.")
            if type(n) is not int or not 0 < n <= room["capacity"]:
                raise ValueError("Số ghế phân bổ sai.")
            if part["capacity"] != room["capacity"] or part["building"] != room["building"]:
                raise ValueError("Sai tòa nhà hoặc sức chứa.")
            count += n
            usage[sid].add(rid)
        if count != p.sizes[cid] or len(usage[sid]) > p.room_limit[sid]:
            raise ValueError("Sai tổng ghế, trần phòng hoặc định mức giám thị.")
    return breakdown(p, schedule)


def components(snapshot, schedule):
    return verify(Problem(snapshot), schedule)


def score_if_valid(p, schedule):
    try:
        return weighted(p, verify(p, schedule))
    except (ValueError, KeyError, TypeError):
        return None


def assess(snapshot, schedule):
    try:
        return score_if_valid(Problem(snapshot), schedule)
    except ValueError:
        return None
