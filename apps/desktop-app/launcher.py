"""Launch or reuse the local ExamDesk window."""

from __future__ import annotations

import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import webbrowser

APP_DIR = Path(__file__).resolve().parent
ROOT_DIR = APP_DIR.parents[1]
RUNTIME_DIR = (ROOT_DIR / (os.getenv("EXAM_DATA") or ".runtime")).resolve()
SESSION_FILE = RUNTIME_DIR / "desktop-app.json"
PROFILE_DIR = RUNTIME_DIR / "app-window-profile"


def _post_json(url: str, timeout: float = 1.5, expected_pid: int | None = None) -> bool:
    try:
        req = urllib.request.Request(url, data=b"{}", method="POST", headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status == 200 and (expected_pid is None or json.load(resp).get("pid") == expected_pid)
    except (urllib.error.URLError, OSError, ValueError, AttributeError):
        return False


def _pick_free_port(preferred: int = 13790) -> int:
    for candidate in (preferred, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", candidate))
                return s.getsockname()[1]
            except OSError:
                continue
    return 13791


def _find_app_browser() -> str | None:
    if os.name == "nt":
        roots = [
            os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
            os.environ.get("ProgramFiles", r"C:\Program Files"),
            os.environ.get("LOCALAPPDATA", ""),
        ]
        rel_paths = [
            r"Microsoft\Edge\Application\msedge.exe",
            r"Google\Chrome\Application\chrome.exe",
        ]
        for r in roots:
            if not r:
                continue
            for rel in rel_paths:
                exe = Path(r) / rel
                if exe.is_file():
                    return str(exe)
    for name in ("microsoft-edge", "google-chrome", "chromium"):
        found = shutil.which(name)
        if found:
            return found
    return None


def _open_app_window(url: str):
    browser = _find_app_browser()
    if not browser:
        webbrowser.open(url)
        return
    PROFILE_DIR.mkdir(parents=True, exist_ok=True)
    args = [
        browser,
        f"--app={url}",
        f"--user-data-dir={PROFILE_DIR}",
        "--window-size=1380,835",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--disable-sync",
        "--disable-features=Translate,EdgeSidebar,msEdgeSidebarV2",
    ]
    subprocess.Popen(
        args,
        cwd=str(ROOT_DIR),
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )


def stop_running() -> int:
    if not SESSION_FILE.is_file():
        return 0
    try:
        info = json.loads(SESSION_FILE.read_text(encoding="utf-8"))
        port = int(info.get("port", 0))
        url = f"http://127.0.0.1:{port}"
        if port > 0 and _post_json(f"{url}/api/heartbeat", expected_pid=int(info["pid"])):
            if not _post_json(f"{url}/api/shutdown", timeout=2.5):
                return 1
    except Exception:
        pass
    try:
        SESSION_FILE.unlink()
    except OSError:
        pass
    return 0


def start_app(no_browser: bool = False) -> int:
    RUNTIME_DIR.mkdir(parents=True, exist_ok=True)

    # Reuse existing server if already alive
    if SESSION_FILE.is_file():
        try:
            info = json.loads(SESSION_FILE.read_text(encoding="utf-8"))
            old_port = int(info.get("port", 0))
            if old_port > 0 and _post_json(f"http://127.0.0.1:{old_port}/api/heartbeat", timeout=0.8, expected_pid=int(info["pid"])):
                if not no_browser:
                    _open_app_window(f"http://127.0.0.1:{old_port}")
                else:
                    print(f"http://127.0.0.1:{old_port}")
                return 0
        except Exception:
            pass

    port = int(os.getenv("EXAMDESK_PORT") or _pick_free_port(13790))
    env = os.environ.copy()
    env["EXAMDESK_AUTO_EXIT"] = "0" if no_browser else "1"
    env["PYTHONDONTWRITEBYTECODE"] = "1"

    log_path = RUNTIME_DIR / "desktop-app.log"
    with log_path.open("a", encoding="utf-8") as log_file:
        proc = subprocess.Popen(
            [
                sys.executable,
                "-X",
                "utf8",
                "-B",
                str(APP_DIR / "server.py"),
                "--host",
                "127.0.0.1",
                "--port",
                str(port),
            ],
            cwd=str(ROOT_DIR),
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=log_file,
            stderr=log_file,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )

    url = f"http://127.0.0.1:{port}"
    deadline = time.monotonic() + 15.0
    ready = False
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            print(f"Không khởi động được máy chủ ExamDesk. Xem nhật ký: {log_path}", file=sys.stderr)
            return 1
        if _post_json(f"{url}/api/heartbeat", timeout=0.6, expected_pid=proc.pid):
            ready = True
            break
        time.sleep(0.18)

    if not ready:
        proc.terminate()
        print("Máy chủ ExamDesk phản hồi quá thời gian chờ.", file=sys.stderr)
        return 1

    SESSION_FILE.write_text(json.dumps({"pid": proc.pid, "port": port}), encoding="utf-8")
    if not no_browser:
        _open_app_window(url)
    else:
        print(url)
    return 0


def main() -> int:
    if "--stop" in sys.argv:
        return stop_running()
    return start_app(no_browser="--no-browser" in sys.argv)


if __name__ == "__main__":
    sys.exit(main())
