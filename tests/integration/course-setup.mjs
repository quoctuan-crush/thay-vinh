/**
 * PowerShell, với API và cơ sở dữ liệu riêng để kiểm thử
 * $env:API_BASE_URL='http://127.0.0.1:3100/api/v1'
 * node --experimental-strip-types tests/integration/course-setup.mjs
 *
 * Mỗi lượt tạo một học kỳ mới để có thể kiểm tra lại trên giao diện.
 */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseFiles } from '../../apps/web/src/features/catalog/dataFiles.ts'

const root = process.env.API_BASE_URL?.replace(/\/+$/, '')
assert.ok(root, 'Cần chỉ định API_BASE_URL của máy chủ thử nghiệm.')
if (process.env.GITHUB_ACTIONS !== 'true')
  assert.notEqual(new URL(root).port, '3000', 'Hãy dùng cổng thử nghiệm riêng.')
const semesterId = 'SETUP-' + randomUUID().slice(0, 8)
const semester = '/semesters/' + semesterId
const batches = '/schedule-batches'
const imports = semester + '/enrollments/import'

async function request(path, body, status = 200) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (path === batches && body) headers['Idempotency-Key'] = randomUUID()
  const res = await fetch(root + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(25_000),
  })
  const text = await res.text()
  assert.equal(res.status, status, path + ' ⇒ ' + text.slice(0, 700))
  if (path.startsWith('/exports/')) {
    assert.match(res.headers.get('Content-Type'), /^text\/csv/)
    return text
      .replace(/^\uFEFF/, '')
      .trim()
      .split(/\r?\n/)
  }
  const result = JSON.parse(text)
  return res.ok ? result.data : result.error
}

const slots = ['08:00', '09:30', '10:30'].map((time, i) => ({
  slotId: 'C' + (i + 1),
  date: '2026-12-21',
  time,
  invigilators: 4,
  maxRooms: 2,
}))
const rooms = ['LAB', 'A101'].map((roomId) => ({
  roomId,
  building: 'A',
  capacity: 50,
  availableSlotIds: slots.map((s) => s.slotId),
  lab: roomId === 'LAB',
}))
// Thứ tự dòng CSV khác thứ tự đỉnh. DB và WEB chỉ chung giảng viên.
const files = {
  csv: [
    'ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,phong_may,dinh',
    'NET,Mạng,18,Trần Đức,60,1,3',
    'WEB,Lập trình Web,24,LÊ THỊ MAI,90,0,2',
    'DB,"Cơ sở dữ liệu, SQL",32,Lê Thị Mai,120,0,1',
  ].join('\r\n'),
  dimacs: 'p edge 3 2\ne 3 1\ne 3 2',
}
const courses = parseFiles(files, slots).map(({ studentIds, ...course }) => {
  assert.deepEqual(studentIds, [])
  return course
})
console.log('Kiểm thử thiết lập kỳ thi · ' + semesterId)
const created = await request(
  '/semesters',
  { semesterId, name: semesterId, slots, rooms, invigilatorsPerRoom: 2 },
  201,
)
let catalogVersion = created.catalogVersion
async function save(items, enrollments = []) {
  const saved = await request(imports, { courses: items, enrollments, catalogVersion })
  assert.equal(saved.enrollmentsCount, enrollments.length)
  assert.equal(saved.catalogVersion, catalogVersion + 1)
  catalogVersion = saved.catalogVersion
}
function config(enableRl) {
  return {
    semesterId,
    catalogVersion,
    enableRl,
    roomIds: rooms.map((r) => r.roomId),
    algorithms: ['DSATUR'],
    seeds: [17],
    limitMs: 20_000,
    maxRlSteps: 10,
    weights: [3, 1, 5, 2],
  }
}
async function solve(enableRl) {
  const { batchId } = await request(batches, config(enableRl), 202)
  const deadline = Date.now() + 45_000
  while (Date.now() < deadline) {
    const batch = await request(batches + '/' + batchId)
    assert.equal(batch.config.enableRl, enableRl)
    if (['INITIALIZING', 'RUNNING'].includes(batch.status)) {
      await sleep(200)
      continue
    }
    assert.equal(batch.status, 'COMPLETED', JSON.stringify(batch.runs))
    const run = await request('/solver-runs/' + batch.runs[0].runId)
    assert.equal(run.status, 'SUCCEEDED', JSON.stringify(batch.runs))
    assert.equal(run.optimization, 'BASELINE_KEPT')
    assert.equal(run.finalPenalty, run.baselinePenalty)
    if (!enableRl) assert.equal(run.reason, 'RL_DISABLED')
    else if (batch.modelVersion) {
      assert.equal(run.reason, 'NO_STRICT_IMPROVEMENT')
      assert.equal(run.modelVersion, batch.modelVersion)
    } else assert.ok(['MODEL_NOT_READY', 'MODEL_INVALID'].includes(run.reason), run.reason)
    // Thời lượng bắt buộc DB vào C3. WEB cần 90 phút và khác ca DB. NET xung đột cả hai.
    const rows = Object.fromEntries(run.schedule.map((r) => [r.courseId, r]))
    assert.deepEqual([rows.WEB.slotId, rows.NET.slotId, rows.DB.slotId], ['C1', 'C2', 'C3'])
    assert.equal(rows.NET.rooms[0].roomId, 'LAB')
    for (const row of run.schedule)
      assert.equal(
        row.enrolled,
        row.rooms.reduce((sum, r) => sum + r.allocated, 0),
      )
    return run
  }
  assert.fail('Đợt chưa hoàn thành sau 45 giây · ' + batchId)
}
async function neighbors(run, id) {
  const data = await request('/solver-runs/' + run.runId + '/neighbors?courseId=' + id)
  assert.equal(data.courseId, id)
  return data.neighbors.sort((a, b) => a.courseId.localeCompare(b.courseId))
}

