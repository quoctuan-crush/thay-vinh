"""Run one isolated batch and relay solver events to the local window."""
import json
import subprocess
import time
import uuid

from config.settings import ROOT
from ..infra.process import start_python
from .session import AppState


def stream_solve_events(payload: dict, state: AppState):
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

    with state.proc_lock:
        busy = state.stop_requested.is_set() or state.active_proc is not None
        if not busy:
            state.cancel_requested = False
            proc = start_python(
                ["-u", "-m", "src.backend.src.services.solve"],
                cwd=str(ROOT),
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=None,  # Inherit desktop-app.log, never block on an unread pipe.
            )
            state.active_proc = proc

    if busy:
        yield json.dumps({"type": "error", "message": "Đang có một lượt xếp lịch khác đang chạy."}, ensure_ascii=False) + "\n"
        return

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
                state.last_heartbeat = time.monotonic()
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
        with state.proc_lock:
            was_cancelled = state.cancel_requested
            state.active_proc = None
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
        state.data(save_payload)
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
