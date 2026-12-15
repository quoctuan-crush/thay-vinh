"""Serve the ExamDesk window and coordinate local solver and storage processes."""

from __future__ import annotations

import argparse
import atexit
import csv
from datetime import date, timedelta
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import mimetypes
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import threading
import time
from urllib.parse import unquote, urlsplit
import uuid

APP_DIR = Path(__file__).resolve().parent
ROOT_DIR = APP_DIR.parents[1]
PYTHON_DIR = APP_DIR / "python"
UI_DIR = APP_DIR / "ui"
ASSETS_DIR = APP_DIR / "assets"

sys.path[:0] = [
    str(PYTHON_DIR),
    str(ROOT_DIR / "packages/exam-core/src"),
    str(ROOT_DIR / "packages/rl-policy/src"),
]

import intake  # noqa: E402
import storage  # noqa: E402

try:
    from rl_policy import model_status  # noqa: E402
except Exception:
    def model_status():
        return {"ready": False}

MIME_OVERRIDES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
}


class AppState:
    def __init__(self):
        self.mongo_pid: int = 0
        self.db_ready: bool = False
        self.db_error: str | None = None
        self.active_proc: subprocess.Popen | None = None
        self.cancel_requested: bool = False
        self.proc_lock = threading.Lock()
        self.db_lock = threading.Lock()
        self.last_heartbeat: float = time.monotonic()
        self.client_seen: bool = False
        self.window_closed_at: float | None = None
        self.auto_exit: bool = os.getenv("EXAMDESK_AUTO_EXIT", "0") == "1"
        self.shutting_down: bool = False
        self.httpd: ThreadingHTTPServer | None = None

    def ensure_db(self):
        with self.db_lock:
            if self.shutting_down:
                raise RuntimeError("Ứng dụng đang đóng.")
            if self.db_ready:
                return
            res = storage.handle({"action": "init", "historyOnly": True})
            if res.get("mongoPid", 0) > 0:
                self.mongo_pid = res["mongoPid"]
            self.db_ready = True
            self.db_error = None

    def data(self, request):
        try:
            self.ensure_db()
            return storage.handle(request)
        except storage.StorageError:
            raise
        except Exception as exc:
            with self.db_lock:
                self.db_ready = False
                self.db_error = str(exc)
            raise

    def stop_server(self):
        self.cleanup_mongo()
        if self.httpd is not None:
            try:
                self.httpd.shutdown()
            except Exception:
                pass
        else:
            os.kill(os.getpid(), signal.SIGTERM)

    def cleanup_mongo(self):
        if self.shutting_down:
            return
        self.shutting_down = True
        with self.proc_lock:
            if self.active_proc and self.active_proc.poll() is None:
                try:
                    self.active_proc.kill()
                except OSError:
                    pass
        with self.db_lock:
            if self.mongo_pid > 0:
                try:
                    storage.handle({"action": "close", "mongoPid": self.mongo_pid})
                except Exception:
                    pass
                self.mongo_pid = 0


STATE = AppState()
atexit.register(STATE.cleanup_mongo)


def _csv_cell(value) -> str:
    text = "" if value is None else str(value)
    if re.match(r"^[\s\uFEFF]*[=+@-]|^[\r\t\n]", text):
        text = "'" + text
    return text


def build_schedule_csv(catalog: dict, run: dict, by_room: bool) -> bytes:
    courses = {c["courseId"]: c for c in catalog.get("courses", [])}
    slots = {s["slotId"]: s for s in catalog.get("slots", [])}
    schedule = sorted(
        run.get("schedule", []),
        key=lambda e: (e["date"], slots.get(e["slotId"], {}).get("time", ""), e["courseId"]),
    )
    buf = io.StringIO(newline="")
    writer = csv.writer(buf, lineterminator="\r\n")
    if by_room:
        writer.writerow(["ngay_thi", "ma_ca", "gio_thi", "ma_phong", "toa_nha", "ma_mon", "ten_mon", "so_sv_xep", "suc_chua_phong"])
        for exam in schedule:
            course = courses.get(exam["courseId"], {})
            slot_time = slots.get(exam["slotId"], {}).get("time", "")
            for r in exam.get("rooms", []):
                writer.writerow([
                    _csv_cell(exam["date"]),
                    _csv_cell(exam["slotId"]),
                    _csv_cell(slot_time),
                    _csv_cell(r["roomId"]),
                    _csv_cell(r.get("building", "")),
                    _csv_cell(exam["courseId"]),
                    _csv_cell(course.get("name", "")),
                    _csv_cell(r["allocated"]),
                    _csv_cell(r["capacity"]),
                ])
    else:
        writer.writerow(["ma_mon", "ten_mon", "ngay_thi", "ma_ca", "gio_thi", "si_so", "phong_thi", "tong_cho", "giang_vien", "thoi_luong_phut"])
        for exam in schedule:
            course = courses.get(exam["courseId"], {})
            slot_time = slots.get(exam["slotId"], {}).get("time", "")
            rooms_str = " | ".join(f"{r['roomId']} ({r['allocated']})" for r in exam.get("rooms", []))
            cap_sum = sum(int(r.get("capacity", 0)) for r in exam.get("rooms", []))
            writer.writerow([
                _csv_cell(exam["courseId"]),
                _csv_cell(course.get("name", "")),
                _csv_cell(exam["date"]),
                _csv_cell(exam["slotId"]),
                _csv_cell(slot_time),
                _csv_cell(exam["enrolled"]),
                _csv_cell(rooms_str),
                _csv_cell(cap_sum),
                _csv_cell(course.get("lecturer") or ""),
                _csv_cell(course.get("durationMinutes") or ""),
            ])
    return ("\ufeff" + buf.getvalue()).encode("utf-8")


