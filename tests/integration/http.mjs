/**
 * Chạy với cơ sở dữ liệu thử nghiệm. Mỗi lần tạo một học kỳ mới và giữ
 * dữ liệu của chính lần chạy để người kiểm thử đối chiếu trên giao diện.
 *
 * API_BASE_URL=http://127.0.0.1:3000/api/v1 node tests/integration/http.mjs
 */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

const root = (process.env.API_BASE_URL || 'http://127.0.0.1:3000/api/v1').replace(/\/+$/, '')
const semesterId = 'HK01-' + randomUUID().slice(0, 12)
const semester = '/semesters/' + semesterId
const batches = '/schedule-batches'
const history = batches + '?semesterId=' + semesterId
const post = (body, key) => ({ method: 'POST', body, key })
const endpoint = (batchId) => batches + '/' + batchId

async function request(path, options = {}, status = 200, code = null) {
  const { method = 'GET', body, key, raw, type = 'application/json', csv } = options
  const headers = { Accept: csv ? 'text/csv, application/json' : 'application/json' }
  if (body !== undefined || raw !== undefined) headers['Content-Type'] = type
  if (key) headers['Idempotency-Key'] = key
  const response = await fetch(root + path, {
    method,
    headers,
    body: raw ?? JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  })
  const text = await response.text()
  const label = method + ' ' + path
  assert.equal(response.status, status, label + ' ⇒ ' + response.status + ' ' + text.slice(0, 400))
  if (status === 204) {
    assert.equal(text, '')
    return
  }
  if (csv) {
    assert.match(response.headers.get('Content-Type') ?? '', /^text\/csv/i)
    assert.match(response.headers.get('Content-Disposition') ?? '', /attachment.*\.csv/i)
    return text.replace(/^\uFEFF/, '')
  }
  assert.match(response.headers.get('Content-Type') ?? '', /application\/json/i, label)
  const envelope = JSON.parse(text)
  const traceId = response.headers.get('X-Trace-Id')
  assert.ok(traceId, label + ' thiếu mã tra cứu')
  assert.doesNotMatch(text, /"(attemptToken|leaseExpiresAt|commandHash)"\s*:/)
  if (code) {
    assert.equal(envelope.error?.code, code, label + ' ⇒ ' + text.slice(0, 350))
    assert.equal(envelope.error.status, status)
    assert.equal(envelope.error.traceId, traceId)
    assert.equal(typeof envelope.error.retryable, 'boolean')
    return envelope.error
  }
  assert.equal(envelope.meta?.traceId, traceId, label)
  assert.equal(envelope.meta.apiVersion, 'v1')
  assert.ok('data' in envelope, label)
  if (status === 202) {
    const location = response.headers.get('Location')
    assert.ok(location, label + ' thiếu Location')
    assert.equal(new URL(location, root).pathname, new URL(root + endpoint(envelope.data.batchId)).pathname)
  }
  return envelope.data
}

async function waitForBatch(id, expected) {
  const deadline = Date.now() + 45_000
  let previous = 0
  while (Date.now() < deadline) {
    const batch = await request(endpoint(id))
    assert.equal(batch.batchId, id)
    assert.equal(batch.runs.length, batch.runsTotal)
    assert.ok(batch.runsFinished >= previous && batch.runsFinished <= batch.runsTotal)
    previous = batch.runsFinished
    assert.equal(batch.progress, Math.floor((previous * 100) / batch.runsTotal))
    if (!['INITIALIZING', 'RUNNING', 'CANCEL_REQUESTED'].includes(batch.status)) {
      assert.equal(batch.status, expected, JSON.stringify(batch.runs.slice(0, 5)))
      assert.equal(batch.progress, 100)
      assert.equal((await request(semester)).activeBatchId, null)
      return batch
    }
    await sleep(200)
  }
  assert.fail('Đợt chưa kết thúc sau 45 giây · ' + id)
}