// Các lỗi nhập không được tạo phiên bản mới hoặc ghi dở dữ liệu.
for (const conflictIds of [['NET'], ['DB', 'DB'], ['MISSING']]) {
  const items = [{ ...courses[0], conflictIds }, ...courses.slice(1)]
  const error = await request(imports, { catalogVersion, courses: items, enrollments: [] }, 422)
  assert.equal(error.code, 'IMPORT_INVALID')
}
const mismatch = await request(
  imports,
  {
    catalogVersion,
    courses,
    enrollments: [{ studentId: 'SV1', courseId: 'NET' }],
  },
  422,
)
assert.equal(mismatch.code, 'IMPORT_INVALID')
assert.equal((await request(semester)).catalogVersion, catalogVersion)

// Hai phòng mở cùng lúc vẫn không cho phép trùng giảng viên hoặc cạnh DIMACS.
for (const other of ['WEB', 'NET']) {
  await save(
    courses.map((c) => (['DB', other].includes(c.courseId) ? { ...c, allowedSlotIds: ['C3'] } : c)),
  )
  const error = await request(batches, config(false), 422)
  assert.equal(error.code, 'SNAPSHOT_INFEASIBLE')
  assert.equal(error.details.code, 'SHARED_FIXED_SLOT')
  assert.equal(error.details.sharedStudents, 0)
  assert.deepEqual(error.details.courseIds, ['DB', other])
  assert.equal((await request(semester)).activeBatchId, null)
}
await save(courses)
const saved = await request(semester + '/courses')
assert.deepEqual(saved.enrollments, [])
assert.deepEqual(
  saved.courses.map((c) => [c.courseId, c.enrolled]),
  [
    ['DB', 32],
    ['NET', 18],
    ['WEB', 24],
  ],
)
const bySize = await solve(false)
assert.equal(bySize.finalPenalty, 0)
const onlyHard = [
  { courseId: 'NET', name: 'Mạng', sharedStudents: 0, explicitConflict: true },
  { courseId: 'WEB', name: 'Lập trình Web', sharedStudents: 0, sameLecturer: true },
]
assert.deepEqual(await neighbors(bySize, 'DB'), onlyHard)
assert.deepEqual(await neighbors(bySize, 'NET'), [
  { courseId: 'DB', name: 'Cơ sở dữ liệu, SQL', sharedStudents: 0, explicitConflict: true },
  { courseId: 'WEB', name: 'Lập trình Web', sharedStudents: 0, explicitConflict: true },
])
console.log('OK · CSV + DIMACS, sĩ số, phòng máy, thời lượng, giảng viên và xung đột hai chiều')

// Nhập tay với danh sách thật cho hai môn. NET vẫn chỉ khai sĩ số.
const manual = courses.map((c) => (c.courseId === 'NET' ? c : { ...c, enrolled: 2 }))
await save(manual, [
  { studentId: 'SV1', courseId: 'DB' },
  { studentId: 'SV2', courseId: 'DB' },
  { studentId: 'SV1', courseId: 'WEB' },
  { studentId: 'SV3', courseId: 'WEB' },
])
const mixed = await solve(true)
assert.equal(mixed.finalPenalty, 1) // SV1 có hai môn cùng ngày, cách một ca.
assert.deepEqual(await neighbors(mixed, 'DB'), [onlyHard[0], { ...onlyHard[1], sharedStudents: 1 }])
assert.deepEqual(await neighbors(bySize, 'DB'), onlyHard)
const csv = '/exports/runs/' + bySize.runId + '?groupBy='
const [header, web, net, db] = await request(csv + 'course')
assert.match(header, /,lecturer,durationMinutes$/)
assert.match(web, /^WEB,Lập trình Web,2026-12-21,C1,24,.*?,LÊ THỊ MAI,90$/)
assert.match(net, /^NET,Mạng,2026-12-21,C2,18,LAB \(18\),50,Trần Đức,60$/)
assert.match(db, /^DB,"Cơ sở dữ liệu, SQL",2026-12-21,C3,32,.*?,Lê Thị Mai,120$/)
const allocations = (await request(csv + 'room')).slice(1)
assert.equal(
  allocations.reduce((n, row) => n + Number(row.split(',')[5]), 0),
  74,
)
console.log('PASS · Nhập tay, sinh viên chung, RL (' + mixed.reason + '), xuất CSV từ bản chụp ban đầu')
