"""One ExamDesk batch per process: UTF-8 JSON on stdin, one event per stdout line."""

from concurrent.futures import ThreadPoolExecutor, as_completed
from itertools import product
import json
from pathlib import Path
import sys
import traceback
from typing import Annotated

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / part / "src") for part in (
    "packages/exam-core", "packages/rl-policy", "apps/scheduler-ai",
)]


def emit(kind, message, **values):
    print(json.dumps(dict(type=kind, message=message, **values),
                     ensure_ascii=False, allow_nan=False, separators=(",", ":")), flush=True)


try:
    from pydantic import Field, ValidationError

    from exam_core import ALGORITHMS, validate_snapshot
    from rl_policy import model_status
    # These are the shared Pydantic types and application function only.
    # No ASGI app, router or HTTP client is imported by the desktop worker.
    from scheduler_ai.api.schemas import Code, Payload, Snapshot, SolveRequest, Weight
    from scheduler_ai.application.solve_run import solve_run
except ImportError:
    if __name__ != "__main__":
        raise
    emit("error", "Không tải được bộ giải. Kiểm tra Python, NumPy và Pydantic 2.")
    traceback.print_exc()
    sys.exit(1)


class Config(Payload):
    algorithms: list[str] = Field(default=["DSATUR", "WP"], min_length=1, max_length=9)
    seeds: list[Annotated[int, Field(ge=0, le=2147483647)]] = Field(
        default=[17, 31], min_length=1, max_length=240
    )
    limitMs: int = Field(default=20000, ge=100, le=60000)
    enableRl: bool = False
    maxRlSteps: int = Field(default=40, ge=1, le=100)
    weights: list[Weight] | None = Field(default=None, min_length=4, max_length=4)
    roomIds: list[Code] | None = None


class Batch(Payload):
    snapshot: Snapshot
    config: Config = Field(default_factory=Config)


class InputError(Exception):
    def __init__(self, message, **location):
        super().__init__(message)
        self.location = location


def location_of(snapshot, issue):
    code = issue["code"]
    fields = {
        "UNKNOWN_CONFLICT": "conflictIds", "SELF_CONFLICT": "conflictIds", "DUPLICATE_CONFLICT": "conflictIds",
        "INVALID_DURATION": "durationMinutes", "NO_DURATION_SLOT": "durationMinutes",
        "INVALID_ENROLLED": "enrolled", "NO_ENROLLMENTS": "enrolled", "NO_CAPACITY": "enrolled",
        "DUPLICATE_REGISTRATION": "studentIds", "ENROLLMENT_MISMATCH": "studentIds",
    }
    ids = set(issue.get("courseIds", []))
    for index, course in enumerate(snapshot.courses, 1):
        if course.courseId in ids:
            return dict(source="grid", line=index, field=fields.get(code, "allowedSlotIds"), code=code)
    return {"code": code}


def validate(batch):
    config, snapshot = batch.config, batch.snapshot
    if any(name not in ALGORITHMS for name in config.algorithms):
        raise InputError("Thuật toán không có trong bộ giải. Hãy chọn lại trong Nâng cao.")
    if len(set(config.algorithms)) != len(config.algorithms):
        raise InputError("Mỗi thuật toán chỉ được chọn một lần.")
    if len(set(config.seeds)) != len(config.seeds):
        raise InputError("Các giá trị khởi tạo phải khác nhau.")
    if len(config.seeds) * len(config.algorithms) > 240:
        raise InputError("Mỗi đợt tối đa 240 lượt. Hãy bớt thuật toán hoặc giá trị khởi tạo.")
    if config.weights is not None:
        snapshot.weights = config.weights
    if config.roomIds:
        selected = set(config.roomIds)
        if not selected <= {r.roomId for r in snapshot.rooms}:
            raise InputError("Không tìm thấy phòng đã chọn trong dữ liệu lần chạy. Hãy chọn lại phòng.")
        snapshot.rooms = [room for room in snapshot.rooms if room.roomId in selected]
    if not snapshot.courses or not snapshot.rooms or not snapshot.slots:
        raise InputError("Cần ít nhất một môn, một phòng và một ca thi.")
    checked = validate_snapshot(snapshot.model_dump(exclude_none=True))
    if not checked["valid"]:
        issue = checked["violations"][0]
        context = []
        if issue.get("courseIds"):
            context.append("môn " + ", ".join(issue["courseIds"][:4]))
        if issue.get("slotId"):
            context.append("ca " + issue["slotId"])
        if issue.get("roomId"):
            context.append("phòng " + issue["roomId"])
        hints = {
            "NO_CAPACITY": "Kiểm tra sức chứa, loại phòng và số giám thị.",
            "SHARED_FIXED_SLOT": "Cho phép một trong hai môn chuyển ca.",
            "SLOT_CAPACITY": "Mở thêm phòng hoặc cho phép đổi ca.",
            "INSUFFICIENT_RESOURCES": "Hãy thêm ca hoặc mở thêm phòng.",
            "CLIQUE_CONFLICT": "Cho phép nhóm môn thi ở nhiều ca hơn.",
        }
        text = issue["message"]
        if context:
            text = text.rstrip(".") + " (" + ", ".join(context) + ")."
        raise InputError((text + " " + hints.get(issue["code"], "")).strip(),
                         **location_of(snapshot, issue))


