"""Handle one ExamDesk JSON request. Legacy collections are read-only."""

from datetime import datetime, timezone
from hashlib import sha256
import json
import sys

from bson.errors import BSONError
from pymongo.errors import DocumentTooLarge, OperationFailure, PyMongoError
from pymongo.read_concern import ReadConcern
from pymongo.write_concern import WriteConcern

from src.backend.src.infra.storage_mongo import Database, StorageError


LEGACY = "legacy:"
SUMMARY = ("semesterId", "createdAt", "status", "runsTotal", "succeeded")
RUN_FIELDS = (
    "algorithm", "seed", "status", "reason", "elapsedMs", "optimization", "baselinePenalty",
    "finalPenalty", "schedule", "slotsUsed", "modelVersion", "rlSteps"
)


def semesters(db):
    rows = {r["semesterId"]: r for r in db.semesters.find({}, {"semesterId": 1, "name": 1, "_id": 0})}
    for row in rows.values():
        row["hasLegacy"] = True
    for draft in db.native_drafts.find({}, {"catalog.name": 1}):
        sid = draft["_id"]
        rows[sid] = {"semesterId": sid, "name": draft["catalog"]["name"], "hasLegacy": sid in rows}
    return [rows[sid] for sid in sorted(rows)]


def identifier(value):
    if not isinstance(value, str) or not value.strip() or len(value) > 160:
        raise StorageError("Mã dữ liệu không hợp lệ.")
    return value


def catalog(db, request, session):
    sid = identifier(request["semesterId"])
    if not request.get("legacy"):
        draft = db.native_drafts.find_one({"_id": sid}, session=session)
        if draft:
            return draft["catalog"]
    key = {"semesterId": sid}
    result = db.semesters.find_one(key, {"_id": 0, "activeBatchId": 0}, session=session)
    if not result:
        raise StorageError("Không tìm thấy học kỳ đã chọn.")
    for child, table, sort in (
        ("courses", db.courses, "courseId"),
        ("rooms", db.exam_rooms, "roomId"),
        ("enrollments", db.enrollments, "studentId"),
    ):
        result[child] = list(table.find(key, {"_id": 0, "semesterId": 0}, session=session).sort(sort, 1))
    return result


def history(db):
    result = []
    for table, prefix in ((db.batches, LEGACY), (db.native_history, "")):
        projection = {field: 1 for field in SUMMARY}
        if not prefix:
            # Return small summaries even for older snapshots. Never send the roster to the list.
            for field, key in (("courseCount", "$catalog.courses"), ("slotCount", "$catalog.slots")):
                projection[field] = {"$cond": [{"$isArray": key}, {"$size": key}, None]}
        for row in table.find({}, projection):
            row["id"] = prefix + str(row.pop("_id"))
            created = row["createdAt"].astimezone(timezone.utc)
            row["createdAt"] = created.isoformat(timespec="milliseconds").replace("+00:00", "Z")
            result.append(row)
    return sorted(result, key=lambda row: (row["createdAt"], row["id"]), reverse=True)


def run_order(run):
    def cost(key):
        return run[key] if run.get(key) is not None else float("inf")

    return (run["status"] != "SUCCEEDED", cost("slotsUsed"), cost("finalPenalty"),
            cost("elapsedMs"), run["_id"])


def load(db, record_id, session):
    legacy = record_id.startswith(LEGACY)
    rid = record_id.removeprefix(LEGACY)
    table = db.batches if legacy else db.native_history
    record = table.find_one({"_id": rid}, session=session)
    if not record:
        raise StorageError("Không tìm thấy lịch, vui lòng tải lại Lịch sử.")
    if legacy:
        doc = db.dataset_snapshots.find_one({"_id": record["snapshotId"]}, session=session)
        if not doc:
            raise StorageError("Thiếu bản chụp dữ liệu của đợt thi cũ.")
        source = doc["snapshot"]
        source.pop("weights", None)
        name = db.semesters.find_one({"semesterId": record["semesterId"]}, {"name": 1}, session=session)
        source["name"] = name["name"] if name else record["semesterId"]
        found = db.solver_runs.find({"batchId": rid}, {k: 1 for k in RUN_FIELDS}, session=session)
        runs = sorted(found, key=run_order)
    else:
        source = record["catalog"]
        keys = [f"{rid}:{n}" for n in range(record["runsTotal"])]
        found = db.native_runs.find({"_id": {"$in": keys}}, session=session)
        runs = sorted(found, key=lambda row: row["ordinal"])
    if len(runs) != record["runsTotal"]:
        raise StorageError("Lịch sử không có đủ các lượt của đợt thi này.")
    clean = [{k: r[k] for k in RUN_FIELDS if r.get(k) is not None} for r in runs]
    return {"catalog": source, "config": record["config"], "runs": clean, "status": record["status"]}


def draft(db, source, session):
    sid = identifier(source["semesterId"])
    if not isinstance(source.get("name"), str) or not source["name"].strip():
        raise StorageError("Cần nhập tên học kỳ.")
    if not all(isinstance(source.get(field), list) for field in ("slots", "courses", "enrollments", "rooms")):
        raise StorageError("Thiếu dữ liệu của học kỳ.")
    db.native_drafts.replace_one({"_id": sid}, {"catalog": source}, session=session, upsert=True)


