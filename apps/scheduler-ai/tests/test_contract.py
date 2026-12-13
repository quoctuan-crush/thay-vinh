"""Kiểm tra FastAPI thực, không mở cổng mạng hay kết nối MongoDB."""
import asyncio
from copy import deepcopy
import json
import os
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "apps" / "scheduler-ai"))
import run  # Khai báo đường dẫn thư viện giống khi khởi động dịch vụ.
from scheduler_ai.main import app


def request(path, body=None, token=""):
    async def send_request():
        output = []
        raw = json.dumps(body).encode() if body is not None else b""
        scope = dict(type="http", http_version="1.1", method="POST" if raw else "GET",
                     scheme="http", path=path, raw_path=path.encode(), query_string=b"",
                     headers=[(b"content-type", b"application/json"), (b"x-internal-token", token.encode())],
                     client=("127.0.0.1", 1234), server=("localhost", 8000), root_path="")

        async def receive():
            return dict(type="http.request", body=raw, more_body=False)

        async def send(message):
            output.append(message)

        await app(scope, receive, send)
        return output[0]["status"], json.loads(output[-1]["body"])

    return asyncio.run(send_request())


VALIDATE = "/internal/v1/snapshots/validate"
SOLVE = "/internal/v1/schedules/solve-run"


def payload():
    slots = ["C1", "C2"]
    return dict(
        runId="demo",
        seed=17,
        algorithm="DSATUR",
        limitMs=2000,
        enableRl=True,
        maxRlSteps=4,
        snapshot=dict(
            semesterId="HK01",
            catalogVersion=7,
            weights=[3,1,5,2],
            courses=[dict(courseId=k, name=k, allowedSlotIds=slots) for k in ["MATH", "WEB"]],
            slots=[dict(slotId=k, date="2026-12-21", time=t, maxRooms=1, invigilators=2)
                   for k,t in zip(slots,["07:30","13:30"])],
            rooms=[dict(roomId=r, building=r[0], capacity=50, availableSlotIds=[k])
                   for r,k in zip(["A101","B201"],slots)],
            enrollments=[dict(studentId=f"SV{i}",courseId=c)
                         for c,ids in [("MATH",[1,2,3]),("WEB",[2,4,5])] for i in ids],
        )
    )