def build_sample_dataset() -> dict:
    d1 = (date.today() + timedelta(days=7)).strftime("%d/%m/%Y")
    d2 = (date.today() + timedelta(days=8)).strftime("%d/%m/%Y")
    specs = [
        ("MATH101", "Toán cao cấp", "Trần Minh", 90, False, 1, 46),
        ("WEB201", "Lập trình Web", "Lê Thu", 60, True, 28, 30),
        ("DB202", "Cơ sở dữ liệu", "Vũ Hoàng", 90, False, 50, 38),
        ("ENG105", "Tiếng Anh học thuật", "Phan Thảo", 60, False, 88, 35),
        ("AI301", "Trí tuệ nhân tạo", "Lê Thu", 90, True, 118, 28),
        ("NET204", "Mạng máy tính", "Đặng Khoa", 90, False, 140, 25),
    ]
    courses = []
    for cid, name, lec, dur, lab, start, count in specs:
        sids = [f"SV{n:03d}" for n in range(start, start + count)]
        courses.append({
            "courseId": cid,
            "name": name,
            "enrolled": str(count),
            "lecturer": lec,
            "durationMinutes": str(dur),
            "requireLab": lab,
            "allowedSlotIds": "",
            "conflictIds": "",
            "studentIds": ", ".join(sids),
        })
    slots = [
        {"slotId": "C1", "date": d1, "time": "07:30", "invigilators": "6", "maxRooms": "3"},
        {"slotId": "C2", "date": d1, "time": "13:30", "invigilators": "6", "maxRooms": "3"},
        {"slotId": "C3", "date": d2, "time": "07:30", "invigilators": "6", "maxRooms": "3"},
        {"slotId": "C4", "date": d2, "time": "13:30", "invigilators": "6", "maxRooms": "3"},
    ]
    rooms = [
        {"roomId": "A101", "building": "Tòa A", "capacity": "40", "lab": False, "availableSlotIds": ""},
        {"roomId": "A102", "building": "Tòa A", "capacity": "35", "lab": False, "availableSlotIds": ""},
        {"roomId": "LAB01", "building": "Tòa Công nghệ", "capacity": "32", "lab": True, "availableSlotIds": ""},
    ]
    return {"invigilatorsPerRoom": 2, "courses": courses, "slots": slots, "rooms": rooms}