def save(db, request, session):
    # Retries must not duplicate a batch or roll the user's newer draft back.
    rid = identifier(request["id"])
    source = request["catalog"]
    config, runs, status = request["config"], request["runs"], request["status"]
    if rid.startswith(LEGACY) or status not in ("COMPLETED", "CANCELLED", "FAILED"):
        raise StorageError("Mã hoặc trạng thái đợt thi không hợp lệ.")
    if not isinstance(source, dict) or not isinstance(config, dict):
        raise StorageError("Dữ liệu đầu vào hoặc cấu hình không hợp lệ.")
    if not isinstance(runs, list) or len(runs) > 240:
        raise StorageError("Mỗi đợt thi có tối đa 240 lượt.")
    if not all(isinstance(r, dict) and r.get("status") in ("SUCCEEDED", "SKIPPED", "TIMEOUT", "FAILED") for r in runs):
        raise StorageError("Trạng thái lượt chạy không hợp lệ.")
    payload = json.dumps([source, config, runs, status], sort_keys=True, ensure_ascii=False)
    digest = sha256(payload.encode("utf-8")).hexdigest()
    previous = db.native_history.find_one({"_id": rid}, {"digest": 1}, session=session)
    if previous:
        if digest != previous["digest"]:
            raise StorageError("Mã đợt thi đã được dùng cho kết quả khác.")
        return
    # Older clients also saved a reusable draft. A standalone run has no such key.
    legacy_fields = {}
    if "semesterId" in source:
        draft(db, source, session)
        legacy_fields["semesterId"] = source["semesterId"]
    elif not all(isinstance(source.get(k), list) for k in ("slots", "courses", "enrollments", "rooms")):
        raise StorageError("Thiếu dữ liệu đầu vào của lần chạy.")
    db.native_history.insert_one({
        "_id": rid, **legacy_fields, "createdAt": datetime.now(timezone.utc),
        "status": status, "catalog": source, "config": config, "runsTotal": len(runs),
        "succeeded": sum(r["status"] == "SUCCEEDED" for r in runs), "digest": digest
    }, session=session)
    if runs:
        # Keep each run in its own document, like the legacy solver_runs collection.
        db.native_runs.insert_many([
            {"_id": f"{rid}:{n}", "ordinal": n, **{k: run[k] for k in RUN_FIELDS if k in run}}
            for n, run in enumerate(runs)
        ], session=session)


def delete_history(db, record_id, session):
    rid = identifier(record_id)
    if rid.startswith(LEGACY):
        raise StorageError("Lịch sử cũ chỉ cho phép xem.")
    row = db.native_history.find_one({"_id": rid}, {"runsTotal": 1}, session=session)
    if not row:
        raise StorageError("Không tìm thấy đợt thi. Hãy tải lại Lịch sử.")
    keys = [f"{rid}:{n}" for n in range(row["runsTotal"])]
    if keys:
        result = db.native_runs.delete_many({"_id": {"$in": keys}}, session=session)
        if result.deleted_count != len(keys):
            raise StorageError("Đợt thi thiếu lượt chạy. Đã hủy thao tác xóa.")
    db.native_history.delete_one({"_id": rid}, session=session)


def transaction(db, request, session):
    action = request["action"]
    if action == "catalog":
        return {"catalog": catalog(db, request, session)}
    if action == "load":
        return load(db, identifier(request["id"]), session)
    if action == "delete":
        delete_history(db, request["id"], session)
    elif action == "draft":
        draft(db, request["catalog"], session)
    elif action == "save":
        save(db, request, session)
    else:
        raise StorageError("Thao tác dữ liệu không được hỗ trợ.")
    return {}


def handle(request):
    mongo = Database()
    action = request["action"]
    if action == "close":
        mongo.close(request["mongoPid"])
        return {}
    try:
        if action == "init":
            mongo.start()
        with mongo.connect() as client:
            # A URI with no database name uses the same fallback as Mongoose.
            db = client.get_default_database(default="test")
            if not mongo.external and action != "init":
                mongo.check_local(client.admin)
            if action == "init":
                if not client.admin.command("hello").get("setName"):
                    raise StorageError("MongoDB cần chạy dưới dạng replica set để lưu lịch an toàn.")
                if request.get("historyOnly"):
                    return {"mongoPid": mongo.pid}
                return {"mongoPid": mongo.pid, "semesters": semesters(db)}
            if action == "history":
                return {"items": history(db)}
            with client.start_session() as session:
                return session.with_transaction(
                    lambda s: transaction(db, request, s),
                    read_concern=ReadConcern("snapshot"), write_concern=WriteConcern(w="majority"),
                    max_commit_time_ms=8000,
                )
    except Exception:
        if mongo.pid:
            mongo.close(mongo.pid)
        raise


def main():
    try:
        request = json.load(sys.stdin.buffer)
        response = {"type": "result", **handle(request)}
        print(json.dumps(response, ensure_ascii=False, allow_nan=False))
        return
    except StorageError as exc:
        message = str(exc)
    except DocumentTooLarge:
        message = "Bản chụp dữ liệu hoặc một lịch vượt giới hạn 16 MiB của MongoDB."
    except OperationFailure:
        message = "MongoDB từ chối thao tác. Kiểm tra quyền đọc, ghi và cấu hình replica set."
    except (PyMongoError, OSError):
        message = "Không thể truy cập MongoDB. Kiểm tra MongoDB, cổng kết nối và thư mục dữ liệu."
    except (KeyError, TypeError, ValueError, OverflowError, BSONError):
        message = "Dữ liệu không đúng định dạng của ExamDesk."
    print(json.dumps({"type": "error", "message": message}, ensure_ascii=False))


if __name__ == "__main__":
    main()
