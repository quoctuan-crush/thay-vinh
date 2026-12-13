def available_resources(p):
    from ..problem import InvalidSnapshot

    g = p.snapshot.get("invigilatorsPerRoom", 2)
    if g <= 0:
        raise InvalidSnapshot("BAD_RATIO", "Định mức giám thị phải dương.")
    opened = {s: set() for s in p.slots}
    for rid, room in p.rooms.items():
        data = room.get("availableSlotIds", p.slots)
        if room["capacity"] <= 0 or not set(data).issubset(p.slots):
            raise InvalidSnapshot("INVALID_ROOM", "Phòng sai sức chứa hoặc ca mở.", roomId=rid)
        for slot in data:
            opened[slot].add(rid)
    limits, seats = {}, {}
    for sid, slot in p.slots.items():
        limit = min(len(opened[sid]), slot["maxRooms"], slot["invigilators"] // g)
        if limit < 0:
            raise InvalidSnapshot("INVALID_SLOT", "Giới hạn phòng và giám thị phải không âm.", slotId=sid)
        limits[sid] = limit
        seats[sid] = {}
        for lab in [False, True]:
            capacities = sorted(
                (p.rooms[r]["capacity"] for r in opened[sid] if not lab or p.rooms[r].get("lab")),
                reverse=True,
            )
            seats[sid][lab] = sum(capacities[:limit])
    return opened, limits, seats