def stream_solve_events(payload: dict):
    catalog = payload.get("catalog") or {}
    config = payload.get("config") or {}
    run_id = uuid.uuid4().hex

    snapshot = {
        "semesterId": run_id,
        "catalogVersion": 1,
        "invigilatorsPerRoom": catalog.get("invigilatorsPerRoom", 2),
        "slots": catalog.get("slots", []),
        "rooms": catalog.get("rooms", []),
        "courses": catalog.get("courses", []),
        "enrollments": catalog.get("enrollments", []),
        "weights": config.get("weights", [3, 1, 5, 2]),
    }
    solve_input = json.dumps({"snapshot": snapshot, "config": config}, ensure_ascii=False).encode("utf-8")

    with STATE.proc_lock:
        if STATE.shutting_down or STATE.active_proc is not None:
            yield json.dumps({"type": "error", "message": "Đang có một lượt xếp lịch khác đang chạy."}, ensure_ascii=False) + "\n"
            return
        STATE.cancel_requested = False
        proc = subprocess.Popen(
            [sys.executable, "-X", "utf8", "-u", "-B", str(PYTHON_DIR / "solve.py")],
            cwd=str(ROOT_DIR),
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=None,  # Inherit desktop-app.log, never block on an unread pipe.
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        STATE.active_proc = proc

    final_runs = []
    final_status = "FAILED"
    final_message = ""
    error_event = None

    try:
        assert proc.stdin is not None
        proc.stdin.write(solve_input)
        proc.stdin.close()

        assert proc.stdout is not None
        for raw_line in iter(proc.stdout.readline, b""):
            line = raw_line.decode("utf-8", errors="replace").strip()
            if not line:
                continue
            try:
                evt = json.loads(line)
            except json.JSONDecodeError:
                continue

            if evt.get("type") == "progress":
                STATE.last_heartbeat = time.monotonic()
                yield json.dumps(evt, ensure_ascii=False) + "\n"
            elif evt.get("type") == "result":
                final_runs = evt.get("runs", [])
                ok = any(r.get("status") == "SUCCEEDED" and r.get("schedule") for r in final_runs)
                final_status = "COMPLETED" if ok else "FAILED"
                final_message = evt.get("message", "")
            elif evt.get("type") == "error":
                error_event = evt

        proc.wait(timeout=5)
        if not final_runs and error_event is None:
            error_event = {"type": "error", "message": "Bộ giải đóng trước khi trả kết quả. Hãy xem desktop-app.log."}
    except Exception as exc:
        error_event = {"type": "error", "message": str(exc)}
    finally:
        with STATE.proc_lock:
            was_cancelled = STATE.cancel_requested
            STATE.active_proc = None
            if proc.poll() is None:
                try:
                    proc.kill()
                except OSError:
                    pass
        proc.wait(timeout=5)
        for pipe in (proc.stdout, proc.stdin):
            if pipe is not None:
                try:
                    pipe.close()
                except OSError:
                    pass

    if was_cancelled:
        final_status = "CANCELLED"
        final_runs = []
        final_message = "Đã dừng xếp lịch theo yêu cầu. Bạn có thể điều chỉnh dữ liệu rồi chạy lại."
    elif error_event and not final_runs:
        yield json.dumps(error_event, ensure_ascii=False) + "\n"
        return

    saved_ok = False
    save_error = None
    save_payload = {
        "action": "save",
        "id": run_id,
        "catalog": catalog,
        "config": config,
        "runs": final_runs,
        "status": final_status,
    }
    try:
        STATE.data(save_payload)
        saved_ok = True
    except Exception as exc:
        save_error = str(exc)

    yield json.dumps({
        "type": "result",
        "id": run_id,
        "status": final_status,
        "message": final_message,
        "runs": final_runs,
        "saved": saved_ok,
        "saveError": save_error,
        "pendingSave": None if saved_ok else save_payload,
    }, ensure_ascii=False) + "\n"


def _resolve_static(base_dir: Path, rel: str) -> tuple[int, dict[str, str], bytes]:
    clean = rel.lstrip("/")
    target = (base_dir / clean).resolve()
    base_resolved = base_dir.resolve()
    if target != base_resolved and base_resolved not in target.parents:
        return 403, {"content-type": "text/plain; charset=utf-8"}, b"Forbidden"
    if not target.is_file():
        return 404, {"content-type": "text/plain; charset=utf-8"}, b"Not Found"
    ext = target.suffix.lower()
    ctype = MIME_OVERRIDES.get(ext) or mimetypes.guess_type(str(target))[0] or "application/octet-stream"
    return 200, {"content-type": ctype, "cache-control": "no-store"}, target.read_bytes()


def _json_resp(status: int, obj: dict) -> tuple[int, dict[str, str], bytes]:
    raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    return status, {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"}, raw


def dispatch_request(method: str, raw_target: str, body_bytes: bytes = b"") -> tuple[int, dict[str, str], bytes | object]:
    """Pure synchronous router; returns (status, headers_dict, bytes_or_generator)."""
    method = method.upper()
    path = urlsplit(raw_target).path

    body = {}
    if body_bytes:
        try:
            body = json.loads(body_bytes.decode("utf-8-sig"))
        except (ValueError, RecursionError):
            body = None
        if not isinstance(body, dict):
            return _json_resp(400, {"type": "error", "message": "Cần một đối tượng JSON mã hóa UTF-8."})

    if method == "GET":
        if path == "/":
            STATE.client_seen = True
            STATE.window_closed_at = None
            STATE.last_heartbeat = time.monotonic()
            return _resolve_static(UI_DIR, "index.html")
        if path == "/favicon.ico":
            return _resolve_static(ASSETS_DIR, "ExamDesk.ico")
        if path.startswith("/static/"):
            return _resolve_static(UI_DIR, unquote(path[len("/static/"):]))
        if path.startswith("/assets/"):
            return _resolve_static(ASSETS_DIR, unquote(path[len("/assets/"):]))
        if path == "/api/sample":
            return _json_resp(200, build_sample_dataset())
        if path == "/api/history":
            try:
                return _json_resp(200, STATE.data({"action": "history"}))
            except Exception as exc:
                return _json_resp(503, {"type": "error", "message": str(exc)})
        if path.startswith("/api/history/"):
            record_id = unquote(path[len("/api/history/"):])
            try:
                return _json_resp(200, STATE.data({"action": "load", "id": record_id}))
            except Exception as exc:
                return _json_resp(404, {"type": "error", "message": str(exc)})

    elif method == "DELETE":
        if path.startswith("/api/history/"):
            record_id = unquote(path[len("/api/history/"):])
            try:
                STATE.data({"action": "delete", "id": record_id})
                return _json_resp(200, {"ok": True})
            except Exception as exc:
                return _json_resp(400, {"type": "error", "message": str(exc)})

    elif method == "POST":
        if path == "/api/heartbeat":
            STATE.client_seen = True
            STATE.window_closed_at = None
            STATE.last_heartbeat = time.monotonic()
            return _json_resp(200, {"ok": True, "pid": os.getpid()})

        if path == "/api/window-closed":
            STATE.window_closed_at = time.monotonic()
            return _json_resp(200, {"ok": True})

        if path == "/api/shutdown":
            threading.Thread(target=lambda: (time.sleep(0.25), STATE.stop_server()), daemon=True).start()
            return _json_resp(200, {"ok": True})

        if path == "/api/init":
            STATE.client_seen = True
            STATE.window_closed_at = None
            STATE.last_heartbeat = time.monotonic()
            try:
                rl = model_status()
            except Exception:
                rl = {"ready": False}
            try:
                STATE.ensure_db()
            except Exception as exc:
                STATE.db_ready = False
                STATE.db_error = str(exc)
            return _json_resp(200, {
                "dbReady": STATE.db_ready,
                "dbError": STATE.db_error,
                "rlReady": bool(rl.get("ready")),
                "rlVersion": rl.get("version"),
            })

        if path == "/api/intake/parse":
            try:
                res = intake.handle({
                    "action": "parse",
                    "csv": body.get("csv"),
                    "dimacs": body.get("dimacs"),
                    "slotCsv": body.get("slotCsv"),
                    "roomCsv": body.get("roomCsv"),
                    "slots": body.get("slots") or [],
                })
            except intake.DataError as exc:
                res = exc.details
            except Exception as exc:
                res = {"type": "error", "source": "CSV", "line": 1, "field": "", "message": str(exc)}
            return _json_resp(400 if res.get("type") == "error" else 200, res)

        if path == "/api/intake/validate":
            try:
                res = intake.handle({
                    "action": "validate",
                    "slots": body.get("slots") or [],
                    "rows": body.get("rows") or [],
                })
            except intake.DataError as exc:
                res = exc.details
            except Exception as exc:
                res = {"type": "error", "source": "grid", "line": 1, "field": "", "message": str(exc)}
            return _json_resp(400 if res.get("type") == "error" else 200, res)

        if path == "/api/solve/cancel":
            with STATE.proc_lock:
                STATE.cancel_requested = True
                if STATE.active_proc and STATE.active_proc.poll() is None:
                    try:
                        STATE.active_proc.kill()
                    except OSError:
                        pass
            return _json_resp(200, {"ok": True})

        if path == "/api/solve/stream":
            if not isinstance(body.get("catalog"), dict) or not isinstance(body.get("config", {}), dict):
                return _json_resp(400, {"type": "error", "message": "Cần danh mục và cấu hình xếp lịch hợp lệ."})
            headers = {
                "content-type": "application/x-ndjson; charset=utf-8",
                "cache-control": "no-cache",
            }
            return 200, headers, stream_solve_events(body)

        if path == "/api/storage/retry-save":
            save_payload = body
            required = {"id", "catalog", "config", "runs", "status"}
            if save_payload.get("action") != "save" or not required.issubset(save_payload):
                return _json_resp(400, {"type": "error", "message": "Yêu cầu lưu lại không hợp lệ."})
            try:
                STATE.data(save_payload)
                return _json_resp(200, {"saved": True})
            except Exception as exc:
                return _json_resp(503, {"type": "error", "message": str(exc)})

        if path == "/api/export/csv":
            catalog = body.get("catalog") or {}
            run = body.get("run") or {}
            by_room = bool(body.get("byRoom", False))
            if not isinstance(run, dict) or not isinstance(catalog, dict) or run.get("status") != "SUCCEEDED" or not run.get("schedule"):
                return _json_resp(400, {"type": "error", "message": "Chưa có lịch hợp lệ để xuất tệp CSV."})
            try:
                content = build_schedule_csv(catalog, run, by_room)
            except (KeyError, TypeError, AttributeError, ValueError):
                return _json_resp(400, {"type": "error", "message": "Dữ liệu lịch thi không đầy đủ."})
            prefix = "Lich-theo-phong" if by_room else "Lich-theo-mon"
            filename = f"{prefix}-{time.strftime('%Y%m%d-%H%M%S')}.csv"
            headers = {
                "content-type": "text/csv; charset=utf-8",
                "content-disposition": f'attachment; filename="{filename}"',
                "cache-control": "no-store",
            }
            return 200, headers, content

    return _json_resp(int(HTTPStatus.NOT_FOUND), {"type": "error", "message": f"Không tìm thấy đường dẫn {path}."})


class ExamDeskHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format, *args):  # noqa: A002
        return

    def _handle(self):
        started = False
        try:
            origin = self.headers.get("Origin")
            if origin and origin != f"http://127.0.0.1:{self.server.server_port}" and origin != f"http://localhost:{self.server.server_port}":
                self.send_error(403)
                return
            try:
                length = int(self.headers.get("Content-Length") or "0")
                if length < 0:
                    raise ValueError
            except ValueError:
                self.send_error(400)
                return
            body = self.rfile.read(length) if length > 0 else b""
            status, headers, payload = dispatch_request(self.command, self.path, body)

            started = True
            if isinstance(payload, (bytes, bytearray)):
                raw = bytes(payload)
                self.send_response(status)
                for k, v in headers.items():
                    self.send_header(k, v)
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                if raw:
                    self.wfile.write(raw)
                self.wfile.flush()
            else:
                self.send_response(status)
                for k, v in headers.items():
                    self.send_header(k, v)
                self.send_header("Transfer-Encoding", "chunked")
                self.end_headers()
                for line_str in payload:
                    chunk = line_str.encode("utf-8")
                    if not chunk:
                        continue
                    self.wfile.write(f"{len(chunk):x}\r\n".encode("ascii") + chunk + b"\r\n")
                    self.wfile.flush()
                self.wfile.write(b"0\r\n\r\n")
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            self.close_connection = True
        except Exception as exc:
            if started:
                self.close_connection = True
                return
            try:
                err_bytes = json.dumps({"type": "error", "message": str(exc)}, ensure_ascii=False).encode("utf-8")
                self.send_response(500)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(err_bytes)))
                self.end_headers()
                self.wfile.write(err_bytes)
                self.wfile.flush()
            except OSError:
                self.close_connection = True

    def do_GET(self):
        self._handle()

    def do_POST(self):
        self._handle()

    def do_DELETE(self):
        self._handle()


