const test = require('node:test')
const assert = require('node:assert/strict')
const { assess, outcome } = require('../dist/modules/runs/verify')
const { cell, toCsv } = require('../dist/modules/exports/csv-writer')
const { batchInput } = require('../dist/domain')
const date = '2026-12-21'
const ids = ['C1', 'C2', 'C3']
const snapshot = {
  slots: ids.map((slotId) => ({ slotId, date, invigilators: 4, maxRooms: 2 })),
  rooms: ['P1', 'P2'].map((roomId) => ({
    roomId,
    building: 'A',
    availableSlotIds: ids,
    capacity: 2,
    lab: false,
  })),
  courses: ['MATH', 'WEB'].map((courseId) => ({
    courseId,
    name: courseId,
    enrolled: 2,
    allowedSlotIds: ids,
  })),
  enrollments: ['SV01', 'SV02', 'SV02', 'SV03'].map((studentId, i) => ({
    courseId: i < 2 ? 'MATH' : 'WEB',
    studentId,
  })),
  weights: [3, 1, 5, 2],
  invigilatorsPerRoom: 2,
}
const plan = snapshot.courses.map(({ courseId }, i) => ({
  date,
  courseId,
  slotId: ids[i],
  enrolled: 2,
  rooms: [{ roomId: 'P' + (i + 1), building: 'A', allocated: 2, capacity: 2 }],
}))
const run = { _id: 'r1', algorithm: 'WP', seed: 1 }
const model = { modelVersion: 'v1', config: { enableRl: true } }
const candidate = structuredClone(plan)
candidate[1].slotId = 'C3'
const answer = {
  runId: run._id,
  algorithm: run.algorithm,
  seed: 1,
  modelVersion: 'v1',
  status: 'SUCCEEDED',
  optimization: 'RL_APPLIED',
  reason: '',
  elapsedMs: 12,
  baselineSchedule: plan,
  baselinePenalty: 4,
  schedule: candidate,
  finalPenalty: 1,
}
test('Chỉ cộng một lần cho mỗi cặp môn và mỗi sinh viên', () => {
  assert.equal(assess(snapshot, plan), 4)
  assert.equal(assess(snapshot, candidate), 1)
})
test('Trùng giảng viên hoặc có cạnh xung đột chỉ cấm trùng ca, không phát sinh điểm phạt sinh viên', () => {
  const simultaneous = structuredClone(plan)
  simultaneous[1].slotId = 'C1'
  const countsOnly = { ...snapshot, enrollments: [] }
  assert.equal(assess(countsOnly, simultaneous), 0)
  for (const [first, second] of [
    [{ lecturer: 'Nguyễn Vũ' }, { lecturer: '  NGUYỄN   vũ '.normalize('NFD') }],
    [{ conflictIds: ['WEB'] }, {}],
    [{}, { conflictIds: ['MATH'] }],
    [{ conflictIds: ['WEB'] }, { conflictIds: ['MATH'] }],
  ]) {
    const courses = [
      { ...snapshot.courses[0], ...first },
      { ...snapshot.courses[1], ...second },
    ]
    const s = { ...countsOnly, courses }
    assert.throws(() => assess(s, simultaneous), /INVALID_UPSTREAM_RESPONSE/)
    assert.equal(assess(s, plan), 0)
    assert.equal(assess({ ...snapshot, courses }, plan), 4)
  }
})
test('Môn thi được kết thúc đúng đầu ca sau hoặc nửa đêm và không được vượt quá', () => {
  const s = structuredClone(snapshot)
  s.slots[0].time = '21:00'
  s.slots[1].time = '22:30'
  s.slots[2].date = '2026-12-22'
  s.slots[2].time = '08:00'
  for (const c of s.courses) c.durationMinutes = 90
  assert.equal(assess(s, plan), 4)
  for (const c of s.courses) {
    c.durationMinutes = 91
    assert.throws(() => assess(s, plan), /INVALID_UPSTREAM_RESPONSE/)
    c.durationMinutes = 90
  }
  s.courses[0].lecturer = 'Hà, An'
  const csv = toCsv(s, { status: 'SUCCEEDED', schedule: plan }, 'course').split('\r\n')
  assert.match(csv[0], /,lecturer,durationMinutes$/)
  assert.match(csv[1], /,"Hà, An",90$/)
  assert.match(csv[2], /,,90$/)
})
for (const [name, mutate] of Object.entries({
  'thi trùng ca': (_, p) => (p[1].slotId = 'C1'),
  'thiếu môn': (_, p) => p.pop(),
  'trùng môn': (_, p) => (p[1].courseId = 'MATH'),
  'thiếu chỗ': (_, p) => (p[0].rooms[0].allocated = 1),
  'vượt sức chứa': (_, p) => (p[0].rooms[0].allocated = 3),
  'thiếu giám thị': (s) => (s.slots[0].invigilators = 1),
  'phòng đóng': (s) => (s.rooms[0].availableSlotIds = ['C2']),
  'sai loại phòng': (s) => (s.courses[0].requireLab = true),
  'trùng phòng': (s, p) => {
    s.enrollments[2].studentId = 'SV99'
    p[1].slotId = 'C1'
    p[1].rooms[0].roomId = 'P1'
  },
  'vượt số phòng': (s, p) => {
    s.slots[0].maxRooms = 1
    p[0].rooms.push({ ...p[1].rooms[0], allocated: 1 })
    p[0].rooms[0].allocated = 1
  },
})) {
  test('Từ chối lịch ' + name, () => {
    const [s, p] = structuredClone([snapshot, plan])
    mutate(s, p)
    assert.throws(() => assess(s, p), /INVALID_UPSTREAM_RESPONSE/)
  })
}
test('Kiểm tra lại điểm và phiên bản mô hình trước khi chọn lịch', () => {
  assert.equal(outcome(snapshot, model, run, answer).optimization, 'RL_APPLIED')
  for (const patch of [
    { modelVersion: 'v2' },
    { finalPenalty: 0 },
    { schedule: plan },
    { schedule: [plan[0]] },
    { schedule: [] },
    { schedule: null },
    { schedule: [{ courseId: 'BAD' }] },
  ]) {
    const result = outcome(snapshot, model, run, { ...answer, ...patch })
    assert.equal(result.optimization, 'BASELINE_KEPT')
    assert.deepEqual(result.schedule, plan)
  }
  assert.throws(() => outcome(snapshot, model, run, { ...answer, runId: 'stale' }))
  assert.throws(() => outcome(snapshot, model, run, { ...answer, baselinePenalty: 8 }))
})
test('CSV bảo vệ công thức và chỉ xuất kết quả hợp lệ', () => {
  assert.equal(cell(' =1+2'), "' =1+2")
  assert.equal(cell('Khu "A", B'), '"Khu ""A"", B"')
  assert.throws(() => toCsv(snapshot, { status: 'CANCELLED', schedule: plan }, 'course'), { status: 409 })
  assert.ok(toCsv(snapshot, { status: 'SUCCEEDED', schedule: plan }, 'room').startsWith('\uFEFFdate,'))
})
test('Chặn tổ hợp quá 240 lượt hoặc seed trùng', () => {
  const base = {
    semesterId: 'HK',
    catalogVersion: 1,
    roomIds: ['P1'],
    algorithms: ['WP', 'GA'],
    seeds: Array.from({ length: 120 }, (_, i) => i),
    limitMs: 1000,
  }
  assert.ok(batchInput.safeParse(base).success)
  for (const seeds of [
    [...base.seeds, 120],
    [1, 1],
  ])
    assert.equal(batchInput.safeParse({ ...base, seeds }).success, false)
})
