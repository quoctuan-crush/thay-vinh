"""Generate bounded proposals. The independent hard checker has the final word."""
from collections import defaultdict
from itertools import combinations
from time import monotonic


def room_plan(snapshot, schedule, course, row, dst):
    used = {
        p["roomId"]
        for other in schedule
        if other["slotId"] == dst and other["courseId"] != row["courseId"]
        for p in other["rooms"]
    }
    available = [
        r for r in snapshot["rooms"]
        if r["roomId"] not in used and dst in r.get("availableSlotIds", (dst,))
        and (not course.get("requireLab") or r.get("lab"))
    ]
    need = row["enrolled"]
    available.sort(key=lambda r: (
        r["capacity"] < need,
        r["capacity"] if r["capacity"] >= need else -r["capacity"],
        r["building"], r["roomId"],
    ))
    plan = []
    for r in available:
        seats = min(need, r["capacity"])
        plan.append({"roomId": r["roomId"], "building": r["building"],
                     "capacity": r["capacity"], "allocated": seats})
        need -= seats
        if not need:
            return plan
    return []


def proposals(snapshot, schedule, rng, deadline, limit):
    """Mix different actions rather than spending the whole window on one course."""
    slots = {s["slotId"]: s for s in snapshot["slots"]}
    courses = {c["courseId"]: c for c in snapshot["courses"]}
    indices = list(range(len(schedule)))
    rng.shuffle(indices)
    by_kind = defaultdict(list)

    def place(i, slot_id):
        row = schedule[i]
        return {**row, "date": slots[slot_id]["date"], "slotId": slot_id}

    for i in indices[:limit]:
        if monotonic() >= deadline:
            raise TimeoutError
        row = schedule[i]
        current = row["slotId"]
        if len(row["rooms"]) > 1:
            by_kind["room"].append((i, current))
        choices = [s for s in courses[row["courseId"]].get("allowedSlotIds", slots) if s != current]
        rng.shuffle(choices)
        # Keep both same-day and cross-day moves available.
        choices.sort(key=lambda s: slots[s]["date"] == row["date"])
        by_kind["move"].extend((i, s) for s in choices[:4])
    for i, j in combinations(indices[:limit], 2):
        if schedule[i]["slotId"] != schedule[j]["slotId"]:
            by_kind["swap"].append((i, j))
    rng.shuffle(by_kind["swap"])
    rng.shuffle(by_kind["move"])

    generated = 0
    while generated < limit and any(by_kind.values()):
        for kind, actions in by_kind.items():
            if not actions:
                continue
            if monotonic() >= deadline:
                raise TimeoutError
            i, destination = actions.pop()
            candidate = schedule.copy()
            if kind == "swap":
                j = destination
                candidate[i] = place(i, schedule[j]["slotId"])
                candidate[j] = place(j, schedule[i]["slotId"])
            else:
                row = schedule[i]
                plan = room_plan(snapshot, schedule, courses[row["courseId"]], row, destination)
                candidate[i] = {**place(i, destination), "rooms": plan}
            if candidate != schedule:
                yield kind, candidate, i
                generated += 1
                if generated >= limit:
                    return
