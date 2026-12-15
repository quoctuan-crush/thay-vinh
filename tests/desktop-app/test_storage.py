"""Integration coverage using a private mongod and a temporary directory only."""

from datetime import datetime, timezone
from pathlib import Path
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

from pymongo import MongoClient


PYTHON_DIR = Path(__file__).resolve().parents[2] / "apps/desktop-app/python"
sys.path.insert(0, str(PYTHON_DIR))
from storage_mongo import Database, StorageError, mongod_path  # noqa: E402


SOURCE = {
    "semesterId": "HK01", "name": "Học kỳ I", "catalogVersion": 7, "invigilatorsPerRoom": 2,
    "slots": [{"slotId": k, "date": "2026-12-21", "time": t, "invigilators": 2, "maxRooms": 1}
              for k, t in [("C1", "07:30"), ("C2", "13:30")]],
    "rooms": [{"roomId": "A101", "building": "A", "capacity": 50, "availableSlotIds": ["C1", "C2"]}],
    "courses": [{"courseId": "MATH", "name": "Toán", "allowedSlotIds": ["C1", "C2"], "enrolled": 1}],
    "enrollments": [{"studentId": "SV01", "courseId": "MATH"}]
}
RUN = {
    "status": "SUCCEEDED", "algorithm": "DSATUR", "seed": 17, "slotsUsed": 1, "finalPenalty": 0,
    "schedule": [{"courseId": "MATH", "date": "2026-12-21", "slotId": "C1", "enrolled": 1,
                  "rooms": [{"roomId": "A101", "building": "A", "allocated": 1, "capacity": 50}]}],
}
CONFIG = {"algorithms": ["DSATUR"], "seeds": [17], "enableRl": False}
LEGACY_COLLECTIONS = ("semesters", "courses", "exam_rooms", "enrollments", "batches",
                      "dataset_snapshots", "solver_runs")


class PortSelectionTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.pin = self.root / "native-mongo.port"
        env = patch.dict(os.environ, MONGODB_URI="", MONGO_PORT="", EXAM_DATA=tmp.name)
        env.start()
        self.addCleanup(env.stop)

    def test_legacy_default_and_existing_migration(self):
        self.assertEqual(Database().folder, self.root / "mongo-27183")
        self.pin.write_text("27184\n", encoding="utf-8-sig")
        target = self.root / "mongo-27184"
        target.mkdir()
        (target / "WiredTiger").touch()
        db = Database()
        self.assertEqual(db.folder, target)
        self.assertEqual(db.port, 27184)
        self.assertEqual(db.marker, self.root / "native-mongo-27184.pid")
        self.assertIn("127.0.0.1:27184/exam_timetabling", db.uri)

    def test_invalid_pin_or_missing_data_must_not_start_a_new_database(self):
        for value in ("", "0", "27184", "65536", "xyz", "1.2"):
            self.pin.write_text(value, encoding="ascii")
            with self.subTest(value=value), self.assertRaises(StorageError):
                Database()
        self.assertFalse((self.root / "mongo-27184").exists())

    def test_explicit_environment_overrides_local_selection(self):
        self.pin.write_text("bad", encoding="ascii")
        os.environ["MONGO_PORT"] = "31000"
        self.assertEqual(Database().port, 31000)
        os.environ["MONGODB_URI"] = "mongodb://127.0.0.1:32000/custom"
        self.assertEqual(Database().uri, os.environ["MONGODB_URI"])


