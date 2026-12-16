"""End-to-end tests for ExamDesk's 100% Python + JavaScript single-window desktop app."""

from __future__ import annotations

import http.client
import json
from pathlib import Path
import socket
import subprocess
import sys
import os
import struct
import tempfile
import threading
import unittest
from unittest.mock import patch
import zlib
import time

from config.settings import FRONTEND, ROOT
from src.backend.app.main import make_server
from src.backend.src.repositories import storage
from src.backend.src.services.session import AppState
from . import check_exports


def request(method, path, data=None, headers=None):
    conn = http.client.HTTPConnection("127.0.0.1", DesktopAppTests.port, timeout=30)
    try:
        conn.request(method, path, data, {"Content-Type": "application/json", **(headers or {})})
        response = conn.getresponse()
        return response.status, dict(response.getheaders()), response.read()
    finally:
        conn.close()


def call_app(method: str, path: str, json_body=None) -> tuple[int, dict[str, str], bytes]:
    body = None if json_body is None else json.dumps(json_body, ensure_ascii=False).encode("utf-8")
    return request(method, path, body)


def read_png_corner_alpha(png_bytes: bytes) -> int:
    assert png_bytes[:8] == b"\x89PNG\r\n\x1a\n"
    pos = 8
    width = height = bit_depth = color_type = 0
    idat = bytearray()
    while pos < len(png_bytes):
        length = struct.unpack(">I", png_bytes[pos:pos + 4])[0]
        ctype = png_bytes[pos + 4:pos + 8]
        chunk = png_bytes[pos + 8:pos + 8 + length]
        pos += 12 + length
        if ctype == b"IHDR":
            width, height, bit_depth, color_type = struct.unpack(">IIBB", chunk[:10])
        elif ctype == b"IDAT":
            idat.extend(chunk)
        elif ctype == b"IEND":
            break
    assert bit_depth == 8 and color_type == 6 and width > 0 and height > 0
    raw = zlib.decompress(bytes(idat))
    filter_type = raw[0]
    first_pixel_rgba = bytearray(raw[1:5])
    if filter_type not in (0, 1, 2):
        raise AssertionError(f"Unexpected first-scanline PNG filter {filter_type}")
    return first_pixel_rgba[3]


class DesktopAppTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        env = patch.dict("os.environ", EXAMDESK_AUTO_EXIT="0")
        env.start()
        cls.addClassCleanup(env.stop)
        sock = socket.socket()
        cls.addClassCleanup(sock.close)
        sock.bind(("127.0.0.1", 0))
        cls.port = sock.getsockname()[1]
        server = make_server(cls.port)
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        cls.addClassCleanup(thread.join, 10)
        cls.addClassCleanup(setattr, server, "should_exit", True)
        deadline = time.monotonic() + 10
        while not server.started:
            if not thread.is_alive() or time.monotonic() >= deadline:
                raise RuntimeError("Uvicorn did not start")
            time.sleep(0.02)

    def test_local_origin_and_api_spec(self):
        self.assertEqual(request("POST", "/api/shutdown", headers={"Origin": "https://example.org"})[0], 403)
        self.assertEqual(request("GET", "/api/history", headers={"Host": "example.org"})[0], 403)
        status, headers, data = request("GET", "/openapi.json")
        self.assertEqual(status, 200)
        self.assertEqual(headers["cache-control"], "no-store")
        self.assertIn("/api/solve/stream", json.loads(data)["paths"])

    def test_missing_database_can_retry_after_stream_finishes(self):
        payload = {
            "catalog": {
                "courses": [{"courseId": "ABC", "name": "Toán", "enrolled": 12}],
                "slots": [{"slotId": "S", "date": "2027-02-01", "time": "08:00", "invigilators": 2, "maxRooms": 1}],
                "rooms": [{"roomId": "R", "building": "A", "capacity": 20, "availableSlotIds": ["S"]}],
            },
            "config": {"algorithms": ["WP"], "seeds": [17]},
        }
        with patch.object(storage, "handle", side_effect=RuntimeError("offline")):
            status, _, raw = call_app("POST", "/api/solve/stream", payload)
        self.assertEqual(status, 200)
        result = json.loads(raw.splitlines()[-1])
        self.assertEqual(result["status"], "COMPLETED")
        self.assertFalse(result["saved"])
        self.assertEqual(result["pendingSave"]["id"], result["id"])
        with patch.object(storage, "handle", return_value={}) as store:
            status, _, body = call_app("POST", "/api/storage/retry-save", result["pendingSave"])
            self.assertEqual(status, 200)
            self.assertTrue(json.loads(body)["saved"])
            store.assert_called_with(result["pendingSave"])

    def test_cancel_and_reject_concurrent_batch(self):
        from src.backend.src.services import scheduling
        from src.backend.src.infra.process import start_python

        # A sleeping child keeps the first stream open until cancellation, without a timing race.
        child = start_python(["-u", "-c", "import time; print('{\"type\":\"progress\"}'); time.sleep(20)"],
                             stdin=subprocess.PIPE, stdout=subprocess.PIPE, cwd=ROOT)
        self.addCleanup(child.wait, 5)
        self.addCleanup(child.kill)
        with patch.object(scheduling, "start_python", return_value=child) as start, \
                patch.object(storage, "handle", return_value={}):
            first = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
            self.addCleanup(first.close)
            first.request("POST", "/api/solve/stream", b'{"catalog":{}}', {"Content-Type": "application/json"})
            response = first.getresponse()
            self.assertEqual(json.loads(response.readline())["type"], "progress")
            _, _, second = call_app("POST", "/api/solve/stream", {"catalog": {}})
            self.assertEqual(json.loads(second)["type"], "error")
            start.assert_called_once()
            self.assertEqual(call_app("POST", "/api/solve/cancel")[0], 200)
            self.assertEqual(json.loads(response.read())["status"], "CANCELLED")
            self.assertIsNotNone(child.poll())

    def test_invalid_requests_do_not_reach_storage_or_start_solver(self):
        with patch.object(storage, "handle") as store:
            for action in ("delete", "close", "save"):
                self.assertEqual(call_app("POST", "/api/storage/retry-save", {"action": action})[0], 400)
            store.assert_not_called()
        for raw in (b"[1]", b"{", b'{"catalog":2}', b'{"catalog":{},"config":1}'):
            self.assertEqual(request("POST", "/api/solve/stream", raw)[0], 400)

    def test_only_one_initialization_per_local_session(self):
        state = AppState()
        with patch.object(storage, "handle", return_value={"mongoPid": 321}) as store:
            state.ensure_db()
            state.ensure_db()
            store.assert_called_once_with({"action": "init", "historyOnly": True})
            self.assertEqual(state.mongo_pid, 321)

    def test_index_single_window_js_and_transparent_logo_assets(self):
        status, _, html_bytes = call_app("GET", "/")
        self.assertEqual(status, 200)
        html = html_bytes.decode("utf-8")
        self.assertIn("sp-rays-layer", html)
        self.assertIn("Đang tải...", html)
        self.assertIn("/static/app.js", html)

        status, _, js_bytes = call_app("GET", "/static/app.js")
        self.assertEqual(status, 200)
        js = "\n".join(p.read_text(encoding="utf-8") for p in (FRONTEND / "src").rglob("*.js"))
        for forbidden in ("window.open(", "alert(", "confirm(", "prompt("):
            self.assertNotIn(forbidden, js, f"Single-window UI must not call {forbidden}")

        status, _, ico_bytes = call_app("GET", "/favicon.ico")
        self.assertEqual(status, 200)
        self.assertEqual(ico_bytes[:4], b"\x00\x00\x01\x00")

        status, _, png_bytes = call_app("GET", "/assets/mark.png")
        self.assertEqual(status, 200)
        self.assertEqual(read_png_corner_alpha(png_bytes), 0, "Logo PNG background must be 100% transparent")

        # Verify path traversal protection
        status_trav, _, _ = call_app("GET", "/static/../../README.md")
        self.assertIn(status_trav, (403, 404))

    def test_intake_parse_and_inline_error_reporting(self):
        slot_csv = "ma_ca,ngay_thi,gio_bat_dau,so_giam_thi,so_phong_toi_da\nC1,21/12/2026,07:30,6,3\nC2,21/12/2026,13:30,6,3\n"
        room_csv = "ma_phong,toa_nha,so_cho,phong_may,ca_mo_phong\nA101,Tòa A,45,0,\nLAB1,Tòa B,35,1,\n"
        course_csv = "ma_sv,ma_mon,ten_mon,ca_cho_phep,phong_may\nSV01,M1,Toán,,0\nSV01,M2,Web,,1\n"

        status, _, body = call_app("POST", "/api/intake/parse", {
            "csv": course_csv,
            "slotCsv": slot_csv,
            "roomCsv": room_csv,
        })
        self.assertEqual(status, 200)
        parsed = json.loads(body.decode("utf-8"))
        self.assertEqual(parsed["type"], "result")
        self.assertEqual(len(parsed["rows"]), 2)
        self.assertEqual(len(parsed["slots"]), 2)
        self.assertEqual(len(parsed["rooms"]), 2)

        bad_csv = "ma_mon,ten_mon,so_sv\nM1,Toán,-5\n"
        status, _, err_body = call_app("POST", "/api/intake/parse", {
            "csv": bad_csv,
            "slots": parsed["slots"],
        })
        self.assertEqual(status, 400)
        err = json.loads(err_body.decode("utf-8"))
        self.assertEqual(err["type"], "error")
        self.assertEqual(err["line"], 2)

    def test_sample_solve_stream_and_excel_csv_exports(self):
        status, _, sample_bytes = call_app("GET", "/api/sample")
        self.assertEqual(status, 200)
        sample = json.loads(sample_bytes.decode("utf-8"))
        self.assertEqual(len(sample["courses"]), 6)
        self.assertEqual(len(sample["slots"]), 4)
        self.assertEqual(len(sample["rooms"]), 3)

        slots = []
        for s in sample["slots"]:
            dd, mm, yyyy = s["date"].split("/")
            slots.append({
                "slotId": s["slotId"],
                "date": f"{yyyy}-{mm}-{dd}",
                "time": s["time"],
                "invigilators": int(s["invigilators"]),
                "maxRooms": int(s["maxRooms"]),
            })
        all_slot_ids = [s["slotId"] for s in slots]
        rooms = [{
            "roomId": r["roomId"],
            "building": r["building"],
            "capacity": int(r["capacity"]),
            "lab": bool(r["lab"]),
            "availableSlotIds": list(all_slot_ids),
        } for r in sample["rooms"]]

        status, _, val_bytes = call_app("POST", "/api/intake/validate", {
            "slots": slots,
            "rows": sample["courses"],
        })
        self.assertEqual(status, 200)
        validated = json.loads(val_bytes.decode("utf-8"))
        self.assertEqual(validated["type"], "result")

        catalog = {
            "invigilatorsPerRoom": sample["invigilatorsPerRoom"],
            "slots": slots,
            "rooms": rooms,
            "courses": [{
                "courseId": r["courseId"],
                "name": r["name"],
                "lecturer": r["lecturer"],
                "enrolled": r["enrolled"],
                "durationMinutes": r["durationMinutes"],
                "requireLab": r["requireLab"],
                "allowedSlotIds": r["allowedSlotIds"],
                "conflictIds": r["conflictIds"],
            } for r in validated["rows"]],
            "enrollments": [
                {"courseId": r["courseId"], "studentId": sid}
                for r in validated["rows"]
                for sid in r["studentIds"]
            ],
        }

        with patch.object(storage, "handle", return_value={"saved": True, "mongoPid": 0}):
            status, headers, stream_bytes = call_app("POST", "/api/solve/stream", {
                "catalog": catalog,
                "config": {
                    "algorithms": ["DSATUR", "WP"],
                    "seeds": [17, 31],
                    "limitMs": 10000,
                    "enableRl": False,
                    "maxRlSteps": 40,
                    "weights": [3, 1, 5, 2],
                    "roomIds": [r["roomId"] for r in rooms],
                },
            })

        self.assertEqual(status, 200)
        self.assertIn("application/x-ndjson", headers.get("content-type", ""))
        events = [json.loads(line) for line in stream_bytes.decode("utf-8").splitlines() if line.strip()]
        progress_events = [e for e in events if e["type"] == "progress"]
        result_events = [e for e in events if e["type"] == "result"]
        self.assertGreaterEqual(len(progress_events), 4)
        self.assertEqual(len(result_events), 1)

        outcome = result_events[0]
        self.assertEqual(outcome["status"], "COMPLETED")
        self.assertTrue(outcome["saved"])
        best_run = outcome["runs"][0]
        self.assertEqual(best_run["status"], "SUCCEEDED")
        self.assertEqual(len(best_run["schedule"]), 6)

        status_c, _, course_csv = call_app("POST", "/api/export/csv", {
            "catalog": catalog,
            "run": best_run,
            "byRoom": False,
        })
        status_r, _, room_csv = call_app("POST", "/api/export/csv", {
            "catalog": catalog,
            "run": best_run,
            "byRoom": True,
        })
        self.assertEqual(status_c, 200)
        self.assertEqual(status_r, 200)
        self.assertTrue(course_csv.startswith(b"\xef\xbb\xbf"), "Course CSV must start with UTF-8 BOM for Excel")
        self.assertTrue(room_csv.startswith(b"\xef\xbb\xbf"), "Room CSV must start with UTF-8 BOM for Excel")

        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder / "external-courses.csv").write_bytes(course_csv)
            (folder / "external-rooms.csv").write_bytes(room_csv)
            source = {
                "rows": validated["rows"],
                "slots": slots,
                "rooms": rooms,
            }
            check_exports.verify(source, folder)

    def test_live_http_keepalive_and_chunked_streaming(self):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=15)
        self.addCleanup(conn.close)
        conn.request("GET", "/api/sample")
        resp1 = conn.getresponse()
        self.assertEqual(resp1.status, 200)
        sample = json.loads(resp1.read().decode("utf-8"))
        self.assertEqual(len(sample["courses"]), 6)

        # Reuse same HTTP/1.1 connection for chunked NDJSON streaming
        mini_payload = json.dumps({
            "catalog": {
                "invigilatorsPerRoom": 2,
                "slots": [
                    {"slotId": "C1", "date": "2027-01-10", "time": "07:30", "invigilators": 4, "maxRooms": 2},
                    {"slotId": "C2", "date": "2027-01-10", "time": "13:30", "invigilators": 4, "maxRooms": 2},
                ],
                "rooms": [
                    {"roomId": "A101", "building": "Tòa A", "capacity": 40, "lab": False, "availableSlotIds": ["C1", "C2"]},
                ],
                "courses": [
                    {"courseId": "M1", "name": "Toán", "enrolled": 30, "allowedSlotIds": ["C1", "C2"], "conflictIds": ["M2"]},
                    {"courseId": "M2", "name": "Lý", "enrolled": 25, "allowedSlotIds": ["C1", "C2"], "conflictIds": []},
                ],
                "enrollments": [],
            },
            "config": {"algorithms": ["DSATUR"], "seeds": [17], "limitMs": 5000},
        }).encode("utf-8")

        with patch.object(storage, "handle", return_value={"saved": True, "mongoPid": 0}):
            conn.request("POST", "/api/solve/stream", body=mini_payload, headers={"Content-Type": "application/json"})
            resp2 = conn.getresponse()
            self.assertEqual(resp2.status, 200)
            self.assertEqual(resp2.getheader("Transfer-Encoding"), "chunked")
            lines = [json.loads(x) for x in resp2.read().decode("utf-8").splitlines() if x.strip()]
            self.assertEqual(lines[-1]["type"], "result")
            self.assertEqual(lines[-1]["status"], "COMPLETED")


class LauncherTests(unittest.TestCase):
    def test_start_reuse_and_stop_isolated_session(self):
        with tempfile.TemporaryDirectory() as tmp:
            env = dict(os.environ, EXAM_DATA=tmp, EXAMDESK_PORT="", MONGODB_URI="")

            def launch(mode):
                return subprocess.run(
                    [sys.executable, "-B", "-X", "utf8", "app.py", mode], cwd=ROOT, env=env,
                    check=True, capture_output=True, timeout=30,
                ).stdout.decode().strip()

            try:
                url = launch("--no-browser")
                info = json.loads((Path(tmp) / "desktop-app.json").read_text(encoding="utf-8"))
                self.assertEqual(url, f"http://127.0.0.1:{info['port']}")
                self.assertEqual(launch("--no-browser"), url)
            finally:
                launch("--stop")
            self.assertFalse((Path(tmp) / "desktop-app.json").exists())
            deadline = time.monotonic() + 8
            while time.monotonic() < deadline:
                try:
                    socket.create_connection(("127.0.0.1", info["port"]), timeout=0.3).close()
                except OSError:
                    return
                time.sleep(0.1)
            self.fail("Server did not stop")


if __name__ == "__main__":
    unittest.main()