// Parse escaped quotes, commas and line breaks inside a CSV field.
function parseCsv(text) {
  const result = []
  let field = '',
    row = [],
    quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = !quoted
    } else if (c === ',' && !quoted) {
      row.push(field)
      field = ''
    } else if (c === '\n' && !quoted) {
      row.push(field.replace(/\r$/, ''))
      result.push(row)
      field = ''
      row = []
    } else field += c
  }
  assert.ok(!quoted, 'CSV có trường chưa đóng')
  if (field || row.length) result.push([...row, field])
  const [columns, ...rows] = result
  return rows.map((r) => {
    assert.equal(r.length, columns.length)
    return Object.fromEntries(r.map((v, i) => [columns[i], v]))
  })
}

const slotIds = ['C1', 'C2']
const slots = slotIds.map((slotId, i) => ({
  slotId,
  date: '2026-12-21',
  time: i ? '14:00' : '08:00',
  invigilators: 2,
  maxRooms: 1,
}))
const rooms = ['A101', 'A102', 'B201'].map((roomId) => ({
  roomId,
  building: roomId[0] + ', khu "Thi"',
  capacity: 50,
  availableSlotIds: slotIds,
}))
const courses = [
  { courseId: 'MATH', name: 'Toán', allowedSlotIds: slotIds },
  { courseId: 'WEB', name: 'Lập trình Web', allowedSlotIds: slotIds },
]
const enrollments = ['MATH', 'WEB'].flatMap((courseId, i) =>
  (i ? ['SV02', 'SV04', 'SV05'] : ['SV01', 'SV02', 'SV03']).map((studentId) => ({
    studentId,
    courseId,
  })),
)
const imports = semester + '/enrollments/import'
const semesterDoc = { semesterId, name: 'Kiểm thử ' + semesterId, slots, rooms, invigilatorsPerRoom: 2 }

console.log('Kiểm thử HTTP · ' + semesterId)
await request('/semesters', { method: 'POST', raw: '{' }, 400, 'INVALID_JSON')
await request('/semesters', { ...post(semesterDoc), type: 'text/plain' }, 415, 'UNSUPPORTED_MEDIA_TYPE')
await request(
  '/semesters',
  post({ ...semesterDoc, rooms: [{ ...rooms[0], capacity: 0 }] }),
  400,
  'VALIDATION_ERROR',
)
const created = await request('/semesters', post(semesterDoc), 201)
assert.equal(created.semesterId, semesterId)
assert.equal((await request(semester + '/rooms')).length, 3)
const v1 = created.catalogVersion
const catalog = { catalogVersion: v1, courses, enrollments }
await request(
  imports,
  post({ ...catalog, enrollments: [...enrollments, enrollments[0]] }),
  422,
  'IMPORT_INVALID',
)
assert.equal((await request(semester)).catalogVersion, v1)

// An impossible pair must fail before a batch or lock becomes visible.
const fixed = await request(
  imports,
  post({
    ...catalog,
    courses: courses.map((c) => ({ ...c, allowedSlotIds: ['C1'] })),
  }),
)
assert.equal(fixed.catalogVersion, v1 + 1)
const config = {
  semesterId,
  catalogVersion: fixed.catalogVersion,
  roomIds: rooms.map((r) => r.roomId),
  algorithms: ['DSATUR', 'WP'],
  seeds: [17, 31],
  limitMs: 20000,
  enableRl: true,
  maxRlSteps: 40,
  weights: [3, 1, 5, 2],
}
await request(batches, post(config, randomUUID()), 422, 'SNAPSHOT_INFEASIBLE')
assert.equal((await request(history)).items.length, 0)
assert.equal((await request(semester)).activeBatchId, null)
await request(imports, post(catalog), 409, 'CATALOG_CHANGED')
const imported = await request(imports, post({ ...catalog, catalogVersion: fixed.catalogVersion }))
assert.equal(imported.enrollmentsCount, 6)
assert.equal(imported.coursesCount, 2)
assert.equal(imported.catalogVersion, fixed.catalogVersion + 1)
assert.equal((await request(semester + '/courses')).enrollments.length, 6)
await request(batches, post(config, randomUUID()), 409, 'CATALOG_CHANGED')
config.catalogVersion = imported.catalogVersion
await request(batches, post(config), 400, 'VALIDATION_ERROR')
await request(batches, post({ ...config, seeds: [1, 1] }, randomUUID()), 400, 'VALIDATION_ERROR')
await request(
  batches,
  post({ ...config, seeds: Array.from({ length: 121 }, (_, i) => i) }, randomUUID()),
  400,
  'VALIDATION_ERROR',
)
console.log('OK · nhập, phiên bản, kiểm tra trước khi xếp lịch và từ chối dữ liệu sai')

