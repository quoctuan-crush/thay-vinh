from collections import defaultdict
from math import ceil

from .conflicts import lecturer_key


def precheck(p):
    """Chỉ kết luận bất khả thi từ điều kiện cần, không hứa có nghiệm."""
    from ..problem import InvalidSnapshot

    bound = max(p.student_bound, ceil(sum(p.sizes.values()) / max(s[False] for s in p.seats.values())))
    fixed = defaultdict(list)
    for c, options in p.domains.items():
        if len(options) == 1:
            slot = options[0]
            for other in fixed[slot]:
                if other in p.adj[c]:
                    shared = p.adj[c][other]
                    if shared:
                        message = "Hai môn có sinh viên chung bị buộc cùng ca."
                    elif lecturer_key(p.courses[c]) and lecturer_key(p.courses[c]) == lecturer_key(p.courses[other]):
                        message = "Hai môn cùng giảng viên bị buộc cùng ca."
                    else:
                        message = "Hai môn đã khai báo xung đột bị buộc cùng ca."
                    raise InvalidSnapshot(
                        "SHARED_FIXED_SLOT", message, slotId=slot,
                        courseIds=sorted([c, other]), sharedStudents=shared
                    )
            fixed[slot].append(c)

    if sum(p.sizes.values()) > sum(s[False] for s in p.seats.values()) or len(p.courses) > sum(p.room_limit.values()):
        raise InvalidSnapshot("INSUFFICIENT_RESOURCES", "Toàn kỳ thiếu chỗ hoặc không đủ lượt mở phòng.")
    for slot, ids in fixed.items():
        if sum(p.sizes[c] for c in ids) > p.seats[slot][False] or len(ids) > p.room_limit[slot]:
            raise InvalidSnapshot("SLOT_CAPACITY", "Ca bắt buộc không đủ phòng hoặc giám thị.", courseIds=ids, slotId=slot)

    # Tìm các nhóm môn đôi một xung đột. Ưu tiên miền nhỏ để phát hiện thiếu ca.
    for start in sorted(p.courses, key=lambda c: len(p.domains[c])):
        p.check_time()
        clique = [start]
        union = set(p.domains[start])
        candidates = set(p.adj[start])
        while candidates:
            if len(union) >= len(clique) + len(candidates):
                break
            nxt = min(candidates, key=lambda c: (len(p.domains[c]), -len(p.adj[c]), c))
            clique.append(nxt)
            union.update(p.domains[nxt])
            bound = max(bound, len(clique))
            if len(union) < len(clique):
                raise InvalidSnapshot("CLIQUE_CONFLICT", "Nhóm môn xung đột có quá ít ca được phép.",
                                      courseIds=clique, slotIds=sorted(union))
            candidates.intersection_update(p.adj[nxt])
    return dict(valid=True, violations=[], lowerBound=bound, coursesCount=len(p.courses),
                edges=sum(map(len, p.adj.values()))//2,
                capacity=[dict(slotId=s, maxRooms=p.room_limit[s], maxSeats=p.seats[s][False])
                          for s in p.slots])
