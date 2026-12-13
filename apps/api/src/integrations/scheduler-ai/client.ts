import { Injectable } from '@nestjs/common'
import { z } from 'zod'
import { Fault, problem } from '../../common/http'
import { Snapshot, Batch, Run } from '../../domain'
const health = z.object({
  ok: z.literal(true),
  model: z.object({
    ready: z.boolean(),
    version: z.string().nullable().optional(),
    sha256: z.string().nullable().optional(),
    reason: z.string().nullable().optional(),
  }),
})
const validation = z.object({
  valid: z.boolean(),
  violations: z.array(z.record(z.string(), z.unknown())).default([]),
})
@Injectable()
export class SolverClient {
  private url = (process.env.SCHEDULER_AI_INTERNAL_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
  private async call(path: string, ms: number, body?: unknown, signal?: AbortSignal) {
    const timer = AbortSignal.timeout(ms)
    try {
      const res = await fetch(this.url + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Token': process.env.INTERNAL_TOKEN || '',
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: signal ? AbortSignal.any([timer, signal]) : timer,
      })
      if (!res.ok)
        problem(
          res.status >= 500 ? 503 : 502,
          res.status >= 500 ? 'VALIDATOR_UNAVAILABLE' : 'INVALID_UPSTREAM_RESPONSE',
          'Dịch vụ xếp lịch không thể xử lý yêu cầu.',
        )
      return await res.json()
    } catch (e) {
      if (e instanceof Fault) throw e
      if (timer.aborted) problem(504, 'REQUEST_TIMEOUT', 'Dịch vụ xếp lịch quá thời gian chờ.')
      if (e instanceof SyntaxError)
        problem(502, 'INVALID_UPSTREAM_RESPONSE', 'Phản hồi của bộ giải không đúng định dạng.')
      problem(503, 'VALIDATOR_UNAVAILABLE', 'Không kết nối được dịch vụ xếp lịch.')
    }
  }
  async status() {
    const r = health.safeParse(await this.call('/health', 2000))
    if (!r.success) problem(502, 'INVALID_UPSTREAM_RESPONSE', 'Không đọc được thông tin mô hình.')
    return { ...r.data.model, version: r.data.model.version ?? null, sha256: r.data.model.sha256 ?? null }
  }
  async preflight(snapshot: Snapshot) {
    const r = validation.safeParse(await this.call('/internal/v1/snapshots/validate', 12000, { snapshot }))
    if (!r.success) problem(502, 'INVALID_UPSTREAM_RESPONSE', 'Bộ giải trả sai định dạng tiền kiểm.')
    if (!r.data.valid) {
      const first = r.data.violations[0]
      problem(
        422,
        'SNAPSHOT_INFEASIBLE',
        String(first?.message || 'Chưa thể xếp lịch với các ràng buộc này.'),
        { ...first, violations: r.data.violations.slice(0, 40) },
      )
    }
  }
  solve(snapshot: Snapshot, b: Batch, r: Run, signal: AbortSignal) {
    const { limitMs, enableRl, maxRlSteps } = b.config
    const deadline = Math.min(Number(process.env.SCHEDULER_AI_TIMEOUT_MS || 75000), limitMs + 4000)
    return this.call(
      '/internal/v1/schedules/solve-run',
      deadline,
      {
        snapshot,
        runId: r._id,
        algorithm: r.algorithm,
        seed: r.seed,
        limitMs,
        enableRl,
        maxRlSteps,
        modelVersion: b.modelVersion,
        modelHash: b.modelHash,
      },
      signal,
    )
  }
}
