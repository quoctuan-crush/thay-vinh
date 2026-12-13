"""Kiểm thử các tình huống nghiệm thu của sơ đồ xếp lịch."""
import itertools
import random
import sys
import unittest
from copy import deepcopy
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"src"))

from exam_core import ALGORITHMS, solve, assess, components, validate_snapshot


def fixture(sizes=(3,3), seats=(50,50), periods=2, common=1):
    slots = [dict(slotId=f"C{i+1}", date=f"2026-12-{21+i//2:02}", time=["07:30","13:30"][i%2],
                  invigilators=2*len(seats), maxRooms=len(seats)) for i in range(periods)]
    ids = [s["slotId"] for s in slots]
    courses = [dict(courseId=str(i), name=f"Môn {i}", allowedSlotIds=ids) for i,_ in enumerate(sizes)]
    enrollments = [dict(courseId=str(i),studentId=(f"SV{x}" if x<common else f"SV{i}_{x}"))
                   for i,n in enumerate(sizes) for x in range(n)]
    rooms = [dict(roomId=f"R{i}", building=str(i), capacity=n, availableSlotIds=ids) for i,n in enumerate(seats)]
    return dict(semesterId="HK01",catalogVersion=7,slots=slots,rooms=rooms,courses=courses,
                enrollments=enrollments,weights=[3,1,5,2],invigilatorsPerRoom=2)


class CoreTest(unittest.TestCase):
    def test_all_algorithms(self):
        snap=fixture()
        for method in ALGORITHMS:
            with self.subTest(method=method):
                r=solve(snap,method,seed=17)
                self.assertEqual("SUCCEEDED",r["status"])
                self.assertEqual(4,r["finalPenalty"])
                self.assertEqual(2,r["slotsUsed"])
                self.assertEqual(4,assess(snap,r["schedule"]))
                self.assertEqual(4, assess(snap,r["baselineSchedule"]))

    def test_fixed_conflict(self):
        snap=fixture()
        for c in snap["courses"]:
            c["allowedSlotIds"]=["C1"]
        fail=validate_snapshot(snap)["violations"][0]
        self.assertEqual("SHARED_FIXED_SLOT",fail["code"])
        self.assertEqual(1,fail["sharedStudents"])
        self.assertEqual(["0","1"],fail["courseIds"])
        self.assertEqual("C1",fail["slotId"])

    def test_room_packing_seats_are_not_enough(self):
        snap=fixture(sizes=(55,50),seats=(60,45,35,30),common=0)
        for c in snap["courses"]:
            c["allowedSlotIds"]=["C1"]
        snap["slots"][0].update(invigilators=5,maxRooms=3)
        result=validate_snapshot(snap)
        self.assertEqual(result["capacity"][0]["maxSeats"],105)
        self.assertEqual("INFEASIBLE",solve(snap,"EXACT")["reason"])
        snap["courses"][1]["allowedSlotIds"].append("C2")
        self.assertEqual("SUCCEEDED",solve(snap)["status"])

    def test_split_rooms_example_and_illegal_proposals(self):
        snap=fixture((12,95),common=12)
        result=solve(snap)
        schedule=result["schedule"]
        self.assertEqual(55,assess(snap,schedule))
        self.assertEqual(dict(adjacent=12,sameDay=12,extraRooms=1,extraBuildings=1),components(snap,schedule))
        split=next(row for row in schedule if row["courseId"]=="1")
        self.assertEqual([50,45],[p["allocated"] for p in split["rooms"]])
        for mutation in ["overlap","missing","duplicate","allocation","capacity","date","enrolled","building","unknown"]:
            with self.subTest(mutation=mutation):
                proposal=deepcopy(schedule)
                if mutation=="overlap":
                    proposal[0]["slotId"]=proposal[1]["slotId"]
                elif mutation=="missing":
                    proposal.pop()
                elif mutation=="duplicate":
                    proposal[0]=proposal[1]
                elif mutation=="date":
                    proposal[0]["date"]="2026-12-01"
                elif mutation=="enrolled":
                    proposal[0]["enrolled"]=900
                elif mutation=="unknown":
                    proposal[0]["rooms"][0]["roomId"]="x"
                else:
                    proposal[0]["rooms"][0][{"allocation":"allocated"}.get(mutation,mutation)]=0
                self.assertIsNone(assess(snap,proposal))

    def test_lab_and_reassignment(self):
        snap=fixture((20,19),(20,50),common=0)
        snap["rooms"][0]["lab"]=True
        snap["courses"][1]["requireLab"]=True
        for c in snap["courses"]:
            c["allowedSlotIds"]=["C1"]
        schedule=solve(snap,"FF")["schedule"]
        self.assertEqual(["R1","R0"],[s["rooms"][0]["roomId"] for s in schedule])
        snap["rooms"][0]["availableSlotIds"]=["C2"]
        self.assertIsNone(assess(snap,schedule))
        self.assertFalse(validate_snapshot(snap)["valid"])

    def test_per_slot_limits(self):
        snap=fixture((95,),seats=(50,50))
        for slot in snap["slots"]:
            slot["invigilators"]=3
        self.assertFalse(validate_snapshot(snap)["valid"])
        for slot in snap["slots"]:
            slot.update(invigilators=4,maxRooms=1)
        self.assertFalse(validate_snapshot(snap)["valid"])

    def test_duplicate_enrollments(self):
        snap=fixture()
        snap["enrollments"].append(snap["enrollments"][0])
        self.assertEqual("DUPLICATE_REGISTRATION",validate_snapshot(snap)["violations"][0]["code"])

    def test_clique_uses_union_of_allowed_domains(self):
        snap=fixture((2,2,2),periods=4,common=0)
        for c,rows in zip(snap["courses"],[("A","B"),("B","C"),("C","A")]):
            c["allowedSlotIds"]=["C1","C2"]
            for student in rows:
                snap["enrollments"].append(dict(courseId=c["courseId"],studentId=student))
        self.assertEqual("CLIQUE_CONFLICT",validate_snapshot(snap)["violations"][0]["code"])

    def test_timeout_and_skip(self):
        self.assertEqual("TIMEOUT",solve(fixture(),limit_ms=0)["status"])
        self.assertEqual("SKIPPED",solve(fixture((1,)*17,common=0),"EXACT")["status"])

    def test_exact_matches_bruteforce_room_selection(self):
        rng=random.Random(17)
        for _ in range(60):
            sizes=[rng.randint(1,12) for _ in range(rng.randint(1,3))]
            seats=[rng.randint(1,9) for _ in range(rng.randint(2,5))]
            snap=fixture(sizes,seats,common=0)
            for c in snap["courses"]:
                c["allowedSlotIds"]=["C1"]
            possible=any(all(sum(n for j,n in enumerate(seats) if assignment[j]==i)>=size
                             for i,size in enumerate(sizes)) for assignment in itertools.product(range(len(sizes)),repeat=len(seats)))
            self.assertEqual(possible,solve(snap,"EXACT")["status"]=="SUCCEEDED",(seats,sizes))


if __name__ == "__main__":
    unittest.main()
