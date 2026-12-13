import { Injectable } from '@nestjs/common'
import { mongo } from 'mongoose'
import { z } from 'zod'
import { Database, hash, makeId, Session } from '../../database/mongo'
import { Batch, Config, historyQuery, lecturerKey, Run, Snapshot } from '../../domain'
import { busy, changed, problem } from '../../common/http'
import { CatalogRepository } from '../catalog/catalog.repository'
import { SolverClient } from '../../integrations/scheduler-ai/client'

const mismatch = () => problem(409, 'IDEMPOTENCY_CONFLICT', 'Khóa yêu cầu đã dùng cho một cấu hình khác.')
const ack = (b: Batch) => ({ batchId: b._id, status: b.status, runsTotal: b.runsTotal })
const row = (r: Run) => ({
  runId: r._id,
  algorithm: r.algorithm,
  seed: r.seed,
  status: r.status,
  reason: r.reason,
  slotsUsed: r.slotsUsed,
  baselinePenalty: r.baselinePenalty,
  finalPenalty: r.finalPenalty,
  elapsedMs: r.elapsedMs,
  optimization: r.optimization,
  modelVersion: r.modelVersion,
})
export function order(a: Run, b: Run) {
  return (
    Number(b.status === 'SUCCEEDED') - Number(a.status === 'SUCCEEDED') ||
    (a.slotsUsed ?? Infinity) - (b.slotsUsed ?? Infinity) ||
    (a.finalPenalty ?? Infinity) - (b.finalPenalty ?? Infinity) ||
    (a.elapsedMs ?? Infinity) - (b.elapsedMs ?? Infinity) ||
    a._id.localeCompare(b._id)
  )
}
@Injectable()
export class BatchService {
  constructor(
    private store: Database,
    private catalog: CatalogRepository,
    private solver: SolverClient,
  ) {}
  async get(id: string, session?: Session) {
    const b = await this.store.batches.findOne({ _id: id }, { session })
    if (!b) problem(404, 'BATCH_NOT_FOUND', 'Không tìm thấy đợt thi.')
    return b
  }
  async start(config: Config, key: string) {
    const { semesterId, catalogVersion, algorithms, seeds } = config
    if (!key || !/^[-a-zA-Z0-9_.:]{1,160}$/.test(key))
      problem(400, 'VALIDATION_ERROR', 'Cần khóa Idempotency-Key hợp lệ.', { field: 'Idempotency-Key' })
    const commandHash = hash(config)
    const replay = async () => {
      const previous = await this.store.batches.findOne({ semesterId, key })
      if (previous && previous.commandHash !== commandHash) mismatch()
      return previous ? ack(previous) : null
    }
    const found = await replay()
    if (found) return found
    try {
      const sem = await this.catalog.semester(semesterId)
      if (sem.activeBatchId) busy()
      const snapshot = await this.catalog.snapshot(config)
      const snapshotId = hash(snapshot)
      if (mongo.BSON.calculateObjectSize({ snapshot }) > 16 * 1024 * 1024 - 1024)
        problem(413, 'PAYLOAD_TOO_LARGE', 'Bản chụp vượt giới hạn lưu trữ.')
      const [, model] = await Promise.all([
        this.solver.preflight(snapshot),
        this.solver.status().catch(() => null),
      ])
      const useModel = config.enableRl && model?.ready
      const _id = makeId()
      const batch: Batch = {
        _id,
        semesterId,
        key,
        commandHash,
        snapshotId,
        config,
        status: 'INITIALIZING',
        createdAt: new Date(),
        runsTotal: algorithms.length * seeds.length,
        runsFinished: 0,
        succeeded: 0,
        revision: 0,
        modelVersion: useModel ? model.version : null,
        modelHash: useModel ? model.sha256 : null,
      }
      const runs: Run[] = algorithms.flatMap((algorithm) =>
        seeds.map((seed) => ({ _id: makeId(), batchId: _id, algorithm, seed, status: 'PENDING' as const })),
      )
      return await this.store.transaction(async (session) => {
        const prev = await this.store.batches.findOne({ semesterId, key }, { session })
        if (prev) {
          if (prev.commandHash !== commandHash) mismatch()
          return ack(prev)
        }
        const locked = await this.store.semesters.updateOne(
          { semesterId, activeBatchId: null, catalogVersion },
          { $set: { activeBatchId: _id } },
          { session },
        )
        if (!locked.matchedCount) {
          if ((await this.catalog.semester(semesterId, session)).catalogVersion !== catalogVersion)
            changed()
          busy()
        }
        await this.store.snapshots.updateOne(
          { _id: snapshotId },
          { $setOnInsert: { snapshot } },
          { upsert: true, session },
        )
        if (batch.modelVersion && batch.modelHash)
          await this.store.models.updateOne(
            { _id: batch.modelVersion },
            { $set: { sha256: batch.modelHash, seenAt: new Date() } },
            { session, upsert: true },
          )
        await this.store.batches.insertOne(batch, { session })
        const written = await this.store.runs.insertMany(runs, { session })
        if (written.insertedCount !== batch.runsTotal) throw Error('Thiếu lượt khi tạo đợt')
        await this.store.batches.updateOne({ _id }, { $set: { status: 'RUNNING' } }, { session })
        return ack({ ...batch, status: 'RUNNING' })
      })
    } catch (err) {
      const previous = await replay()
      if (previous) return previous
      throw err
    }
  }
  private present(b: Batch) {
    return {
      batchId: b._id,
      status: b.status,
      semesterId: b.semesterId,
      createdAt: b.createdAt,
      finishedAt: b.finishedAt,
      runsTotal: b.runsTotal,
      runsFinished: b.runsFinished,
      progress: Math.floor((b.runsFinished * 100) / b.runsTotal),
      succeeded: b.succeeded,
      config: b.config,
      modelVersion: b.modelVersion,
    }
  }
  async summary(id: string) {
    return this.store.transaction(async (session) => {
      const batch = await this.get(id, session)
      const runs = await this.store.runs
        .find(
          { batchId: id },
          { session, projection: { schedule: 0, baselineSchedule: 0, attemptToken: 0 } },
        )
        .toArray()
      return { ...this.present(batch), runs: runs.sort(order).map(row) }
    })
  }
  async list(q: z.infer<typeof historyQuery>) {
    let filter: mongo.Filter<Batch> = { semesterId: q.semesterId }
    if (q.cursor) {
      const cursor = Buffer.from(q.cursor, 'base64url').toString().split('|')
      if (
        cursor.length !== 3 ||
        cursor[0] !== q.semesterId ||
        !/^\d{13}$/.test(cursor[1]) ||
        !/^[a-f0-9]{24}$/.test(cursor[2])
      )
        problem(400, 'VALIDATION_ERROR', 'Con trỏ trang không hợp lệ.', { field: 'cursor' })
      const d = new Date(+cursor[1])
      filter.$or = [{ createdAt: { $lt: d } }, { createdAt: d, _id: { $lt: cursor[2] } }]
    }
    const rows = await this.store.batches
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(q.limit + 1)
      .toArray()
    const last = rows[q.limit - 1]
    return {
      items: rows.slice(0, q.limit).map((b) => this.present(b)),
      nextCursor:
        rows.length > q.limit
          ? Buffer.from(q.semesterId + '|' + last.createdAt.getTime() + '|' + last._id).toString(
              'base64url',
            )
          : null,
    }
  }
  async cancel(id: string) {
    await this.store.transaction(async (session) => {
      const b = await this.get(id, session)
      if (b.status === 'CANCEL_REQUESTED' || b.status === 'CANCELLED') return
      if (b.status !== 'RUNNING') problem(409, 'BATCH_ALREADY_CLOSED', 'Đợt thi đã kết thúc.')
      await this.store.batches.updateOne(
        { _id: id, status: 'RUNNING' },
        { $set: { status: 'CANCEL_REQUESTED' }, $inc: { revision: 1 } },
        { session },
      )
    })
    return this.summary(id)
  }
  async remove(id: string) {
    return this.store.transaction(async (session) => {
      const b = await this.get(id, session)
      if (
        !b.finishedAt ||
        Date.now() - b.finishedAt.getTime() < Number(process.env.RETENTION_DAYS || 0) * 86400000
      )
        problem(409, 'BATCH_IN_USE', 'Đợt còn hoạt động hoặc chưa hết hạn lưu.')
      await this.store.runs.deleteMany({ batchId: id }, { session })
      await this.store.batches.deleteOne({ _id: id }, { session })
      if (!(await this.store.batches.findOne({ snapshotId: b.snapshotId }, { session })))
        await this.store.snapshots.deleteOne({ _id: b.snapshotId }, { session })
    })
  }
  async details(id: string) {
    const r = await this.store.runs.findOne({ _id: id })
    if (!r) problem(404, 'RUN_NOT_FOUND', 'Không tìm thấy lượt thi.')
    const b = await this.get(r.batchId)
    const doc = await this.store.snapshots.findOne({ _id: b.snapshotId })
    if (!doc) problem(404, 'BATCH_NOT_FOUND', 'Không tìm thấy bản chụp.')
    return { b, r, s: doc.snapshot }
  }
  async run(id: string) {
    const { b, r, s } = await this.details(id)
    const { enrollments, ...snapshot } = s
    const names = new Map(s.courses.map((c) => [c.courseId, c.name]))
    const times = new Map(s.slots.map((t) => [t.slotId, t.time]))
    const add = (schedule?: Run['schedule']) =>
      schedule?.map((c) => ({ ...c, courseName: names.get(c.courseId), time: times.get(c.slotId) }))
    return {
      ...row(r),
      batchId: r.batchId,
      semesterId: b.semesterId,
      schedule: add(r.schedule),
      baselineSchedule: add(r.baselineSchedule),
      snapshot,
    }
  }
  async neighbors(id: string, courseId: string) {
    const { s } = await this.details(id)
    const course = s.courses.find((c) => c.courseId === courseId)
    if (!course) problem(404, 'COURSE_NOT_FOUND', 'Không có môn này trong bản chụp.')
    const lecturer = lecturerKey(course.lecturer)
    const conflicts = new Set(course.conflictIds)
    const students = new Set(s.enrollments.filter((e) => e.courseId === courseId).map((e) => e.studentId))
    const counts = new Map<string, number>()
    for (const e of s.enrollments)
      if (students.has(e.studentId) && e.courseId !== courseId)
        counts.set(e.courseId, (counts.get(e.courseId) || 0) + 1)
    return {
      courseId,
      neighbors: s.courses.flatMap((c) => {
        if (c.courseId === courseId) return []
        const sharedStudents = counts.get(c.courseId) ?? 0
        const sameLecturer = lecturer && lecturerKey(c.lecturer) === lecturer
        const explicitConflict = conflicts.has(c.courseId) || c.conflictIds?.includes(courseId)
        if (!sharedStudents && !sameLecturer && !explicitConflict) return []
        return [
          {
            courseId: c.courseId,
            name: c.name,
            sharedStudents,
            ...(sameLecturer && { sameLecturer: true }),
            ...(explicitConflict && { explicitConflict: true }),
          },
        ]
      }),
    }
  }
}
