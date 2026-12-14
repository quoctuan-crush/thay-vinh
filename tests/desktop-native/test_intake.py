"""Exercise both line diagnostics and the desktop stdin/stdout boundary."""

import json
from pathlib import Path
import subprocess
import sys
import unittest

WORKER = Path(__file__).resolve().parents[2] / "apps" / "desktop-native" / "python" / "intake.py"
sys.path.insert(0, str(WORKER.parent))
import intake

SLOTS = [{"slotId": "C1"}, {"slotId": "C2"}]
COUNTS = (
    "ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,ca_cho_phep,phong_may,dinh\r\n"
    "MATH,Toán,25,Nguyễn Minh,90,,0,1\r\n"
    "WEB,Lập trình Web,32,Trần Huy,60,C2,1,2"
)
ROSTER = (
    "ma_sv,ma_mon,ten_mon,giang_vien,thoi_luong,ca_cho_phep,phong_may\r\n"
    "SV01,MATH,Toán,Nguyễn Minh,90,,0\r\n"
    "SV02,MATH,Toán,Nguyễn Minh,90,,0\r\n"
    "SV03,MATH,Toán,Nguyễn Minh,90,,0\r\n"
    "SV02,WEB,Lập trình Web,Trần Huy,60,,0\r\n"
    "SV04,WEB,Lập trình Web,Trần Huy,60,,0\r\n"
    "SV05,WEB,Lập trình Web,Trần Huy,60,,0"
)
GRAPH = "\ufeffc Hai môn phải thi khác ca\r\np edge 2 1\r\ne 1 2"
TIMES = ("Mã ca;Ngày thi;Giờ bắt đầu;Số giám thị;Số phòng tối đa\n"
         "C2;04/01/2027;09:45;6;3\nC1;04/01/2027;07:30;6;3\n"
         "C3;04/01/2027;13:00;6;3\nC4;04/01/2027;15:15;6;3")
ROOMS = ("ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong\n"
         "A101,A,55,0,\nM101,M,35,1,C2|C4")
ROW = dict(courseId="A", name="Toán", enrolled="3", lecturer=" Nguyễn   Hà ", durationMinutes="90",
           allowedSlotIds="C2 | C1", studentIds="SV1, SV2 SV3", requireLab=False, conflictIds="")


def parse(csv=None, dimacs=None):
    return intake.handle(dict(action="parse", csv=csv, dimacs=dimacs, slots=SLOTS))["rows"]


def validate(*rows):
    return intake.handle(dict(action="validate", rows=list(rows), slots=SLOTS))["rows"]


