"""Local MongoDB lifecycle for the native client. No application server is launched."""

from pathlib import Path
import os
import shutil
import socket
import subprocess
import time

from pymongo import MongoClient
from pymongo.errors import AutoReconnect


ROOT = Path(__file__).resolve().parents[3]


class StorageError(Exception):
    pass


def mongod_path():
    if os.getenv("MONGOD_PATH"):
        return os.environ["MONGOD_PATH"]
    if os.name == "nt":
        base = Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "MongoDB/Server"
        for version in ("9.0", "8.2", "8.0", "7.0"):
            candidate = base / version / "bin/mongod.exe"
            if candidate.is_file():
                return str(candidate)
    return shutil.which("mongod") or "mongod"


def local_port(state):
    """All WinForms workers use the same data-root-specific port after migration."""
    port = os.getenv("MONGO_PORT")
    pinned = state / "native-mongo.port"
    if port:
        value = port
    else:
        try:
            value = pinned.read_text(encoding="utf-8-sig").strip()
        except FileNotFoundError:
            return 27183
        except (OSError, UnicodeError) as exc:
            raise StorageError(f"Không đọc được cấu hình {pinned}.") from exc
    if not (value.isascii() and value.isdecimal() and len(value) <= 5 and 1 <= int(value) <= 65535):
        raise StorageError("Cổng MongoDB phải là số nguyên từ 1 đến 65535.")
    number = int(value)
    if not port:
        folder = state / f"mongo-{number}"
        if not (folder / "WiredTiger").is_file():
            raise StorageError(f"Không thấy dữ liệu tại {folder}. Kiểm tra native-mongo.port trước khi mở lại.")
    return number


class Database:
    """Reuse the legacy replica set and only manage processes started by this app."""

    def __init__(self):
        self.external = os.getenv("MONGODB_URI")
        self.pid = 0
        if self.external:
            self.uri = self.external
            return
        self.state = (ROOT / (os.getenv("EXAM_DATA") or ".runtime")).resolve()
        self.port = local_port(self.state)
        self.folder = self.state / f"mongo-{self.port}"
        self.marker = self.state / f"native-mongo-{self.port}.pid"
        self.host = f"mongodb://127.0.0.1:{self.port}"
        self.uri = self.host + "/exam_timetabling?replicaSet=examrs&directConnection=true"

    def connect(self):
        return MongoClient(self.uri, serverSelectionTimeoutMS=5000, connectTimeoutMS=4000,
                           socketTimeoutMS=30000, appname="ExamDesk", tz_aware=True)

    def _admin_client(self):
        # An uninitialized replica set must first be contacted without replicaSet=.
        return MongoClient(self.host + "/?directConnection=true", serverSelectionTimeoutMS=900,
                           connectTimeoutMS=900, socketTimeoutMS=10000, appname="ExamDesk")

    def check_local(self, admin):
        opts = admin.command("getCmdLineOpts")["parsed"]
        dbpath = opts.get("storage", {}).get("dbPath")
        if not dbpath or Path(dbpath).resolve() != self.folder.resolve():
            raise StorageError(
                f"Cổng {self.port} đang dùng cho thư mục MongoDB khác. Kiểm tra EXAM_DATA và MONGO_PORT."
            )

    def _running(self):
        with socket.socket() as tcp:
            tcp.settimeout(0.5)
            return tcp.connect_ex(("127.0.0.1", self.port)) == 0

    def start(self):
        if self.external:
            return
        child = None
        if not self._running():
            self.folder.mkdir(parents=True, exist_ok=True)
            try:
                child = subprocess.Popen(
                    [mongod_path(), "--dbpath", str(self.folder), "--replSet", "examrs",
                     "--port", str(self.port), "--bind_ip", "127.0.0.1",
                     "--oplogSize", "128", "--wiredTigerCacheSizeGB", "0.25",
                     "--logpath", str(self.folder) + ".log", "--logappend"],
                    cwd=ROOT, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
                )
            except OSError as exc:
                raise StorageError("Không mở được MongoDB. Kiểm tra mongod và MONGOD_PATH.") from exc
            self.pid = child.pid
        deadline = time.monotonic() + (45 if child else 7)
        with self._admin_client() as client:
            initiated = False
            while time.monotonic() < deadline:
                if child and child.poll() is not None:
                    raise StorageError(f"MongoDB đã dừng. Xem nhật ký {self.folder}.log.")
                try:
                    hello = client.admin.command("hello")
                    self.check_local(client.admin)
                    if child and client.admin.command("serverStatus")["pid"] != child.pid:
                        raise StorageError("Cổng MongoDB vừa được tiến trình khác sử dụng.")
                    if hello.get("isreplicaset") and not hello.get("setName") and child and not initiated:
                        client.admin.command({"replSetInitiate": {
                            "_id": "examrs", "members": [{"_id": 0, "host": f"localhost:{self.port}"}]
                        }})
                        initiated = True
                    if hello.get("setName") == "examrs" and hello.get("isWritablePrimary"):
                        if child:
                            self.marker.write_text(str(self.pid), encoding="ascii")
                        return
                except AutoReconnect:
                    pass
                time.sleep(0.25)
        raise StorageError(f"MongoDB chưa sẵn sàng. Kiểm tra cổng {self.port} và replica set examrs.")

    def close(self, pid):
        # Never stop an external MongoDB or the legacy launcher's process, even on PID reuse.
        if self.external or not isinstance(pid, int) or pid <= 0:
            return
        if pid != self.pid:
            if not self.marker.is_file() or self.marker.read_text(encoding="ascii") != str(pid):
                return
        with self._admin_client() as client:
            try:
                if client.admin.command("serverStatus")["pid"] != pid:
                    return
                self.check_local(client.admin)
                client.admin.command({"shutdown": 1, "force": True, "timeoutSecs": 2})
            except AutoReconnect:
                # A successful shutdown closes the socket before it can return a reply.
                pass
        deadline = time.monotonic() + 9
        while self._running():
            if time.monotonic() > deadline:
                raise StorageError("MongoDB chưa dừng xong, vui lòng chờ rồi mở lại ExamDesk.")
            time.sleep(0.15)
        if self.marker.is_file() and self.marker.read_text(encoding="ascii") == str(pid):
            self.marker.unlink()
