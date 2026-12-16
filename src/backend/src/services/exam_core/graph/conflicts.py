from collections import Counter, defaultdict
from itertools import combinations
from unicodedata import normalize


def lecturer_key(course):
    return " ".join(normalize("NFC", course.get("lecturer") or "").split()).lower()


def build_conflicts(p, groups):
    from ..problem import InvalidSnapshot

    # Gộp sinh viên có cùng danh sách đăng ký trước khi đếm trên từng cạnh.
    adj = {cid: Counter() for cid in p.courses}
    for courses, shared in Counter(tuple(sorted(g)) for g in groups if len(g) > 1).items():
        p.check_time()
        for a, b in combinations(courses, 2):
            adj[a][b] += shared
            adj[b][a] += shared

    # Mọi cạnh đều cấm trùng ca. Chỉ số sinh viên chung thực tế mới tính điểm.
    def link(a, b):
        adj[a].setdefault(b, 0)
        adj[b].setdefault(a, 0)

    lecturers = defaultdict(list)
    for cid, course in p.courses.items():
        p.check_time()
        seen = set()
        for other in course.get("conflictIds") or ():
            if other not in adj:
                raise InvalidSnapshot("UNKNOWN_CONFLICT", "Môn xung đột không tồn tại.", courseIds=[cid, other])
            if other == cid:
                raise InvalidSnapshot("SELF_CONFLICT", "Một môn không thể xung đột với chính nó.", courseIds=[cid])
            if other in seen:
                raise InvalidSnapshot("DUPLICATE_CONFLICT", "Trùng mã môn xung đột.", courseIds=[cid, other])
            seen.add(other)
            link(cid, other)
        lecturer = lecturer_key(course)
        if lecturer:
            lecturers[lecturer].append(cid)
    for courses in lecturers.values():
        if len(courses) > len(p.slots):
            raise InvalidSnapshot("TOO_FEW_SLOTS", "Một giảng viên phụ trách nhiều môn hơn số ca.", courseIds=courses)
        for a, b in combinations(courses, 2):
            link(a, b)
    return adj
