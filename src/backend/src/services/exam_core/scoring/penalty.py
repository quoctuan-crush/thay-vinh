def breakdown(p, schedule):
    slots = {row["courseId"]: row["slotId"] for row in schedule}
    adjacent = same = 0
    for c, neighbors in p.adj.items():
        slot = slots[c]
        for other, count in neighbors.items():
            if c >= other:
                continue
            partner = slots[other]
            if p.slots[slot]["date"] == p.slots[partner]["date"]:
                same += count
                if abs(p.pos[slot] - p.pos[partner]) == 1:
                    adjacent += count
    return dict(adjacent=adjacent, sameDay=same,
                extraRooms=sum(len(row["rooms"])-1 for row in schedule),
                extraBuildings=sum(len({p.rooms[r["roomId"]]["building"] for r in row["rooms"]})-1 for row in schedule))


def weighted(p, counts):
    return sum(w*n for w,n in zip(p.weights, counts.values(), strict=True))
