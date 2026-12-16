"""Dữ liệu theo môn từ biểu mẫu hoặc tệp, có thể thiếu mã sinh viên."""
import unittest
from copy import deepcopy
from unicodedata import normalize

from .test_schedule import fixture
from src.backend.src.services.exam_core import ALGORITHMS, assess, solve, validate_snapshot
from src.backend.src.services.exam_core.problem import Problem


def by_size():
    snapshot = fixture()
    snapshot["enrollments"] = []
    for course, n in zip(snapshot["courses"], (22, 31)):
        course["enrolled"] = n
    return snapshot


class CourseInputTest(unittest.TestCase):
    def test_all_algorithms_honor_hard_edges_without_inventing_students(self):
        for link in ("forward", "reverse", "both", "lecturer"):
            snap = by_size()
            a, b = snap["courses"]
            if link in ("forward", "both"):
                a["conflictIds"] = ["1"]
            if link in ("reverse", "both"):
                b["conflictIds"] = ["0"]
            if link == "lecturer":
                a["lecturer"] = "  LÊ    Thị  Mai "
                b["lecturer"] = normalize("NFD", "Lê Thị Mai")
            self.assertEqual(1, validate_snapshot(snap)["edges"])
            for method in ALGORITHMS:
                with self.subTest(link=link, method=method):
                    result = solve(snap, method, seed=17)
                    self.assertEqual("SUCCEEDED", result["status"])
                    self.assertEqual(2, result["slotsUsed"])
                    self.assertEqual(0, result["finalPenalty"])
                    rows = result["schedule"]
                    self.assertEqual([22, 31], sorted(row["enrolled"] for row in rows))
                    self.assertEqual(0, assess(snap, rows))
                    invalid = deepcopy(rows)
                    invalid[1]["slotId"] = invalid[0]["slotId"]
                    invalid[1]["rooms"][0]["roomId"] = "R1"
                    invalid[1]["rooms"][0]["building"] = "1"
                    self.assertIsNone(assess(snap, invalid))
            self.assertEqual([], snap["enrollments"])

    def test_overlapping_sources_count_shared_students_once(self):
        snap = fixture(common=2)
        a, b = snap["courses"]
        a.update(enrolled=3, conflictIds=["1"], lecturer="Lan")
        b.update(conflictIds=["0"], lecturer="Lan")
        self.assertEqual(1, validate_snapshot(snap)["edges"])
        self.assertEqual(8, solve(snap)["finalPenalty"])

    def test_partial_registry_by_course(self):
        snap = fixture()
        snap["enrollments"] = [r for r in snap["enrollments"] if r["courseId"] == "0"]
        snap["courses"][1]["enrolled"] = 73
        self.assertEqual({"0": 3, "1": 73}, dict(Problem(snap).sizes))
        self.assertEqual("SUCCEEDED", solve(snap)["status"])
        snap["courses"][0]["enrolled"] = 4
        self.assertEqual("ENROLLMENT_MISMATCH", validate_snapshot(snap)["violations"][0]["code"])
        self.assertEqual("NO_ENROLLMENTS", validate_snapshot({**fixture(), "enrollments": []})["violations"][0]["code"])

    def test_reject_bad_input(self):
        for fields, code in [
            (dict(conflictIds=["1", "1"]), "DUPLICATE_CONFLICT"),
            (dict(conflictIds=["0"]), "SELF_CONFLICT"),
            (dict(conflictIds=["404"]), "UNKNOWN_CONFLICT"),
            (dict(allowedSlotIds=["C1", "C1"]), "DUPLICATE_SLOT"),
            (dict(enrolled=0), "INVALID_ENROLLED"),
            (dict(enrolled=2.5), "INVALID_ENROLLED"),
            (dict(durationMinutes=0), "INVALID_DURATION"),
            (dict(durationMinutes=601), "INVALID_DURATION"),
            (dict(durationMinutes=1.5), "INVALID_DURATION"),
        ]:
            with self.subTest(fields=fields):
                snap = by_size()
                snap["courses"][0].update(fields)
                self.assertEqual(code, validate_snapshot(snap)["violations"][0]["code"])

    def test_forced_slot_conflict(self):
        for source in ["lecturer", "graph"]:
            snap = by_size()
            a, b = snap["courses"]
            a["fixedSlotId"] = b["fixedSlotId"] = "C2"
            if source == "lecturer":
                a["lecturer"] = b["lecturer"] = "Linh"
            else:
                b["conflictIds"] = ["0"]
            failure = validate_snapshot(snap)["violations"][0]
            self.assertEqual("SHARED_FIXED_SLOT", failure["code"])
            self.assertEqual(0, failure["sharedStudents"])
            self.assertEqual("C2", failure["slotId"])
            self.assertEqual(["0", "1"], failure["courseIds"])

    def test_duration_exact_fit_unsorted_slots_and_midnight(self):
        snap = fixture(sizes=(1,), periods=3)
        snap["slots"][1]["time"] = "09:00"
        snap["slots"][2]["time"] = "22:30"
        snap["slots"].reverse()
        course = snap["courses"][0]
        course["durationMinutes"] = 90
        self.assertEqual(("C1", "C2", "C3"), Problem(snap).domains["0"])
        baseline = solve(snap, "FF")["schedule"]
        self.assertEqual("C1", baseline[0]["slotId"])
        course["durationMinutes"] = 91
        self.assertEqual(("C2",), Problem(snap).domains["0"])
        self.assertIsNone(assess(snap, baseline))
        for method in ALGORITHMS:
            self.assertEqual("C2", solve(snap, method)["schedule"][0]["slotId"])
        for fixed in ("C1", "C3"):
            course["fixedSlotId"] = fixed
            self.assertEqual("NO_DURATION_SLOT", validate_snapshot(snap)["violations"][0]["code"])


if __name__ == "__main__":
    unittest.main()
