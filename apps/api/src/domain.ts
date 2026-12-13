import { z } from 'zod'
export const code = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/)
export const objectId = z.string().regex(/^[a-f0-9]{24}$/)
const name = z.string().trim().min(1).max(160)
const positive = z.number().int().min(1).max(1000000)
const codes = z
  .array(code)
  .min(1)
  .refine((a) => new Set(a).size === a.length)
const date = z.iso.date()
export const slot = z.strictObject({
  slotId: code,
  date,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  invigilators: z.number().int().min(0).max(1000000),
  maxRooms: positive,
})
const slots = z.array(slot).min(2).max(1098)
export const roomInput = z.strictObject({
  roomId: code,
  building: name,
  capacity: positive,
  availableSlotIds: codes,
  lab: z.boolean().default(false),
})
export const editRoom = roomInput
  .omit({ roomId: true, lab: true })
  .partial()
  .extend({ lab: z.boolean().optional(), catalogVersion: positive.optional() })
export const semesterInput = z.strictObject({
  semesterId: code,
  name,
  slots,
  invigilatorsPerRoom: positive.default(2),
  rooms: z.array(roomInput).max(2000).optional(),
})
export const editSemester = z.strictObject({
  name: name.optional(),
  slots: slots.optional(),
  invigilatorsPerRoom: positive.optional(),
  catalogVersion: positive,
})
const course = z.strictObject({
  courseId: code,
  name,
  enrolled: positive.optional(),
  lecturer: name.optional(),
  durationMinutes: z.number().int().min(1).max(600).optional(),
  conflictIds: z.array(code).max(9999).optional(),
  allowedSlotIds: codes.optional(),
  requireLab: z.boolean().default(false),
})
export const storedCourse = course.extend({ enrolled: positive, allowedSlotIds: codes })
export const lecturerKey = (lecturer?: string) =>
  lecturer?.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase() ?? ''
const enrollment = z.strictObject({ studentId: code, courseId: code })
export const catalogInput = z.strictObject({
  catalogVersion: positive,
  courses: z.array(course).min(1).max(10000),
  enrollments: z.array(enrollment),
})
export const algorithms = ['WP', 'DSATUR', 'FF', 'BF', 'EXACT', 'TABU', 'SA', 'GA', 'ACO'] as const
export const batchInput = z
  .strictObject({
    semesterId: code,
    catalogVersion: positive,
    roomIds: codes,
    algorithms: z.array(z.enum(algorithms)).min(1).max(9),
    seeds: z.array(z.number().int().min(0).max(2147483647)).min(1).max(240),
    limitMs: z.number().int().min(100).max(60000),
    enableRl: z.boolean().default(false),
    maxRlSteps: z.number().int().min(1).max(100).default(40),
    weights: z.array(z.number().min(0).max(1000000)).length(4).default([3, 1, 5, 2]),
  })
  .superRefine((v, c) => {
    for (const key of ['seeds', 'algorithms'] as const) {
      if (new Set<string | number>(v[key]).size !== v[key].length)
        c.addIssue({ code: 'custom', path: [key], message: 'Không được trùng giá trị.' })
    }
    if (v.seeds.length * v.algorithms.length > 240)
      c.addIssue({ code: 'custom', path: ['seeds'], message: 'Mỗi đợt tối đa 240 lượt.' })
  })
export const historyQuery = z.strictObject({
  semesterId: code,
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(512).optional(),
})
export const groupQuery = z.strictObject({ groupBy: z.enum(['course', 'room']) })
export const neighborQuery = z.strictObject({ courseId: code })
export type Semester =
  z.infer<typeof semesterInput> extends infer T
    ? Omit<T, 'rooms'> & { catalogVersion: number; activeBatchId: string | null }
    : never
export type Room = z.infer<typeof roomInput>
export type Course = z.infer<typeof storedCourse>
export type Enrollment = z.infer<typeof enrollment>
export type Config = z.infer<typeof batchInput>
export type Catalog = z.infer<typeof catalogInput>
export type Snapshot = Omit<Semester, 'activeBatchId' | 'name'> & {
  courses: Course[]
  rooms: Room[]
  enrollments: Enrollment[]
  weights: number[]
}
export const allocation = z.object({
  roomId: code,
  building: name,
  allocated: positive,
  capacity: positive,
})
export const schedule = z
  .array(
    z.object({ courseId: code, date, slotId: code, enrolled: positive, rooms: z.array(allocation).min(1) }),
  )
  .min(1)
export type Schedule = z.infer<typeof schedule>
export interface Batch {
  _id: string
  semesterId: string
  key: string
  commandHash: string
  snapshotId: string
  config: Config
  createdAt: Date
  finishedAt?: Date
  status:
    | 'INITIALIZING'
    | 'RUNNING'
    | 'CANCEL_REQUESTED'
    | 'CANCELLED'
    | 'FAILED'
    | 'COMPLETED'
    | 'INTERRUPTED'
  runsTotal: number
  runsFinished: number
  succeeded: number
  revision: number
  modelVersion: string | null
  modelHash: string | null
}
export interface Run {
  _id: string
  batchId: string
  algorithm: string
  seed: number
  status:
    | 'PENDING'
    | 'RUNNING'
    | 'SUCCEEDED'
    | 'FAILED'
    | 'SKIPPED'
    | 'INTERRUPTED'
    | 'CANCELLED'
    | 'TIMEOUT'
  attemptToken?: string
  leaseExpiresAt?: Date
  startedAt?: Date
  finishedAt?: Date
  reason?: string
  elapsedMs?: number
  optimization?: string
  baselinePenalty?: number
  finalPenalty?: number
  schedule?: Schedule
  baselineSchedule?: Schedule
  slotsUsed?: number
  modelVersion?: string | null
}
