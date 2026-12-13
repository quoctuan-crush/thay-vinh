const test = require('node:test')
const assert = require('node:assert/strict')
const { catalogInput } = require('../dist/domain')
const { CatalogRepository } = require('../dist/modules/catalog/catalog.repository')
const { BatchService } = require('../dist/modules/batches/batch.service')

const math = { courseId: 'MATH', name: 'Toán' }
const web = { courseId: 'WEB', name: 'Lập trình web' }
const student = { courseId: 'MATH', studentId: 'SV01' }
const slots = [{ slotId: 'C1' }, { slotId: 'C2' }]
const input = (courses, enrollments = []) => catalogInput.parse({ catalogVersion: 1, courses, enrollments })

function repository() {
  const collection = () => {
    let rows = []
    return {
      deleteMany: async () => (rows = []),
      insertMany: async (records) => {
        assert.ok(records.length, 'MongoDB không nhận lệnh insertMany rỗng')
        rows = records.map(({ semesterId, ...record }) => {
          assert.equal(semesterId, 'HK')
          return record
        })
      },
      find: () => ({ sort: () => ({ toArray: async () => rows }) }),
    }
  }
  let catalogVersion = 1
  return new CatalogRepository({
    transaction: (run) => run({}),
    semesters: {
      findOne: async () => ({ slots, catalogVersion, invigilatorsPerRoom: 2 }),
      updateOne: async () => {
        catalogVersion++
        return { matchedCount: 1 }
      },
    },
    rooms: collection(),
    courses: collection(),
    enrollments: collection(),
  })
}

test('Lưu sĩ số, giảng viên, thời lượng và cạnh xung đột trong danh mục và bản chụp', async () => {
  const repo = repository()
  const course = { ...math, enrolled: 24, lecturer: 'Lê Hà', durationMinutes: 90, conflictIds: ['WEB'] }
  const ack = await repo.import('HK', input([course, { ...web, enrolled: 60 }]))
  assert.equal(ack.enrollmentsCount, 0)
  const catalog = await repo.getCatalog('HK')
  assert.deepEqual(catalog.courses[0], { ...course, requireLab: false, allowedSlotIds: ['C1', 'C2'] })
  const snapshot = await repo.snapshot({ semesterId: 'HK', catalogVersion: 2, roomIds: [], weights: [] })
  assert.deepEqual(snapshot.courses, catalog.courses)
  assert.deepEqual(snapshot.enrollments, [])
})

test('Dùng số đăng ký thực cho môn có danh sách, giữ sĩ số cho môn còn lại', async () => {
  for (const first of [math, { ...math, enrolled: 1 }]) {
    const repo = repository()
    const ack = await repo.import('HK', input([first, { ...web, enrolled: 14 }], [student]))
    const catalog = await repo.getCatalog('HK')
    assert.equal(ack.enrollmentsCount, 1)
    assert.deepEqual(catalog.enrollments, [student])
    assert.deepEqual(
      catalog.courses.map((c) => c.enrolled),
      [1, 14],
    )
  }
})

test('Chặn sĩ số, thời lượng và tên giảng viên không hợp lệ', () => {
  for (const patch of [
    { enrolled: 0 },
    { enrolled: 1000001 },
    { enrolled: 1.5 },
    { durationMinutes: 0 },
    { durationMinutes: 601 },
    { durationMinutes: 1.5 },
    { lecturer: '  ' },
  ])
    assert.throws(() => input([{ ...math, ...patch }]))
  assert.doesNotThrow(() => input([{ ...math, enrolled: 1000000, durationMinutes: 600 }]))
})

test('Trả 422 đúng trường khi thiếu hoặc lệch sĩ số và khi cạnh xung đột sai', async () => {
  const second = { ...web, enrolled: 12, conflictIds: ['MATH'] }
  for (const [first, records, field] of [
    [math, [], 'enrolled'],
    [{ ...math, enrolled: 5 }, [student], 'enrolled'],
    [{ ...math, conflictIds: ['MATH'] }, [student], 'conflictIds'],
    [{ ...math, conflictIds: ['OTHER'] }, [student], 'conflictIds'],
    [{ ...math, conflictIds: ['WEB', 'WEB'] }, [student], 'conflictIds'],
  ])
    await assert.rejects(
      repository().import('HK', input([first, second], records)),
      (e) =>
        e.status === 422 && e.code === 'IMPORT_INVALID' && e.details.field === field && e.details.row === 1,
    )
  await repository().import('HK', input([{ ...math, conflictIds: ['WEB'] }, second], [student]))
})

test('Tra cứu hai chiều theo cạnh, giảng viên và sinh viên mà không nhân đôi số liệu', async () => {
  const service = new BatchService()
  const s = {
    courses: [
      { ...math, lecturer: 'Lê Hà' },
      { ...web, lecturer: '  LÊ   hà '.normalize('NFD'), conflictIds: ['MATH'] },
      { courseId: 'AI', name: 'AI' },
      { courseId: 'DB', name: 'CSDL' },
    ],
    enrollments: [student, { ...student, courseId: 'AI' }],
  }
  service.details = async () => ({ s })
  const both = { sharedStudents: 0, sameLecturer: true, explicitConflict: true }
  assert.deepEqual((await service.neighbors('run', 'MATH')).neighbors, [
    { ...web, ...both },
    { courseId: 'AI', name: 'AI', sharedStudents: 1 },
  ])
  assert.deepEqual((await service.neighbors('run', 'WEB')).neighbors, [{ ...math, ...both }])
  assert.deepEqual((await service.neighbors('run', 'DB')).neighbors, [])
  await assert.rejects(service.neighbors('run', 'OTHER'), { status: 404, code: 'COURSE_NOT_FOUND' })
})
