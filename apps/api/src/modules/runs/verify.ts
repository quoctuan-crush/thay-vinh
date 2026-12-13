import { z } from 'zod'
import { Batch, lecturerKey, Run, Snapshot, Schedule, schedule } from '../../domain'
function ensure(v: unknown): asserts v {
  if (!v) throw new Error('INVALID_UPSTREAM_RESPONSE')
}
function minutes(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}
// Recompute penalties from the snapshot. Only real enrollments contribute student penalties.
export function assess(s: Snapshot, plan: Schedule) {
  const subjects = new Map(s.courses.map((c) => [c.courseId, c]))
  const open = new Map(s.rooms.map((r) => [r.roomId, r]))
  const slots = new Map(
    s.slots.map((t, index) => [
      t.slotId,
      { ...t, index, used: new Set<string>(), lecturers: new Set<string>() },
    ]),
  )
  const assignment = new Map<string, string>()
  const factors = [0, 0, 0, 0]
  ensure(plan.length === subjects.size)
  for (const row of plan) {
    const course = subjects.get(row.courseId),
      slot = slots.get(row.slotId)
    ensure(
      course &&
        slot &&
        slot.date === row.date &&
        course.enrolled === row.enrolled &&
        course.allowedSlotIds.includes(row.slotId) &&
        !assignment.has(row.courseId),
    )
    if (course.durationMinutes !== undefined) {
      const next = s.slots[slot.index + 1]
      const end = next?.date === slot.date ? minutes(next.time) : 24 * 60
      ensure(minutes(slot.time) + course.durationMinutes <= end)
    }
    const lecturer = lecturerKey(course.lecturer)
    if (lecturer) {
      ensure(!slot.lecturers.has(lecturer))
      slot.lecturers.add(lecturer)
    }
    assignment.set(row.courseId, row.slotId)
    let allocated = 0
    for (const r of row.rooms) {
      const room = open.get(r.roomId)
      ensure(
        room &&
          room.capacity === r.capacity &&
          room.building === r.building &&
          r.allocated <= r.capacity &&
          r.allocated > 0,
      )
      ensure(
        room.availableSlotIds.includes(row.slotId) &&
          (!course.requireLab || room.lab) &&
          !slot.used.has(r.roomId),
      )
      slot.used.add(r.roomId)
      allocated += r.allocated
    }
    ensure(
      allocated === course.enrolled &&
        slot.used.size <= slot.maxRooms &&
        slot.used.size * s.invigilatorsPerRoom <= slot.invigilators,
    )
    factors[2] += row.rooms.length - 1
    factors[3] += new Set(row.rooms.map((r) => r.building)).size - 1
  }
  for (const course of s.courses)
    for (const other of course.conflictIds ?? [])
      ensure(assignment.has(other) && assignment.get(other) !== assignment.get(course.courseId))
  const byStudent = new Map<string, Set<number>>()
  for (const e of s.enrollments) {
    const slot = slots.get(assignment.get(e.courseId)!)!
    const key = e.studentId + '/' + slot.date
    const today = byStudent.get(key) ?? new Set<number>()
    ensure(!today.has(slot.index))
    factors[0] += Number(today.has(slot.index - 1)) + Number(today.has(slot.index + 1))
    factors[1] += today.size
    today.add(slot.index)
    byStudent.set(key, today)
  }
  return factors.reduce((sum, x, i) => sum + x * s.weights[i], 0)
}
const answer = z.object({
  runId: z.string(),
  algorithm: z.string(),
  seed: z.number(),
  status: z.enum(['SUCCEEDED', 'TIMEOUT', 'SKIPPED', 'FAILED']),
  elapsedMs: z.number().min(0),
  reason: z.string().max(200),
  // Validate the proposed change separately so a malformed candidate cannot erase a valid baseline.
  schedule: z.unknown(),
  baselineSchedule: schedule.nullish(),
  baselinePenalty: z.number().nullish(),
  finalPenalty: z.number().nullish(),
  optimization: z.string().nullish(),
  modelVersion: z.string().nullish(),
})
export function outcome(s: Snapshot, b: Batch, r: Run, raw: unknown): Partial<Run> {
  const a = answer.parse(raw)
  ensure(a.runId === r._id && a.algorithm === r.algorithm && a.seed === r.seed)
  const { status, elapsedMs, reason } = a
  if (status !== 'SUCCEEDED') return { status, elapsedMs, reason }
  ensure(a.baselineSchedule)
  const baselinePenalty = assess(s, a.baselineSchedule)
  ensure(a.baselinePenalty != null && Math.abs(a.baselinePenalty - baselinePenalty) < 1e-5)
  const base = { status, elapsedMs, baselinePenalty, baselineSchedule: a.baselineSchedule }
  if (
    a.optimization === 'RL_APPLIED' &&
    b.config.enableRl &&
    b.modelVersion &&
    a.modelVersion === b.modelVersion
  ) {
    try {
      const candidate = schedule.parse(a.schedule)
      const finalPenalty = assess(s, candidate)
      if (
        a.finalPenalty != null &&
        Math.abs(a.finalPenalty - finalPenalty) < 1e-5 &&
        finalPenalty < baselinePenalty
      )
        return {
          ...base,
          reason,
          schedule: candidate,
          finalPenalty,
          modelVersion: a.modelVersion,
          optimization: 'RL_APPLIED',
          slotsUsed: new Set(candidate.map((e) => e.slotId)).size,
        }
    } catch {
      /* Keep the independently verified baseline. */
    }
  }
  return {
    ...base,
    reason: a.optimization === 'BASELINE_KEPT' ? reason : 'INVALID_IMPROVEMENT',
    schedule: a.baselineSchedule,
    finalPenalty: baselinePenalty,
    modelVersion: a.modelVersion ?? null,
    optimization: 'BASELINE_KEPT',
    slotsUsed: new Set(a.baselineSchedule.map((e) => e.slotId)).size,
  }
}
