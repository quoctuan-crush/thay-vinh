"""Deterministic, synthetic calendars for training and smoke tests only."""
from collections import Counter
from datetime import date, timedelta
from hashlib import sha256
import json
from pathlib import Path
from random import Random

from config.settings import ROOT

BASE = ROOT / "config"


def config():
    return json.loads((BASE / "training.json").read_text(encoding="utf-8"))


def read_splits(path=BASE / "manifests" / "split-manifest.json"):
    manifest = json.loads(Path(path).read_text(encoding="utf-8"))
    if manifest["source"] != "synthetic-v1":
        raise ValueError("Cần bộ sinh synthetic-v1.")
    ids = set()
    hashes = set()
    for key in ("TRAIN", "VAL", "TEST"):
        if not manifest[key]:
            raise ValueError("Thiếu tập " + key)
        for sid in manifest[key]:
            if sid in ids:
                raise ValueError("Trùng nguồn dữ liệu giữa các tập.")
            ids.add(sid)
            # Ignore source labels. Two sources with identical weighted graphs are duplicates.
            digest = sha256(json.dumps(source(sid), sort_keys=True).encode()).hexdigest()
            if digest in hashes:
                raise ValueError("Hai nguồn có cùng đồ thị và dữ liệu đăng ký.")
            hashes.add(digest)
    return manifest


def source(sid):
    rng = Random(sid)
    n = rng.choice([5, 6, 7, 8])
    courses = [f"M{i+1}" for i in range(n)]
    regs = []
    for i, code in enumerate(courses):
        for j in range(rng.randint(4, 8)):
            regs.append({"studentId": f"{code}-{j}", "courseId": code})
        for other in courses[:i]:
            shared = rng.randint(1, 4) if rng.random() < 0.47 or i == 1 else 0
            for j in range(shared):
                regs.extend({"studentId": f"{code}-{other}-{j}", "courseId": c} for c in (code, other))
    return courses, regs


def case(sid, variant):
    courses, registrations = source(sid)
    rng = Random(sid * 10000 + variant)
    n = 2 * ((len(courses) + 1) // 2)
    slots = [
        dict(slotId=f"S{i+1}", date=str(date(2026, 12, 21) + timedelta(days=i // 2)),
             time=["08:00", "14:00"][i % 2], maxRooms=3, invigilators=6)
        for i in range(n)
    ]
    all_slots = [s["slotId"] for s in slots]
    rooms = [
        dict(roomId=r, building=r[0], capacity=50, lab=False, availableSlotIds=all_slots)
        for r in ["A101", "B101", "C101"]
    ]
    snapshot = dict(
        semesterId=f"SYN-{sid}", catalogVersion=1, weights=[3, 1, 5, 2],
        invigilatorsPerRoom=2, slots=slots, rooms=rooms, enrollments=registrations,
        courses=[dict(courseId=c, name=c, allowedSlotIds=all_slots, requireLab=False) for c in courses],
    )
    sizes = Counter(item["courseId"] for item in registrations)
    start = []
    order = slots.copy()
    rng.shuffle(order)
    for i, course in enumerate(courses):
        count = sizes[course]
        assignment = [count]
        if rng.random() < 0.35:
            assignment = [count // 2, count - count // 2]
        start.append(dict(
            courseId=course, enrolled=count, slotId=order[i]["slotId"], date=order[i]["date"],
            rooms=[dict(roomId=r["roomId"], building=r["building"], capacity=50, allocated=k)
                   for r, k in zip(rooms, assignment)],
        ))
    return snapshot, start