class TestIntake(unittest.TestCase):
    def check_error(self, source, line, field, func, *args):
        with self.assertRaises(intake.DataError) as caught:
            func(*args)
        detail = caught.exception.details
        self.assertEqual(detail["type"], "error")
        self.assertEqual((detail["source"], detail["line"], detail["field"]), (source, line, field))
        self.assertTrue(detail["message"] and detail["code"])

    def test_wire_protocol(self):
        def call(raw):
            completed = subprocess.run([sys.executable, "-X", "utf8", "-u", str(WORKER)],
                                       input=raw, capture_output=True, check=True, timeout=10)
            self.assertEqual(completed.stderr, b"")
            self.assertEqual(len(completed.stdout.splitlines()), 1)
            return json.loads(completed.stdout)

        raw = json.dumps({"action": "parse", "csv": COUNTS, "dimacs": GRAPH, "slots": SLOTS},
                         ensure_ascii=False).encode("utf-8-sig")
        response = call(raw)
        self.assertEqual(response["type"], "result")
        self.assertEqual(response["rows"][0]["lecturer"], "Nguyễn Minh")
        self.assertEqual(call(b"not json")["code"], "INVALID_REQUEST")
        bad = json.dumps(dict(action="validate", rows=[dict(ROW, enrolled="")], slots=SLOTS))
        response = call(bad.encode())
        self.assertEqual(response["type"], "error")
        self.assertEqual(response["field"], "enrolled")
        self.assertIn("sĩ số", response["message"])

    def test_csv_by_course_and_combined(self):
        first, second = parse("\ufeff" + COUNTS, GRAPH)
        self.assertEqual(first, dict(courseId="MATH", name="Toán", enrolled=25, lecturer="Nguyễn Minh",
                                     durationMinutes=90, requireLab=False, studentIds=[],
                                     allowedSlotIds=["C1", "C2"], conflictIds=["WEB"]))
        self.assertEqual(second["enrolled"], 32)
        self.assertEqual(second["allowedSlotIds"], ["C2"])
        self.assertTrue(second["requireLab"])
        self.assertEqual(parse(COUNTS)[0]["conflictIds"], [])

    def test_csv_by_student_and_combined(self):
        left, right = parse(ROSTER, GRAPH)
        self.assertEqual(left["studentIds"], ["SV01", "SV02", "SV03"])
        self.assertEqual(right["studentIds"], ["SV02", "SV04", "SV05"])
        self.assertEqual((left["enrolled"], right["enrolled"]), (3, 3))
        self.assertEqual(left["conflictIds"], ["WEB"])
        self.assertEqual(right["conflictIds"], [])
        self.assertEqual(validate(left, right), [left, right])

    def test_csv_aliases_and_quotes(self):
        name = 'Toán, "nâng cao"'
        csv = 'ma_sv,ma_mon,ten_mon\nS1,M1,"Toán, ""nâng cao"""\nS2,M1,"Toán, ""nâng cao"""'
        self.assertEqual(parse(csv)[0]["name"], name)
        extended = 'studentId;courseId;name;allowedSlotIds;requireLab\r\nSV01;WEB;"Web;\r\n2";C1;true'
        row = parse(extended)[0]
        self.assertEqual(row["name"], "Web;\n2")
        self.assertEqual(row["allowedSlotIds"], ["C1"])
        self.assertTrue(row["requireLab"])
        self.assertEqual(parse("Mã môn;Tên môn;Sĩ số\nA;Ngoại ngữ;12")[0]["enrolled"], 12)

    def test_errors_report_physical_start_line(self):
        header = "ma_mon,ten_mon,so_sv\r\n"
        prefix = header + '\r\nA,"Dữ liệu\r\nvà cấu trúc",12\r\n'
        self.check_error("CSV", 5, "enrolled", parse, prefix + "B,Văn,0")
        self.check_error("CSV", 5, "courseId", parse, prefix + "A,Toán,1")
        self.check_error("CSV", 5, "", parse, prefix + 'B,"Văn,1')
        self.check_error("CSV", 5, "", parse, prefix + "B,Văn")
        self.check_error("CSV", 4, "studentIds", parse, "ma_sv,ma_mon,ten_mon\nS1,M,T\n\nS1,M,T")
        self.check_error("CSV", 4, "name", parse, "ma_sv,ma_mon,ten_mon\nS1,M,T\n\nS2,M,V")
        self.check_error("CSV", 2, "enrolled", parse, "ma_sv,ma_mon,ten_mon,so_sv\nS1,A,T,2")

    def test_bad_columns_and_unknown_references(self):
        self.check_error("CSV", 1, "", parse, "")
        self.check_error("CSV", 1, "", parse, "ma_mon,ten_mon")
        self.check_error("CSV", 1, "", parse, "ma_mon,ten_mon,so_sv")
        self.check_error("CSV", 1, "courseId", parse, "ma_mon,courseId,ten_mon,so_sv")
        self.check_error("CSV", 2, "allowedSlotIds", parse, "ma_mon,ten_mon,so_sv,ca_cho_phep\nA,T,1,C3")
        self.check_error("CSV", 2, "conflictIds", parse, "ma_mon,ten_mon,so_sv,mon_xung_dot\nA,T,1,B")

    def test_explicit_vertex_order_and_reverse_edge(self):
        csv = "ma_mon,ten_mon,so_sv,dinh\nN,Ngoại ngữ,20,3\nT,Toán,31,1\nH,Hóa,26,2"
        rows = parse(csv, "p col 3 1\ne 1 2")
        self.assertEqual([c["courseId"] for c in rows], ["N", "T", "H"])
        self.assertEqual([c["conflictIds"] for c in rows], [[], ["H"], []])
        csv = "ma_mon,ten_mon,so_sv,mon_xung_dot\nA,Toán,23,\nB,Lý,22,A"
        self.assertEqual([c["conflictIds"] for c in parse(csv, GRAPH)], [[], ["A"]])
        csv = "ma_mon,ten_mon,so_sv,dinh\nA,Toán,1,1\nB,Lý,1,"
        self.check_error("CSV", 3, "vertex", parse, csv)
        self.check_error("CSV", 3, "vertex", parse, csv + "1")

    def test_dimacs_only_is_a_draft_including_isolated_vertices(self):
        rows = parse(None, "\ufeffc ví dụ\r\np col 3 1\r\ne 2 1")
        self.assertEqual([(c["courseId"], c["enrolled"], c["studentIds"], c["conflictIds"]) for c in rows],
                         [("M1", 0, [], ["M2"]), ("M2", 0, [], []), ("M3", 0, [], [])])
        self.check_error("grid", 1, "enrolled", validate, *rows)
        for row in rows:
            row["enrolled"] = 20
        self.assertEqual(validate(*rows), rows)

    def test_dimacs_errors(self):
        for edge in ("e 0 1", "e 2 2", "e 2 4", "e 1 a", "e 1.5 2", "e 1"):
            with self.subTest(edge=edge):
                self.check_error("DIMACS", 4, "conflictIds", parse, None, "p edge 3 1\nc text\n\n" + edge)
        self.check_error("DIMACS", 3, "conflictIds", parse, None, "p edge 3 2\ne 1 2\ne 2 1")
        self.check_error("DIMACS", 1, "conflictIds", parse, None, "p edge 3 2\ne 1 2")
        self.check_error("DIMACS", 1, "vertex", parse, COUNTS, "p edge 4 0")
        self.check_error("DIMACS", 1, "", parse, None, "e 1 2")
        self.check_error("DIMACS", 1, "vertex", parse, None, "p col 10001 0")

    def test_grid_mixed_counts_and_rosters(self):
        rows = validate(dict(ROW, conflictIds="B"), dict(courseId="B", name="Số học", enrolled="25",
                        lecturer=None, durationMinutes=None, requireLab=True, allowedSlotIds=None,
                        conflictIds=None, studentIds=None))
        self.assertEqual(rows[0]["lecturer"], "Nguyễn Hà")
        self.assertEqual(rows[0]["studentIds"], ["SV1", "SV2", "SV3"])
        self.assertEqual(rows[0]["conflictIds"], ["B"])
        self.assertEqual(rows[1]["studentIds"], [])
        self.assertIsNone(rows[1]["lecturer"])
        self.assertEqual(rows[1]["allowedSlotIds"], ["C1", "C2"])
        self.assertNotIn("durationMinutes", rows[1])

    def test_grid_errors_identify_exact_cell(self):
        self.check_error("grid", 2, "courseId", validate, ROW, ROW)
        for field, value in [
            ("courseId", "A B"), ("name", " "), ("lecturer", "x" * 161), ("enrolled", "0"),
            ("enrolled", "-1"), ("enrolled", "1.5"), ("enrolled", None), ("durationMinutes", "601"),
            ("durationMinutes", "0"), ("allowedSlotIds", "C3"), ("allowedSlotIds", "C1, C1"),
            ("conflictIds", "B"), ("conflictIds", "Z"), ("requireLab", "yes"),
            ("studentIds", "S1|S2"), ("studentIds", "S1 S2 S1"),
        ]:
            with self.subTest(field=field, value=value):
                row = dict(ROW, courseId="B")
                row[field] = value
                self.check_error("grid", 2, field, validate, ROW, row)

    def test_multi_file_import(self):
        result = intake.handle(dict(action="parse", slotCsv=TIMES, roomCsv=ROOMS, csv=ROSTER,
                                    dimacs=GRAPH, slots=[{"slotId": "OLD"}]))
        self.assertEqual([s["slotId"] for s in result["slots"]], ["C1", "C2", "C3", "C4"])
        self.assertEqual(result["slots"][0]["date"], "2027-01-04")
        self.assertEqual(result["rooms"][0]["availableSlotIds"], ["C1", "C2", "C3", "C4"])
        self.assertEqual(result["rooms"][1]["availableSlotIds"], ["C2", "C4"])
        self.assertTrue(result["rooms"][1]["lab"])
        self.assertEqual(result["rows"][0]["enrolled"], 3)
        self.assertEqual(result["rows"][0]["conflictIds"], ["WEB"])
        self.assertEqual(result["rows"][1]["allowedSlotIds"], ["C1", "C2", "C3", "C4"])
        self.assertEqual(intake.handle(dict(action="parse", slotCsv=TIMES))["rows"], [])
        only = intake.handle(dict(action="parse", roomCsv="ma_phong,toa_nha,so_cho\nA1,A,36", slots=SLOTS))
        self.assertNotIn("slots", only)
        self.assertFalse(only["rooms"][0]["lab"])
        self.assertEqual(only["rooms"][0]["availableSlotIds"], ["C1", "C2"])

    def test_slot_and_room_diagnostics(self):
        for key, value, source, line, field in (
            ("slotCsv", TIMES.replace("C3;", "C1;"), "Ca thi", 4, "ma_ca"),
            ("slotCsv", TIMES.replace("09:45", "07:30"), "Ca thi", 3, "gio_bat_dau"),
            ("slotCsv", TIMES.replace("15:15", "24:00"), "Ca thi", 5, "gio_bat_dau"),
            ("slotCsv", TIMES.replace("04/01", "31/02"), "Ca thi", 2, "ngay_thi"),
            ("slotCsv", TIMES.replace("6;3", "-1;3"), "Ca thi", 2, "so_giam_thi"),
            ("slotCsv", TIMES.replace("6;3", "6;0"), "Ca thi", 2, "so_phong_toi_da"),
            ("slotCsv", TIMES.split("C1;")[0], "Ca thi", 2, "ngay_thi"),
            ("roomCsv", ROOMS.replace("M101", "A101"), "Phòng thi", 3, "ma_phong"),
            ("roomCsv", ROOMS.replace("55", "0"), "Phòng thi", 2, "so_cho"),
            ("roomCsv", ROOMS.replace(",1,", ",2,"), "Phòng thi", 3, "phong_may"),
            ("roomCsv", ROOMS.replace("C4", "X"), "Phòng thi", 3, "ca_mo_phong"),
            ("roomCsv", ROOMS.replace("C4", "C2"), "Phòng thi", 3, "availableSlotIds"),
        ):
            with self.subTest(key=key, line=line, field=field):
                query = dict(action="parse", slotCsv=TIMES, roomCsv=ROOMS, csv=COUNTS)
                query[key] = value
                self.check_error(source, line, field, intake.handle, query)

    def test_large_registry(self):
        csv = "ma_sv,ma_mon,ten_mon\n" + "\n".join(f"S{i},M{i % 100},Toán" for i in range(20_000))
        rows = parse(csv)
        self.assertEqual(len(rows), 100)
        self.assertTrue(all(c["enrolled"] == len(c["studentIds"]) == 200 for c in rows))
        rows[0]["allowedSlotIds"].pop()
        self.assertEqual(rows[1]["allowedSlotIds"], ["C1", "C2"])


if __name__ == "__main__":
    unittest.main()
