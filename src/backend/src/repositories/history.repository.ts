import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import type { Connection, ClientSession } from "mongoose";
import { MongoStore } from "../infra/mongo";
import { models } from "../schemas/history";
import type {
  Run,
  Save,
  Catalog,
  HistoryEntry,
  Batch,
  Config,
  Status,
} from "../../../shared/contracts";

import { MAX_RUNS } from "../../../shared/contracts";

const legacyPrefix = "legacy:";
function id(value: string) {
  if (!value?.trim() || value.length > 160)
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
function ordered(a: Run, b: Run) {
  return (
    Number(a.status !== "SUCCEEDED") - Number(b.status !== "SUCCEEDED") ||
    (a.slotsUsed ?? Infinity) - (b.slotsUsed ?? Infinity) ||
    (a.finalPenalty ?? Infinity) - (b.finalPenalty ?? Infinity) ||
    (a.elapsedMs ?? Infinity) - (b.elapsedMs ?? Infinity)
  );
}
const summary = {
  createdAt: 1,
  status: 1,
  semesterId: 1,
  runsTotal: 1,
  succeeded: 1,
};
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
    const rows = await models(db).history.aggregate<HistoryEntry>([
      {
        $project: {
          ...summary,
          id: "$_id",
          _id: 0,
          courseCount: count("$catalog.courses"),
          slotCount: count("$catalog.slots"),
        },
      },
    ]);
    const legacy = await db
      .collection("batches")
      .aggregate<HistoryEntry>([
        {
          $project: {
            ...summary,
            id: { $concat: [legacyPrefix, { $toString: "$_id" }] },
            _id: 0,
          },
        },
      ])
      .toArray();
    const items = rows
      .concat(legacy)
      .sort(
        (a, b) =>
          +new Date(b.createdAt) - +new Date(a.createdAt) ||
          b.id.localeCompare(a.id),
      );
    return { items };
  }
  async save(payload: Save) {
    const rid = id(payload.id);
    const { catalog, config, runs, status } = payload;
    if (
      rid.startsWith(legacyPrefix) ||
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
        .findById(rid, "digest", { session })
        .lean();
      if (old) {
        if (old.digest !== hash)
          throw new ConflictException("Mã đợt đã dùng cho dữ liệu khác.");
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
            ordinal,
          })),
          { session },
        );
    });
  }
  load(recordId: string): Promise<Batch> {
    const rid = id(recordId);
    return this.transaction(async (db, session) => {
      if (rid.startsWith(legacyPrefix))
        return this.legacy(db, session, rid.slice(legacyPrefix.length));
      const repo = models(db);
      const batch = await repo.history.findById(rid, null, { session }).lean();
      if (!batch) throw new NotFoundException("Không tìm thấy lịch.");
      const runs = await repo.runs
        .find(
          { _id: { $in: keys(rid, batch.runsTotal) } },
          { _id: 0, ordinal: 0 },
          { session },
        )
        .sort({ ordinal: 1 })
        .lean();
      if (runs.length !== batch.runsTotal)
        throw new ConflictException("Lịch sử thiếu lượt chạy.");
      return {
        catalog: batch.catalog,
        config: batch.config,
        status: batch.status,
        runs,
      };
    });
  }
  private async legacy(
    db: Connection,
    session: ClientSession,
    rid: string,
  ): Promise<Batch> {
    const batch = await db
      .db!.collection<{
        _id: string;
        snapshotId: string;
        semesterId: string;
        runsTotal: number;
        config: Config;
        status: Status;
      }>("batches")
      .findOne({ _id: rid }, { session });
    if (!batch) throw new NotFoundException("Không tìm thấy đợt thi cũ.");
    const doc = await db
      .db!.collection<{
        _id: string;
        snapshot: Catalog & { weights?: number[]; name?: string };
      }>("dataset_snapshots")
      .findOne({ _id: batch.snapshotId }, { session });
    if (!doc) throw new NotFoundException("Thiếu bản chụp dữ liệu.");
    delete doc.snapshot.weights;
    const semester = await db
      .collection("semesters")
      .findOne({ semesterId: batch.semesterId }, { session });
    doc.snapshot.name = semester?.name ?? batch.semesterId;
    const projection = {
      _id: 0,
      algorithm: 1,
      seed: 1,
      status: 1,
      reason: 1,
      elapsedMs: 1,
      optimization: 1,
      baselinePenalty: 1,
      finalPenalty: 1,
      schedule: 1,
      slotsUsed: 1,
      modelVersion: 1,
      rlSteps: 1,
    };
    const runs = await db
      .collection("solver_runs")
      .find<Run>({ batchId: rid }, { session, projection })
      .sort({ _id: 1 })
      .toArray();
    if (runs.length !== batch.runsTotal)
      throw new ConflictException("Lịch cũ thiếu lượt chạy.");
    return {
      catalog: doc.snapshot,
      config: batch.config,
      runs: runs.sort(ordered),
      status: batch.status,
    };
  }
  remove(recordId: string) {
    const rid = id(recordId);
    if (rid.startsWith(legacyPrefix))
      throw new BadRequestException("Lịch sử cũ chỉ cho phép xem.");
    return this.transaction(async (db, session) => {
      const repo = models(db);
      const row = await repo.history
        .findById(rid, "runsTotal", { session })
        .lean();
      if (!row) throw new NotFoundException("Không tìm thấy đợt thi.");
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