const key = randomUUID()
const [first, repeat] = await Promise.all([
  request(batches, post(config, key), 202),
  request(batches, post(config, key), 202),
])
assert.equal(first.batchId, repeat.batchId)
assert.equal(first.runsTotal, 4)
await request(batches, post({ ...config, seeds: [1] }, key), 409, 'IDEMPOTENCY_CONFLICT')
const complete = await waitForBatch(first.batchId, 'COMPLETED')
assert.equal(complete.runsTotal, 4)
assert.equal(new Set(complete.runs.map((r) => r.algorithm + '-' + r.seed)).size, 4)
assert.equal((await request(history)).items.length, 1)
assert.equal((await request(batches, post(config, key), 202)).batchId, first.batchId)
await request(endpoint(first.batchId) + '/cancellation', { method: 'PUT' }, 409, 'BATCH_ALREADY_CLOSED')
const winner = complete.runs.find((r) => r.status === 'SUCCEEDED')
assert.ok(winner)
const runPath = '/solver-runs/' + winner.runId
const run = await request(runPath)
assert.equal(run.batchId, first.batchId)
assert.equal(run.status, 'SUCCEEDED')
assert.equal(run.baselinePenalty, 4)
assert.equal(run.finalPenalty, 4)
assert.equal(run.optimization, 'BASELINE_KEPT')
assert.equal(run.schedule.length, 2)
assert.notEqual(run.schedule[0].slotId, run.schedule[1].slotId)
for (const row of run.schedule) {
  assert.equal(row.enrolled, 3)
  assert.equal(
    row.rooms.reduce((sum, room) => sum + room.allocated, 0),
    3,
  )
}
const adjacent = await request(runPath + '/neighbors?courseId=MATH')
assert.equal(adjacent.courseId, 'MATH')
assert.deepEqual(adjacent.neighbors, [{ courseId: 'WEB', name: 'Lập trình Web', sharedStudents: 1 }])
await request(runPath + '/neighbors?courseId=UNKNOWN', {}, 404, 'COURSE_NOT_FOUND')
console.log('OK · cùng khóa tạo đúng một đợt, bốn lượt, lịch và môn xung đột')

const csvPath = '/exports/runs/' + winner.runId + '?groupBy='
await request(csvPath + 'unknown', {}, 400, 'VALIDATION_ERROR')
for (const group of ['room', 'course']) {
  const rows = parseCsv(await request(csvPath + group, { csv: true }))
  assert.equal(rows.length, 2)
  assert.deepEqual(rows.map((r) => r.courseId).sort(), ['MATH', 'WEB'])
  assert.equal(
    rows.reduce((sum, r) => sum + Number(group === 'room' ? r.allocated : r.enrolled), 0),
    6,
  )
  if (group === 'room') {
    for (const row of rows) {
      assert.equal(row.building, row.roomId[0] + ', khu "Thi"')
      assert.equal(Number(row.capacity), 50)
    }
  }
}
console.log('OK · CSV nhóm theo môn và theo phòng, hai dòng và sáu chỗ')