@unittest.skipUnless(Path(mongod_path()).is_file(), "Cần mongod để kiểm thử bản lưu cục bộ.")
class StorageTests(unittest.TestCase):
    @classmethod
    def call(cls, action, expect="result", **params):
        payload = json.dumps({"action": action, **params}, ensure_ascii=False).encode("utf-8-sig")
        cmd = [sys.executable, "-B", "-X", "utf8", str(PYTHON_DIR / "storage.py")]
        result = subprocess.run(cmd, input=payload, capture_output=True, timeout=65, env=cls.env, check=True)
        data = json.loads(result.stdout)
        if data["type"] != expect:
            raise AssertionError((action, data))
        return data

    @classmethod
    def setUpClass(cls):
        cls.space = tempfile.TemporaryDirectory(prefix="examdesk-storage-")
        cls.addClassCleanup(cls.cleanup)
        with socket.socket() as tcp:
            tcp.bind(("127.0.0.1", 0))
            cls.port = tcp.getsockname()[1]
        cls.env = dict(os.environ, MONGODB_URI="", EXAM_DATA=cls.space.name, MONGO_PORT=str(cls.port))
        init = cls.call("init")
        cls.pid = init["mongoPid"]
        if not cls.pid:
            raise AssertionError("Tests require a new private mongod process")
        cls.addClassCleanup(cls.stop)
        if init["semesters"]:
            raise AssertionError("Test DB must be empty")
        client = MongoClient(f"mongodb://127.0.0.1:{cls.port}/?directConnection=true",
                             serverSelectionTimeoutMS=3000)
        cls.addClassCleanup(client.close)
        if client.admin.command("serverStatus")["pid"] != cls.pid:
            raise AssertionError("Wrong mongod PID")
        cls.db = client.exam_timetabling
        cls.seed_legacy()
        cls.original = cls.legacy_state()

    @classmethod
    def cleanup(cls):
        # Windows may keep its MongoDB journal open briefly after closing the port.
        for _ in range(40):
            try:
                cls.space.cleanup()
                return
            except PermissionError:
                time.sleep(0.2)
        cls.space.cleanup()

    @classmethod
    def stop(cls):
        cls.call("close", mongoPid=cls.pid)
        with socket.socket() as tcp:
            if tcp.connect_ex(("127.0.0.1", cls.port)) == 0:
                raise AssertionError("Owned test mongod is still running")

    @classmethod
    def seed_legacy(cls):
        db = cls.db
        sid = SOURCE["semesterId"]
        children = {"courses": "courses", "rooms": "exam_rooms", "enrollments": "enrollments"}
        db.semesters.insert_one({k: v for k, v in SOURCE.items() if k not in children})
        for field, table in children.items():
            db[table].insert_many([dict(row, semesterId=sid) for row in SOURCE[field]])
        snapshot = {k: v for k, v in SOURCE.items() if k != "name"}
        # Old results must keep their original titles, even when the current catalog changed.
        snapshot["courses"] = [dict(SOURCE["courses"][0], name="Toán cũ")]
        db.dataset_snapshots.insert_one({"_id": "snap", "snapshot": {**snapshot, "weights": [3, 1, 5, 2]}})
        db.batches.insert_one({
            "_id": "batch", "semesterId": sid, "status": "COMPLETED", "runsTotal": 2, "succeeded": 1,
            "createdAt": datetime(2025, 1, 1, tzinfo=timezone.utc), "config": CONFIG, "snapshotId": "snap"
        })
        db.solver_runs.insert_many([
            {"_id": "r1", "batchId": "batch", "status": "FAILED", "reason": "INFEASIBLE",
             "algorithm": "WP", "seed": 17},
            {"_id": "r2", "batchId": "batch", **RUN},
        ])

    @classmethod
    def legacy_state(cls):
        return {table: list(cls.db[table].find()) for table in LEGACY_COLLECTIONS}

    def tearDown(self):
        self.assertEqual(self.legacy_state(), self.original)

    def test_independent_runs_without_semester_or_draft(self):
        drafts = self.db.native_drafts
        before = list(drafts.find())
        self.assertNotIn("semesters", self.call("init", historyOnly=True))
        data = {k: v for k, v in SOURCE.items() if k not in ("semesterId", "name", "catalogVersion")}
        for i in (1, 2):
            rid = f"independent-{i}"
            payload = dict(id=rid, status="COMPLETED", catalog=data, config=CONFIG, runs=[RUN])
            self.call("save", **payload)
            self.call("save", **payload)
            self.assertEqual(self.call("load", id=rid)["catalog"], data)
            self.assertNotIn("semesterId", self.db.native_history.find_one({"_id": rid}))
        self.assertEqual(list(drafts.find()), before)
        rows = [r for r in self.call("history")["items"] if r["id"].startswith("independent-")]
        self.assertEqual(len(rows), 2)
        for row in rows:
            self.assertEqual(row["courseCount"], len(data["courses"]))
            self.assertEqual(row["slotCount"], len(data["slots"]))
            self.assertNotIn("catalog", row)

    def test_delete_only_exact_batch_and_rollback_on_missing_run(self):
        data = {k: v for k, v in SOURCE.items() if k not in ("semesterId", "name", "catalogVersion")}
        for key in ("del", "del:other"):
            self.call("save", id=key, status="COMPLETED", catalog=data, config=CONFIG, runs=[RUN, RUN])
        self.call("delete", id="del")
        self.call("load", expect="error", id="del")
        self.assertEqual(len(self.call("load", id="del:other")["runs"]), 2)
        self.call("delete", expect="error", id="legacy:batch")
        self.db.native_runs.delete_one({"_id": "del:other:1"})
        self.call("delete", expect="error", id="del:other")
        self.assertTrue(self.db.native_history.find_one({"_id": "del:other"}))
        self.assertTrue(self.db.native_runs.find_one({"_id": "del:other:0"}))

    def test_never_shutdown_another_process(self):
        self.assertEqual(self.call("init")["mongoPid"], 0)
        self.call("close", mongoPid=self.pid + 10)
        self.call("close", mongoPid=0)
        self.assertEqual(self.db.client.admin.command("serverStatus")["pid"], self.pid)

    def test_old_catalog_and_snapshot(self):
        self.assertEqual(self.call("catalog", semesterId="HK01", legacy=True)["catalog"], SOURCE)
        record = self.call("load", id="legacy:batch")
        self.assertEqual(record["catalog"]["courses"][0]["name"], "Toán cũ")
        self.assertEqual(record["runs"][0], RUN)
        self.assertNotIn("_id", record["runs"][1])
        self.assertNotIn("weights", record["catalog"])

    def test_retry_never_reverts_newer_draft_or_overwrites_the_snapshot(self):
        saved = dict(id="batch1", status="COMPLETED", catalog=SOURCE, config=CONFIG, runs=[RUN])
        self.call("save", **saved)
        later = {**SOURCE, "name": "Tên học kỳ mới"}
        self.call("draft", catalog=later)
        self.call("save", **saved)
        self.call("save", expect="error", **{**saved, "catalog": later})
        self.assertEqual(self.call("catalog", semesterId="HK01")["catalog"], later)
        self.assertEqual(self.call("catalog", semesterId="HK01", legacy=True)["catalog"], SOURCE)
        item = self.call("load", id="batch1")
        self.assertEqual(item["catalog"], SOURCE)
        self.assertEqual(item["runs"], [RUN])
        ids = [row["id"] for row in self.call("history")["items"]]
        self.assertEqual(ids.count("batch1"), 1)
        self.assertLess(ids.index("batch1"), ids.index("legacy:batch"))

    def test_cancel_and_rollback(self):
        second = {**SOURCE, "semesterId": "HK02"}
        self.call("save", id="cancel", status="CANCELLED", catalog=second, config=CONFIG, runs=[])
        self.assertEqual(self.call("load", id="cancel")["runs"], [])
        invalid = {**second, "name": "Không được lưu"}
        self.call("save", expect="error", id="broken", status="FAILED", catalog=invalid,
                  config=CONFIG, runs=[{}])
        self.assertEqual(self.call("catalog", semesterId="HK02")["catalog"], second)
        self.call("load", expect="error", id="broken")
        self.assertIn("HK02", [s["semesterId"] for s in self.call("init")["semesters"]])


if __name__ == "__main__":
    unittest.main()
