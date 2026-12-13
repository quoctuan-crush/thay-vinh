import csv
from io import StringIO
from re import compile


CODE = compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,63}")


def parse_registrations(text, slot_ids):
    """Dùng cùng thứ tự cột với màn hình Danh mục."""
    text = text.lstrip("\ufeff")
    delimiter = ";" if ";" in text.partition("\n")[0] else ","
    rows = csv.reader(StringIO(text), delimiter=delimiter, strict=True)
    header = tuple(h.strip() for h in next(rows, []))
    vi = ("ma_sv", "ma_mon", "ten_mon", "ca_cho_phep", "phong_may")
    en = ("studentId", "courseId", "name", "allowedSlotIds", "requireLab")
    if header not in (vi, en, vi[:3], en[:3]):
        raise ValueError("Tiêu đề danh sách đăng ký không hợp lệ.")
    slots = set(slot_ids)
    catalog, pairs = {}, {}
    for row in rows:
        n = rows.line_num
        if len(row) != len(header):
            raise ValueError(f"Dòng {n} sai số cột.")
        sv, cid, name, allowed, lab = [v.strip() for v in row] + [""] * (5-len(row))
        if not all(CODE.fullmatch(x) for x in (sv, cid)) or not name or len(name) > 160:
            raise ValueError(f"Dòng {n} thiếu hoặc sai mã, tên môn.")
        if (sv,cid) in pairs:
            raise ValueError(f"Dòng {n} trùng đăng ký ở dòng {pairs[sv,cid]}.")
        if lab.lower() not in ("","0","1","true","false"):
            raise ValueError(f"Dòng {n} sai cờ phòng máy.")
        ids = sorted(t.strip() for t in allowed.split("|")) if allowed else sorted(slots)
        if not ids or not set(ids).issubset(slots) or len(set(ids)) != len(ids):
            raise ValueError(f"Dòng {n} có mã ca không tồn tại hoặc bị lặp.")
        course = dict(courseId=cid, name=name, allowedSlotIds=ids, requireLab=lab.lower() in ("1","true"))
        if cid in catalog and course != catalog[cid]:
            raise ValueError(f"Dòng {n} không thống nhất với thông tin môn trước đó.")
        catalog[cid] = course
        pairs[sv,cid] = n
    if not pairs:
        raise ValueError("Không có đăng ký.")
    return dict(courses=list(catalog.values()),
                enrollments=[dict(studentId=s,courseId=c) for s,c in pairs])