@patch.dict(os.environ, {"INTERNAL_TOKEN": ""})
class ContractTest(unittest.TestCase):
    def test_health(self):
        status, response = request("/health")
        self.assertEqual(200,status)
        self.assertTrue(response["ok"])
        self.assertIsInstance(response["model"]["ready"],bool)
        self.assertIn("version",response["model"])
        self.assertEqual(9,len(response["algorithms"]))

    def test_protect_internal_requests(self):
        with patch.dict(os.environ, {"INTERNAL_TOKEN": "local-test"}):
            self.assertEqual(401,request(SOLVE,payload())[0])
            self.assertEqual(200,request(SOLVE,payload(),token="local-test")[0])

    def test_validate_success_and_fixed_conflict(self):
        body=payload()
        status, response=request(VALIDATE,dict(snapshot=body["snapshot"]))
        self.assertEqual(200,status)
        self.assertTrue(response["valid"])
        self.assertEqual(2,response["lowerBound"])
        for c in body["snapshot"]["courses"]:
            c["allowedSlotIds"]=["C1"]
        status, response=request(VALIDATE,dict(snapshot=body["snapshot"]))
        self.assertEqual(200,status)
        self.assertFalse(response["valid"])
        self.assertEqual(["MATH","WEB"],response["violations"][0]["courseIds"])
        self.assertEqual("C1",response["violations"][0]["slotId"])

    def test_document_examples(self):
        status, result=request(SOLVE,payload())
        self.assertEqual(200,status)
        self.assertEqual("SUCCEEDED",result["status"])
        self.assertEqual("BASELINE_KEPT",result["optimization"])
        self.assertEqual(4,result["finalPenalty"])
        self.assertEqual(4,result["baselinePenalty"])
        self.assertEqual(["A101","B201"],[r["rooms"][0]["roomId"] for r in result["schedule"]])
        self.assertEqual([3,3],[r["rooms"][0]["allocated"] for r in result["schedule"]])
        self.assertEqual(result["schedule"],result["baselineSchedule"])

    def test_course_fields_reach_engine(self):
        body = payload()
        snap = body["snapshot"]
        snap["enrollments"] = []
        a, b = snap["courses"]
        a.update(enrolled=20, lecturer="Anh", durationMinutes=361)
        b.update(enrolled=30, lecturer="ANH")
        status, response = request(VALIDATE, dict(snapshot=snap))
        self.assertEqual(200, status)
        self.assertEqual(1, response["edges"])
        status, result = request(SOLVE, body)
        self.assertEqual(200, status)
        self.assertEqual({"MATH": "C2", "WEB": "C1"}, {r["courseId"]: r["slotId"] for r in result["schedule"]})
        self.assertEqual(0, result["finalPenalty"])
        a["durationMinutes"] = 601
        self.assertEqual(422, request(SOLVE, body)[0])

    def test_rl_cannot_improve_by_breaking_a_graph_edge(self):
        body = payload()
        snap = body["snapshot"]
        snap["enrollments"] = []
        a, b = snap["courses"]
        a.update(enrolled=30, conflictIds=["WEB"])
        b.update(enrolled=30)
        for slot in snap["slots"]:
            slot.update(maxRooms=2, invigilators=4)
        snap["rooms"] = [
            dict(roomId=rid, building="A", capacity=n, availableSlotIds=[slot])
            for slot, n, ids in [("C1", 30, ("A1", "A2")), ("C2", 15, ("A3", "A4"))]
            for rid in ids
        ]
        base = request(SOLVE, {**body, "enableRl": False})[1]
        self.assertEqual(5, base["finalPenalty"])
        proposal = deepcopy(base["schedule"])
        for row, rid in zip(proposal, ["A1", "A2"]):
            row.update(slotId="C1", rooms=[dict(roomId=rid, building="A", allocated=30, capacity=30)])
        model = dict(ready=True, version="unit", sha256="test", reason="READY")
        fake = dict(optimization="RL_APPLIED", reason="IMPROVED", schedule=proposal, modelVersion="unit", finalPenalty=0)
        with patch("scheduler_ai.application.solve_run.model_status", return_value=model), \
                patch("scheduler_ai.application.solve_run.optimize", return_value=fake):
            status, result = request(SOLVE, body)
        self.assertEqual(200, status)
        self.assertEqual("INVALID_IMPROVEMENT", result["reason"])
        self.assertEqual("BASELINE_KEPT", result["optimization"])
        self.assertEqual(base["schedule"], result["schedule"])

    def test_unknown_algorithm_does_not_echo_sensitive_input(self):
        body=payload()
        body["algorithm"]="unknown"
        status, error=request(SOLVE,body)
        self.assertEqual(422,status)
        self.assertNotIn("SV2",str(error))

    def test_corrupt_model_falls_back(self):
        with patch("scheduler_ai.application.solve_run.model_status",return_value=dict(ready=False,reason="MODEL_INVALID")):
            status,result=request(SOLVE,payload())
            self.assertEqual(200,status)
            self.assertEqual("MODEL_INVALID",result["reason"])
            self.assertEqual(4,result["finalPenalty"])

    def test_ignore_illegal_rl(self):
        base=request(SOLVE,{**payload(),"enableRl":False})[1]["schedule"]
        bad=deepcopy(base)
        bad[1]["slotId"]=bad[0]["slotId"]
        model=dict(ready=True,version="unit",sha256="test",reason="READY")
        with patch("scheduler_ai.application.solve_run.model_status",return_value=model):
            for proposal in [bad, base]:
                fake=dict(optimization="RL_APPLIED",reason="IMPROVED",schedule=proposal,modelVersion="unit",finalPenalty=0)
                with patch("scheduler_ai.application.solve_run.optimize",return_value=fake):
                    _,result=request(SOLVE,payload())
                    self.assertEqual("BASELINE_KEPT",result["optimization"])
                    self.assertEqual(result["schedule"],base)
                    self.assertEqual(4,result["finalPenalty"])


if __name__ == "__main__":
    unittest.main()
