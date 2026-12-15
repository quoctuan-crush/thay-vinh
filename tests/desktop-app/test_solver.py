"""Exercise the exact UTF-8 pipes used by the local Python server."""

import json
import os
from pathlib import Path
import subprocess
import sys
import unittest


ROOT = Path(__file__).resolve().parents[2]
WORKER = ROOT / "apps" / "desktop-app" / "python" / "solve.py"
COMMAND = [sys.executable, "-X", "utf8", "-u", "-B"]
ALGORITHMS = ["WP", "DSATUR", "FF", "BF", "EXACT", "TABU", "SA", "GA", "ACO"]


def sample():
    slots = ["C1", "C2"]
    return {
        "semesterId": "HK01", "catalogVersion": 7,
        "courses": [
            dict(courseId="DB", name="Cơ sở dữ liệu", enrolled=2, requireLab=True, durationMinutes=90),
            dict(courseId="WEB", name="Lập trình Web", enrolled=2),
        ],
        "enrollments": [
            dict(studentId=student, courseId=course)
            for course, students in [("DB", ["S1", "S2"]), ("WEB", ["S2", "S3"])]
            for student in students
        ],
        "slots": [
            dict(slotId=slot, date="2026-12-21", time=time, maxRooms=2, invigilators=4)
            for slot, time in zip(slots, ["07:30", "13:30"])
        ],
        "rooms": [
            dict(roomId="A101", building="A", capacity=25, availableSlotIds=slots, lab=True),
            dict(roomId="B201", building="B", capacity=40, availableSlotIds=slots),
        ],
    }


