from collections import Counter
from .registrations import CODE


def parse_stu_crs(stu, crs):
    """CRS chứa mã môn và sĩ số. Mỗi dòng STU là các môn của một sinh viên."""
    expected, counts, rows = {}, Counter(), []
    for i, line in enumerate(crs.splitlines(),1):
        values = line.split()
        if not values:
            continue
        if len(values) != 2 or not CODE.fullmatch(values[0]) or not values[1].isdecimal():
            raise ValueError(f"CRS dòng {i} sai định dạng.")
        cid, size = values
        if cid in expected or int(size) < 1:
            raise ValueError(f"CRS dòng {i} lặp môn hoặc sĩ số không dương.")
        expected[cid] = int(size)
    for i, line in enumerate(stu.splitlines(),1):
        codes = line.split()
        if len(set(codes)) != len(codes):
            raise ValueError(f"STU dòng {i} lặp đăng ký.")
        for cid in codes:
            if cid not in expected:
                raise ValueError(f"STU dòng {i} có mã môn ngoài CRS.")
            counts[cid]+=1
            rows.append(dict(studentId=f"SV{i}",courseId=cid))
    if not expected or not rows:
        raise ValueError("Tệp STU hoặc CRS rỗng.")
    for cid, size in expected.items():
        if counts[cid] != size:
            raise ValueError(f"Môn {cid} có {counts[cid]} đăng ký, khác sĩ số {size} trong CRS.")
    return dict(courses=[dict(courseId=cid, name="Môn "+cid) for cid in expected], enrollments=rows)
