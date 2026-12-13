import type { operations } from '../../../../packages/api-contracts/src/generated/public'
import { z } from 'zod'
import { api, part } from './http/client'
import { compareExam, type Batch, type Room, type Exam } from './exams'

const id = z.string().min(1)
const arr = z.array(id)
const count = z.number().int().nonnegative()
export const slotSchema = z.object({
  slotId: id,
  date: z.string().regex(/^\d{4}-\d\d-\d\d$/),
  time: z.string().regex(/^\d\d:\d\d$/),
  invigilators: count,
  maxRooms: count,
})
export const roomSchema = z.object({
  roomId: id,
  building: id,
  capacity: count,
  availableSlotIds: arr,
  lab: z.boolean().optional(),
})
const courseSchema = z.object({
  courseId: id,
  name: id,
  allowedSlotIds: arr,
  requireLab: z.boolean().optional(),
  enrolled: count.optional(),
  lecturer: id.optional(),
  durationMinutes: count.optional(),
  conflictIds: arr.optional(),
})
const semesterSchema = z.object({
  semesterId: id,
  name: id,
  catalogVersion: count,
  slots: z.array(slotSchema),
  invigilatorsPerRoom: count,
  activeBatchId: id.nullish(),
})
const summarySchema = z.object({
  runId: id,
  algorithm: id,
  seed: count,
  status: id,
  baselinePenalty: z.number().nullish(),
  finalPenalty: z.number().nullish(),
  elapsedMs: z.number().nullish(),
  slotsUsed: count.nullish(),
  optimization: id.nullish(),
  reason: z.string().nullish(),
})
const batchSchema = z.object({
  config: z
    .object({
      catalogVersion: count,
      roomIds: arr,
      algorithms: arr,
      seeds: z.array(count),
      weights: z.array(z.number()),
      limitMs: count,
      enableRl: z.boolean(),
    })
    .optional(),
  batchId: id,
  semesterId: id,
  createdAt: id,
  status: id,
  runsFinished: count,
  runsTotal: count,
  runs: z.array(summarySchema).optional(),
})
const planSchema = z.object({
  courseId: id,
  courseName: id.optional(),
  date: id,
  time: id.optional(),
  slotId: id,
  enrolled: count,
  rooms: z.array(z.object({ roomId: id, building: id, capacity: count, allocated: count })).nonempty(),
})
const resultSchema = summarySchema.extend({
  batchId: id,
  schedule: z.array(planSchema).nonempty(),
  snapshot: semesterSchema
    .omit({ name: true, activeBatchId: true })
    .extend({ courses: z.array(courseSchema), rooms: z.array(roomSchema) }),
})
export type Slot = z.infer<typeof slotSchema>
export type ExamRoom = z.infer<typeof roomSchema>
export type Semester = z.infer<typeof semesterSchema>
export type Course = z.infer<typeof courseSchema>
export type Enrollment = { studentId: string; courseId: string }
export type Summary = z.infer<typeof batchSchema>
export type SolverResult = z.infer<typeof resultSchema>
export type Plan = Required<operations['createBatch']['requestBody']['content']['application/json']>
const semPath = (sid: string) => 'semesters/' + part(sid)
const batchPath = (bid: string) => 'schedule-batches/' + part(bid)
const runPath = (rid: string) => 'solver-runs/' + part(rid)
const post = (body: unknown) => ({ method: 'POST' as const, body })
const patch = (body: unknown) => ({ method: 'PATCH' as const, body })
export const catalogApi = {
  semesters: (signal: AbortSignal) => api('semesters', z.array(semesterSchema), { signal }),
  create: (body: unknown) => api('semesters', semesterSchema, post(body)),
  edit: (sid: string, body: unknown) => api(semPath(sid), z.unknown(), patch(body)),
  remove: (sid: string) => api(semPath(sid), z.unknown(), { method: 'DELETE' }),
  rooms: (sid: string, signal: AbortSignal) =>
    api(semPath(sid) + '/rooms', z.array(roomSchema), { signal }),
  saveRoom: (sid: string, room: ExamRoom, editing: boolean, catalogVersion: number) => {
    const path = semPath(sid) + '/rooms'
    const { roomId, ...fields } = room
    return editing
      ? api(path + '/' + part(roomId), z.unknown(), patch({ ...fields, catalogVersion }))
      : api(path, z.unknown(), post(room))
  },
  removeRoom: (sid: string, roomId: string) =>
    api(semPath(sid) + '/rooms/' + part(roomId), z.unknown(), { method: 'DELETE' }),
  courses: (sid: string, signal: AbortSignal) =>
    api(
      semPath(sid) + '/courses',
      z.object({
        catalogVersion: count,
        courses: z.array(courseSchema),
        enrollments: z.array(z.object({ studentId: id, courseId: id })),
      }),
      { signal },
    ),
  save: (sid: string, body: unknown) =>
    api(
      semPath(sid) + '/enrollments/import',
      z.object({ catalogVersion: count, coursesCount: count, enrollmentsCount: count }),
      post(body),
    ),
}
export const batchApi = {
  model: (signal: AbortSignal) =>
    api('models/status', z.object({ ready: z.boolean(), version: id.nullish() }), { signal }),
  start: (body: Plan, key: string) =>
    api('schedule-batches', z.object({ batchId: id, runsTotal: count, status: id }), {
      ...post(body),
      key,
    }),
  get: (bid: string, signal: AbortSignal) =>
    api(batchPath(bid), batchSchema.required({ runs: true }), { signal }),
  cancel: (bid: string) =>
    api(batchPath(bid) + '/cancellation', z.object({ status: id }), { method: 'PUT' }),
  remove: (bid: string) => api(batchPath(bid), z.unknown(), { method: 'DELETE' }),
  history: (sid: string, cursor: string, signal: AbortSignal) =>
    api(
      'schedule-batches?semesterId=' + part(sid) + '&limit=20' + (cursor ? '&cursor=' + part(cursor) : ''),
      z.object({ items: z.array(batchSchema), nextCursor: z.string().nullish() }),
      { signal },
    ),
  run: (rid: string, signal: AbortSignal) => api(runPath(rid), resultSchema, { signal }),
  neighbors: (rid: string, cid: string, signal: AbortSignal) =>
    api(
      runPath(rid) + '/neighbors?courseId=' + part(cid),
      z.object({
        courseId: id,
        neighbors: z.array(
          z.object({
            courseId: id,
            name: z.string(),
            sharedStudents: count,
            sameLecturer: z.boolean().optional(),
            explicitConflict: z.boolean().optional(),
          }),
        ),
      }),
      { signal },
    ),
}
export function asRooms(rooms: ExamRoom[]): Room[] {
  const blocks = [...new Set(rooms.map((r) => r.building))]
  return rooms.map((r) => ({
    id: r.roomId,
    block: r.building,
    lab: !!r.lab,
    art: blocks.indexOf(r.building) % 6,
    seats: r.capacity,
  }))
}
export function toBatch(run: SolverResult): Batch {
  const snap = run.snapshot
  const dates = [...new Set(snap.slots.map((s) => s.date))].sort()
  const bySlot = new Map(snap.slots.map((s) => [s.slotId, s]))
  const byCode = new Map(snap.courses.map((c) => [c.courseId, c]))
  const exams: Exam[] = run.schedule.map((row) => {
    const slot = bySlot.get(row.slotId)
    const course = byCode.get(row.courseId)
    if (
      !slot ||
      !course ||
      slot.date !== row.date ||
      row.rooms.reduce((s, r) => s + r.allocated, 0) !== row.enrolled
    )
      throw Error('Lịch trả về không khớp bản chụp của lượt.')
    const clock = slot.time
    return {
      id: row.courseId,
      name: row.courseName || course.name,
      slot: +clock.replace(':', ''),
      clock,
      group: row.slotId,
      date: row.date,
      minutes: course.durationMinutes ?? 0,
      lecturer: course.lecturer,
      count: row.enrolled,
      room: row.rooms.map((r) => r.roomId).join(', '),
      allocations: row.rooms,
      form: Math.min(row.rooms.length - 1, 3),
    }
  })
  return {
    name: snap.semesterId + ' · ' + run.algorithm + ' · ' + run.seed,
    id: 0,
    exams: exams.sort(compareExam),
    start: dates[0],
    dates,
    dayCount: dates.length,
    slots: snap.slots.length,
    made: dates[0],
    liveRooms: asRooms(snap.rooms),
    liveSlots: snap.slots,
    runId: run.runId,
  }
}
