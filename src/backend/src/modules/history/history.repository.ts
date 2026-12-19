import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import type { Connection, ClientSession } from "mongoose";
import { MongoStore } from "../../infrastructure/database/mongo.service";
import { models } from "./history.schema";
import type { Save, HistoryEntry, Batch } from "../../../../shared/contracts";
import { MAX_RUNS } from "../../../../shared/contracts";

function id(value: string) {
  if (!value?.trim() || value.length > 160 || value.includes(":"))
    throw new BadRequestException("Mã dữ liệu không hợp lệ.");
  return value;
}
function keys(rid: string, count: number) {
  if (!Number.isInteger(count) || count < 0 || count > MAX_RUNS)
    throw new ConflictException("Số lượt không hợp lệ.");
  return Array.from({ length: count }, (_, i) => rid + ":" + i);
}
export function digest(payload: Save) {
  const json = JSON.stringify(
    [payload.catalog, payload.config, payload.runs, payload.status],
    (_, v) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, v[k]]),
          )
        : v,
  );
  return createHash("sha256").update(json).digest("hex");
}
@Injectable()
export class HistoryRepository {
  constructor(private readonly mongo: MongoStore) {}
  private async transaction<T>(
    fn: (db: Connection, session: ClientSession) => Promise<T>,
  ) {
    const db = await this.mongo.connect();
    return db.transaction((session) => fn(db, session), {
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
      maxCommitTimeMS: 8000,
    });
  }
  async list() {
    const db = await this.mongo.connect();
    const count = (key: string) => ({
      $cond: [{ $isArray: key }, { $size: key }, null],
    });
    const items = await models(db).history.aggregate<HistoryEntry>([
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $project: {
          createdAt: 1,
          status: 1,
          runsTotal: 1,
          succeeded: 1,
          id: "$_id",
          _id: 0,
          courseCount: count("$catalog.courses"),
          slotCount: count("$catalog.slots"),
        },
      },
    ]);
    return { items };
  }
  async save(payload: Save) {
    const rid = id(payload.id);
    const { catalog, config, runs, status } = payload;
    if (
      ![
        catalog.courses,
        catalog.slots,
        catalog.rooms,
        catalog.enrollments,
      ].every(Array.isArray) ||
      runs.length > MAX_RUNS ||
      runs.some(
        (r) =>
          !["SUCCEEDED", "FAILED", "TIMEOUT", "SKIPPED"].includes(r.status),
      )
    )
      throw new BadRequestException("Gói lưu không hợp lệ.");
    const hash = digest(payload);
    await this.transaction(async (db, session) => {
      const repo = models(db);
      const old = await repo.history
        .findById(rid, "digest runsTotal", { session })
        .lean();
      if (old) {
        if (old.digest !== hash)
          throw new ConflictException("Mã đợt đã dùng cho dữ liệu khác.");
        await this.checkedRuns(db, session, rid, old.runsTotal);
        return;
      }
      await repo.history.create(
        [
          {
            _id: rid,
            createdAt: new Date(),
            catalog,
            config,
            status,
            runsTotal: runs.length,
            succeeded: runs.filter((r) => r.status === "SUCCEEDED").length,
            digest: hash,
          },
        ],
        { session },
      );
      if (runs.length)
        await repo.runs.insertMany(
          runs.map((run, ordinal) => ({
            ...run,
            _id: rid + ":" + ordinal,
            batchId: rid,
            ordinal,
          })),
          { session },
        );
    });
  }
  // Some early runs only have a composite _id. Never accept a mismatched owner or ordinal.
  private async checkedRuns(
    db: Connection,
    session: ClientSession,
    rid: string,
    count: number,
    details = false,
  ) {
    const ids = keys(rid, count);
    const rows = await models(db)
      .runs.find(
        { $or: [{ batchId: rid }, { _id: { $in: ids } }] },
        details ? null : { _id: 1, batchId: 1, ordinal: 1 },
        { session },
      )
      .sort({ ordinal: 1 })
      .lean();
    if (
      rows.length !== count ||
      rows.some(
        (row, i) =>
          row._id !== ids[i] ||
          row.ordinal !== i ||
          (row.batchId !== undefined && row.batchId !== rid),
      )
    )
      throw new ConflictException(
        "Lịch sử thiếu lượt chạy hoặc sai mã đợt, thứ tự lượt.",
      );
    return rows;
  }
  load(recordId: string): Promise<Batch> {
    const rid = id(recordId);
    return this.transaction(async (db, session) => {
      const batch = await models(db)
        .history.findById(rid, null, { session })
        .lean();
      if (!batch) throw new NotFoundException("Không tìm thấy lịch.");
      const rows = await this.checkedRuns(
        db,
        session,
        rid,
        batch.runsTotal,
        true,
      );
      const runs = rows.map(
        ({ _id, batchId: _batchId, ordinal: _ordinal, ...run }) => run,
      );
      return {
        catalog: batch.catalog,
        config: batch.config,
        status: batch.status,
        runs,
      };
    });
  }
  remove(recordId: string) {
    const rid = id(recordId);
    return this.transaction(async (db, session) => {
      const repo = models(db);
      const row = await repo.history
        .findById(rid, "runsTotal", { session })
        .lean();
      if (!row) throw new NotFoundException("Không tìm thấy đợt thi.");
      await this.checkedRuns(db, session, rid, row.runsTotal);
      const removed = await repo.runs.deleteMany(
        { _id: { $in: keys(rid, row.runsTotal) } },
        { session },
      );
      if (removed.deletedCount !== row.runsTotal)
        throw new ConflictException("Thiếu lượt chạy. Đã hủy thao tác xóa.");
      await repo.history.deleteOne({ _id: rid }, { session });
      return { ok: true };
    });
  }
}