const many = { ...config, seeds: Array.from({ length: 100 }, (_, i) => i + 1) }
const later = await request(batches, post(many, randomUUID()), 202)
assert.equal(later.runsTotal, 200)
await request(batches, post(config, randomUUID()), 409, 'SEMESTER_BUSY')
await request(imports, post({ ...catalog, catalogVersion: imported.catalogVersion }), 409, 'SEMESTER_BUSY')
const cancel = endpoint(later.batchId) + '/cancellation'
const state = await request(cancel, { method: 'PUT' })
assert.ok(['CANCEL_REQUESTED', 'CANCELLED'].includes(state.status))
const cancelled = await waitForBatch(later.batchId, 'CANCELLED')
assert.ok(cancelled.runs.some((r) => r.status === 'CANCELLED'))
assert.equal((await request(cancel, { method: 'PUT' })).status, 'CANCELLED')
await request('/exports/runs/' + cancelled.runs[0].runId + '?groupBy=course', {}, 409, 'EXPORT_NOT_READY')
const page = await request(history + '&limit=1')
assert.equal(page.items[0].batchId, later.batchId)
assert.ok(page.nextCursor)
const next = await request(history + '&limit=1&cursor=' + encodeURIComponent(page.nextCursor))
assert.equal(next.items[0].batchId, first.batchId)
assert.equal(next.nextCursor, null)
console.log('OK · khóa học kỳ, hủy, chống xuất lịch đã hủy và lịch sử phân trang')

const algorithms = ['WP', 'DSATUR', 'FF', 'BF', 'EXACT', 'TABU', 'SA', 'GA', 'ACO']
const all = await request(
  batches,
  post({ ...config, algorithms, seeds: [17], limitMs: 5000 }, randomUUID()),
  202,
)
const runs = (await waitForBatch(all.batchId, 'COMPLETED')).runs
assert.deepEqual(runs.map((r) => r.algorithm).sort(), [...algorithms].sort())
for (const r of runs) {
  assert.equal(r.status, 'SUCCEEDED', JSON.stringify(r))
  assert.equal(r.slotsUsed, 2)
  assert.equal(r.finalPenalty, 4)
}
console.log('OK · cả chín thuật toán tạo lịch hợp lệ')
// Editing the current semester cannot retroactively alter an earlier schedule.
const del = { method: 'DELETE' }
const patch = (body) => ({ method: 'PATCH', body })
const roomPath = semester + '/rooms/' + rooms[0].roomId
await request(roomPath, patch({ catalogVersion: 1, capacity: 70 }), 409, 'CATALOG_CHANGED')
const revised = await request(roomPath, patch({ catalogVersion: config.catalogVersion, capacity: 70 }))
assert.equal(revised.capacity, 70)
const revisedTerm = await request(
  semester,
  patch({ catalogVersion: revised.catalogVersion, name: 'Kỳ đã chỉnh' }),
)
assert.equal(revisedTerm.catalogVersion, revised.catalogVersion + 1)
await request(semester, del, 409, 'SEMESTER_IN_USE')
const originalRoom = (await request(runPath)).snapshot.rooms.find((r) => r.roomId === rooms[0].roomId)
assert.equal(originalRoom.capacity, 50)
await request(endpoint(all.batchId), del, 204)
await request(endpoint(all.batchId), {}, 404, 'BATCH_NOT_FOUND')
assert.deepEqual((await request(runPath)).schedule, run.schedule)
const tempId = 'DEL-' + randomUUID().slice(0, 8)
const temp = '/semesters/' + tempId
await request('/semesters', post({ ...semesterDoc, semesterId: tempId, rooms: [] }), 201)
await request(temp + '/rooms', post(rooms[0]), 201)
await request(temp + '/rooms/' + rooms[0].roomId, del, 204)
await request(temp, del, 204)
await request(temp, {}, 404, 'SEMESTER_NOT_FOUND')
console.log('OK · sửa phòng và học kỳ, xóa đợt, giữ nguyên lịch cũ, xóa học kỳ rỗng')
console.log('PASS · ' + semesterId)