def _start_lifecycle_watchdog():
    boot = time.monotonic()

    def _watch():
        while not STATE.shutting_down:
            time.sleep(1.5)
            now = time.monotonic()
            if STATE.window_closed_at is not None and (now - STATE.window_closed_at) > 3.5:
                STATE.stop_server()
                return
            if STATE.client_seen and (now - STATE.last_heartbeat) > 25.0 and STATE.active_proc is None:
                STATE.stop_server()
                return
            if not STATE.client_seen and (now - boot) > 90.0:
                STATE.stop_server()
                return

    threading.Thread(target=_watch, daemon=True).start()


def serve(host: str = "127.0.0.1", port: int = 13790):
    httpd = ThreadingHTTPServer((host, port), ExamDeskHandler)
    httpd.daemon_threads = True
    STATE.httpd = httpd
    if STATE.auto_exit:
        _start_lifecycle_watchdog()
    try:
        httpd.serve_forever(poll_interval=0.25)
    except KeyboardInterrupt:
        pass
    finally:
        STATE.cleanup_mongo()
        httpd.server_close()


def main():
    parser = argparse.ArgumentParser(description="ExamDesk Local Desktop Server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=13790)
    args = parser.parse_args()
    serve(args.host, args.port)


if __name__ == "__main__":
    main()
