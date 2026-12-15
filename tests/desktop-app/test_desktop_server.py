"""End-to-end tests for ExamDesk's 100% Python + JavaScript single-window desktop app."""

from __future__ import annotations

import http.client
import importlib.util
import json
from pathlib import Path
import socket
import struct
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch
import zlib

ROOT = Path(__file__).resolve().parents[2]
SERVER_PATH = ROOT / "apps/desktop-app/server.py"
sys.path.insert(0, str(ROOT / "tests/desktop-app"))
import check_exports  # noqa: E402


def load_server_module():
    spec = importlib.util.spec_from_file_location("examdesk_desktop_server", SERVER_PATH)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


SERVER = load_server_module()


def call_app(method: str, path: str, json_body=None) -> tuple[int, dict[str, str], bytes]:
    raw_body = json.dumps(json_body, ensure_ascii=False).encode("utf-8") if json_body is not None else b""
    status, headers, payload = SERVER.dispatch_request(method, path, raw_body)
    norm_headers = {k.lower(): v for k, v in headers.items()}
    if isinstance(payload, (bytes, bytearray)):
        return status, norm_headers, bytes(payload)
    body = "".join(payload).encode("utf-8")
    return status, norm_headers, body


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
    def test_invalid_requests_do_not_reach_storage_or_start_solver(self):
        with patch.object(SERVER.storage, "handle") as store:
            for action in ("delete", "close", "save"):
                self.assertEqual(call_app("POST", "/api/storage/retry-save", {"action": action})[0], 400)
            store.assert_not_called()
        for raw in (b"[1]", b"{", b'{"catalog":2}', b'{"catalog":{},"config":1}'):
            self.assertEqual(SERVER.dispatch_request("POST", "/api/solve/stream", raw)[0], 400)

    def test_only_one_initialization_per_local_session(self):
        state = SERVER.AppState()
        with patch.object(SERVER.storage, "handle", return_value={"mongoPid": 321}) as store:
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
        js = js_bytes.decode("utf-8")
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

        with patch.object(SERVER.storage, "handle", return_value={"saved": True, "mongoPid": 0}):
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
        try:
            httpd = SERVER.ThreadingHTTPServer(("127.0.0.1", 0), SERVER.ExamDeskHandler)
        except OSError:
            self.skipTest("Loopback socket bind restricted in sandbox")
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True)
        thread.start()
        try:
            conn = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
            try:
                conn.request("GET", "/api/sample")
            except PermissionError:
                conn.close()
                self.skipTest("Loopback socket connect restricted in sandbox")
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

            with patch.object(SERVER.storage, "handle", return_value={"saved": True, "mongoPid": 0}):
                conn.request("POST", "/api/solve/stream", body=mini_payload, headers={"Content-Type": "application/json"})
                resp2 = conn.getresponse()
                self.assertEqual(resp2.status, 200)
                self.assertEqual(resp2.getheader("Transfer-Encoding"), "chunked")
                lines = [json.loads(x) for x in resp2.read().decode("utf-8").splitlines() if x.strip()]
                self.assertEqual(lines[-1]["type"], "result")
                self.assertEqual(lines[-1]["status"], "COMPLETED")
            conn.close()
        finally:
            httpd.shutdown()
            httpd.server_close()


if __name__ == "__main__":
    unittest.main()
