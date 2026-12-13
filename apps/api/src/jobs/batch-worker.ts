import { Injectable, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { Database, Session } from '../database/mongo'
import { Batch, Run } from '../domain'
import { Fault } from '../common/http'
import { SolverClient } from '../integrations/scheduler-ai/client'
import { outcome } from '../modules/runs/verify'

const ttl = 12000
const extension = [{ $set: { leaseExpiresAt: { $add: ['$$NOW', ttl] } } }]
const owned = (r: Run) => ({
  _id: r._id,
  status: 'RUNNING' as const,
  attemptToken: r.attemptToken,
  $expr: { $gt: ['$leaseExpiresAt', '$$NOW'] },
})
@Injectable()
export class Worker implements OnApplicationBootstrap, OnModuleDestroy {
  private timer?: NodeJS.Timeout
  private checking = false
  private inFlight = new Map<string, AbortController>()
  private parallel = Math.max(1, Math.min(Number(process.env.WORKER_CONCURRENCY) || 2, 8))
  private shutdown = false
  private lastScan = 0
  constructor(
    private store: Database,
    private solver: SolverClient,
  ) {}
  onApplicationBootstrap() {
    if (process.env.WORKER_DISABLED === '1') return
    this.timer = setInterval(() => this.tick(), 260)
    void this.tick()
  }
  onModuleDestroy() {
    this.shutdown = true
    clearInterval(this.timer)
    for (const controller of this.inFlight.values()) controller.abort()
  }
  private async tick() {
    if (this.checking || this.shutdown) return
    this.checking = true
    try {
      if (Date.now() - this.lastScan > 900) {
        await this.reconcile()
        this.lastScan = Date.now()
      }
      while (this.inFlight.size < this.parallel && !this.shutdown) {
        const next = await this.store.runs.findOne(
          { status: 'PENDING' },
          { projection: { _id: 1, batchId: 1 } },
        )
        if (!next) break
        const job = await this.claim(next)
        if (!job) break
        const ctrl = new AbortController()
        this.inFlight.set(job.run._id, ctrl)
        void this.execute(job.run, job.batch, ctrl)
          .catch((err) => console.error('worker', job.run._id, err.name))
          .finally(() => {
            this.inFlight.delete(job.run._id)
            void this.tick()
          })
      }
    } catch (err) {
      console.error('worker tick', (err as Error).message.slice(0, 100))
    } finally {
      this.checking = false
    }
  }
  private claim(next: Run) {
    return this.store.transaction(async (session) => {
      const batch = await this.store.batches.findOneAndUpdate(
        { _id: next.batchId, status: 'RUNNING' },
        { $inc: { revision: 1 } },
        { session, returnDocument: 'after' },
      )
      if (!batch) return null
      const run = await this.store.runs.findOneAndUpdate(
        { _id: next._id, status: 'PENDING' },
        [
          {
            $set: {
              attemptToken: randomUUID(),
              status: 'RUNNING',
              startedAt: '$$NOW',
              leaseExpiresAt: { $add: ['$$NOW', ttl] },
            },
          },
        ],
        { session, returnDocument: 'after' },
      )
      return run ? { run, batch } : null
    })
  }
  private async extend(run: Run) {
    return this.store.transaction(async (session) => {
      const batch = await this.store.batches.updateOne(
        { _id: run.batchId, status: 'RUNNING' },
        { $inc: { revision: 1 } },
        { session },
      )
      return (
        !!batch.matchedCount &&
        (await this.store.runs.updateOne(owned(run), extension, { session })).matchedCount === 1
      )
    })
  }
  private async execute(run: Run, batch: Batch, ctrl: AbortController) {
    const timer = setInterval(() => {
      void this.extend(run)
        .then((ok) => {
          if (!ok) ctrl.abort()
        })
        .catch(() => ctrl.abort())
    }, ttl / 3)
    try {
      const doc = await this.store.snapshots.findOne({ _id: batch.snapshotId })
      if (!doc) throw Error('MISSING_SNAPSHOT')
      const raw = await this.solver.solve(doc.snapshot, batch, run, ctrl.signal)
      const result = outcome(doc.snapshot, batch, run, raw)
      if (!ctrl.signal.aborted) await this.finish(run, result, false)
    } catch (err) {
      if (!ctrl.signal.aborted) {
        const status = err instanceof Fault && err.status === 504 ? 'TIMEOUT' : 'FAILED'
        const reason =
          status === 'TIMEOUT'
            ? 'DEADLINE_EXCEEDED'
            : err instanceof Fault && err.status === 503
              ? 'SOLVER_UNAVAILABLE'
              : 'INVALID_UPSTREAM_RESPONSE'
        await this.finish(
          run,
          { status, reason, elapsedMs: Math.max(0, Date.now() - (run.startedAt?.getTime() ?? Date.now())) },
          false,
        )
      }
    } finally {
      clearInterval(timer)
    }
  }
  private async unlock(b: Batch, session: Session) {
    await this.store.semesters.updateOne(
      { semesterId: b.semesterId, activeBatchId: b._id },
      { $set: { activeBatchId: null } },
      { session },
    )
  }
  // Both cancellation and completion write the batch row in the same transaction as its runs.
  private finish(run: Run, result: Partial<Run>, expired: boolean) {
    return this.store.transaction(async (session) => {
      const batch = await this.store.batches.findOne({ _id: run.batchId, status: 'RUNNING' }, { session })
      if (!batch) return
      const filter = expired ? { ...owned(run), $expr: { $lte: ['$leaseExpiresAt', '$$NOW'] } } : owned(run)
      const saved = await this.store.runs.updateOne(
        filter,
        { $set: { ...result, finishedAt: new Date() }, $unset: { leaseExpiresAt: '', attemptToken: '' } },
        { session },
      )
      if (!saved.matchedCount) return
      const last = batch.runsFinished + 1 === batch.runsTotal
      const success = Number(result.status === 'SUCCEEDED')
      const terminal: Partial<Batch> = last
        ? { status: batch.succeeded + success ? 'COMPLETED' : 'FAILED', finishedAt: new Date() }
        : {}
      await this.store.batches.updateOne(
        { _id: batch._id, status: 'RUNNING' },
        { $inc: { runsFinished: 1, succeeded: success, revision: 1 }, $set: terminal },
        { session },
      )
      if (last) await this.unlock(batch, session)
    })
  }
  async reconcile() {
    const cancel = await this.store.batches.find({ status: 'CANCEL_REQUESTED' }).limit(20).toArray()
    for (const b of cancel) {
      const stopped = await this.store.transaction(async (session) => {
        const closed = await this.store.batches.updateOne(
          { _id: b._id, status: 'CANCEL_REQUESTED' },
          { $set: { status: 'CANCELLED', finishedAt: new Date(), runsFinished: b.runsTotal } },
          { session },
        )
        if (!closed.matchedCount) return []
        const pending = { batchId: b._id, status: { $in: ['PENDING', 'RUNNING'] as Run['status'][] } }
        const ids = await this.store.runs.find(pending, { session, projection: { _id: 1 } }).toArray()
        await this.store.runs.updateMany(
          pending,
          {
            $set: { status: 'CANCELLED', reason: 'USER_CANCELLED', finishedAt: new Date() },
            $unset: { attemptToken: '', leaseExpiresAt: '' },
          },
          { session },
        )
        await this.unlock(b, session)
        return ids
      })
      for (const r of stopped) this.inFlight.get(r._id)?.abort()
    }
    const expired = await this.store.runs
      .find({ status: 'RUNNING', $expr: { $lte: ['$leaseExpiresAt', '$$NOW'] } })
      .limit(30)
      .toArray()
    for (const r of expired) await this.finish(r, { status: 'INTERRUPTED', reason: 'LEASE_EXPIRED' }, true)
  }
}
