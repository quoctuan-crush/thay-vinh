"""Ghép phòng theo từng ca. Nếu thêm môn thất bại, thử ghép lại cả ca."""


def covers(p, need, ids, max_count):
    # Duyệt tập phòng tối thiểu. Không cần xét tập chứa một tập con đã đủ chỗ.
    capacity = lambda r: p.rooms[r]["capacity"]
    ids = sorted(ids, key=lambda r: (-capacity(r), r))
    if max_count < 1 or sum(map(capacity, ids[:max_count])) < need:
        return
    for r in sorted(ids, key=lambda r: (capacity(r), r)):
        if capacity(r) >= need:
            yield (r,)
    if max_count < 2:
        return
    ids = [r for r in ids if capacity(r) < need]
    # Ngăn xếp tường minh để không phụ thuộc giới hạn đệ quy của Python.
    stack = [(0, (), need)]
    while stack:
        p.check_time()
        start, chosen, left = stack.pop()
        if left <= 0:
            yield chosen
            continue
        count = max_count - len(chosen)
        if count == 0 or sum(map(capacity, ids[start:start+count])) < left:
            continue
        r = ids[start]
        stack.append((start+1, chosen, left))
        stack.append((start+1, chosen+(r,), left-capacity(r)))


def pack(p, slot, courses):
    ids = sorted(courses, key=lambda c: (not p.courses[c].get("requireLab"), -p.sizes[c], c))
    limit = p.room_limit[slot]
    if len(ids) > limit or sum(p.sizes[c] for c in ids) > p.seats[slot][False]:
        return None
    rooms = set(p.open[slot])
    answer = {}
    failed = set()
    stack = []
    while len(answer) < len(ids):
        p.check_time()
        i = len(answer)
        cid = ids[i]
        if len(stack) == i:
            options = rooms if not p.courses[cid].get("requireLab") else [r for r in rooms if p.rooms[r].get("lab")]
            k = limit - (len(p.open[slot])-len(rooms)) - (len(ids)-i-1)
            signature = (i, tuple(sorted((p.rooms[r]["capacity"], bool(p.rooms[r].get("lab"))) for r in rooms)))
            choices = iter(()) if signature in failed else covers(p, p.sizes[cid], tuple(options), k)
            stack.append((signature, choices))
        signature, iterator = stack[-1]
        picked = next(iterator, None)
        if picked is not None:
            rooms.difference_update(picked)
            answer[cid] = picked
        else:
            if not i:
                return None
            if len(failed) < 5000:
                failed.add(signature)
            stack.pop()
            rooms.update(answer.pop(ids[i-1]))
    return answer


def materialize(p, assignments):
    grouped = {}
    for cid, sid in assignments.items():
        grouped.setdefault(sid, []).append(cid)
    schedule = []
    for sid, group in grouped.items():
        selected = pack(p, sid, group)
        if selected is None:
            return None
        for cid, rooms in selected.items():
            need = p.sizes[cid]
            parts = []
            for rid in rooms:
                room = p.rooms[rid]
                allocated = min(room["capacity"], need)
                parts.append(dict(roomId=rid, building=room["building"], capacity=room["capacity"], allocated=allocated))
                need -= allocated
            schedule.append(dict(courseId=cid, slotId=sid, date=p.slots[sid]["date"], enrolled=p.sizes[cid], rooms=parts))
    schedule.sort(key=lambda row: (row["date"], p.pos[row["slotId"]], row["courseId"]))
    return schedule