class SolverPipeTest(unittest.TestCase):
    def invoke(self, data, *, error=False, command=None, env=None):
        body = data if isinstance(data, bytes) else json.dumps(data, ensure_ascii=False).encode("utf-8-sig")
        completed = subprocess.run(
            command or COMMAND + [str(WORKER)], cwd=ROOT, input=body,
            capture_output=True, timeout=30, env=env or dict(os.environ, RL_MODEL_DIR=""),
        )
        self.assertEqual(1 if error else 0, completed.returncode, completed.stderr)
        events = [json.loads(line) for line in completed.stdout.decode("utf-8").splitlines()]
        self.assertEqual("error" if error else "result", events[-1]["type"], events)
        self.assertTrue(events[-1]["message"])
        self.assertTrue(all(item["type"] == "progress" for item in events[:-1]))
        if not error:
            total = len(events[-1]["runs"])
            self.assertTrue(all(item["total"] == total for item in events[:-1]))
            counts = [item["finished"] for item in events[:-1]]
            self.assertEqual(sorted(counts), counts)
            self.assertEqual(list(range(total + 1)), sorted(set(counts)))
        return events[-1]

    def test_graph_and_policy_prepared_once_per_batch(self):
        from unittest.mock import patch
        sys.path.insert(0, str(WORKER.parent))
        self.addCleanup(sys.path.remove, str(WORKER.parent))
        import solve as worker
        import exam_core.problem as problem
        config = dict(enableRl=True, algorithms=["WP", "DSATUR"], seeds=[17, 31])
        batch = worker.parse(dict(snapshot=sample(), config=config))
        with patch.object(problem, "build_conflicts", wraps=problem.build_conflicts) as graph, \
                patch.object(worker, "load_policy", wraps=worker.load_policy) as policy, \
                patch.object(worker, "emit") as emit:
            worker.process(batch)
        graph.assert_called_once()
        policy.assert_called_once()
        runs = emit.call_args.kwargs["runs"]
        self.assertEqual(len(runs), 4)
        self.assertTrue(all(r["status"] == "SUCCEEDED" for r in runs))

    def test_defaults_without_http_or_asgi(self):
        # Trap any network operation or web framework import, even one caught internally.
        guard = """
import runpy, sys
attempts = []
def check(event, args):
    if event in ('socket.bind','socket.connect','socket.getaddrinfo','socket.sendto'):
        attempts.append(event)
        raise RuntimeError('Unexpected network activity')
sys.addaudithook(check)
sys.modules.update({name: None for name in ('fastapi','uvicorn','starlette','pymongo')})
try:
    runpy.run_path(sys.argv[1], run_name='__main__')
finally:
    assert not attempts, attempts
"""
        result = self.invoke({"snapshot": sample()}, command=COMMAND + ["-c", guard, str(WORKER)])
        runs = result["runs"]
        self.assertEqual(4, len(runs))
        self.assertEqual({("DSATUR", 17), ("DSATUR", 31), ("WP", 17), ("WP", 31)},
                         {(r["algorithm"], r["seed"]) for r in runs})
        for run in runs:
            self.assertEqual("SUCCEEDED", run["status"])
            self.assertEqual("RL_DISABLED", run["reason"])
            self.assertEqual(4, run["finalPenalty"])
            assignments = {row["courseId"]: row for row in run["schedule"]}
            self.assertNotEqual(assignments["DB"]["slotId"], assignments["WEB"]["slotId"])
            self.assertEqual("A101", assignments["DB"]["rooms"][0]["roomId"])
            self.assertTrue(all(sum(room["allocated"] for room in row["rooms"]) == 2
                                for row in run["schedule"]))

    def test_nine_algorithms_and_optional_rl(self):
        config = dict(algorithms=ALGORITHMS, seeds=[0], limitMs=5000,
                      enableRl=True, maxRlSteps=2, weights=[2, 1, 3, 4])
        result = self.invoke({"snapshot": sample(), "config": config})
        self.assertEqual(set(ALGORITHMS), {r["algorithm"] for r in result["runs"]})
        for run in result["runs"]:
            self.assertEqual("SUCCEEDED", run["status"])
            self.assertEqual("NO_STRICT_IMPROVEMENT", run["reason"])
            self.assertEqual(3, run["finalPenalty"])
            self.assertTrue(run["modelVersion"].startswith("dqn-"))
            self.assertLessEqual(run["rlSteps"], 2)

    def test_rl_unavailable_keeps_schedule(self):
        env = dict(os.environ, RL_MODEL_DIR=str(ROOT / "tests" / "no-model"))
        data = {"snapshot": sample(), "config": dict(algorithms=["WP"], seeds=[17], enableRl=True)}
        run = self.invoke(data, env=env)["runs"][0]
        self.assertEqual("MODEL_NOT_READY", run["reason"])
        self.assertEqual("BASELINE_KEPT", run["optimization"])
        self.assertEqual(2, len(run["schedule"]))

    def test_no_registrations_graph_and_lecturer_constraints(self):
        data = sample()
        data["enrollments"] = []
        data["courses"][1]["lecturer"] = ""  # optional cell from the native editor
        data["courses"][0].update(conflictIds=["WEB"], lecturer="Nguyễn Minh")
        data["courses"].append(dict(courseId="M3", name="Toán", lecturer="NGUYỄN MINH", enrolled=24))
        config = dict(algorithms=["DSATUR"], seeds=[31])
        rows = self.invoke({"snapshot": data, "config": config})["runs"][0]["schedule"]
        slots = {r["courseId"]: r["slotId"] for r in rows}
        self.assertNotEqual(slots["DB"], slots["WEB"])
        self.assertNotEqual(slots["DB"], slots["M3"])

    def test_conflict_and_room_filter_have_actionable_errors(self):
        snapshot = sample()
        for course in snapshot["courses"]:
            course["allowedSlotIds"] = ["C1"]
        issue = self.invoke({"snapshot": snapshot}, error=True)
        self.assertEqual(("grid", 1, "allowedSlotIds", "SHARED_FIXED_SLOT"),
                         (issue["source"], issue["line"], issue["field"], issue["code"]))
        message = issue["message"]
        for text in ("DB", "WEB", "C1", "sinh viên chung"):
            self.assertIn(text, message)
        data = {"snapshot": sample(), "config": {"roomIds": ["B201"]}}
        self.assertIn("DB", self.invoke(data, error=True)["message"])

    def test_duration_and_nullable_lecturer_locate_the_right_course(self):
        snapshot = sample()
        snapshot["courses"][0].update(lecturer=None, durationMinutes=None)
        course = snapshot["courses"][1]
        course.update(allowedSlotIds=["C1"], durationMinutes=500)
        issue = self.invoke({"snapshot": snapshot}, error=True)
        self.assertEqual(("grid", 2, "durationMinutes", "NO_DURATION_SLOT"),
                         (issue["source"], issue["line"], issue["field"], issue["code"]))
        course["durationMinutes"] = 601
        issue = self.invoke({"snapshot": snapshot}, error=True)
        self.assertEqual(("grid", 2, "durationMinutes", "INVALID_COURSE"),
                         (issue["source"], issue["line"], issue["field"], issue["code"]))

    def test_no_solution_gives_explanation(self):
        snapshot = sample()
        snapshot["enrollments"] = []
        snapshot["courses"] = [dict(courseId=f"M{i}", name="Toán", enrolled=20) for i in range(17)]
        snapshot["slots"] = [dict(slotId=f"C{i}", date=f"2026-12-{i:02d}", time="07:30",
                                  invigilators=2, maxRooms=1) for i in range(1, 18)]
        snapshot["rooms"] = [dict(roomId="P1", building="A", capacity=35,
                                  availableSlotIds=[s["slotId"] for s in snapshot["slots"]])]
        result = self.invoke({"snapshot": snapshot, "config": {"algorithms": ["EXACT"], "seeds": [1]}})
        self.assertEqual("SKIPPED", result["runs"][0]["status"])
        self.assertIn("16 môn", result["message"])

    def test_bad_config_and_invalid_json(self):
        for config in ({"seeds": [1, 1]}, {"algorithms": ["BAD"]}, {"limitMs": 99},
                       {"algorithms": ALGORITHMS, "seeds": list(range(27))}):
            self.invoke({"snapshot": sample(), "config": config}, error=True)
        self.assertIn("UTF-8", self.invoke(b"\xff", error=True)["message"])


if __name__ == "__main__":
    unittest.main()
