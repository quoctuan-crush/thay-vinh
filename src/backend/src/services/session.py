"""State shared by requests in one local ExamDesk session."""
import logging
import os
import subprocess
import threading
import time

from src.backend.src.repositories import storage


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
        self.stop_requested = threading.Event()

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

    def heartbeat(self):
        self.client_seen = True
        self.window_closed_at = None
        self.last_heartbeat = time.monotonic()

    def cancel(self):
        with self.proc_lock:
            if self.active_proc and self.active_proc.poll() is None:
                self.cancel_requested = True
                try:
                    self.active_proc.kill()
                except OSError:
                    pass

    def stop(self):
        self.stop_requested.set()
        self.cancel()

    def close(self):
        if self.shutting_down:
            return
        self.shutting_down = True
        self.stop()
        with self.db_lock:
            if self.mongo_pid > 0:
                try:
                    storage.handle({"action": "close", "mongoPid": self.mongo_pid})
                except Exception:
                    logging.exception("Could not stop the local MongoDB process")
                finally:
                    self.mongo_pid = 0