def run_one(request):
    try:
        result = solve_run(request)
    except Exception:
        traceback.print_exc()
        return dict(algorithm=request.algorithm, seed=request.seed, status="FAILED", reason="SOLVER_ERROR")
    # Do not duplicate the whole schedule and RL trace in every history entry.
    return {k: result[k] for k in (
        "algorithm", "seed", "status", "reason", "elapsedMs", "optimization",
        "baselinePenalty", "finalPenalty", "schedule", "slotsUsed", "modelVersion", "rlSteps",
    ) if k in result}


def summary(runs):
    successes = sum(r["status"] == "SUCCEEDED" for r in runs)
    if successes:
        return f"{successes}/{len(runs)} lượt tìm được lịch hợp lệ."
    reasons = {r["reason"] for r in runs}
    if "INFEASIBLE" in reasons:
        return "Không có lịch thỏa mọi điều kiện. Hãy thêm ca hoặc nới giới hạn phòng."
    if "DEADLINE_EXCEEDED" in reasons:
        return "Hết thời gian trước khi tìm được lịch. Thử tăng thời gian trong Nâng cao."
    if reasons == {"EXACT_SIZE_LIMIT"}:
        return "EXACT chỉ hỗ trợ tối đa 16 môn. Hãy chọn DSATUR hoặc WP."
    if "SOLVER_ERROR" in reasons:
        return "Bộ giải gặp lỗi. Hãy kiểm tra dữ liệu và thử thuật toán khác."
    return "Chưa tìm được lịch hợp lệ. Thử thêm ca, mở thêm phòng hoặc đổi thuật toán."


def rank(run):
    return (run["status"] != "SUCCEEDED", run.get("slotsUsed", float("inf")),
            run.get("finalPenalty", float("inf")), run.get("elapsedMs", float("inf")),
            run["algorithm"], run["seed"])


def process(batch):
    config = batch.config
    pairs = list(product(config.algorithms, config.seeds))
    total = len(pairs)
    emit("progress", "Đang kiểm tra môn, ca và phòng thi…", finished=0, total=total)
    validate(batch)
    model = model_status() if config.enableRl else {}
    emit("progress", "Đang xếp lịch thi…", finished=0, total=total)
    runs = []
    # Keep all work in this process so cancellation cannot orphan a solver.
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = []
        for index, (algorithm, seed) in enumerate(pairs, start=1):
            request = SolveRequest(
                snapshot=batch.snapshot, algorithm=algorithm, seed=seed, runId=str(index),
                limitMs=config.limitMs, enableRl=config.enableRl, maxRlSteps=config.maxRlSteps,
                modelVersion=model.get("version"), modelHash=model.get("sha256"),
            )
            jobs.append(pool.submit(run_one, request))
        for job in as_completed(jobs):
            run = job.result()
            runs.append(run)
            emit("progress", f"{run['algorithm']} · Đã xử lý {len(runs)}/{total} lượt.",
                 finished=len(runs), total=total)
    emit("result", summary(runs), runs=sorted(runs, key=rank))


def parse(data):
    # Empty optional cells become "" in the grid and null in older catalogs.
    snapshot = data.get("snapshot") if isinstance(data, dict) else None
    courses = snapshot.get("courses") if isinstance(snapshot, dict) else None
    if isinstance(courses, list):
        for course in courses:
            if isinstance(course, dict) and course.get("lecturer") == "":
                course["lecturer"] = None
    return Batch.model_validate(data)


def main():
    detail = {}
    try:
        data = json.loads(sys.stdin.buffer.read().decode("utf-8-sig"))
        process(parse(data))
        return 0
    except (UnicodeError, json.JSONDecodeError):
        message = "Không đọc được dữ liệu xếp lịch. Cần JSON mã hóa UTF-8."
    except ValidationError as error:
        location = error.errors(include_input=False)[0]["loc"]
        fields = {"courses": "Môn thi", "rooms": "Phòng thi", "slots": "Ca thi",
                  "enrollments": "Đăng ký", "algorithms": "Thuật toán", "seeds": "Giá trị khởi tạo",
                  "limitMs": "Thời gian tối đa", "maxRlSteps": "Số bước RL", "weights": "Trọng số"}
        label = fields.get(location[1], "Dữ liệu") if len(location) >= 2 else "Dữ liệu"
        if len(location) >= 3 and isinstance(location[2], int):
            label += f" ở dòng {location[2] + 1}"
            if location[:2] == ("snapshot", "courses"):
                detail = dict(source="grid", line=location[2] + 1, code="INVALID_COURSE",
                              field=location[3] if len(location) > 3 else "courseId")
        message = label + " không hợp lệ. Vui lòng kiểm tra lại."
    except InputError as error:
        message, detail = str(error), error.location
    except TimeoutError:
        message = "Kiểm tra dữ liệu quá lâu. Hãy giảm số môn hoặc số ràng buộc."
    except Exception:
        traceback.print_exc()
        message = "Không thể xử lý đợt thi. Hãy kiểm tra dữ liệu và thử lại."
    emit("error", message, **detail)
    return 1


if __name__ == "__main__":
    sys.exit(main())
