"""Small deterministic catalogue with dates relative to today."""
from datetime import date, timedelta


def build_sample_dataset() -> dict:
    d1 = (date.today() + timedelta(days=7)).strftime("%d/%m/%Y")
    d2 = (date.today() + timedelta(days=8)).strftime("%d/%m/%Y")
    specs = [
        ("MATH101", "Toán cao cấp", "Trần Minh", 90, False, 1, 46),
        ("WEB201", "Lập trình Web", "Lê Thu", 60, True, 28, 30),
        ("DB202", "Cơ sở dữ liệu", "Vũ Hoàng", 90, False, 50, 38),
        ("ENG105", "Tiếng Anh học thuật", "Phan Thảo", 60, False, 88, 35),
        ("AI301", "Trí tuệ nhân tạo", "Lê Thu", 90, True, 118, 28),
        ("NET204", "Mạng máy tính", "Đặng Khoa", 90, False, 140, 25),
    ]
    courses = []
    for cid, name, lec, dur, lab, start, count in specs:
        sids = [f"SV{n:03d}" for n in range(start, start + count)]
        courses.append({
            "courseId": cid,
            "name": name,
            "enrolled": str(count),
            "lecturer": lec,
            "durationMinutes": str(dur),
            "requireLab": lab,
            "allowedSlotIds": "",
            "conflictIds": "",
            "studentIds": ", ".join(sids),
        })
    slots = [
        {"slotId": "C1", "date": d1, "time": "07:30", "invigilators": "6", "maxRooms": "3"},
        {"slotId": "C2", "date": d1, "time": "13:30", "invigilators": "6", "maxRooms": "3"},
        {"slotId": "C3", "date": d2, "time": "07:30", "invigilators": "6", "maxRooms": "3"},
        {"slotId": "C4", "date": d2, "time": "13:30", "invigilators": "6", "maxRooms": "3"},
    ]
    rooms = [
        {"roomId": "A101", "building": "Tòa A", "capacity": "40", "lab": False, "availableSlotIds": ""},
        {"roomId": "A102", "building": "Tòa A", "capacity": "35", "lab": False, "availableSlotIds": ""},
        {"roomId": "LAB01", "building": "Tòa Công nghệ", "capacity": "32", "lab": True, "availableSlotIds": ""},
    ]
    return {"invigilatorsPerRoom": 2, "courses": courses, "slots": slots, "rooms": rooms}
