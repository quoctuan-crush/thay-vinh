import { OpenAPIObject } from '@nestjs/swagger'
import { z } from 'zod'
import * as d from './domain'
import { writeFileSync } from 'node:fs'
const schema = (v: z.ZodType): Record<string, unknown> => {
  const { $schema, ...s } = z.toJSONSchema(v, { io: 'input', target: 'draft-2020-12' })
  return s
}
const str = z.string(),
  num = z.number(),
  id = d.objectId
const sem = d.semesterInput
  .omit({ rooms: true })
  .extend({ catalogVersion: num, activeBatchId: id.nullable() })
const course = d.storedCourse
const model = z.object({
  reason: str.optional(),
  ready: z.boolean(),
  version: str.nullable(),
  sha256: str.nullable(),
})
const summary = z.object({
  runId: id,
  algorithm: str,
  seed: num,
  status: str,
  reason: str.optional(),
  slotsUsed: num.optional(),
  baselinePenalty: num.optional(),
  finalPenalty: num.optional(),
  elapsedMs: num.optional(),
  optimization: str.optional(),
  modelVersion: str.nullable().optional(),
})
const batch = z.object({
  batchId: id,
  status: str,
  semesterId: d.code,
  createdAt: str,
  finishedAt: str.optional(),
  runsTotal: num,
  runsFinished: num,
  progress: num,
  succeeded: num,
  config: d.batchInput,
  modelVersion: str.nullable(),
})
const progress = batch.extend({ runs: z.array(summary) })
const rows = z.array(d.schedule.element.extend({ courseName: str, time: str }))
const run = summary.extend({
  batchId: id,
  semesterId: d.code,
  schedule: rows.optional(),
  baselineSchedule: rows.optional(),
  snapshot: z.object({
    semesterId: d.code,
    catalogVersion: num,
    invigilatorsPerRoom: num,
    slots: z.array(d.slot),
    rooms: z.array(d.roomInput),
    courses: z.array(course),
    weights: z.array(num),
  }),
})
export function contract(): OpenAPIObject {
  const paths: Record<string, any> = {}
  const json = (item: z.ZodType) => ({ 'application/json': { schema: schema(item) } })
  const fault = json(
    z.object({
      error: z.object({
        code: str,
        message: str,
        status: num,
        traceId: str,
        retryable: z.boolean(),
        details: z.unknown().optional(),
      }),
    }),
  )
  function route(
    method: string,
    path: string,
    name: string,
    out: z.ZodType | null,
    body?: z.ZodType,
    success = 200,
    params?: z.ZodObject,
  ) {
    const parameters: any[] = [...path.matchAll(/{(\w+)}/g)].map((m) => ({
      in: 'path',
      name: m[1],
      required: true,
      schema: schema(path.startsWith('/semesters') ? d.code : id),
    }))
    if (params)
      for (const [key, val] of Object.entries(params.shape) as [string, z.ZodType][])
        parameters.push({ in: 'query', name: key, required: !val.isOptional(), schema: schema(val) })
    if (success === 202)
      parameters.push({ in: 'header', name: 'Idempotency-Key', required: true, schema: { type: 'string' } })
    const content =
      success === 204
        ? undefined
        : out
          ? json(z.object({ data: out, meta: z.object({ traceId: str, apiVersion: z.literal('v1') }) }))
          : { 'text/csv': { schema: { type: 'string', format: 'binary' } } }
    const responses: Record<string, any> = { [success]: { description: name, content } }
    if (success === 202) responses[202].headers = { Location: { schema: { type: 'string' } } }
    responses.default = { $ref: '#/components/responses/ApiError' }
    if (method !== 'get')
      responses[429] = {
        description: 'Quá nhiều lần ghi',
        headers: { 'Retry-After': { schema: { type: 'integer' } } },
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorBody' } } },
      }
    paths[path] ??= {}
    paths[path][method] = {
      operationId: name,
      parameters,
      requestBody: body ? { required: true, content: json(body) } : undefined,
      responses,
    }
  }
  route(
    'get',
    '/health',
    'health',
    z.object({ ok: z.boolean(), solver: z.boolean(), database: z.boolean(), model: model.nullable() }),
  )
  route('get', '/models/status', 'modelStatus', model)
  route('get', '/semesters', 'listSemesters', z.array(sem))
  route('post', '/semesters', 'createSemester', sem, d.semesterInput, 201)
  route('get', '/semesters/{id}', 'getSemester', sem)
  route('patch', '/semesters/{id}', 'updateSemester', sem, d.editSemester)
  route('delete', '/semesters/{id}', 'deleteSemester', null, undefined, 204)
  route('get', '/semesters/{id}/rooms', 'listRooms', z.array(d.roomInput))
  const room = d.roomInput.extend({ catalogVersion: num })
  route('post', '/semesters/{id}/rooms', 'createRoom', room, d.roomInput, 201)
  route('patch', '/semesters/{id}/rooms/{roomId}', 'updateRoom', room, d.editRoom)
  route('delete', '/semesters/{id}/rooms/{roomId}', 'deleteRoom', null, undefined, 204)
  route(
    'get',
    '/semesters/{id}/courses',
    'getCourses',
    d.catalogInput.extend({
      courses: z.array(course),
      enrollments: z.array(d.catalogInput.shape.enrollments.element),
    }),
  )
  route(
    'post',
    '/semesters/{id}/enrollments/import',
    'importEnrollments',
    z.object({ semesterId: d.code, catalogVersion: num, coursesCount: num, enrollmentsCount: num }),
    d.catalogInput,
  )
  route(
    'post',
    '/schedule-batches',
    'createBatch',
    z.object({ batchId: id, runsTotal: num, status: str }),
    d.batchInput,
    202,
  )
  route(
    'get',
    '/schedule-batches',
    'listBatches',
    z.object({ items: z.array(batch), nextCursor: str.nullable() }),
    undefined,
    200,
    d.historyQuery,
  )
  route('get', '/schedule-batches/{id}', 'getProgress', progress)
  route('put', '/schedule-batches/{id}/cancellation', 'cancelBatch', progress)
  route('delete', '/schedule-batches/{id}', 'deleteBatch', null, undefined, 204)
  route('get', '/solver-runs/{id}', 'getRun', run)
  route(
    'get',
    '/solver-runs/{id}/neighbors',
    'getNeighbors',
    z.object({
      courseId: d.code,
      neighbors: z.array(
        z.object({
          courseId: d.code,
          name: str,
          sharedStudents: num,
          sameLecturer: z.literal(true).optional(),
          explicitConflict: z.literal(true).optional(),
        }),
      ),
    }),
    undefined,
    200,
    d.neighborQuery,
  )
  route('get', '/exports/runs/{id}', 'exportSchedule', null, undefined, 200, d.groupQuery)
  return {
    openapi: '3.1.0',
    info: { title: 'ExamDesk', version: '1.0.0' },
    servers: [{ url: '/api/v1' }],
    paths,
    components: {
      schemas: { ErrorBody: fault['application/json'].schema },
      responses: {
        ApiError: {
          description: 'Lỗi HTTP kèm mã tra cứu',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorBody' } } },
        },
      },
    },
  }
}
if (require.main === module) writeFileSync(process.argv[2], JSON.stringify(contract(), null, 2) + '\n')
